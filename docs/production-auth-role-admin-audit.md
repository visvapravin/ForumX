# ForumX Production Authentication & Administration Audit

## 1. Executive Summary

ForumX is currently **PARTIALLY READY** for production. The application possesses a solid multi-tenant foundation with JWT stateless authentication, database migrations via Flyway, fine-grained entity models (`User`, `Tenant`, `Role`, `UserRole`, `Permission`), and an asynchronous RabbitMQ-driven notification/email subsystem.

However, moving from seeded development personas to a secure production role management, tenant administration, and moderator invitation workflow requires resolving critical security gaps and structural omissions:

1. **Role Auto-Escalation Bug in Public Registration:** `AuthenticationService.assignDefaultRole` automatically assigns `RoleType.MODERATOR` or `RoleType.ADMIN` if the registering user's username contains `"moderator"` or `"admin"`.
2. **Missing Production Roles:** The database schema and `RoleType` enum only define `SUPER_ADMIN`, `ADMIN`, `MODERATOR`, `USER`, and `GUEST`. `PLATFORM_ADMIN` and `TENANT_ADMIN` do not exist.
3. **Missing Moderator Invitation & Staff Management:** There is no invitation entity, token workflow, or tenant admin interface to manage or invite moderators.
4. **Dev Seeder Execution Under Default Profile:** `DevPersonaSeeder` executes under Spring's `"default"` profile, seeding hardcoded persona credentials (`Password123!`) if a production profile is not explicitly supplied.

---

## 2. Current Authentication Architecture

Authentication is stateless and based on JSON Web Tokens (JWT) coupled with a UUID refresh token stored in PostgreSQL (`refresh_tokens` table).

```mermaid
sequenceDiagram
    autonumber
    actor Client
    participant Controller as AuthController
    participant AuthSvc as AuthenticationService
    participant TxResolver as TenantResolver
    participant AuthMgr as AuthenticationManager
    participant UserRepo as UserRepository
    participant JwtProvider as JwtTokenProvider

    Client->>Controller: POST /api/v1/auth/login {usernameOrEmail, password, tenantSlug}
    Controller->>TxResolver: resolveTenantId()
    TxResolver-->>Controller: tenantId
    Controller->>AuthSvc: login(request, servletRequest)
    AuthSvc->>UserRepo: findByTenantIdAndUsername/Email()
    UserRepo-->>AuthSvc: User entity
    AuthSvc->>AuthMgr: authenticate(UsernamePasswordAuthenticationToken)
    AuthMgr-->>AuthSvc: Authenticated Principal (CustomUserDetails)
    AuthSvc->>JwtProvider: generateAccessToken(CustomUserDetails)
    JwtProvider-->>AuthSvc: JWT String (with tenant_id, user_id, roles, permissions)
    AuthSvc->>UserRepo: persistRefreshToken(UUID)
    AuthSvc-->>Controller: LoginResponse (accessToken, refreshToken, user info)
    Controller-->>Client: 200 OK Response
```

### Key Components:
- **`AuthController.java`**: Exposes REST endpoints `/api/v1/auth/register`, `/login`, `/google`, `/refresh`, `/logout`, `/verify-email`, `/resend-verification`, `/forgot-password`, `/reset-password`.
- **`AuthenticationService.java`**: Handles registration, password hashing (`BCryptPasswordEncoder`), login validation, JWT generation, refresh token management, and email verification triggering.
- **`JwtTokenProvider.java`**: Issues signed HS512 JWT access tokens. Claims include `sub`, `user_id`, `tenant_id`, `email`, `roles` (without `ROLE_` prefix), `permissions`, `session_id` (JTI), `iss` (`"ForumX"`), `iat`, and `exp`.
- **`JwtAuthenticationFilter.java`**: Intercepts HTTP requests, extracts `Bearer` token from `Authorization` header, parses claims, loads `CustomUserDetails` via `CustomUserDetailsService`, and sets `SecurityContextHolder`.
- **`CustomUserDetailsService.java`**: Uses `@Transactional(readOnly = true)` query `findForAuthenticationByTenantIdAndUsernameOrEmail` to fetch `User` together with `tenant`, `userRoles`, `role`, `rolePermissions`, and `permission`.
- **`SecurityConfig.java`**: Enables method security (`@EnableMethodSecurity`). Configures stateless session management. Permits `/api/v1/auth/*`, `/ws/**`, `/actuator/health`, and Swagger endpoints publicly. Requires authentication for all other endpoints.

---

## 3. Current Role Architecture

Roles are defined in the `roles` table and mapped via `RoleType` enum.

### Defined `RoleType` Enum Values:
- `SUPER_ADMIN`
- `ADMIN`
- `MODERATOR`
- `USER`
- `GUEST`

### Data Model (`User`, `Role`, `UserRole`, `Tenant`):
- **`User`**: Bound to a single `Tenant` via `tenant_id` (`users.tenant_id` FK NOT NULL). Email and username are unique PER TENANT (`uk_users_tenant_username`, `uk_users_tenant_email`). Global uniqueness for email is also checked during registration.
- **`Role`**: Represents a system role (e.g. `USER`, `MODERATOR`, `ADMIN`, `SUPER_ADMIN`).
- **`UserRole`**: Join table mapping `user_id` to `role_id` (`user_roles.user_id`, `user_roles.role_id`). Contains `active`, `assigned_by_user_id`, and `expires_at`.
- **Tenant Scope of UserRole**: `user_roles` does **NOT** contain a `tenant_id` column. Tenant scope is defined entirely at the `User` level (`users.tenant_id`). Therefore, a `User` belongs to one tenant, and all roles assigned to that user via `user_roles` inherit the user's single tenant scope.

---

## 4. Current Permission Architecture

Permissions are represented by the `Permission` entity (`permissions` table) and linked to roles via `RolePermission` (`role_permissions` table).

### Permission Data Model:
- **`Permission`**: Contains `permission_code` (e.g. `READ_POST`), `display_name`, `description`, `module`, and `active`.
- **`RolePermission`**: Links `role_id` to `permission_id`.
- **`CustomUserDetails.buildAuthorities()`**: Iterates over active `userRoles` -> active `role` -> active `rolePermissions` -> active `permission`. Grants each `permission_code` as an authority, AND adds `"ROLE_" + role.getRoleName()` (e.g. `ROLE_MODERATOR`, `ROLE_USER`, `ROLE_ADMIN`).
- **Method Security**: Used across controllers (e.g. `@PreAuthorize("hasAnyRole('MODERATOR', 'ADMIN', 'SUPER_ADMIN')")` in `ModerationController.java`).

---

## 5. Current Tenant Architecture

Tenant isolation is multi-tenant shared-database with `tenant_id` columns on core domain tables (`users`, `questions`, `tickets`, `chat_sessions`, `reports`, etc.).

### Tenant Isolation Mechanics:
- **Resolution**: `TenantResolver` and `HttpTenantResolver` resolve tenant from request header `X-Tenant` or path/payload claims.
- **JWT Binding**: Every valid JWT contains a `tenant_id` claim.
- **Service Enforcement**: Queries across `TicketServiceImpl`, `ChatSessionServiceImpl`, `ModerationApplicationService`, and `UserRepository` explicitly include `WHERE tenant_id = :tenantId`.
- **Cross-Tenant Guard**: STOMP interceptor (`AuthChannelInterceptor`) checks destination `/tenants/{tenantId}/` against JWT `tenant_id` and rejects cross-tenant subscriptions with `WebSocketAuthenticationException`.

---

## 6. Current Registration Flow

```
POST /api/v1/auth/register
   │
   ├──> RegisterRequest (tenantSlug, username, email, password, confirmPassword)
   ├──> validateTenant(tenantSlug)
   ├──> check existsByTenantIdAndUsername & existsByEmail
   ├──> validatePasswords match
   ├──> createUser (status=ACTIVE, enabled=true, emailVerified=false)
   ├──> createUserProfile
   ├──> assignDefaultRole (CRITICAL ISSUE: checks username substring)
   │       ├── if username contains "moderator" -> assigns MODERATOR
   │       ├── if username contains "admin"     -> assigns ADMIN
   │       └── else                             -> assigns USER
   ├──> generate VerificationToken & hash
   └──> publish NotificationEvent (REGISTRATION_VERIFICATION) to RabbitMQ
```

---

## 7. Current Development Persona System

Development testing uses 4 pre-seeded personas created by `DevPersonaSeeder.java`:
- `customer_a` (ROLE_USER, Tenant: default)
- `customer_b` (ROLE_USER, Tenant: default)
- `moderator_a` (ROLE_MODERATOR, Tenant: default)
- `moderator_b` (ROLE_MODERATOR, Tenant: default)

### Seeding Controls & Isolation:
- Backend: `DevPersonaSeeder` is annotated with `@Profile({"dev", "local", "test", "default"})`.
- Password: All personas are updated/seeded with `Password123!`.
- Frontend: `DevPersonasPage.tsx` is mounted on `/support/dev/personas`. `SupportRoutes.tsx` guards it with `import.meta.env.DEV || import.meta.env.VITE_ENABLE_DEV_PERSONAS === 'true'`.

---

## 8. Current Email Infrastructure

ForumX has a complete asynchronous email pipeline backed by RabbitMQ and JavaMail / SMTP.

```mermaid
flowchart LR
    App[Auth / Notification Service] -->|NotificationEvent / EmailSendRequestedEvent| RabbitMQ[(RabbitMQ: email.queue)]
    RabbitMQ --> Subscriber[EmailEventSubscriber]
    Subscriber --> EmailService[EmailServiceImpl]
    EmailService --> Renderer[HtmlTemplateRenderer]
    Renderer --> Provider[SmtpEmailProvider]
    Provider --> SMTP[SMTP Gateway]
```

### Components:
- **`EmailEventSubscriber.java`**: Listens to RabbitMQ queue `email.queue`.
- **`EmailServiceImpl.java`**: Processes email requests, renders templates using `HtmlTemplateRenderer`, sends via `EmailProvider`.
- **`EmailTemplateType.java`**: Enum values include `REGISTRATION_VERIFICATION`, `PASSWORD_RESET`, `TICKET_ASSIGNED`, `TICKET_CLOSED`, `CHAT_MESSAGE`, `GENERIC`.
- **Token Tables**: `verification_tokens` (for email verification), `password_reset_tokens` (for password resets).
- **Missing Component**: No `moderator_invitations` table or `MODERATOR_INVITATION` email template exists.

---

## 9. Current Public Moderation Integration

- **Public Forum Reporting**: Any authenticated `USER` can submit a report against questions, answers, or comments via `POST /api/v1/moderation/reports`.
- **Moderator Actions**: Endpoints for queue review (`GET /api/v1/moderation/reports`), report claiming (`PUT /reports/{id}/review`), decision application (`PUT /reports/{id}/decision`), and audit history are guarded by `@PreAuthorize("hasAnyRole('MODERATOR', 'ADMIN', 'SUPER_ADMIN')")`.
- **Tenant Scope**: Reports are tied to `tenant_id`.

---

## 10. Current Private Support Integration

- **Account Roles vs. Support Participant Roles**:
  - **Account Role**: `USER`, `MODERATOR`, `ADMIN`, `SUPER_ADMIN` (stored in `roles` / `user_roles`).
  - **Support Room Participant Role**: `CUSTOMER`, `MODERATOR`, `LEAD_MODERATOR` (stored in `support_session_participants.role`).
- **Authorization**:
  - `USER`: Can create tickets (`POST /api/v1/support/tickets`) and access own waiting room/live chat (`CUSTOMER` participant).
  - `MODERATOR`: Can claim tickets (`POST /api/v1/support/tickets/{id}/claim`), join active chat rooms (`POST /api/v1/chat/{id}/join`), and participate as `MODERATOR` or `LEAD_MODERATOR`.

---

## 11. Current Frontend Authentication Integration

- **`AuthContext.tsx`**: Provides `user` (`AuthenticatedUser`), `token`, `tenantId`, `isAuthenticated`, `isModerator`, `login()`, `logout()`.
- **`authService.ts`**: Manages `localStorage` key `forumx_user`, calls `/api/v1/auth/login` and `/api/v1/auth/logout`, disconnects STOMP manager on logout.
- **`RoleGuard.tsx`**: Protects customer and moderator routes. Redirects unauthenticated users to `/dev/personas` if not logged in.
- **Admin Pages**: **MISSING**. No `/admin` pages or tenant administration components currently exist in frontend.

---

## 12. Database Readiness

The PostgreSQL schema managed by Flyway is largely ready for role expansion:
- `tenants`: Table exists with `id`, `name`, `slug`, `status`, etc.
- `users`: Table exists with `tenant_id`, `username`, `email`, `password_hash`, `enabled`, `account_locked`, `status`.
- `roles`: Table exists with `role_name` (`varchar(50)`).
- `user_roles`: Join table exists with `user_id`, `role_id`, `active`.

### Database Schema Deficiencies for Production Roles:
1. `roles` table lacks seed entries for `'TENANT_ADMIN'` and `'PLATFORM_ADMIN'`.
2. No `moderator_invitations` table exists for tracking pending/accepted/revoked staff invitations.

---

## 13. Production Security Findings

| Severity | ID | Finding Description | Location |
| :--- | :--- | :--- | :--- |
| **BLOCKER** | **SEC-1** | Public registration auto-escalates users to `MODERATOR` or `ADMIN` if the username contains `"moderator"` or `"admin"`. | `AuthenticationService.java:503-507` |
| **BLOCKER** | **SEC-2** | `DevPersonaSeeder` executes under Spring's `"default"` profile, seeding `customer_a` and `moderator_a` with `Password123!` if no profile is specified. | `DevPersonaSeeder.java:24` |
| **IMPORTANT** | **SEC-3** | Missing `TENANT_ADMIN` and `PLATFORM_ADMIN` roles in DB and `RoleType` enum. | `RoleType.java`, `V3__seed_core_auth_data.sql` |
| **IMPORTANT** | **SEC-4** | Frontend `RoleGuard.tsx` redirects unauthenticated users to `/dev/personas` rather than a standard login page. | `RoleGuard.tsx:15` |
| **MINOR** | **SEC-5** | Standard registration allows any user to pick any valid `tenantSlug` without tenant ownership checks. | `AuthenticationService.java:117` |

---

## 14. Gap Analysis

| ID | Feature | Current State | Required Change | Layer | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **PA-1** | Production User Registration | Auto-assigns role based on username substring | Fix `assignDefaultRole` to strictly assign `RoleType.USER` unconditionally | Backend | HIGH |
| **PA-2** | Production Roles Definition | Only `SUPER_ADMIN`, `ADMIN`, `MODERATOR`, `USER`, `GUEST` exist | Add `TENANT_ADMIN` and `PLATFORM_ADMIN` to `RoleType` enum & seed `roles` table | DB / Backend | HIGH |
| **PA-3** | Dev Seeder Isolation | Runs under `"default"` profile | Restrict `DevPersonaSeeder` to `@Profile({"dev", "local", "test"})` only | Backend | HIGH |
| **PA-4** | Moderator Invitation Schema | Does not exist | Create Flyway migration for `moderator_invitations` table | DB | HIGH |
| **PA-5** | Moderator Invitation API | Does not exist | Create `ModeratorInvitation` entity, repository, service, and controller endpoints | Backend | HIGH |
| **PA-6** | Invitation Email Template | `MODERATOR_INVITATION` missing | Add `MODERATOR_INVITATION` to `EmailTemplateType` & HTML renderer | Backend | MEDIUM |
| **PA-7** | Invitation Acceptance Flow | Does not exist | Create public `/api/v1/invitations/accept` endpoint to finalize moderator registration | Backend | HIGH |
| **PA-8** | Staff Management Endpoints | Does not exist | Create Tenant Admin REST endpoints (`GET /api/v1/admin/staff`, `POST /revoke`, `POST /disable`) | Backend | HIGH |
| **PA-9** | Tenant Admin Frontend Area | Does not exist | Build `/admin` dashboard, staff table, invitation modal, and staff actions UI | Frontend | HIGH |

---

## 15. Proposed Production Role Model

We will maintain the existing multi-tenant entity structure (`User` -> `tenant_id`, `UserRole` -> `user_id, role_id`) without breaking changes.

### Target Enum Definitions (`RoleType.java`):
- `PLATFORM_ADMIN`: System-wide platform administrator.
- `TENANT_ADMIN`: Organization workspace administrator (bound to 1 tenant via `user.tenant_id`).
- `MODERATOR`: Tenant-scoped operational staff (moderation + support).
- `USER`: Regular tenant user (public forum + support ticket creator).
- `GUEST`: Anonymous / unauthenticated context.

### Permission Mapping Matrix:

| Capability / Permission | USER | MODERATOR | TENANT_ADMIN | PLATFORM_ADMIN |
| :--- | :---: | :---: | :---: | :---: |
| `FORUM_POST_CREATE` | Yes | Yes | Yes | Yes |
| `FORUM_REPORT_CREATE` | Yes | Yes | Yes | Yes |
| `SUPPORT_TICKET_CREATE` | Yes | Yes | Yes | Yes |
| `MODERATION_QUEUE_VIEW` | No | Yes | Yes | Yes |
| `MODERATION_DECISION_APPLY`| No | Yes | Yes | Yes |
| `SUPPORT_TICKET_CLAIM` | No | Yes | Yes | Yes |
| `SUPPORT_CHAT_JOIN` | No | Yes | Yes | Yes |
| `TENANT_STAFF_VIEW` | No | No | Yes | Yes |
| `TENANT_STAFF_INVITE` | No | No | Yes | Yes |
| `TENANT_STAFF_DISABLE` | No | No | Yes | Yes |
| `TENANT_SETTINGS_UPDATE` | No | No | Yes | Yes |
| `PLATFORM_TENANT_CREATE` | No | No | No | Yes |

---

## 16. Proposed Moderator Invitation Flow

```mermaid
sequenceDiagram
    autonumber
    actor Admin as Tenant Admin
    participant Frontend as Admin UI (/admin/staff)
    participant Backend as Invitation Controller / Service
    participant DB as PostgreSQL
    participant MQ as RabbitMQ (email.queue)
    participant Email as Email Worker / SMTP
    actor Mod as Invited Moderator

    Admin->>Frontend: Click "Invite Moderator" (email: mod@org.com)
    Frontend->>Backend: POST /api/v1/admin/staff/invitations {email, role: "MODERATOR"}
    Backend->>DB: Verify Admin is TENANT_ADMIN for request tenant
    Backend->>DB: Check no active invitation exists for mod@org.com
    Backend->>DB: Create ModeratorInvitation (tokenHash, expiresAt=7d, status=PENDING)
    Backend->>MQ: Publish EmailSendRequestedEvent (MODERATOR_INVITATION)
    Backend-->>Frontend: 201 Created (Invitation summary)
    MQ->>Email: Consume event & render HTML email
    Email->>Mod: Send Email with link: /accept-invitation?token=<rawToken>
    Mod->>Frontend: Opens /accept-invitation?token=<rawToken>
    Frontend->>Backend: GET /api/v1/invitations/validate?token=<rawToken>
    Backend-->>Frontend: 200 OK (tenantName, email, valid=true)
    Mod->>Frontend: Submits Username & Password
    Frontend->>Backend: POST /api/v1/invitations/accept {token, username, password}
    Backend->>DB: Validate tokenHash, check unexpired & status=PENDING
    Backend->>DB: Create User (tenant_id=invitation.tenant_id, email=invitation.email)
    Backend->>DB: Assign MODERATOR Role to User
    Backend->>DB: Update ModeratorInvitation (status=ACCEPTED, acceptedAt=now)
    Backend-->>Frontend: 200 OK (User created & authenticated)
```

---

## 17. Proposed Minimal Tenant Admin Panel

The Tenant Admin Panel will reside under `/admin` in the frontend app, protected by `RoleGuard` requiring `TENANT_ADMIN` or `PLATFORM_ADMIN` or `ADMIN`.

### V1 Pages & Endpoints:

1. **Staff Overview (`/admin/staff`)**:
   - Lists all active moderators and pending invitations for the current tenant.
   - Endpoint: `GET /api/v1/admin/staff`
2. **Invite Moderator Modal**:
   - Input for email address and optional note.
   - Endpoint: `POST /api/v1/admin/staff/invitations`
3. **Pending Invitations Actions**:
   - Resend invitation (`POST /api/v1/admin/staff/invitations/{id}/resend`)
   - Revoke invitation (`POST /api/v1/admin/staff/invitations/{id}/revoke`)
4. **Staff Management Actions**:
   - Disable/enable moderator (`PUT /api/v1/admin/staff/{userId}/status`)

---

## 18. Platform Admin Bootstrap Strategy

To prevent security risks associated with hardcoding `userId = 1` or committing default platform passwords:

1. **DB Seeding of `SUPER_ADMIN` Role**: Flyway migration will seed the `PLATFORM_ADMIN` (and `TENANT_ADMIN`) role definition into `roles` table.
2. **CLI / Environment Bootstrap Command**: On initial startup, if no `PLATFORM_ADMIN` exists in DB, Spring Boot will check environment variables:
   - `FORUMX_PLATFORM_ADMIN_EMAIL`
   - `FORUMX_PLATFORM_ADMIN_PASSWORD`
   If present, a dedicated `PlatformAdminBootstrapper` will provision the initial `PLATFORM_ADMIN` account safely under the system tenant. If absent, no default platform account is created, requiring explicit admin CLI initialization.

---

## 19. Migration Requirements

1. **`V32__add_tenant_admin_and_platform_admin_roles.sql`**:
   - Inserts `TENANT_ADMIN` and `PLATFORM_ADMIN` into `roles` table.
2. **`V33__create_moderator_invitations.sql`**:
   - Creates `moderator_invitations` table:
     - `id` (bigint)
     - `tenant_id` (bigint, FK to tenants)
     - `email` (varchar(255))
     - `role` (varchar(50))
     - `token_hash` (varchar(255), unique)
     - `invited_by_user_id` (bigint, FK to users)
     - `status` (varchar(20) - `PENDING`, `ACCEPTED`, `EXPIRED`, `REVOKED`)
     - `expires_at` (timestamp)
     - `accepted_at` (timestamp)
     - `created_at`, `updated_at`

---

## 20. Implementation Phases

```
Phase A: Role & Registration Security Foundation
  ├── Modify RoleType.java to add TENANT_ADMIN and PLATFORM_ADMIN
  ├── Flyway V32 migration to seed new roles
  ├── Fix AuthenticationService.java assignDefaultRole (remove username substring checks)
  └── Restrict DevPersonaSeeder.java profile to exclude "default"

Phase B: Moderator Invitation Backend Infrastructure
  ├── Flyway V33 migration for moderator_invitations table
  ├── ModeratorInvitation entity, repository, & DTOs
  ├── Add MODERATOR_INVITATION to EmailTemplateType & HTML renderer
  ├── InvitationService & ModeratorInvitationController (/api/v1/invitations)
  └── Acceptance workflow endpoint (/api/v1/invitations/accept)

Phase C: Tenant Admin Staff Management APIs
  ├── TenantAdminStaffController (/api/v1/admin/staff)
  ├── Staff listing, invitation resend/revoke, and moderator disable/enable endpoints
  └── Add security method annotations (@PreAuthorize("hasAnyRole('TENANT_ADMIN', 'ADMIN', 'PLATFORM_ADMIN')"))

Phase D: Admin Frontend Implementation
  ├── Add AcceptInvitationPage (/accept-invitation)
  ├── Build TenantAdminLayout and StaffManagementPage (/admin/staff)
  └── Add InviteModeratorModal, PendingInvitationsTable, and StaffTable components

Phase E: Production Hardening & E2E Validation
  ├── PlatformAdminBootstrapper environment-driven initialization
  └── End-to-end integration testing for registration, invitation, acceptance, and staff management
```

---

## Appendix: Phase A Implementation Record

### Completed Actions:
1. **SEC-1 Public Registration Auto-Escalation Fixed**: Removed username substring checks in `AuthenticationService.assignDefaultRole(User user)`. All self-registered users receive `RoleType.USER` unconditionally.
2. **SEC-2 Dev Seeder Profile Isolation**: Removed `"default"` profile from `@Profile({"dev", "local", "test"})` in `DevPersonaSeeder.java`. Dev personas will never seed outside explicit `dev`, `local`, or `test` profiles.
3. **Phase A Flyway Migration `V32__production_role_model.sql` Created**: Safely migrated existing `SUPER_ADMIN` to `PLATFORM_ADMIN` and `ADMIN` to `TENANT_ADMIN`, maintaining stable ID references in `user_roles`.
4. **`RoleType.java` Enum Updated**: Added `PLATFORM_ADMIN` and `TENANT_ADMIN`.
5. **Backend Security & Service Updates**: Updated `@PreAuthorize` annotations, elevated authority checks across controllers and services (`TicketServiceImpl`, `TicketMessageServiceImpl`, `ChatPermissionServiceImpl`, `ModerationController`, `NotificationDeliveryController`, `QuestionServiceImpl`, `AnswerServiceImpl`, `CommentServiceImpl`, `SearchApplicationServiceImpl`, `PresenceController`).
6. **Frontend Safety**: Updated `auth.ts`, `AuthContext.tsx`, and `RoleGuard.tsx` to handle `TENANT_ADMIN` and `PLATFORM_ADMIN` and safely route unauthenticated users in production without defaulting to `/dev/personas`.
7. **Regression Test Suite Added**: Created `ProductionRoleFoundationTest.java` verifying public registration role assignment, production roles in DB, JWT claims, and dev seeder isolation.

---

AUDIT COMPLETE

Current production readiness:
PARTIALLY READY (Phase A Security Foundation Complete)

Highest priority blockers:
1. Lack of database schema (`moderator_invitations`) and backend services for invitation token generation, validation, email dispatch, and acceptance (Target for Phase B).

Recommended next implementation phase:
Phase B — Moderator Invitation Backend Infrastructure

