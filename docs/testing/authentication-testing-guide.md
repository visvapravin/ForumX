# ForumX Authentication Integration Testing Guide

This guide provides a comprehensive framework to verify the authentication module of ForumX using manual database queries, configuration auditing, and step-by-step workflow tracking.

---

## 1. Configuration Verification

Before testing, verify that `backend/src/main/resources/application.yml` (or your local environment setup) correctly declares the following properties:

### Database & JPA Properties
- `spring.datasource.url`: The JDBC connection URL to PostgreSQL or Neon database.
- `spring.datasource.username` / `spring.datasource.password`: DB credentials.
- `spring.datasource.driver-class-name`: Should specify `org.postgresql.Driver`.
- `spring.jpa.hibernate.ddl-auto`: Controls schema updates. In local testing, `update` or `validate` is standard.
- `spring.jpa.properties.hibernate.dialect`: Should target `org.hibernate.dialect.PostgreSQLDialect`.
- `spring.jpa.show-sql`: Set to `true` to log executed queries to the terminal.

### JWT Infrastructure Properties
- `app.security.jwt.secret`: A base64-encoded signing key (HMAC-SHA256 compliant, 32 bytes/256 bits minimum).
- `app.security.jwt.issuer`: String token issuer (e.g. `forumx-auth-service`).
- `app.security.jwt.access-token-expiration`: Duration of access token validity (e.g. `PT15M` or `900000` milliseconds).
- `app.security.jwt.refresh-token-expiration`: Duration of refresh token validity (e.g. `PT168H` or `604800000` milliseconds).

### Logging & Security Policies
- `logging.level.com.forumx`: Set to `DEBUG` to see active user status resolutions and filter matches.
- `logging.level.org.springframework.security`: Set to `DEBUG` for Spring Security filter logs.

---

## 2. Authentication Flow Architecture

### Registration Flow
```
Register Request (Payload)
     ↓
Validate Tenant (Lookup slug in 'tenants' table; must be ACTIVE status)
     ↓
Validate Username (Uniqueness check in 'users' table)
     ↓
Validate Email (Uniqueness check in 'users' table)
     ↓
Hash Password (Uses PasswordEncoder strength = 12 BCrypt)
     ↓
Persist User (Saves User and Flushes to database to generate ID)
     ↓
Persist UserProfile (Saves Display name, company, locale, etc. with FK to User)
     ↓
Assign ROLE_USER (Insures UserRole association is persisted)
     ↓
Return RegisterResponse (Success confirmation DTO)
```

### Login Flow
```
Authenticate (Pass credentials to AuthenticationManager)
     ↓
Load User (Resolves user details via CustomUserDetailsService)
     ↓
Generate JWT (Constructs Access Token containing user, tenant, roles, and permissions)
     ↓
Generate Refresh Token (UUID.randomUUID().toString())
     ↓
Persist Refresh Token (Saves token value, client IP, device, and expiration to PostgreSQL)
     ↓
Return LoginResponse (Access token, Refresh token, and User metadata)
```

### Refresh Token Flow
```
Validate Token (Look up UUID refresh token in database; must exist)
     ↓
Verify Token Status (Must NOT be revoked and expires_at must be in the future)
     ↓
Verify User & Tenant Status (Assert user enabled, not locked, tenant active)
     ↓
Generate new Access Token (Issues new JWT Access Token)
     ↓
Return RefreshTokenResponse (New access token and current refresh token)
```

### Logout Flow
```
Find Refresh Token (Look up UUID refresh token in database)
     ↓
Verify Revocation (If already revoked, return success immediately)
     ↓
Revoke Token (Set revoked = true and revoked_at = CURRENT_TIMESTAMP)
     ↓
Persist Changes (Saves changes to PostgreSQL to invalidate future refreshes)
```

---

## 3. Recommended Testing Order

Follow this sequence to thoroughly test your authentication APIs:

1. **Start Application**: Ensure Spring Boot boot-up is healthy on port `8080`.
2. **Execute Seed Data**: Execute the `AuthenticationSeedData.sql` script.
3. **Verify Database**: Run initial queries to confirm default tenant and roles exist.
4. **Register User**: Trigger `POST /api/v1/auth/register` with valid parameters.
5. **Verify Database**: Check the `users`, `user_profiles`, and `user_roles` tables.
6. **Login**: Trigger `POST /api/v1/auth/login` to obtain access/refresh tokens.
7. **Verify JWT**: Extract claims via `https://jwt.io` to ensure roles and permissions match.
8. **Verify Refresh Token Table**: Verify a new row is created in `refresh_tokens`.
9. **Refresh Token**: Trigger `POST /api/v1/auth/refresh` to get a new access token.
10. **Logout**: Trigger `POST /api/v1/auth/logout` to revoke the session.
11. Negative Test Cases: Test invalid credentials, duplicate user registration, and disabled tenants.
12. Security Validation: Assert that access to protected resources fails with 401/403.

---

## 4. JWT Claims Verification

To verify the contents of generated JWT access tokens, copy the `accessToken` value from a successful login response and decode it using [jwt.io](https://jwt.io).

Verify the following claim properties:
- **`sub`**: The authenticated username (e.g. `johndoe`).
- **`user_id`**: The database identifier of the user (e.g. `1`).
- **`tenant_id`**: The database identifier of the tenant (e.g. `1`).
- **`roles`**: Array of roles assigned to the user (e.g. `["USER"]`).
- **`permissions`**: Array of permissions matching the assigned roles.
- **`iss`**: The token issuer (configured value matching `app.security.jwt.issuer`).
- **`iat`**: Token issued-at timestamp (epoch seconds).
- **`exp`**: Token expiration timestamp (epoch seconds, should be exactly 15 minutes after `iat`).

---

## 5. Expected Status Codes Summary

The following table summarizes the HTTP status codes returned by the authentication REST endpoints under various success and error scenarios:

| Endpoint | Success | Validation Fail (400) | Unauthorized (401) | Conflict / Duplicate (409) | Not Found (404) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`POST /register`** | `201 Created` | Mismatched passwords / invalid fields | - | Username / Email already exists | Tenant slug not found |
| **`POST /login`** | `200 OK` | Empty fields / missing body | Incorrect credentials / inactive user | - | Tenant slug not found |
| **`POST /refresh`** | `200 OK` | Missing token string | Expired or revoked refresh token | - | - |
| **`POST /logout`** | `200 OK` | Missing token string | Unauthenticated request / invalid token | - | Refresh token not found |

