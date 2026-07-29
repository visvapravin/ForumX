# ForumX Moderator Invitation Architecture & Workflow

## 1. Executive Overview

The Moderator Invitation subsystem allows a `TENANT_ADMIN` (or `PLATFORM_ADMIN`) to securely invite staff members to become moderators of a specific workspace tenant.

Invitations use single-use, cryptographically secure 256-bit entropy tokens that are stored exclusively as SHA-256 hashes in PostgreSQL. Raw tokens are delivered out-of-band via RabbitMQ-driven HTML emails.

---

## 2. System Architecture & Lifecycle

```mermaid
flowchart TD
    Admin[Tenant Admin] -->|POST /api/v1/admin/staff/invitations| InviteAPI[Invitation Service]
    InviteAPI -->|Save token_hash, status=PENDING| PostgreSQL[(PostgreSQL: moderator_invitations)]
    InviteAPI -->|Publish NotificationEvent| RabbitMQ[(RabbitMQ: email.queue)]
    RabbitMQ -->|Consume Event & Render HTML| EmailService[Email Subscriber & Service]
    EmailService -->|SMTP Email| InvitedUser[Invited Moderator Email]
    InvitedUser -->|Click Link /accept-invitation?token=RAW| Frontend[Frontend App]
    Frontend -->|GET /api/v1/invitations/validate?token=RAW| ValidateAPI[Public Validate API]
    Frontend -->|POST /api/v1/invitations/accept| AcceptAPI[Public Accept API]
    AcceptAPI -->|Atomic Tx: Create User, Assign MODERATOR, status=ACCEPTED| PostgreSQL
    AcceptAPI -->> Frontend: 200 OK (loginRequired: true)
    Frontend -->|POST /api/v1/auth/login| LoginAPI[Normal Auth Login]
```

---

## 3. Data Model (`ModeratorInvitation`)

- **Table**: `moderator_invitations`
- **Fields**:
  - `id` (BIGSERIAL PRIMARY KEY)
  - `tenant_id` (BIGINT NOT NULL, FK to `tenants.id`)
  - `email` (VARCHAR(255) NOT NULL)
  - `role` (VARCHAR(50) NOT NULL, `RoleType.MODERATOR`)
  - `token_hash` (VARCHAR(255) NOT NULL UNIQUE)
  - `invited_by_user_id` (BIGINT NOT NULL, FK to `users.id`)
  - `status` (VARCHAR(20) NOT NULL, `PENDING`, `ACCEPTED`, `EXPIRED`, `REVOKED`)
  - `expires_at` (TIMESTAMPTZ NOT NULL, Default: 7 days)
  - `accepted_at` (TIMESTAMPTZ NULL)
  - `revoked_at` (TIMESTAMPTZ NULL)

---

## 4. Security Guarantees & Constraints

1. **Cryptographic Token Security**: Raw tokens are generated using `SecureRandom` (32 bytes / 256 bits entropy) and URL-safe Base64 encoded. Databases store only SHA-256 hashes (`token_hash`). Raw tokens are never logged or returned in REST API responses.
2. **Tenant Scoping & Isolation**: The target tenant is derived strictly from the authenticated `TENANT_ADMIN`'s token/user context. Client payloads cannot override or select `tenantId`.
3. **Role Spoofing Prevention**: Invitation acceptance accepts only `token`, `username`, `password`, `confirmPassword`. `role`, `email`, and `tenantId` are strictly derived from the validated `ModeratorInvitation` database record.
4. **Single-Use & Concurrency Control**: Acceptance executes inside an explicit transactional boundary with `PESSIMISTIC_WRITE` row locking. Once `status` changes to `ACCEPTED`, subsequent attempts immediately fail.
5. **No Token Issuance on Acceptance**: Accepting an invitation creates and activates the `MODERATOR` account but does **NOT** return JWT access/refresh tokens. Users must log in through `POST /api/v1/auth/login`.

---

## 5. REST API Specifications

### 1. Invite Moderator
- **Endpoint**: `POST /api/v1/admin/staff/invitations`
- **Security**: `@PreAuthorize("hasAnyRole('TENANT_ADMIN', 'PLATFORM_ADMIN')")`
- **Request Body**:
  ```json
  {
    "email": "moderator@example.com"
  }
  ```
- **Response**: `201 Created`

### 2. Validate Invitation Token
- **Endpoint**: `GET /api/v1/invitations/validate?token={rawToken}`
- **Security**: Public (`.permitAll()`)
- **Response**:
  ```json
  {
    "success": true,
    "data": {
      "valid": true,
      "email": "moderator@example.com",
      "tenantName": "Acme Corp",
      "role": "MODERATOR",
      "expiresAt": "2026-08-03T10:00:00Z"
    }
  }
  ```

### 3. Accept Moderator Invitation
- **Endpoint**: `POST /api/v1/invitations/accept`
- **Security**: Public (`.permitAll()`)
- **Request Body**:
  ```json
  {
    "token": "RAW_INVITATION_TOKEN_HERE",
    "username": "mod_jane",
    "password": "Password123!",
    "confirmPassword": "Password123!"
  }
  ```
- **Response**:
  ```json
  {
    "success": true,
    "message": "Invitation accepted successfully. Please log in with your credentials.",
    "data": {
      "message": "Invitation accepted successfully. Please log in with your credentials.",
      "loginRequired": true
    }
  }
  ```
