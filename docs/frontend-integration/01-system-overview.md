# 01 — System Overview & Architecture

## System Architecture

ForumX is designed as a multi-tenant platform with complete data and authentication separation between tenants.

### Identity Scopes

1. **PLATFORM Scope**:
   - Scope Value: `PLATFORM`
   - User Account: `PLATFORM_ADMIN`
   - Tenant Association: `null`
   - Operations: Creating tenants, inviting tenant administrators, viewing platform tenant directory.
   - Restrictive Rule: Cannot access tenant endpoints (`/api/v1/questions`, `/api/v1/support/tickets`, etc.).

2. **TENANT Scope**:
   - Scope Value: `TENANT`
   - User Roles: `TENANT_ADMIN`, `MODERATOR`, `USER`
   - Tenant Association: Bound to specific `tenantId`
   - Operations: Forum interactions, moderation, support tickets, realtime chat.
   - Restrictive Rule: Cannot access platform administration endpoints (`/api/v1/platform/**`).

---

## Multitenancy Mechanism

Tenant context is resolved on every HTTP REST request via the `HttpTenantResolver`:
1. Request Header: `X-Tenant: <tenantSlug>`
2. The resolver maps `<tenantSlug>` to a database `Tenant` entity ID.
3. The authenticated JWT token contains a `tenantId` claim.
4. Security Filter verifies `JWT.tenantId == Header.tenantId`. If there is a mismatch, the request is rejected with `403 Forbidden`.
