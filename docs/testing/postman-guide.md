# ForumX Postman API Testing Guide

This guide describes the required headers, request payloads, and expected JSON responses for each Authentication REST endpoint.

---

## 1. Register API

- **Endpoint**: `POST /api/v1/auth/register`
- **Headers**:
  - `Content-Type`: `application/json`
  - `Accept`: `application/json`

### Request Body
```json
{
  "username": "johndoe",
  "email": "johndoe@example.com",
  "password": "SecurePassword123!",
  "confirmPassword": "SecurePassword123!",
  "tenantSlug": "default",
  "firstName": "John",
  "lastName": "Doe",
  "displayName": "John Doe",
  "phoneNumber": "+1234567890",
  "company": "ForumX Inc.",
  "department": "Engineering",
  "jobTitle": "Software Architect",
  "timezone": "UTC",
  "locale": "en_US"
}
```

### Expected Responses

#### Success (201 Created)
```json
{
  "success": true,
  "message": "Registration successful",
  "data": {
    "userId": 1,
    "username": "johndoe",
    "email": "johndoe@example.com",
    "tenantId": 1,
    "message": "User registered successfully"
  },
  "timestamp": "2026-07-11T01:00:00Z"
}
```

#### Duplicate Username/Email Conflict (409 Conflict)
```json
{
  "success": false,
  "message": "Username already exists",
  "data": {
    "success": false,
    "errorCode": "CONFLICT",
    "message": "Username already exists",
    "timestamp": "2026-07-11T01:00:00Z",
    "path": "/api/v1/auth/register"
  },
  "timestamp": "2026-07-11T01:00:00Z",
  "path": "/api/v1/auth/register"
}
```

---

## 2. Login API

- **Endpoint**: `POST /api/v1/auth/login`
- **Headers**:
  - `Content-Type`: `application/json`
  - `Accept`: `application/json`
  - `X-Device-Id` (Optional): Unique identifier for logging devices
  - `X-Device-Name` (Optional): Friendly device name

### Request Body
```json
{
  "usernameOrEmail": "johndoe",
  "password": "SecurePassword123!",
  "tenantSlug": "default"
}
```

### Expected Responses

#### Success (200 OK)
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "e3b6a9c1-4df2-482d-88b1-3e4b7c109f2a",
    "tokenType": "Bearer",
    "expiresAt": "2026-07-11T01:15:00Z",
    "userId": 1,
    "username": "johndoe",
    "displayName": "John Doe",
    "email": "johndoe@example.com",
    "tenantId": 1,
    "roles": ["USER"],
    "permissions": ["READ_POST", "WRITE_POST"]
  },
  "timestamp": "2026-07-11T01:00:00Z"
}
```

#### Bad Credentials (401 Unauthorized)
```json
{
  "success": false,
  "message": "Authentication failed",
  "data": {
    "success": false,
    "errorCode": "INVALID_CREDENTIALS",
    "message": "Invalid username/email or password.",
    "timestamp": "2026-07-11T01:00:00Z",
    "path": "/api/v1/auth/login"
  },
  "timestamp": "2026-07-11T01:00:00Z",
  "path": "/api/v1/auth/login"
}
```

---

## 3. Refresh Token API

- **Endpoint**: `POST /api/v1/auth/refresh`
- **Headers**:
  - `Content-Type`: `application/json`
  - `Accept`: `application/json`
  - `Authorization`: `Bearer {{accessToken}}`

### Request Body
```json
{
  "refreshToken": "e3b6a9c1-4df2-482d-88b1-3e4b7c109f2a"
}
```

### Expected Responses

#### Success (200 OK)
```json
{
  "success": true,
  "message": "Token refreshed successfully",
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "e3b6a9c1-4df2-482d-88b1-3e4b7c109f2a",
    "tokenType": "Bearer",
    "expiresAt": "2026-07-11T01:30:00Z"
  },
  "timestamp": "2026-07-11T01:15:00Z"
}
```

#### Expired or Revoked Refresh Token (401 Unauthorized)
```json
{
  "success": false,
  "message": "Unauthorized",
  "data": {
    "success": false,
    "errorCode": "UNAUTHORIZED",
    "message": "Invalid or expired authentication token.",
    "timestamp": "2026-07-11T01:15:00Z",
    "path": "/api/v1/auth/refresh"
  },
  "timestamp": "2026-07-11T01:15:00Z",
  "path": "/api/v1/auth/refresh"
}
```

---

## 4. Logout API

- **Endpoint**: `POST /api/v1/auth/logout`
- **Headers**:
  - `Content-Type`: `application/json`
  - `Accept`: `application/json`
  - `Authorization`: `Bearer {{accessToken}}`

### Request Body
```json
{
  "refreshToken": "e3b6a9c1-4df2-482d-88b1-3e4b7c109f2a"
}
```

### Expected Responses

#### Success (200 OK)
```json
{
  "success": true,
  "message": "Logout successful",
  "data": null,
  "timestamp": "2026-07-11T01:30:00Z"
}
```
