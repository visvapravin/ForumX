# ForumX Authentication Verification Checklist

Use this checklist during integration testing to verify happy path and edge-case execution results.

## Environment & Prerequisites
- [ ] **Application Startup**: Verify Spring Boot application boots on port 8080.
- [ ] **Tenant Exists**: Confirm `default` tenant row exists in the `tenants` table.
- [ ] **Roles Exist**: Confirm `USER` and `ADMIN` rows exist in the `roles` table.

## Registration Flow Mappings
- [ ] **Registration Success**: Submit new valid payload. Returns `201 Created` with a success message and DTO properties.
- [ ] **Duplicate Username**: Submit a payload using a username that is already registered. Returns `409 Conflict` containing a clear error message.
- [ ] **Duplicate Email**: Submit a payload using an email that is already registered. Returns `409 Conflict` containing a clear error message.
- [ ] **Invalid Tenant**: Submit registration with a non-existent `tenantSlug`. Returns `404 Not Found`.
- [ ] **Password Mismatch**: Submit registration with mismatched `password` and `confirmPassword` fields. Returns `400 Bad Request`.

## Login Flow Mappings
- [ ] **Login Success**: Submit valid credentials and active tenant. Returns `200 OK` containing JWT, UUID refresh token, and user roles/permissions.
- [ ] **Wrong Password**: Submit incorrect password for an existing user. Returns `401 Unauthorized`.
- [ ] **Disabled User**: Set `enabled = false` for the user in the database, then log in. Returns `401 Unauthorized` (User account is disabled).
- [ ] **Inactive Tenant**: Set `status = 'INACTIVE'` for the tenant in the database, then log in. Returns `401 Unauthorized` (Tenant is inactive).

## Token Refresh & Logout Mappings
- [ ] **Refresh Success**: Submit valid UUID refresh token. Returns `200 OK` containing a new access token and token details.
- [ ] **Refresh Expired**: Set `expires_at` in the database to a past instant, then refresh. Returns `401 Unauthorized`.
- [ ] **Logout Success**: Submit active refresh token. Returns `200 OK` and invalidates the session.
- [ ] **Revoked Refresh Token**: Attempt to refresh using a token that has been revoked or logged out. Returns `401 Unauthorized`.

## REST API & Security Pipeline Validation
- [ ] **Unauthorized Access**: Attempt to query a protected resource (e.g. `/refresh` or `/logout`) without a Bearer Authorization header. Returns `401 Unauthorized`.
- [ ] **Forbidden Access**: Attempt to perform an action without the necessary role permissions. Returns `403 Forbidden`.

## Global Exception Handling Mappings
- [ ] **Validation Errors**: Submit blank username or invalid email structure. Returns `400 Bad Request` with field-level errors map.
- [ ] **Malformed JSON**: Submit invalid syntax JSON body. Returns `400 Bad Request` with message `Malformed request body.`.
- [ ] **Missing Header**: Submit request missing a required header. Returns `400 Bad Request`.
- [ ] **Unsupported HTTP Method**: Trigger `GET` request on `/register`. Returns `405 Method Not Allowed`.
- [ ] **Unsupported Media Type**: Trigger POST with `Content-Type: application/xml`. Returns `415 Unsupported Media Type`.
- [ ] **JWT Validation**: Manipulate a single character of the Bearer access token and make a request. Returns `401 Unauthorized` with message `Invalid or expired authentication token.`.

## Database Validation Check
- [ ] **Database Verification**: Check that `users`, `user_profiles`, `user_roles`, and `refresh_tokens` are populated correctly upon API triggers.
