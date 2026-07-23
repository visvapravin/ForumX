# ForumX – API Specification & Reference Manual

> **Production REST API Reference, JWT Auth Specifications & Endpoint Dictionary**

---

## 1. API Architecture & Security Model

ForumX APIs follow RESTful design conventions, returning JSON payloads formatted with consistent envelope wrappers (`success`, `message`, `data`, `timestamp`).

```mermaid
sequenceDiagram
    autonumber
    actor Client as Client App (React / Postman)
    participant Gateway as Security Filter Chain
    participant JWT as JwtTokenProvider
    participant Controller as REST Controller
    participant Service as Business Service

    Client->>Gateway: HTTP Request (Header "Authorization: Bearer <token>")
    Gateway->>JWT: validateToken(token)
    
    alt Token Valid & Unexpired
        JWT-->>Gateway: Claims (userId, username, tenantId, roles)
        Gateway->>Gateway: Set SecurityContext & TenantContext
        Gateway->>Controller: Route to Controller Method
        Controller->>Service: Execute Request
        Service-->>Controller: DTO Result
        Controller-->>Client: 200 OK / 201 Created Enveloped JSON
    else Token Missing or Invalid
        JWT-->>Gateway: JwtException / ExpiredJwtException
        Gateway-->>Client: 401 Unauthorized Enveloped Error JSON
    end
```

---

## 2. API Endpoint Dictionary

```mermaid
graph TD
    API[ForumX REST API Engine]

    subgraph AuthGroup ["1. Authentication & User Management (/api/v1/auth)"]
        Login["POST /api/v1/auth/login"]
        Register["POST /api/v1/auth/register"]
        Refresh["POST /api/v1/auth/refresh"]
        Me["GET /api/v1/auth/me"]
    end

    subgraph ForumGroup ["2. Public Community Forum (/api/v1)"]
        Questions["GET /api/v1/questions"]
        CreateQ["POST /api/v1/questions"]
        Answers["POST /api/v1/questions/{id}/answers"]
        Votes["POST /api/v1/votes"]
    end

    subgraph SupportGroup ["3. Support Tickets & Chat (/api/v1)"]
        Tickets["GET /api/v1/tickets"]
        CreateTicket["POST /api/v1/tickets"]
        ChatMessages["GET/POST /api/v1/chat/{ticketId}/messages"]
    end

    subgraph PresenceGroup ["4. Real-Time Online Presence (/api/presence)"]
        OnlineUsers["GET /api/presence/online"]
        UserPresence["GET /api/presence/{userId}"]
        OnlineCount["GET /api/presence/count"]
    end

    API --> AuthGroup
    API --> ForumGroup
    API --> SupportGroup
    API --> PresenceGroup
```

---

## 3. Detailed Request / Response Schemas

### 🔑 Authentication

#### `POST /api/v1/auth/login`
- **Request Body**:
  ```json
  {
    "tenantSlug": "default",
    "usernameOrEmail": "backendforumx@gmail.com",
    "password": "Password123!",
    "rememberMe": true
  }
  ```
- **Response (`200 OK`)**:
  ```json
  {
    "success": true,
    "message": "Login successful",
    "data": {
      "accessToken": "eyJhbGciOiJIUzI1NiJ9...",
      "refreshToken": "2ce23bd3-85ee-41e4-8964-3125c40fe27d",
      "tokenType": "Bearer",
      "expiresAt": "2026-07-23T08:00:00Z",
      "userId": 1672,
      "username": "testuser123",
      "email": "backendforumx@gmail.com",
      "tenantId": 1,
      "roles": ["USER"]
    },
    "timestamp": "2026-07-23T00:00:00Z"
  }
  ```

---

### 💬 Support Chat

#### `POST /api/v1/chat/{ticketId}/messages`
- **Headers**: `Authorization: Bearer <accessToken>`
- **Request Body**:
  ```json
  {
    "content": "Hello support, I need assistance."
  }
  ```
- **Response (`201 Created`)**:
  ```json
  {
    "id": 37,
    "sessionId": 25,
    "senderId": 1672,
    "senderUsername": "testuser123",
    "messageType": "TEXT",
    "content": "Hello support, I need assistance.",
    "deliveryStatus": "SENT",
    "deleted": false,
    "createdAt": "2026-07-23T00:15:00Z",
    "updatedAt": "2026-07-23T00:15:00Z"
  }
  ```

---

### 🟢 Real-Time Presence

#### `GET /api/presence/online`
- **Headers**: `Authorization: Bearer <accessToken>`
- **Response (`200 OK`)**:
  ```json
  {
    "onlineUsers": [
      {
        "userId": 1672,
        "username": "testuser123",
        "online": true,
        "status": "ONLINE",
        "lastSeen": "2026-07-23T00:25:00Z"
      }
    ],
    "totalOnlineCount": 1
  }
  ```

---

## 4. Standardized Error Response Dictionary

```mermaid
flowchart LR
    ErrorTrigger[API Error Occurs] --> Handler[GlobalExceptionHandler]
    Handler --> FormatJson[Construct ApiErrorResponse Envelope]
    FormatJson --> ReturnClient[Return Standard HTTP Error Response]
```

```json
{
  "success": false,
  "message": "Error message description",
  "data": {
    "success": false,
    "errorCode": "UNAUTHORIZED",
    "message": "Authentication token expired or invalid",
    "timestamp": "2026-07-23T00:30:00Z",
    "path": "/api/v1/chat/111/messages"
  },
  "timestamp": "2026-07-23T00:30:00Z",
  "path": "/api/v1/chat/111/messages"
}
```
