# Tenant Staff Management Architecture (Phase C)

## Overview

Phase C introduces backend administrative capabilities for `TENANT_ADMIN` users to manage tenant staff (moderators and moderator invitations). All operations are strictly tenant-isolated and role-protected.

---

## Technical Architecture & Core Decisions

```mermaid
flowchart TD
    A[TENANT_ADMIN Request] --> B[TenantStaffController / AdminStaffInvitationController]
    B --> C{Security Context & Tenant Resolution}
    C -->|JWT UserDetails & X-Tenant| D[TenantStaffServiceImpl]
    D --> E[UserRoleRepository - Authoritative Query]
    D --> F[UserRepository]
    D --> G[ModeratorInvitationRepository]
    D --> H[RefreshTokenRepository]
    D --> I[ChatSessionService - Support Domain Boundary]
    I --> J[SupportSessionParticipantRepository & EventPublisher]
```

### 1. Repository-Authoritative Role Determination
- `user.getUserRoles()` is a Hibernate lazy collection. Within the same transaction/persistence context, persisting a `UserRole` does not automatically sync the in-memory collection on `User`.
- `TenantStaffService` determines role membership exclusively via direct JPA/JPQL queries against `UserRoleRepository` (e.g. `existsActiveRoleByUserIdAndRoleName`).
- Hibernate L1 cache staleness is avoided entirely.

### 2. Tenant Isolation
- `tenantId` is **NEVER** trusted from request parameters, path variables, query parameters, or request bodies.
- `TenantResolver` resolves `tenantId` strictly from the authenticated request context (`X-Tenant` header / Security Context).
- Any attempt to access or mutate resources belonging to another tenant returns `404 NOT_FOUND` semantics to avoid leaking resource existence details across tenant boundaries.

### 3. Moderator Account Disable Lifecycle

```mermaid
sequenceDiagram
    autonumber
    actor Admin as TENANT_ADMIN
    participant Ctrl as TenantStaffController
    participant Service as TenantStaffServiceImpl
    participant UserRepo as UserRepository
    participant TokenRepo as RefreshTokenRepository
    participant ChatService as ChatSessionService
    participant EventBus as ApplicationEventPublisher

    Admin->>Ctrl: POST /api/v1/admin/staff/moderators/{userId}/disable
    Ctrl->>Service: disableModerator(userId)
    Service->>UserRepo: requireModeratorInTenant(userId, tenantId)
    Service->>UserRepo: user.deactivate() (status=INACTIVE, enabled=false)
    Service->>TokenRepo: revokeAllByUserId(userId)
    Service->>ChatService: terminateActiveParticipations(userId)
    ChatService->>EventBus: publishEvent(ChatParticipantLeftEvent)
    Service-->>Ctrl: 200 OK
```

#### Key Mechanics:
1. **Account State:** `user.deactivate()` sets `status = INACTIVE` and `enabled = false`.
2. **Immediate Access Revocation (Variant A):** `JwtAuthenticationFilter` re-loads `UserDetails` from the database on every authenticated request via `CustomUserDetailsService.loadUserByUsername()`. When `user.enabled == false`, Spring Security rejects any subsequent API request using any existing access JWT immediately. No JWT blacklist infrastructure is needed.
3. **Refresh Token Revocation:** `RefreshTokenRepository.revokeAllByUserId()` sets `revoked = true` and `revokedAt = NOW()` for all active refresh tokens of the user, preserving records for audit history.
4. **Support Participation Termination:** `TenantStaffService` invokes `ChatSessionService.terminateActiveParticipations(userId)`. Active room participations are marked `isActive = false`, `leftAt = NOW()`, and a `ChatParticipantLeftEvent` is published for WebSocket notifications. Tickets and chat sessions remain open; moderation history and messages are preserved.

### 4. Moderator Account Enable Lifecycle
1. `user.activate()` restores `status = ACTIVE` and `enabled = true`.
2. Revoked refresh tokens remain revoked.
3. Old support room participations remain inactive.
4. The moderator must perform a normal login to acquire new access and refresh tokens.

### 5. Invitation Resend & Credentials Rotation
- Allowed for `PENDING` (including expired) and `EXPIRED` invitations.
- A new cryptographically secure 256-bit raw token is generated.
- The stored `tokenHash` is replaced with the SHA-256 hash of the new raw token.
- `status` is set to `PENDING`, `expiresAt` is renewed (+7 days), `acceptedAt` and `revokedAt` are reset to `null`.
- The old token immediately becomes invalid because the database stores only the new hash.
- A fresh invitation email is dispatched via RabbitMQ / NotificationPublisher.

### 6. Invitation Revocation
- Sets `status = REVOKED` and `revokedAt = NOW()`.
- Token validation and acceptance endpoints immediately reject revoked tokens.
- Resend operations on revoked invitations are rejected (`409 CONFLICT`).
- Historical invitation records are retained.

---

## Endpoint Specification

All endpoints are prefixed with `/api/v1/admin/staff` and require `ROLE_TENANT_ADMIN`.

| Method | Path | Summary | Description |
|---|---|---|---|
| `POST` | `/invitations` | Invite Moderator | Handled by `AdminStaffInvitationController`. Invites new moderator email. |
| `GET` | `/moderators` | List Moderators | Paginated summary of active MODERATOR users in caller's tenant. |
| `GET` | `/moderators/{userId}` | Moderator Detail | Detailed account profile of a tenant moderator. |
| `POST` | `/moderators/{userId}/disable` | Disable Moderator | Deactivates account, revokes refresh tokens, terminates support participations. |
| `POST` | `/moderators/{userId}/enable` | Enable Moderator | Re-enables account to ACTIVE status. |
| `GET` | `/invitations` | List Invitations | Paginated list of tenant invitations with optional status filter. |
| `POST` | `/invitations/{id}/resend` | Resend Invitation | Rotates token credentials and resends invitation email. |
| `POST` | `/invitations/{id}/revoke` | Revoke Invitation | Marks pending invitation as REVOKED. |

---

## Deferrals & Future Scope
- **PLATFORM_ADMIN Tenant Access:** Scoped out. Phase C endpoints strictly require `TENANT_ADMIN` for the caller's tenant context.
- **Existing User Promotion (USER → MODERATOR):** Deferred to future phase.
- **Dedicated Audit Infrastructure:** Audit event subsystem deferred; Phase C uses structured application logging with action identifiers (`MODERATOR_DISABLED`, `MODERATOR_ENABLED`, `MODERATOR_INVITATION_RESENT`, `MODERATOR_INVITATION_REVOKED`).
