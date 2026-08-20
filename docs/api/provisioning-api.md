# ForumX — Provisioning & Role Management API Reference

This document provides exhaustive documentation for all provisioning, role management, invitation lifecycle, and authentication endpoints in the ForumX backend.

---

## Endpoint Summary

| Operation | Method | Path | Auth / Role |
|---|---|---|---|
| Platform Admin Login | `POST` | `/api/v1/platform/auth/login` | Public (Platform Scope) |
| Platform Admin Identity | `GET` | `/api/v1/platform/me` | `ROLE_PLATFORM_ADMIN` |
| Create Tenant | `POST` | `/api/v1/platform/tenants` | `ROLE_PLATFORM_ADMIN` |
| Deactivate Tenant | `DELETE` | `/api/v1/platform/tenants/{tenantId}` | `ROLE_PLATFORM_ADMIN` |
| Invite Tenant Admin | `POST` | `/api/v1/platform/tenants/{tenantId}/admin-invitations` | `ROLE_PLATFORM_ADMIN` |
| Validate Tenant Admin Invitation | `GET` | `/api/v1/auth/tenant-admin-invitations/validate` | Public |
| Accept Tenant Admin Invitation | `POST` | `/api/v1/auth/tenant-admin-invitations/accept` | Public |
| Invite Moderator | `POST` | `/api/v1/admin/staff/invitations` | `ROLE_TENANT_ADMIN` |
| Validate Moderator Invitation | `GET` | `/api/v1/invitations/validate` | Public |
| Accept Moderator Invitation | `POST` | `/api/v1/invitations/accept` | Public |
| Public User Registration | `POST` | `/api/v1/auth/register` | Public (`X-Tenant` required) |
| Tenant User Login | `POST` | `/api/v1/auth/login` | Public (`X-Tenant` required) |
| Current User Info | `GET` | `/api/v1/auth/me` | Authenticated |

---

## 1. Platform Admin Login

- **Purpose**: Authenticates a platform administrator to perform platform-level actions.
- **Method**: `POST`
- **URL**: `/api/v1/platform/auth/login`
- **Authentication**: None (Public)
- **Required Role**: N/A
- **Headers**:
  - `Content-Type: application/json`
- **Request DTO (`PlatformLoginRequest`)**:
  ```json
  {
    "usernameOrEmail": "platform_admin",
    "password": "AdminPassword123!"
  }
  ```
- **Validation Rules**:
  - `usernameOrEmail`: Required, non-blank
  - `password`: Required, non-blank
- **Response DTO (`ApiResponse<PlatformLoginResponse>`)**:
  ```json
  {
    "success": true,
    "message": "Platform login successful",
    "data": {
      "accessToken": "eyJhbGciOi...",
      "tokenType": "Bearer",
      "userId": 1,
      "username": "platform_admin",
      "email": "admin@forumx.local",
      "roles": ["PLATFORM_ADMIN"],
      "scope": "PLATFORM",
      "expiresAt": "2026-08-18T12:00:00Z"
    }
  }
  ```
- **Business Rules**: Only users with `tenant == null` and active `ROLE_PLATFORM_ADMIN` can authenticate here.
- **Frontend Behavior**: Store `accessToken` and redirect to Platform Admin Dashboard.

---

## 2. Create Tenant

- **Purpose**: Provisions a new tenant workspace.
- **Method**: `POST`
- **URL**: `/api/v1/platform/tenants`
- **Authentication**: Bearer Token
- **Required Role**: `ROLE_PLATFORM_ADMIN`
- **Headers**:
  - `Authorization: Bearer <platformAccessToken>`
  - `Content-Type: application/json`
- **Request DTO (`CreateTenantRequest`)**:
  ```json
  {
    "name": "Acme Corporation",
    "slug": "acme",
    "subscriptionPlan": "FREE",
    "storageQuotaMB": 1024,
    "maxUsers": 100,
    "timezone": "UTC",
    "locale": "en_US"
  }
  ```
- **Validation Rules**:
  - `name`: 2–100 chars, required
  - `slug`: 2–50 chars, alphanumeric + hyphens, unique
- **Response DTO (`ApiResponse<TenantResponse>`)**:
  ```json
  {
    "success": true,
    "message": "Tenant created successfully",
    "data": {
      "id": 1001,
      "name": "Acme Corporation",
      "slug": "acme",
      "status": "ACTIVE",
      "subscriptionPlan": "FREE",
      "createdAt": "2026-08-18T10:00:00Z"
    }
  }
  ```

---

## 2.1 Deactivate Tenant

- **Purpose**: Safely deactivates an active workspace tenant without destroying historical data.
- **Method**: `DELETE`
- **URL**: `/api/v1/platform/tenants/{tenantId}`
- **Authentication**: Bearer Token
- **Required Role**: `ROLE_PLATFORM_ADMIN`
- **Headers**:
  - `Authorization: Bearer <platformAccessToken>`
- **Deactivation Semantics**:
  1. The target tenant status is set to `INACTIVE`.
  2. Soft-delete flags (`deleted = true`, `deletedAt = NOW()`) are set on the `Tenant` entity.
  3. All active refresh tokens for all users belonging to the tenant are immediately revoked via a single bulk SQL update (`revokeAllByTenantId`).
  4. All outstanding `PENDING` moderator and tenant administrator invitations are revoked (`status = REVOKED`).
  5. The operation is strictly transactional: any failure triggers a complete rollback.
  6. Subsequent authentication attempts by users belonging to this tenant are rejected with HTTP 401 (`Tenant is inactive or deleted`).
  7. Subsequent API calls by tenant tokens receive HTTP 401 / 403.
  8. Referential integrity for questions, answers, and comments is preserved for auditing purposes.
  9. Other tenants and platform administrators remain completely unaffected.
- **Responses**:
  - `204 No Content`: Tenant successfully deactivated (no response body).
  - `401 Unauthorized`: Missing or invalid JWT.
  - `403 Forbidden`: Authenticated user does not possess `ROLE_PLATFORM_ADMIN`.
  - `404 Not Found`: Tenant ID does not exist or has already been deactivated/deleted.

---

## 3. Invite Tenant Admin

- **Purpose**: Creates an invitation for a Tenant Administrator for a specific tenant.
- **Method**: `POST`
- **URL**: `/api/v1/platform/tenants/{tenantId}/admin-invitations`
- **Authentication**: Bearer Token
- **Required Role**: `ROLE_PLATFORM_ADMIN`
- **Headers**:
  - `Authorization: Bearer <platformAccessToken>`
  - `Content-Type: application/json`
- **Request DTO (`CreateTenantAdminInvitationRequest`)**:
  ```json
  {
    "email": "admin@acme.com"
  }
  ```
- **Business Rules**: Dispatches an email notification containing the secure invitation link.
- **Response DTO (`ApiResponse<TenantAdminInvitationResponse>`)**:
  ```json
  {
    "success": true,
    "message": "Tenant admin invitation created successfully",
    "data": {
      "id": 501,
      "tenantId": 1001,
      "tenantName": "Acme Corporation",
      "email": "admin@acme.com",
      "role": "TENANT_ADMIN",
      "status": "PENDING",
      "expiresAt": "2026-08-25T10:00:00Z"
    }
  }
  ```

---

## 4. Validate Tenant Admin Invitation

- **Purpose**: Checks the validity of a raw invitation token.
- **Method**: `GET`
- **URL**: `/api/v1/auth/tenant-admin-invitations/validate?token={rawToken}`
- **Authentication**: None (Public)
- **Response DTO (`ApiResponse<ValidateTenantAdminInvitationResponse>`)**:
  ```json
  {
    "success": true,
    "message": "Invitation validated successfully",
    "data": {
      "valid": true,
      "email": "admin@acme.com",
      "tenantName": "Acme Corporation",
      "tenantSlug": "acme",
      "expiresAt": "2026-08-25T10:00:00Z"
    }
  }
  ```

---

## 5. Accept Tenant Admin Invitation

- **Purpose**: Consumes the invitation token, creates the user account and user profile, assigns `ROLE_TENANT_ADMIN`, and binds the user to the tenant.
- **Method**: `POST`
- **URL**: `/api/v1/auth/tenant-admin-invitations/accept`
- **Authentication**: None (Public)
- **Headers**:
  - `Content-Type: application/json`
- **Request DTO (`AcceptTenantAdminInvitationRequest`)**:
  ```json
  {
    "token": "raw-invitation-token-here",
    "username": "acme_admin",
    "password": "SecurePassword123!",
    "confirmPassword": "SecurePassword123!",
    "displayName": "Acme Administrator"
  }
  ```
- **Validation Rules**:
  - `token`: Required
  - `username`: 3–50 chars, alphanumeric + dots/hyphens/underscores
  - `password`: 8–128 chars
  - `confirmPassword`: Required, must match `password`
- **Response DTO (`ApiResponse<AcceptTenantAdminInvitationResponse>`)**:
  ```json
  {
    "success": true,
    "message": "Invitation accepted successfully. Please log in with your credentials.",
    "data": {
      "message": "Invitation accepted successfully. Please log in with your credentials.",
      "loginRequired": true,
      "username": "acme_admin",
      "email": "admin@acme.com",
      "tenantSlug": "acme",
      "nextAction": "PROCEED_TO_LOGIN"
    }
  }
  ```
- **Frontend Behavior**: Displays success message and immediately routes user to login form (`POST /api/v1/auth/login`) with `X-Tenant: acme`.

---

## 6. Invite Moderator

- **Purpose**: Tenant Admin invites a new moderator to help manage forum discussions.
- **Method**: `POST`
- **URL**: `/api/v1/admin/staff/invitations`
- **Authentication**: Bearer Token
- **Required Role**: `ROLE_TENANT_ADMIN`
- **Headers**:
  - `Authorization: Bearer <tenantAdminAccessToken>`
  - `X-Tenant: acme`
  - `Content-Type: application/json`
- **Request DTO (`CreateInvitationRequest`)**:
  ```json
  {
    "email": "mod@acme.com"
  }
  ```
- **Response DTO (`ApiResponse<InvitationResponse>`)**: Status `201 Created`
  ```json
  {
    "success": true,
    "message": "Moderator invitation sent successfully",
    "data": {
      "id": 601,
      "email": "mod@acme.com",
      "role": "MODERATOR",
      "status": "PENDING",
      "expiresAt": "2026-08-25T10:00:00Z"
    }
  }
  ```

---

## 7. Accept Moderator Invitation

- **Purpose**: Creates moderator user, profile, assigns `ROLE_MODERATOR`, marks invitation accepted.
- **Method**: `POST`
- **URL**: `/api/v1/invitations/accept`
- **Authentication**: None (Public)
- **Headers**:
  - `Content-Type: application/json`
- **Request DTO (`AcceptInvitationRequest`)**:
  ```json
  {
    "token": "raw-mod-token-here",
    "username": "acme_mod",
    "password": "SecurePassword123!",
    "confirmPassword": "SecurePassword123!"
  }
  ```
- **Response DTO (`ApiResponse<AcceptInvitationResponse>`)**:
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

---

## 8. Public User Registration

- **Purpose**: Self-service user account creation within a tenant.
- **Method**: `POST`
- **URL**: `/api/v1/auth/register`
- **Authentication**: None (Public)
- **Headers**:
  - `X-Tenant: acme`
  - `Content-Type: application/json`
- **Request DTO (`RegisterRequest`)**:
  ```json
  {
    "tenantSlug": "acme",
    "username": "john_doe",
    "email": "john@example.com",
    "password": "UserPass123!",
    "confirmPassword": "UserPass123!"
  }
  ```
- **Role Assignment**: **Strictly assigns `ROLE_USER` only.**
- **Response DTO (`ApiResponse<RegisterResponse>`)**: Status `201 Created`
  ```json
  {
    "success": true,
    "message": "User registered successfully",
    "data": {
      "userId": 2001,
      "username": "john_doe",
      "email": "john@example.com",
      "tenantSlug": "acme",
      "emailVerificationRequired": true
    }
  }
  ```

---

## 9. Tenant User Login

- **Purpose**: Authenticates regular users, moderators, and tenant admins into their tenant workspace.
- **Method**: `POST`
- **URL**: `/api/v1/auth/login`
- **Authentication**: None (Public)
- **Headers**:
  - `X-Tenant: acme`
  - `Content-Type: application/json`
- **Request DTO (`LoginRequest`)**:
  ```json
  {
    "tenantSlug": "acme",
    "usernameOrEmail": "acme_admin",
    "password": "SecurePassword123!"
  }
  ```
- **Response DTO (`ApiResponse<LoginResponse>`)**:
  ```json
  {
    "success": true,
    "message": "Login successful",
    "data": {
      "accessToken": "eyJhbGciOi...",
      "refreshToken": "7c4b0c61-0f72-4632-...",
      "tokenType": "Bearer",
      "expiresAt": "2026-08-18T12:00:00Z",
      "userId": 1050,
      "username": "acme_admin",
      "email": "admin@acme.com",
      "tenantId": 1001,
      "tenantSlug": "acme",
      "roles": ["TENANT_ADMIN"],
      "permissions": []
    }
  }
  ```
