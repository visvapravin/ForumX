# ForumX — System Bootstrapping & Frontend Integration Guide

This guide is the authoritative onboarding manual for frontend engineers, DevOps, and backend contributors integrating with the ForumX multi-tenant API. It explains the entire bootstrapping sequence, authentication architecture, tenant boundary enforcement, and user role lifecycle with **zero manual database manipulation**.

---

## 1. System Architecture Overview

ForumX is a multi-tenant platform featuring two distinct authorization and data boundaries:
1. **Platform Scope**: Tenantless administration (global platform configuration, tenant lifecycle management).
2. **Tenant Scope**: Tenant-isolated operational domain (forums, categories, posts, tickets, staff management).

```mermaid
graph TD
    subgraph PlatformScope["Platform Scope (Tenantless)"]
        PA[Platform Admin] -->|1. POST /api/v1/platform/auth/login| PALogin[Platform JWT: scope=PLATFORM, tenantId=null]
        PALogin -->|2. POST /api/v1/platform/tenants| NewTenant[Create Tenant]
        PALogin -->|3. POST /api/v1/platform/tenants/{id}/admin-invitations| InviteTA[Invite Tenant Admin]
    end

    subgraph TenantScope["Tenant Scope (Multi-Tenant Isolated)"]
        InviteTA -->|4. POST /api/v1/auth/tenant-admin-invitations/accept| TAAccount[Create Tenant Admin User]
        TAAccount -->|5. POST /api/v1/auth/login + X-Tenant| TAJwt[Tenant Admin JWT: scope=TENANT, ROLE_TENANT_ADMIN]
        TAJwt -->|6. POST /api/v1/admin/staff/invitations| InviteMod[Invite Moderator]
        InviteMod -->|7. POST /api/v1/invitations/accept| ModAccount[Create Moderator User]
        ModAccount -->|8. POST /api/v1/auth/login + X-Tenant| ModJwt[Moderator JWT: scope=TENANT, ROLE_MODERATOR]
        
        PublicUser[Public User] -->|9. POST /api/v1/auth/register + X-Tenant| RegUser[Create User: ROLE_USER only]
        RegUser -->|10. POST /api/v1/auth/login + X-Tenant| UserJwt[User JWT: scope=TENANT, ROLE_USER]
    end
```

---

## 2. First Application Start & Platform Bootstrap

When the backend starts up for the first time:
1. **Flyway Migrations** execute automatically, initializing schemas and seeding global production roles (`ROLE_PLATFORM_ADMIN`, `ROLE_TENANT_ADMIN`, `ROLE_MODERATOR`, `ROLE_USER`, `ROLE_GUEST`).
2. **`PlatformAdminBootstrapper`** runs as a `CommandLineRunner`:
   - Checks if a `ROLE_PLATFORM_ADMIN` user exists.
   - If not, automatically creates a tenantless user with credentials defined in configuration (`forumx.bootstrap.platform-admin`).
   - Assigns `ROLE_PLATFORM_ADMIN`.
   - **No manual SQL is ever required.**

### Bootstrap Properties (`application.yml`)
```yaml
forumx:
  bootstrap:
    platform-admin:
      enabled: true
      username: ${PLATFORM_ADMIN_USERNAME:platform_admin}
      email: ${PLATFORM_ADMIN_EMAIL:platform-admin@forumx.local}
      password: ${PLATFORM_ADMIN_PASSWORD:AdminPass123!}
```

---

## 3. End-to-End Provisioning Sequence (Mermaid)

```mermaid
sequenceDiagram
    autonumber
    actor Admin as Platform Admin
    actor TA as Tenant Admin
    actor Mod as Moderator
    actor User as Regular User
    participant BE as ForumX Backend
    participant DB as PostgreSQL DB
    participant Mail as Email / RabbitMQ

    Note over Admin, BE: Phase 1: Platform Admin Bootstrap & Tenant Setup
    Admin->>BE: POST /api/v1/platform/auth/login
    BE-->>Admin: 200 OK (Platform JWT: scope=PLATFORM)
    Admin->>BE: POST /api/v1/platform/tenants (Bearer Token)
    BE->>DB: INSERT tenant
    BE-->>Admin: 201 Created (tenantId, slug)
    Admin->>BE: POST /api/v1/platform/tenants/{id}/admin-invitations
    BE->>DB: INSERT tenant_admin_invitations (PENDING)
    BE->>Mail: Publish NotificationEvent (invitation URL + raw token)
    BE-->>Admin: 201 Created

    Note over TA, BE: Phase 2: Tenant Admin Invitation Acceptance & Onboarding
    TA->>BE: GET /api/v1/auth/tenant-admin-invitations/validate?token=...
    BE-->>TA: 200 OK { valid: true, tenantSlug: "acme" }
    TA->>BE: POST /api/v1/auth/tenant-admin-invitations/accept { username, password, confirmPassword, token }
    BE->>DB: Create User + UserProfile + Assign ROLE_TENANT_ADMIN + Mark Invitation ACCEPTED
    BE-->>TA: 200 OK { message, loginRequired: true, tenantSlug: "acme", nextAction: "PROCEED_TO_LOGIN" }
    TA->>BE: POST /api/v1/auth/login [Header: X-Tenant: acme]
    BE-->>TA: 200 OK (Tenant JWT: scope=TENANT, ROLE_TENANT_ADMIN)

    Note over TA, BE: Phase 3: Moderator Invitation & Onboarding
    TA->>BE: POST /api/v1/admin/staff/invitations [Bearer Token + X-Tenant: acme] { email }
    BE->>DB: INSERT moderator_invitations (PENDING)
    BE->>Mail: Publish MODERATOR_INVITATION event
    BE-->>TA: 201 Created
    Mod->>BE: GET /api/v1/invitations/validate?token=...
    BE-->>Mod: 200 OK { valid: true, role: "MODERATOR", tenantName: "Acme Corp" }
    Mod->>BE: POST /api/v1/invitations/accept { token, username, password, confirmPassword }
    BE->>DB: Create User + UserProfile + Assign ROLE_MODERATOR + Mark ACCEPTED
    BE-->>Mod: 200 OK { loginRequired: true }
    Mod->>BE: POST /api/v1/auth/login [Header: X-Tenant: acme]
    BE-->>Mod: 200 OK (Tenant JWT: scope=TENANT, ROLE_MODERATOR)

    Note over User, BE: Phase 4: Public User Registration
    User->>BE: POST /api/v1/auth/register [Header: X-Tenant: acme] { username, email, password, confirmPassword }
    BE->>DB: Create User + UserProfile + ALWAYS Assign ROLE_USER
    BE-->>User: 201 Created
    User->>BE: POST /api/v1/auth/login [Header: X-Tenant: acme]
    BE-->>User: 200 OK (Tenant JWT: scope=TENANT, ROLE_USER)
```

---

## 4. Authentication Scopes & JWT Claims

### Platform Admin JWT
- **Scope**: `PLATFORM`
- **Tenant ID**: `null` (never bound to a tenant)
- **Roles**: `["ROLE_PLATFORM_ADMIN"]`
- **Access Rule**: Allowed on `/api/v1/platform/**`. Denied on all `/api/v1/admin/**`, `/api/v1/moderation/**`, and tenant domain endpoints.

### Tenant-Scoped JWT (Tenant Admin, Moderator, User)
- **Scope**: `TENANT`
- **Tenant ID**: `1001` (numeric ID)
- **Tenant Slug**: `acme`
- **Roles**: `["ROLE_TENANT_ADMIN"]` or `["ROLE_MODERATOR"]` or `["ROLE_USER"]`
- **Access Rule**: Allowed on tenant resources matching `X-Tenant` or resolved tenant context. Denied on `/api/v1/platform/**`.

---

## 5. Security Invariants & Role Hierarchy

| Role | Provisioning Method | Allowed Scope | Key Permissions | Forbidden Areas |
|---|---|---|---|---|
| `PLATFORM_ADMIN` | Startup bootstrap | `PLATFORM` | Manage tenants, invite Tenant Admins, platform health | Tenant operational forums, tickets, staff routes |
| `TENANT_ADMIN` | Platform Admin invitation acceptance | `TENANT` | Manage tenant settings, invite moderators, manage staff roles, access admin dashboard | Platform admin endpoints (`/api/v1/platform/**`) |
| `MODERATOR` | Tenant Admin invitation acceptance | `TENANT` | Moderate forums, manage tickets, view reports | Platform admin endpoints, tenant administration (`/api/v1/admin/staff/**`) |
| `USER` | Public registration | `TENANT` | Create threads, post replies, create support tickets | Any admin or moderation endpoint |

### Anti-Escalation Guarantee
Public registration (`POST /api/v1/auth/register`) strictly assigns `ROLE_USER`. No username heuristics (e.g. `admin`, `moderator`, `mod_user`) can escalate privileges.

---

## 6. Frontend Integration Checklist & Common Pitfalls

### Required Request Headers

#### 1. Public Tenant Routes (Registration, Login, Password Reset):
```http
Content-Type: application/json
X-Tenant: <tenant-slug>
```

#### 2. Authenticated Tenant Routes:
```http
Content-Type: application/json
Authorization: Bearer <accessToken>
X-Tenant: <tenant-slug>
```

#### 3. Platform Admin Routes:
```http
Content-Type: application/json
Authorization: Bearer <platformAccessToken>
```
*(No `X-Tenant` header should be passed for platform operations)*

### Common Frontend Mistakes to Avoid
1. ❌ **Do not expect auto-login after invitation acceptance**: `acceptInvitation` returns `{ loginRequired: true, nextAction: "PROCEED_TO_LOGIN", tenantSlug: "..." }`. The frontend must redirect to the login form and perform standard `POST /api/v1/auth/login`.
2. ❌ **Do not send `X-Tenant` to platform endpoints**: `/api/v1/platform/**` endpoints operate outside tenant context.
3. ❌ **Always include `X-Tenant` on tenant auth endpoints**: Both `POST /api/v1/auth/login` and `POST /api/v1/auth/register` require the `X-Tenant: <slug>` header.
4. ❌ **Do not use username patterns expecting staff privileges**: Role assignment is cryptographically secured via invitation tokens.
