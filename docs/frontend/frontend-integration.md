# ForumX – Frontend Developer & Integration Guide

> **UI Component Architecture, STOMP Real-Time Integration, and API Specs**

---

## 1. Frontend Component & Page Architecture

```mermaid
graph TD
    App[ForumX Application Shell]

    subgraph Navigation ["Navigation & Global Layout"]
        Header[Header Bar & Tenant Switcher]
        NotifBell[Notification Bell & Unread Badge]
        UserMenu[User Profile & Online Badge]
    end

    subgraph Pages ["Page Views"]
        AuthPage[Login / Register View]
        FeedPage[Public Forum Question Feed]
        QuestionPage[Question Detail & Answers View]
        TicketPage[Support Ticket & Live Chat View]
    end

    subgraph Widgets ["Real-Time Widgets"]
        ChatDrawer[STOMP Live Chat Drawer]
        PresenceWidget[Online Users List Widget]
        ToastContainer[Real-Time Toast Alerts Container]
    end

    App --> Navigation
    App --> Pages
    App --> Widgets

    Navigation --> NotifBell
    NotifBell --> ToastContainer

    Pages --> TicketPage
    TicketPage --> ChatDrawer

    Navigation --> UserMenu
    UserMenu --> PresenceWidget
```

---

## 2. STOMP WebSocket Integration Lifecycle

```mermaid
sequenceDiagram
    autonumber
    actor User as User Browser App
    participant STOMP as STOMP Client (@stomp/stompjs)
    participant Backend as Spring Boot WS Gateway (/ws)
    participant ChatTopic as STOMP Topic (/topic/tenants/1/chat/25)
    participant NotifQueue as STOMP Queue (/user/queue/notifications)

    User->>STOMP: Initialize Client (connectHeaders: Authorization Bearer JWT)
    STOMP->>Backend: Connect Frame (ws://localhost:8080/ws)
    Backend-->>STOMP: CONNECTED Frame

    STOMP->>NotifQueue: Subscribe('/user/queue/notifications')
    
    note over User,ChatTopic: User opens Ticket #111 Chat Window

    STOMP->>ChatTopic: Subscribe('/topic/tenants/1/chat/25')

    note over Backend,STOMP: Live Message Event Fired
    Backend-->>STOMP: MESSAGE Frame (Chat Payload)
    STOMP-->>User: Trigger UI Callback & Render New Chat Message Bubble
```

---

## 3. Real-Time Online Presence Badges

```mermaid
flowchart LR
    UserObject[User Data] --> CheckOnline{Status == ONLINE?}
    CheckOnline -- Yes --> GreenDot["🟢 Online Badge (Glow Animation)"]
    CheckOnline -- No --> GrayDot["⚪ Offline Badge"]
```

---

## 4. Key API Endpoints Reference

### 🔐 Authentication
- `POST /api/v1/auth/login` (Returns JWT access token)
- `POST /api/v1/auth/register` (Triggers user registration & async verification email)

### 💬 Support Chat
- `POST /api/v1/chat/{ticketId}/messages` (Send chat message)
- `GET /api/v1/chat/{ticketId}/messages` (Fetch ticket message history)

### 🟢 Real-Time Presence
- `GET /api/presence/online` (Fetch online users list)
- `GET /api/presence/count` (Fetch tenant online user count)
