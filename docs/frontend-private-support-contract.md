# ForumX Private Support Frontend — Integration Contract

> **PHASE 0 — BACKEND AUDIT RESULT**
> Source of truth: current Java implementation as of 2026-07-26.
> Do NOT build from this document alone — always cross-check against the live source.

---

## 1. Backend Architecture Summary

ForumX uses a multi-tenant, stateless Spring Boot 3 backend.

| Component | Technology |
|---|---|
| Language | Java 21, Spring Boot 3 |
| Database | PostgreSQL (Neon) via Hikari/JPA/Flyway |
| Auth | Stateless JWT (access 15 min / refresh 7 days) |
| WebSocket | Spring WebSocket + STOMP (SockJS also available) |
| Presence | Redis (Upstash, TLS) via Lettuce |
| Messaging | RabbitMQ (CloudAMQP, TLS) |
| Port | 8080 (default) |

**Private Support Domain packages:**
- `com.forumx.support.ticket` — Ticket aggregate
- `com.forumx.support.chat` — ChatSession, ChatMessage, Participants
- `com.forumx.support.queue` — Live Support Queue events
- `com.forumx.websocket` — STOMP config, gateway, interceptor, session
- `com.forumx.presence` — Redis-backed online presence
- `com.forumx.auth` — Registration, login, JWT
- `com.forumx.tenant` — Tenant resolution

---

## 2. Authentication Contract

### REST Authentication

All protected REST endpoints require a **Bearer JWT** in the `Authorization` header:

```
Authorization: Bearer <accessToken>
```

**Token Source:** `POST /api/v1/auth/login` → `LoginResponse.accessToken`

**Access token TTL:** 15 minutes
**Refresh token TTL:** 7 days

### JWT Claims (verified from `JwtClaimsConstants.java`)

| Claim Key | Type | Description |
|---|---|---|
| `sub` | String | Username (JWT standard subject) |
| `username` | String | Username (redundant claim) |
| `email` | String | User email |
| `user_id` | Long | Internal user ID |
| `tenant_id` | Long | Tenant ID the user belongs to |
| `display_name` | String | Display name |
| `roles` | List\<String\> | e.g. `["ROLE_MODERATOR"]` |
| `permissions` | List\<String\> | Granular permissions |
| `token_type` | String | `"ACCESS"` or `"REFRESH"` |
| `session_id` | String | Token session ID |

### STOMP Authentication

STOMP `CONNECT` frame must include:

```
CONNECT
Authorization: Bearer <accessToken>
```

The `AuthChannelInterceptor` extracts the token from the native header named `Authorization` (with or without `"Bearer "` prefix — both work). On success, it stores a `WebSocketSessionContext` in the STOMP session attributes containing: `sessionId`, `userId`, `username`, `tenantId`, `roles`.

> **No `X-Tenant-ID` header is required for STOMP.** The tenant context is embedded in the JWT `tenant_id` claim and extracted at CONNECT time.

### Tenant Resolution for REST

The `HttpTenantResolver` resolves tenant from the HTTP request in this priority order:

1. `X-Tenant` header
2. `X-Tenant-Slug` header
3. `tenant` query parameter
4. `tenantSlug` query parameter
5. Falls back to tenant slug `"default"`

**Recommendation:** Always send `X-Tenant` header on all private support REST calls.

---

## 3. Tenant Contract

- Every ticket, chat session, and participant record is scoped by `tenant_id`.
- The backend cross-checks `JWT.tenant_id` against the resolved tenant ID on every operation.
- Users from Tenant A **cannot** access Tenant B resources — enforced in repository queries (`findBy...AndTenant_Id...`).
- No tenant switching is possible without a new login.

---

## 4. Ticket REST API

**Base path:** `/api/v1/support/tickets`
**Authentication:** JWT Bearer required for all endpoints.
**Role rules (verified from `TicketServiceImpl`):**
- Any authenticated user can **create** tickets and **list/view their own**.
- `ROLE_MODERATOR`, `ROLE_ADMIN`, `ROLE_SUPER_ADMIN` are "elevated" roles.
- Elevated users see **all tenant tickets** on list/get.
- Only elevated users can **update status**, **assign**, or **claim** tickets.

---

### 4.1 Create Ticket

```
POST /api/v1/support/tickets
Auth: JWT Bearer
Header: X-Tenant: <tenantSlug>
Permission: Any authenticated user
```

**Request:**
```json
{
  "subject": "Cannot login to my account",
  "description": "I get 401 whenever I try...",
  "priority": "HIGH"
}
```
- `subject`: required, max 255 chars
- `description`: required
- `priority`: optional enum `LOW|MEDIUM|HIGH|URGENT`, defaults to `MEDIUM`

**Response (201 Created):**
```json
{
  "id": 42,
  "subject": "Cannot login to my account",
  "description": "I get 401 whenever I try...",
  "status": "OPEN",
  "priority": "HIGH",
  "createdBy": 7,
  "assignedTo": null,
  "createdAt": "2026-07-26T10:00:00Z",
  "updatedAt": "2026-07-26T10:00:00Z",
  "lastMessageAt": null,
  "resolvedAt": null,
  "closedAt": null
}
```

**Side effects on create:**
1. A `ChatSession` is automatically created for the ticket (1:1).
2. The creator is automatically registered as a `CUSTOMER` participant.
3. `SupportTicketQueuedEvent` published → moderators notified via STOMP + RabbitMQ.
4. Notifications sent to all tenant moderators/admins.

**Status codes:** `201` success, `400` validation error, `403` tenant mismatch, `404` tenant not found.

---

### 4.2 List My Tickets

```
GET /api/v1/support/tickets?page=0&size=20&sort=createdAt,DESC
Auth: JWT Bearer
Header: X-Tenant: <tenantSlug>
Permission: Any authenticated user
```

**Behavior:**
- Regular users → only their own tickets.
- Elevated users → all tickets for the tenant.

**Response (200 OK):** Spring `Page<TicketResponse>`:
```json
{
  "content": [],
  "totalElements": 15,
  "totalPages": 1,
  "size": 20,
  "number": 0
}
```

---

### 4.3 Get Ticket by ID

```
GET /api/v1/support/tickets/{ticketId}
Auth: JWT Bearer
Header: X-Tenant: <tenantSlug>
Permission: Creator (own ticket) OR elevated role (any tenant ticket)
```

**Response (200 OK):** `TicketResponse` (same shape as create response)
**Status codes:** `200` success, `404` not found / access denied.

---

### 4.4 Update Ticket Status

```
PUT /api/v1/support/tickets/{ticketId}/status
Auth: JWT Bearer
Header: X-Tenant: <tenantSlug>
Permission: ROLE_MODERATOR | ROLE_ADMIN | ROLE_SUPER_ADMIN only
```

**Request:**
```json
{ "status": "RESOLVED" }
```
- `status`: required, enum `OPEN|IN_PROGRESS|RESOLVED|CLOSED|REOPENED`

**Side effects when status → `RESOLVED` or `CLOSED`:**
1. `resolvedAt` or `closedAt` timestamp set.
2. Linked `ChatSession.status` → `CLOSED`.
3. `SupportTicketStatusChangedEvent` published → STOMP queue topic broadcast.

**Response (200 OK):** `TicketResponse`

---

### 4.5 Assign Ticket (Lead Moderator)

```
PUT /api/v1/support/tickets/{ticketId}/assign
Auth: JWT Bearer
Header: X-Tenant: <tenantSlug>
Permission: ROLE_MODERATOR | ROLE_ADMIN | ROLE_SUPER_ADMIN only
```

**Request:**
```json
{ "assignedToUserId": 15 }
```

**Side effects:**
1. `ChatSession.moderator` set to the assignee.
2. `ChatSession.status` → `ACTIVE`.
3. `SupportTicketClaimedEvent` published → STOMP queue broadcast.

> **GAP BG-9:** `PUT /assign` does NOT automatically add the assignee as a `SupportSessionParticipant`. The assigned moderator must still explicitly call `POST /chat/{ticketId}/join` to send messages.

**Response (200 OK):** `TicketResponse`

---

### 4.6 Claim Ticket (Self-Assign)

```
POST /api/v1/support/tickets/{ticketId}/claim
Auth: JWT Bearer
Header: X-Tenant: <tenantSlug>
Permission: ROLE_MODERATOR | ROLE_ADMIN | ROLE_SUPER_ADMIN only
```

No request body — calling user is auto-set as assignee.

**Response (200 OK):** `TicketResponse`

---

## 5. Chat REST API

**Base path:** `/api/v1/chat`
**Authentication:** JWT Bearer required for all endpoints.

---

### 5.1 Send Chat Message

```
POST /api/v1/chat/{ticketId}/messages
Auth: JWT Bearer
Header: X-Tenant: <tenantSlug>
Permission: Customer (owns ticket) OR active moderator participant
```

**Request:**
```json
{ "content": "Hello, I need help with my billing." }
```
- `content`: required, max 4000 chars

**Permission rules (verified from `ChatPermissionServiceImpl`):**
- Session must be `ACTIVE` (not `CLOSED`).
- Must be the session's `customer` OR have an active `SupportSessionParticipant` entry (`isActive=true`).
- A moderator who has NOT joined via `POST /chat/{ticketId}/join` **cannot** send.

**Side effects:**
1. `ChatMessageSentEvent` published → STOMP topic broadcast fires immediately.
2. Offline recipient gets push notification.

**Response (201 Created):**
```json
{
  "id": 101,
  "sessionId": 5,
  "senderId": 7,
  "senderUsername": "alice",
  "messageType": "TEXT",
  "content": "Hello, I need help with my billing.",
  "deliveryStatus": "SENT",
  "deleted": false,
  "createdAt": "2026-07-26T10:05:00Z",
  "updatedAt": "2026-07-26T10:05:00Z"
}
```

**Status codes:** `201` success, `422` session closed, `403` not a participant.

---

### 5.2 Delete Chat Message (Soft Delete)

```
DELETE /api/v1/chat/messages/{messageId}
Auth: JWT Bearer
Permission: Message sender only
```

**Rules:**
- Only the original sender can delete.
- Message must not already be deleted.
- Session must not be `CLOSED`.

**Side effect:** `content` replaced with `"This message was deleted."`, `deleted=true`. `ChatMessageDeletedEvent` → STOMP broadcast.

**Response (204 No Content)**

---

### 5.3 Mark Messages as Read (Bulk)

```
POST /api/v1/chat/{ticketId}/read
Auth: JWT Bearer
Header: X-Tenant: <tenantSlug>
Permission: Active participant or customer
```

No request body. Marks all messages not sent by the current user as `READ`. Publishes `ChatMessageReadEvent` → STOMP broadcast.

**Response (200 OK, empty body)**

---

### 5.4 Get Chat Messages (Paginated)

```
GET /api/v1/chat/{ticketId}/messages?beforeMessageId=&page=0&size=50&sort=createdAt,ASC
Auth: JWT Bearer
Header: X-Tenant: <tenantSlug>
Permission: Customer (own session) OR active/historical participant
```

**Query params:**
- `beforeMessageId` (optional Long): cursor-based pagination — returns messages before this ID
- `page`, `size`, `sort`: standard Spring pagination

**JOIN-BOUNDARY HISTORY BEHAVIOR (verified from `ChatServiceImpl.getMessages` + `ChatMessageRepository`):**

| Caller | Messages returned |
|---|---|
| Customer | All messages (no restriction) |
| Active moderator | Messages from their latest `joinedAt` onwards |
| Moderator who left | Messages between their `joinedAt` and `leftAt` only |
| Moderator who never joined | `Page.empty()` — zero results, no exception |
| User from another tenant | `AccessDeniedException` (403) |

**Response (200 OK):** `Page<ChatMessageResponse>`

---

### 5.5 Get Chat Session

```
GET /api/v1/chat/{ticketId}/session
Auth: JWT Bearer
Header: X-Tenant: <tenantSlug>
Permission: Customer (own session) OR any active participant OR elevated role
```

**Response (200 OK):**
```json
{
  "id": 5,
  "ticketId": 42,
  "customerId": 7,
  "moderatorId": 15,
  "status": "ACTIVE",
  "createdAt": "2026-07-26T10:00:00Z",
  "updatedAt": "2026-07-26T10:05:00Z"
}
```

---

### 5.6 Join Support Room (Moderator)

```
POST /api/v1/chat/{ticketId}/join
Auth: JWT Bearer
Header: X-Tenant: <tenantSlug>
Permission: Any authenticated user (must be online if role != CUSTOMER)
```

**Behavior (verified from `ChatSessionServiceImpl.joinRoom`):**
- Calling user must be **online** (Redis presence check) if their role is not `CUSTOMER`.
- If already an active participant → returns existing record (idempotent).
- If previously left → re-activates with new `joinedAt` (new join boundary).
- Publishes `ChatParticipantJoinedEvent` → STOMP broadcast.
- Role is hardcoded as `MODERATOR` by `ChatController`.

**Response (200 OK):**
```json
{
  "id": 3,
  "ticketId": 42,
  "sessionId": 5,
  "userId": 15,
  "username": "bob",
  "role": "MODERATOR",
  "joinedAt": "2026-07-26T12:00:00Z",
  "leftAt": null,
  "isActive": true,
  "isOnline": true
}
```

---

### 5.7 Leave Support Room

```
POST /api/v1/chat/{ticketId}/leave
Auth: JWT Bearer
Header: X-Tenant: <tenantSlug>
Permission: Any authenticated active participant
```

Sets `isActive=false`, `leftAt=Instant.now()`. Publishes `ChatParticipantLeftEvent` → STOMP broadcast.

**Response (200 OK):** `ParticipantResponse` with `isActive=false` and `leftAt` set.
**Status codes:** `200` success, `404` no active participant found.

---

### 5.8 Get Active Participants

```
GET /api/v1/chat/{ticketId}/participants
Auth: JWT Bearer
Header: X-Tenant: <tenantSlug>
Permission: Any authenticated user
```

Returns only active participants (`isActive=true`). Enriches each with Redis `isOnline` status.

**Response (200 OK):**
```json
[
  {
    "id": 1,
    "ticketId": 42,
    "sessionId": 5,
    "userId": 7,
    "username": "alice",
    "role": "CUSTOMER",
    "joinedAt": "2026-07-26T10:00:00Z",
    "leftAt": null,
    "isActive": true,
    "isOnline": true
  }
]
```

---

## 6. Legacy Ticket Messages API

The `TicketMessageController` exposes a separate channel for ticket messages (pre-chat system):

```
POST /api/v1/support/tickets/{ticketId}/messages
GET  /api/v1/support/tickets/{ticketId}/messages
```

These operate on the `TicketMessage` entity — **NOT** `ChatMessage`. This is a non-realtime, older channel. Use the Chat API (`/api/v1/chat/`) for realtime private support.

---

## 7. Presence API

**Base path:** `/api/presence`
**Authentication:** JWT Bearer required.

### 7.1 Get My Presence

```
GET /api/presence/me
Auth: JWT Bearer
```

**Response (200 OK):**
```json
{
  "userId": 7,
  "username": "alice",
  "tenantId": 1,
  "online": true,
  "status": "ONLINE",
  "activeSessions": 1,
  "connectedAt": null,
  "lastSeen": "2026-07-26T10:05:00Z"
}
```

### 7.2 Get User Presence by ID

```
GET /api/presence/{userId}
Auth: JWT Bearer
```

**Status codes:** `200` found, `404` no presence record (user never connected).

### 7.3 Get Online Users for Tenant

```
GET /api/presence/online
Auth: JWT Bearer
Header: X-Tenant: <tenantSlug>
```

Returns all online users for the tenant — no role filter.

**Response (200 OK):**
```json
{
  "users": [
    {
      "userId": 7,
      "username": "alice",
      "online": true,
      "status": "ONLINE",
      "lastSeen": "2026-07-26T10:05:00Z"
    }
  ],
  "total": 1
}
```

> **GAP BG-10:** No role filter — frontend must cross-reference user roles to identify online moderators.

### 7.4 Get Online Count

```
GET /api/presence/count
Auth: JWT Bearer
Header: X-Tenant: <tenantSlug>
```

**Response (200 OK):**
```json
{ "tenantId": 1, "onlineCount": 5 }
```

### 7.5 Alias

```
GET /api/presence/tenant/online   → identical to /api/presence/online
```

### 7.6 Presence Mechanics

| Event | Trigger | Backend action |
|---|---|---|
| Mark online | STOMP `CONNECT` with valid JWT | `PresenceService.markOnline(userId, username, tenantId, sessionId)` |
| Mark offline | STOMP `DISCONNECT` | `PresenceService.markOffline(userId, sessionId)` |
| Heartbeat | Redis TTL-based | `updateHeartbeat(sessionId)` |
| Broadcast | Redis Pub/Sub channel | `PRESENCE_UPDATED` event → `/topic/presence` |

**`UserPresence` DTO does NOT include role.** Frontend must maintain a user→role mapping.

---

## 8. WebSocket Connection Contract

### Endpoints

```
ws://host:8080/ws           ← native WebSocket
http://host:8080/ws         ← SockJS fallback
```

Both registered with `setAllowedOriginPatterns("*")`.

**Recommendation:** Use **SockJS** for maximum browser/proxy compatibility.

### CONNECT Headers

```
CONNECT
Authorization: Bearer <accessToken>
```

Only `Authorization` is required. Tenant ID comes from the JWT claim.

### STOMP Prefixes (verified from `WebSocketDestinations.java`)

| Prefix | Constant | Purpose |
|---|---|---|
| `/app` | `APP_PREFIX` | Client → Server (MessageMapping) |
| `/user` | `USER_PREFIX` | Server → specific user (private) |
| `/topic` | `TOPIC_PREFIX` | Server → broadcast subscribers |
| `/queue` | `QUEUE_PREFIX` | Server → user queues |

### Destination Helpers (from `WebSocketDestinations`)

```
Tenant-scoped topic:    /topic/tenant/{tenantId}/{subTopic}
Tenant user queue:      /queue/tenant/{tenantId}/user/{username}/{subQueue}
```

---

## 9. STOMP SEND Destinations (Client → Server)

### 9.1 Typing Indicator

```
SEND
Destination: /app/chat/{sessionId}/typing
Payload: { "action": "START" }   or   { "action": "STOP" }
```

- `sessionId` is `ChatSession.id` — **NOT** `ticketId`.
- User must be an active participant (`assertCanSend` called server-side).
- Server validates tenant from `WebSocketSessionContext`.

---

## 10. STOMP SUBSCRIBE Destinations (Server → Client)

### 10.1 Chat Room Events

```
SUBSCRIBE /topic/tenants/{tenantId}/chat/{sessionId}
```

| `type` | Payload type | Trigger |
|---|---|---|
| `CHAT_MESSAGE_SENT` | `ChatMessageSentEvent` | New message sent |
| `CHAT_MESSAGE_DELETED` | `ChatMessageDeletedEvent` | Message soft-deleted |
| `CHAT_MESSAGE_READ` | `ChatMessageReadEvent` | Bulk read acknowledged |
| `PARTICIPANT_JOINED` | `ChatParticipantJoinedEvent` | Moderator joined room |
| `PARTICIPANT_LEFT` | `ChatParticipantLeftEvent` | Moderator left room |

### 10.2 Typing Events

```
SUBSCRIBE /topic/tenants/{tenantId}/chat/{sessionId}/typing
```

| `type` | Trigger |
|---|---|
| `TYPING_STARTED` | User started typing |
| `TYPING_STOPPED` | User stopped typing |

### 10.3 Support Queue Events (Moderator Dashboard)

```
SUBSCRIBE /topic/support/queue
```

> **GAP BG-1 (BLOCKER):** This topic is NOT tenant-scoped. All moderators from all tenants receive all events. Frontend MUST filter by `payload.tenantId`.

| `type` | Payload type | Trigger |
|---|---|---|
| `SUPPORT_TICKET_QUEUED` | `SupportTicketQueuedEvent` | New ticket created |
| `SUPPORT_TICKET_CLAIMED` | `SupportTicketClaimedEvent` | Ticket assigned/claimed |
| `SUPPORT_TICKET_STATUS_CHANGED` | `SupportTicketStatusChangedEvent` | Status updated |

### 10.4 Presence Events

```
SUBSCRIBE /topic/presence
```

> **GAP BG-5:** NOT tenant-scoped. Filter by `payload.tenantId` in frontend.

| `type` | Trigger |
|---|---|
| `PRESENCE_UPDATED` | User goes online or offline |

### 10.5 Error Queue

```
SUBSCRIBE /queue/errors
```

Server-side STOMP errors may be delivered here.

### 10.6 General Notifications

```
SUBSCRIBE /topic/notifications
```

General broadcasts — not specific to private support.

---

## 11. Realtime Event Payloads

All events are wrapped in `RealtimeEvent<T>`:

```json
{
  "eventId": "550e8400-e29b-41d4-a716-446655440000",
  "timestamp": "2026-07-26T10:05:00Z",
  "type": "CHAT_MESSAGE_SENT",
  "payload": { }
}
```

### 11.1 CHAT_MESSAGE_SENT

Topic: `/topic/tenants/{tenantId}/chat/{sessionId}`

```json
{
  "type": "CHAT_MESSAGE_SENT",
  "payload": {
    "eventId": "uuid",
    "tenantId": 1,
    "sessionId": 5,
    "ticketId": 42,
    "senderId": 7,
    "senderUsername": "alice",
    "messageId": 101,
    "content": "Hello, I need help.",
    "messageType": "TEXT",
    "timestamp": "2026-07-26T10:05:00Z"
  }
}
```

### 11.2 CHAT_MESSAGE_DELETED

Topic: `/topic/tenants/{tenantId}/chat/{sessionId}`

```json
{
  "type": "CHAT_MESSAGE_DELETED",
  "payload": {
    "eventId": "uuid",
    "tenantId": 1,
    "sessionId": 5,
    "ticketId": 42,
    "senderId": 7,
    "messageId": 101,
    "timestamp": "2026-07-26T10:10:00Z"
  }
}
```

### 11.3 CHAT_MESSAGE_READ

Topic: `/topic/tenants/{tenantId}/chat/{sessionId}`

```json
{
  "type": "CHAT_MESSAGE_READ",
  "payload": {
    "eventId": "uuid",
    "tenantId": 1,
    "sessionId": 5,
    "ticketId": 42,
    "senderId": 15,
    "upToTimestamp": "2026-07-26T10:09:00Z",
    "timestamp": "2026-07-26T10:10:00Z"
  }
}
```

### 11.4 PARTICIPANT_JOINED

Topic: `/topic/tenants/{tenantId}/chat/{sessionId}`

```json
{
  "type": "PARTICIPANT_JOINED",
  "payload": {
    "ticketId": 42,
    "sessionId": 5,
    "tenantId": 1,
    "userId": 15,
    "username": "bob",
    "role": "MODERATOR",
    "joinedAt": "2026-07-26T12:00:00Z"
  }
}
```

### 11.5 PARTICIPANT_LEFT

Topic: `/topic/tenants/{tenantId}/chat/{sessionId}`

```json
{
  "type": "PARTICIPANT_LEFT",
  "payload": {
    "ticketId": 42,
    "sessionId": 5,
    "tenantId": 1,
    "userId": 15,
    "username": "bob",
    "role": "MODERATOR",
    "leftAt": "2026-07-26T13:00:00Z"
  }
}
```

### 11.6 TYPING_STARTED / TYPING_STOPPED

Topic: `/topic/tenants/{tenantId}/chat/{sessionId}/typing`

**Inbound (Client -> Server via `/app/chat/{sessionId}/typing`):**
```json
{
  "action": "START"
}
```
*Note: Client provides ONLY `action`. Identity is derived on the server from authenticated `WebSocketSessionContext` to prevent spoofing.*

**Outbound (Server -> Client broadcast):**
```json
{
  "type": "TYPING_STARTED",
  "payload": {
    "action": "START",
    "sessionId": 5,
    "userId": 15,
    "username": "bob",
    "displayName": "Bob"
  }
}
```

---

## 12. Ticket & ChatSession State Machines

Ticket status and ChatSession status are separate state machines.

### Ticket Status Enum
`TicketStatus`: `OPEN`, `IN_PROGRESS`, `RESOLVED`, `CLOSED`, `REOPENED`

### ChatSession Status Enum
`ChatSessionStatus`: `WAITING`, `ACTIVE`, `RESOLVED`, `CLOSED`

```
Ticket Creation:
  Ticket: OPEN
  ChatSession: WAITING (Customer waiting room, customer can send messages)

First Moderator Joins / Claim / Assignment Auto-Join:
  Ticket: IN_PROGRESS
  ChatSession: ACTIVE (Customer + active moderators can send messages)

Ticket Resolution:
  Ticket: RESOLVED
  ChatSession: RESOLVED (Read-only; new messages & deletes blocked by backend)

Ticket Closure:
  Ticket: CLOSED
  ChatSession: CLOSED (Read-only; new messages & deletes blocked by backend)
```

---

## 13. Chat Session & Multi-Moderator Lifecycle Flow

```
Customer Creates Ticket
          │
          ▼
 Ticket: OPEN | Chat: WAITING
 (Customer enters waiting room; customer can send initial messages)
          │
          ├───────────────────────────────────────────────────────┐
          │                                                       │
Moderator A Claims / Auto-Assigns                      Moderator A Joins Room
(Atomic Auto-Join: participant created,                (Participant created,
 Chat -> ACTIVE, PARTICIPANT_JOINED emitted)             Chat -> ACTIVE, PARTICIPANT_JOINED emitted)
          │                                                       │
          └───────────────────────────┬───────────────────────────┘
                                      │
                                      ▼
                           Ticket: IN_PROGRESS | Chat: ACTIVE
                                      │
                         Messages Exchanged (T1)
                                      │
                         Moderator B Joins Room (T2)
                         (Participant B created with joinedAt = T2)
                                      │
                         Moderator B History: Messages from T2 onwards only
                                      │
                         Moderator B Leaves Room (T3)
                         (Participant B leftAt = T3, isActive = false)
                                      │
                         Messages Continue (T4)
                                      │
                         Moderator B Rejoins Room (T5)
                         (Participant B reactivated with NEW joinedAt = T5)
                         (Moderator B sees messages from T5 onwards — prior window protected)
                                      │
                       Ticket Status -> RESOLVED / CLOSED
                       (ChatSession -> RESOLVED / CLOSED, read-only)
```

---

## 14. Multi-Moderator Participation Rules

| Rule | Backend support |
|---|---|
| Multiple moderators can join same session | YES — separate `SupportSessionParticipant` rows |
| Each moderator has independent `joinedAt`/`leftAt` | YES — historical boundary strictly enforced in DB queries |
| Rejoining establishes NEW history boundary | YES — reactivating participant sets `joinedAt = now` |
| All active moderators can send messages | YES — `assertCanSend` checks active participant |
| Assigned lead moderator auto-joined | YES — `assignTicket` / `claimTicket` atomically creates participant & publishes `PARTICIPANT_JOINED` |
| Messages broadcast to ALL topic subscribers | YES — topic, not individual sends |

---

## 15. Message History / Join Boundary Rules

**Fully implemented.** Verified from `ChatServiceImpl.getMessages()` and `ChatMessageRepository`.

### Algorithm

```
IF caller is the session's customer:
    Return ALL messages (no joinedAt filter)

IF caller is moderator:
    Lookup most recent SupportSessionParticipant (by joinedAt DESC)

    IF no entry exists:
        Return Page.empty()

    IF participant is active (isActive=true):
        Return messages WHERE createdAt >= participant.joinedAt

    IF participant has left (isActive=false):
        Return messages WHERE createdAt >= joinedAt AND createdAt <= leftAt
```

### Access Matrix

| Caller | Can access history |
|---|---|
| Customer (session owner) | All messages |
| Active moderator | From their latest `joinedAt` onwards |
| Moderator who left | Between their `joinedAt` and `leftAt` |
| Moderator who never joined | Empty result (no exception) |
| User from another tenant | 403 AccessDeniedException |

---

## 16. Moderator Dashboard Contract (3-Column Layout)

The Moderator Dashboard frontend categorizes support tickets into 3 standard support columns:

```
┌──────────────────────────┬──────────────────────────┬──────────────────────────┐
│         WAITING          │           OPEN           │          CLOSED          │
│    (Customer Waiting)    │     (Active Support)     │       (Completed)        │
├──────────────────────────┼──────────────────────────┼──────────────────────────┤
│ Ticket: OPEN             │ Ticket: IN_PROGRESS      │ Ticket: RESOLVED / CLOSED│
│ Chat: WAITING            │ Chat: ACTIVE             │ Chat: RESOLVED / CLOSED  │
│ AssignedTo: null         │ AssignedTo: Moderator    │ AssignedTo: Moderator    │
└──────────────────────────┴──────────────────────────┴──────────────────────────┘
```

### Column Data Mappings

| Dashboard Column | Backend Ticket Status Filter | Backend ChatSession Status | Description |
|---|---|---|---|
| **WAITING** | `Ticket.status == OPEN` | `ChatSession.status == WAITING` | Unassigned / waiting for first moderator to claim or join |
| **OPEN** | `Ticket.status == IN_PROGRESS` | `ChatSession.status == ACTIVE` | Active conversations currently being handled by moderator(s) |
| **CLOSED** | `Ticket.status IN (RESOLVED, CLOSED)` | `ChatSession.status IN (RESOLVED, CLOSED)` | Finished/closed support conversations |

---

## 17. Dev Persona Feasibility

**Assessment: PARTIALLY FEASIBLE** without backend changes.

| Operation | Feasible | Notes |
|---|---|---|
| Create customer user | YES | `POST /api/v1/auth/register` with `tenantSlug` |
| Login as customer | YES | `POST /api/v1/auth/login` |
| Get real JWT for customer | YES | `LoginResponse.accessToken` |
| Create moderator user | PARTIAL | Register works; default role is `USER` |
| Assign moderator role | REQUIRES DB | No REST endpoint to change roles |
| Login as moderator | YES (after role assigned) | Normal login |
| Create N test users programmatically | YES | Call register in a loop |
| Create a tenant | REQUIRES DB | No REST API for tenant creation |

---

## 18. Frontend Security Verification

| Security Rule | Backend enforcement |
|---|---|
| Customer A cannot read Customer B ticket | YES — `findByIdAndCreator_IdAndTenant_IdAndDeletedFalse` |
| Customer A cannot read Customer B chat | YES — `assertCanRead` checks `session.customer.id == userId` |
| Tenant A cannot access Tenant B | YES — all repository queries include `tenant_id` |
| Server-derived typing identity | YES — `userId`, `username`, `displayName` extracted from `WebSocketSessionContext` |
| Closed/Resolved session rejects messages | YES — `assertCanSend` throws `IllegalStateException` on `CLOSED` / `RESOLVED` |
| History enforces join boundary | YES — implemented in `ChatServiceImpl.getMessages()` |
| Moderator never joined gets no history | YES — returns `Page.empty()` |

## 19. Backend Gaps Summary

All 11 Private Support backend gaps identified during audit have been **RESOLVED** on the backend.

| ID | Feature | Resolution | Status |
|---|---|---|---|
| **BG-1** | Tenant-scoped support queue topic | **RESOLVED**: Realtime support queue events broadcast exclusively to `/topic/tenants/{tenantId}/support/queue`. STOMP SUBSCRIBE checks enforce tenant match server-side. | `RESOLVED` |
| **BG-2** | Typing event sender identity | **RESOLVED**: Outbound payload enriched with server-derived `userId`, `username`, `displayName`, `sessionId`. Inbound security boundary preserved (`action` only). | `RESOLVED` |
| **BG-3** | Server-side ticket status filtering | **RESOLVED**: `GET /api/v1/support/tickets?status=OPEN` filters tickets server-side with tenant & authorization constraints. | `RESOLVED` |
| **BG-4** | Elevated user history consistency | **RESOLVED**: `assertCanRead` throws `AccessDeniedException` if an elevated user is neither ticket owner nor participant, aligning permission check with join-boundary history logic. | `RESOLVED` |
| **BG-5** | Tenant-scoped presence topic | **RESOLVED**: Presence events broadcast exclusively to `/topic/tenants/{tenantId}/presence`. STOMP SUBSCRIBE checks enforce tenant match server-side. | `RESOLVED` |
| **BG-6** | Safe dev/admin persona provisioning | **RESOLVED FOR DEV**: `DevPersonaSeeder` automatically seeds `customer_a`, `customer_b`, `moderator_a`, `moderator_b` under default tenant for dev/testing. Production admin role governance preserved. | `RESOLVED (DEV)` |
| **BG-7** | Ticket state machine enforcement | **RESOLVED**: `TicketStatusTransitionPolicy` validates all status transitions server-side (e.g. `CLOSED` -> `IN_PROGRESS` rejected with `IllegalStateException`). Syncs `ChatSession` state (`REOPENED` -> `ACTIVE`/`WAITING`). | `RESOLVED` |
| **BG-8** | Dashboard summary aggregation | **RESOLVED**: `GET /api/v1/support/dashboard/summary` returns counts (`waiting`, `open`, `closed`, `resolvedToday`, `onlineModerators`) in a single query. | `RESOLVED` |
| **BG-9** | Assign auto-join participant | **RESOLVED**: `assignTicket` and `claimTicket` atomically create/reactivate participant, transition `ChatSession` to `ACTIVE`, and publish `PARTICIPANT_JOINED`. | `RESOLVED` |
| **BG-10** | Online moderator filter | **RESOLVED**: `GET /api/presence/online?role=MODERATOR` returns online users filtered by role. | `RESOLVED` |
| **BG-11** | ChatSession WAITING lifecycle | **RESOLVED**: ChatSession starts as `WAITING`. First moderator join/assign transitions to `ACTIVE`. `RESOLVED` and `CLOSED` states block new message sends & deletions. | `RESOLVED` |

---

## 20. Phase 1 Frontend Contract Reference (FROZEN)

### REST Endpoints

| Purpose | Endpoint | Auth Required | Request Body / Parameters | Response |
|---|---|---|---|---|
| Login | `POST /api/v1/auth/login` | None | `{ username, password }` | `{ accessToken, tokenType, ... }` |
| Create ticket (customer) | `POST /api/v1/support/tickets` | Authenticated | `{ subject, description, priority, category }` | `TicketResponse` |
| List tickets | `GET /api/v1/support/tickets` | Authenticated | `?status=OPEN&page=0&size=20` | `Page<TicketResponse>` |
| Get ticket | `GET /api/v1/support/tickets/{ticketId}` | Authenticated | None | `TicketResponse` |
| Dashboard summary | `GET /api/v1/support/dashboard/summary` | Moderator+ | None | `SupportDashboardSummary` |
| Claim ticket (moderator) | `POST /api/v1/support/tickets/{ticketId}/claim` | Moderator+ | None (Auto-joins & activates chat) | `TicketResponse` |
| Assign ticket (moderator) | `PUT /api/v1/support/tickets/{ticketId}/assign` | Moderator+ | `{ assignedToUserId }` (Auto-joins & activates chat) | `TicketResponse` |
| Update ticket status | `PUT /api/v1/support/tickets/{ticketId}/status` | Moderator+ | `{ status }` (State machine validated) | `TicketResponse` |
| Get chat session | `GET /api/v1/chat/{ticketId}/session` | Participant / Customer | None | `ChatSessionResponse` |
| Join chat room | `POST /api/v1/chat/{ticketId}/join` | Moderator+ | None | `ParticipantResponse` |
| Leave chat room | `POST /api/v1/chat/{ticketId}/leave` | Participant | None | `VoidResponse` |
| Send message | `POST /api/v1/chat/{ticketId}/messages` | Participant / Customer | `{ content, messageUuid }` | `ChatMessageResponse` |
| Load message history | `GET /api/v1/chat/{ticketId}/messages` | Participant / Customer | `?beforeMessageId=...&page=0&size=20` | `Page<ChatMessageResponse>` |
| Mark messages read | `POST /api/v1/chat/{ticketId}/read` | Participant / Customer | None | `VoidResponse` |
| Delete message | `DELETE /api/v1/chat/messages/{messageId}` | Message Sender | None | `VoidResponse` |
| Get active participants | `GET /api/v1/chat/{ticketId}/participants` | Participant / Customer | None | `List<ParticipantResponse>` |
| Get online users | `GET /api/presence/online` | Authenticated | `?role=MODERATOR` | `OnlineUsersResponse` |
| Get my presence | `GET /api/presence/me` | Authenticated | None | `PresenceResponse` |

### STOMP Subscriptions

| Destination | Topic Scope | Auth / Isolation Rule | Payload |
|---|---|---|---|
| `/topic/tenants/{tenantId}/chat/{sessionId}` | Session Realtime Events | Room participant / Session owner | `CHAT_MESSAGE_SENT`, `PARTICIPANT_JOINED`, etc. |
| `/topic/tenants/{tenantId}/chat/{sessionId}/typing` | Session Typing Events | Room participant / Session owner | `{ action, sessionId, userId, username, displayName }` |
| `/topic/tenants/{tenantId}/support/queue` | Support Queue Events | Moderator / Admin of `tenantId` | `SUPPORT_TICKET_QUEUED`, `SUPPORT_TICKET_CLAIMED`, `SUPPORT_TICKET_STATUS_CHANGED` |
| `/topic/tenants/{tenantId}/presence` | User Presence Events | Tenant User of `tenantId` | `PRESENCE_UPDATED` |

### STOMP Sends

| Destination | Inbound Payload | Security Boundary |
|---|---|---|
| `/app/chat/{sessionId}/typing` | `{ "action": "START" }` or `{ "action": "STOP" }` | Server derives `userId`, `username`, `displayName` from authenticated `WebSocketSessionContext`. |

---

## 21. Dev Personas

For development and automated testing under `dev`, `local`, or `test` profiles:

| Persona | Username | Password | Role | Tenant |
|---|---|---|---|---|
| **Customer A** | `customer_a` | `Password123!` | `USER` | `default` |
| **Customer B** | `customer_b` | `Password123!` | `USER` | `default` |
| **Moderator A** | `moderator_a` | `Password123!` | `MODERATOR` | `default` |
| **Moderator B** | `moderator_b` | `Password123!` | `MODERATOR` | `default` |

---

*Contract version: 2.0 — FROZEN FOR FRONTEND DEVELOPMENT*
*Audited, Verified & Frozen: 2026-07-26*
*Status: Private Support Backend Contract is Complete, Verified, and FROZEN.*


