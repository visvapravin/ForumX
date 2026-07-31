# ForumX — Master Frontend Handoff & Integration Architecture

> **Authoritative Backend Contract & Specification Document**  
> **Backend Version**: 0.0.1-SNAPSHOT (Java 21 / Spring Boot 3.x)  
> **Audit Status**: Fully Audited & HARDENED (252/252 Tests Passing)  

---

## 1. Executive Summary & Architecture Overview

ForumX is a multi-tenant enterprise discussion, moderation, and customer support platform. It operates under a strict identity and scope isolation model separating **PLATFORM** administration from individual **TENANT** operations.

```
+-----------------------------------------------------------------------------------+
|                                  PLATFORM SCOPE                                  |
|  Identity: PLATFORM_ADMIN                                                         |
|  Tenant Association: NONE (tenant == null)                                         |
|  Token Scope: PLATFORM                                                            |
|  Capabilities: Tenant Creation, Tenant Admin Invitations, Platform Identity        |
+-----------------------------------------------------------------------------------+
                                         |
                                  creates Tenant A
                                         |
+-----------------------------------------------------------------------------------+
|                                   TENANT SCOPE                                    |
|  Tenant Association: Tenant A (tenant_id != null)                                 |
|  Token Scope: TENANT                                                              |
|  Roles: TENANT_ADMIN | MODERATOR | USER                                           |
|  Capabilities: Community Q&A, Moderation Queue, Support Tickets, Live Chat         |
+-----------------------------------------------------------------------------------+
```

---

## 2. Account Hierarchy & Provisioning Lifecycles

### A. Deployment Bootstrap (PLATFORM_ADMIN)
- **Bootstrap Component**: `PlatformAdminBootstrapper`
- **Behavior**: On startup, checks if an account with scope `PLATFORM` exists. If absent, seeds initial `PLATFORM_ADMIN` using configuration properties:
  - `forumx.platform.bootstrap.enabled=true`
  - `forumx.platform.bootstrap.username=platformadmin`
  - `forumx.platform.bootstrap.email=admin@forumx.platform`
  - `forumx.platform.bootstrap.password=<STRONG_PASSWORD>`
- **Security Invariant**: `PLATFORM_ADMIN` accounts **MUST NOT** have a `tenant_id` (`tenant == null`).

### B. Tenant Provisioning
- **Action**: `PLATFORM_ADMIN` issues `POST /api/v1/platform/tenants` to create a new tenant (`name`, `slug`, `contactEmail`).
- **Result**: Tenant record created with `ACTIVE` status.

### C. Tenant Admin Invitation & Acceptance
- **Invitation**: `PLATFORM_ADMIN` issues `POST /api/v1/platform/tenants/{tenantId}/admin-invitations` (`email`).
- **Token**: Returns a secure single-use invitation token.
- **Acceptance**: Public user/admin submits `POST /api/v1/auth/tenant-admin-invitations/accept` (`token`, `username`, `password`).
- **Account Created**: Account created with `ROLE_TENANT_ADMIN`, `scope = TENANT`, bound to target `tenantId`.

### D. Moderator Invitation & Provisioning
- **Invitation**: `TENANT_ADMIN` issues `POST /api/v1/auth/staff/invitations` (`email`, `role="MODERATOR"`).
- **Acceptance**: Invitee submits `POST /api/v1/auth/staff/invitations/accept` (`token`, `username`, `password`).
- **Account Created**: Account created with `ROLE_MODERATOR`, `scope = TENANT`, bound to tenant.

### E. User Registration
- **Public Registration**: User submits `POST /api/v1/auth/register` with header `X-Tenant: <tenantSlug>` (`username`, `email`, `password`).
- **Account Created**: Account created with `ROLE_USER`, `scope = TENANT`, bound to resolved tenant.

---

## 3. Login & Authentication Matrix

| Role | Endpoint | Required Headers | Scope Claim | Default Landing Area |
| :--- | :--- | :--- | :--- | :--- |
| **PLATFORM_ADMIN** | `POST /api/v1/platform/auth/login` | *None* | `PLATFORM` | `/platform/tenants` |
| **TENANT_ADMIN** | `POST /api/v1/auth/login` | `X-Tenant: <slug>` | `TENANT` | `/admin/dashboard` |
| **MODERATOR** | `POST /api/v1/auth/login` | `X-Tenant: <slug>` | `TENANT` | `/moderator/queue` |
| **USER** | `POST /api/v1/auth/login` | `X-Tenant: <slug>` | `TENANT` | `/app/questions` |

---

## 4. API Client Header Rules

### Tenant Client Requests (USER / MODERATOR / TENANT_ADMIN)
```http
Authorization: Bearer <TENANT_ACCESS_TOKEN>
X-Tenant: <tenantSlug>
Content-Type: application/json
```

### Platform Client Requests (PLATFORM_ADMIN)
```http
Authorization: Bearer <PLATFORM_ACCESS_TOKEN>
Content-Type: application/json
```
*(CRITICAL: Do NOT send `X-Tenant` header with Platform requests)*

---

## 5. Documentation Index

For detailed subsystem contracts, refer to the following specification documents in `docs/frontend-integration/`:

1. [`01-system-overview.md`](file:///c:/Users/rajas/OneDrive/Desktop/ForumX/docs/frontend-integration/01-system-overview.md) — Platform Architecture & Scopes
2. [`02-account-provisioning.md`](file:///c:/Users/rajas/OneDrive/Desktop/ForumX/docs/frontend-integration/02-account-provisioning.md) — Step-by-Step Provisioning Flows
3. [`03-authentication.md`](file:///c:/Users/rajas/OneDrive/Desktop/ForumX/docs/frontend-integration/03-authentication.md) — JWT, Sessions & Tokens
4. [`04-role-permission-matrix.md`](file:///c:/Users/rajas/OneDrive/Desktop/ForumX/docs/frontend-integration/04-role-permission-matrix.md) — Role Access Control Matrix
5. [`05-api-reference.md`](file:///c:/Users/rajas/OneDrive/Desktop/ForumX/docs/frontend-integration/05-api-reference.md) — Complete REST Endpoint Table
6. [`06-dto-catalog.md`](file:///c:/Users/rajas/OneDrive/Desktop/ForumX/docs/frontend-integration/06-dto-catalog.md) — TypeScript DTO Interfaces
7. [`07-user-dashboard.md`](file:///c:/Users/rajas/OneDrive/Desktop/ForumX/docs/frontend-integration/07-user-dashboard.md) — User Feed & Community UI Specs
8. [`08-moderator-dashboard.md`](file:///c:/Users/rajas/OneDrive/Desktop/ForumX/docs/frontend-integration/08-moderator-dashboard.md) — Moderation Queue UI Specs
9. [`09-tenant-admin-dashboard.md`](file:///c:/Users/rajas/OneDrive/Desktop/ForumX/docs/frontend-integration/09-tenant-admin-dashboard.md) — Staff & Support Management UI Specs
10. [`10-platform-admin-dashboard.md`](file:///c:/Users/rajas/OneDrive/Desktop/ForumX/docs/frontend-integration/10-platform-admin-dashboard.md) — Platform Tenant Management Specs
11. [`11-forum-domain.md`](file:///c:/Users/rajas/OneDrive/Desktop/ForumX/docs/frontend-integration/11-forum-domain.md) — Questions, Answers, Views & Search
12. [`12-moderation.md`](file:///c:/Users/rajas/OneDrive/Desktop/ForumX/docs/frontend-integration/12-moderation.md) — Content Reporting & Action Execution
13. [`13-notifications.md`](file:///c:/Users/rajas/OneDrive/Desktop/ForumX/docs/frontend-integration/13-notifications.md) — Notifications & Reference Types
14. [`14-support-tickets.md`](file:///c:/Users/rajas/OneDrive/Desktop/ForumX/docs/frontend-integration/14-support-tickets.md) — Private Support Ticket Lifecycle
15. [`15-realtime-chat.md`](file:///c:/Users/rajas/OneDrive/Desktop/ForumX/docs/frontend-integration/15-realtime-chat.md) — Live Support Chat & Cursor Pagination
16. [`16-websocket-stomp.md`](file:///c:/Users/rajas/OneDrive/Desktop/ForumX/docs/frontend-integration/16-websocket-stomp.md) — STOMP Destinations & Realtime Events
17. [`17-error-handling.md`](file:///c:/Users/rajas/OneDrive/Desktop/ForumX/docs/frontend-integration/17-error-handling.md) — Error Format & Status Codes
18. [`18-pagination.md`](file:///c:/Users/rajas/OneDrive/Desktop/ForumX/docs/frontend-integration/18-pagination.md) — Spring Page & Cursor Pagination
19. [`19-security-rules.md`](file:///c:/Users/rajas/OneDrive/Desktop/ForumX/docs/frontend-integration/19-security-rules.md) — Mandatory Security Practices
20. [`20-account-creation-walkthrough.md`](file:///c:/Users/rajas/OneDrive/Desktop/ForumX/docs/frontend-integration/20-account-creation-walkthrough.md) — Complete Deployment Walkthrough
21. [`21-postman-testing-guide.md`](file:///c:/Users/rajas/OneDrive/Desktop/ForumX/docs/frontend-integration/21-postman-testing-guide.md) — Manual API Test Sequence
22. [`22-unsupported-capabilities.md`](file:///c:/Users/rajas/OneDrive/Desktop/ForumX/docs/frontend-integration/22-unsupported-capabilities.md) — DO NOT BUILD / Unsupported Features
