# ForumX – System Architecture & Design Specification

> **Production Architectural Blueprints & Data Flow Models**

---

## 1. System Overview

**ForumX** is an enterprise-grade, multi-tenant community platform and real-time support engine. The system is engineered around **Spring Boot 3** and **Java 21**, implementing a cloud-first event-driven architecture with serverless relational storage (**Neon PostgreSQL**), in-memory session presence (**Upstash Redis**), distributed message queues (**CloudAMQP RabbitMQ**), and real-time WebSockets (**Spring STOMP**).

---

## 2. High-Level System Architecture (C4 Level 1)

```mermaid
C4Context
    title System Context Diagram - ForumX Platform

    Person(user, "Forum User / Customer", "Browses questions, submits answers, opens support tickets, and engages in live chat.")
    Person(mod, "Support Moderator / Agent", "Manages support tickets, replies to customer chat sessions, and moderates content.")
    
    System(forumx, "ForumX Backend Platform", "Provides REST APIs, STOMP WebSockets, authentication, multi-tenancy, and event orchestration.")
    
    SystemDb(neon, "Neon PostgreSQL", "Serverless cloud PostgreSQL for persistent domain storage.")
    SystemDb(upstash, "Upstash Redis", "In-memory cloud Redis for real-time presence, caching, and pub/sub.")
    SystemQueue(cloudamqp, "CloudAMQP RabbitMQ", "AMQP message broker for async event pipelines & notifications.")
    System(gmail, "Gmail SMTP", "Outbound email gateway for user verification and offline notifications.")

    Rel(user, forumx, "HTTP REST / STOMP WebSockets", "TLS/HTTPS")
    Rel(mod, forumx, "HTTP REST / STOMP WebSockets", "TLS/HTTPS")
    
    Rel(forumx, neon, "JDBC / JPA", "Port 5432 / TLS")
    Rel(forumx, upstash, "Lettuce Redis Protocol", "Port 6379 / TLS")
    Rel(forumx, cloudamqp, "AMQP 0-9-1", "Port 5671 / TLS")
    Rel(forumx, gmail, "SMTP / STARTTLS", "Port 587")
```

---

## 3. Container & Subsystem Architecture (C4 Level 2)

```mermaid
graph TB
    subgraph ClientLayer ["Client Layer"]
        WebUI["Web Application (React / Next.js / STOMP Client)"]
        PostmanClient["API Client / Postman"]
    end

    subgraph SecurityLayer ["Security & Routing Layer"]
        JWTFilter["JwtAuthenticationFilter"]
        StompInterceptor["AuthChannelInterceptor"]
        TenantResolver["TenantResolver"]
    end

    subgraph ServiceModules ["Core Business Modules"]
        AuthModule["Auth & Security Service"]
        ForumModule["Public Forum Engine (Questions, Answers, Votes)"]
        SupportModule["Support & Live Chat Engine"]
        PresenceModule["Real-Time Presence Service"]
        NotifModule["Notification Application Service"]
    end

    subgraph EventInfra ["Event & Real-Time Gateway Layer"]
        SpringEvents["Spring ApplicationEventPublisher"]
        TxListener["@TransactionalEventListener"]
        StompGateway["SimpMessagingTemplate (STOMP Gateway)"]
        RabbitGateway["EventGateway (RabbitMQ Publisher)"]
    end

    subgraph CloudStorage ["Cloud Infrastructure"]
        NeonDB[("Neon PostgreSQL")]
        UpstashRedis[("Upstash Redis")]
        CloudAMQP[("CloudAMQP RabbitMQ")]
    end

    WebUI -->|HTTP / JWT| JWTFilter
    WebUI <-->|STOMP WS| StompInterceptor
    PostmanClient -->|HTTP / JWT| JWTFilter

    JWTFilter --> TenantResolver
    StompInterceptor --> TenantResolver

    TenantResolver --> AuthModule
    TenantResolver --> ForumModule
    TenantResolver --> SupportModule
    TenantResolver --> PresenceModule
    TenantResolver --> NotifModule

    AuthModule --> NeonDB
    ForumModule --> NeonDB
    SupportModule --> NeonDB

    PresenceModule <--> UpstashRedis

    SupportModule --> SpringEvents
    SpringEvents --> TxListener
    TxListener --> StompGateway
    TxListener --> RabbitGateway

    RabbitGateway --> CloudAMQP
    StompGateway <--> WebUI

    CloudAMQP --> NotifModule
```

---

## 4. Sequence Diagrams

### 💬 A. Real-Time Chat & STOMP Broadcast Sequence

This diagram shows how a chat message is saved to PostgreSQL and broadcast live to WebSocket subscribers after the transaction commits.

```mermaid
sequenceDiagram
    autonumber
    actor Customer as Customer (Browser)
    participant API as ChatController
    participant Service as ChatServiceImpl
    participant DB as Neon PostgreSQL
    participant SpringEvent as ApplicationEventPublisher
    participant Publisher as ChatEventPublisher
    participant WebSocket as RealtimeGateway (STOMP)
    actor Agent as Moderator (Browser)

    Customer->>API: POST /api/v1/chat/{ticketId}/messages
    API->>Service: sendMessage(ticketId, request)
    Service->>DB: ChatMessageRepository.save(message)
    DB-->>Service: ChatMessage (Saved ID=37)
    
    Service->>SpringEvent: publishEvent(ChatMessageSentEvent)
    Service-->>API: ChatMessage DTO
    API-->>Customer: 201 Created (JSON Response)

    note over Service,Publisher: Database Transaction Commits (AFTER_COMMIT)

    SpringEvent->>Publisher: onMessageSent(ChatMessageSentEvent)
    Publisher->>WebSocket: sendToTopic('/topic/tenants/1/chat/25', event)
    WebSocket-->>Agent: STOMP Frame ("CHAT_MESSAGE_SENT")
    WebSocket-->>Customer: STOMP Frame ("CHAT_MESSAGE_SENT")
```

---

### 🟢 B. User Connection & Redis Online Presence Sequence

```mermaid
sequenceDiagram
    autonumber
    actor User as User (Browser)
    participant STOMP as STOMP Endpoint (/ws)
    participant Interceptor as AuthChannelInterceptor
    participant Listener as SessionListener
    participant Presence as PresenceServiceImpl
    participant Redis as Upstash Redis

    User->>STOMP: Connect Frame (Header Authorization: Bearer JWT)
    STOMP->>Interceptor: preSend(CONNECT)
    Interceptor->>Interceptor: Validate JWT & Extract Claims (userId=1672)
    Interceptor->>Interceptor: Store WebSocketSessionContext in Session Attributes
    STOMP-->>User: CONNECTED Frame

    STOMP->>Listener: handleSessionConnect(SessionConnectEvent)
    Listener->>Presence: markOnline(userId=1672, username="testuser123", tenantId=1, sessionId)
    
    Presence->>Redis: put("forumx:presence:session:{id}", sessionInfo)
    Presence->>Redis: sAdd("forumx:presence:sessions:1672", sessionId)
    Presence->>Redis: sAdd("forumx:presence:tenant:1:online", "1672")
    Presence->>Redis: put("forumx:presence:user:1672", UserPresence DTO)
    
    note over Presence,Redis: User Status set to ONLINE (5-minute TTL)
```

---

### 📬 C. Asynchronous Notification & RabbitMQ Event Sequence

```mermaid
sequenceDiagram
    autonumber
    actor User as New User
    participant Auth as AuthenticationService
    participant Publisher as NotificationPublisher
    participant Rabbit as CloudAMQP RabbitMQ
    participant Consumer as EmailEventSubscriber
    participant SMTP as Gmail SMTP Server

    User->>Auth: POST /api/v1/auth/register
    Auth->>Auth: Save User & Create Verification Token
    Auth->>Publisher: publish(EmailSendEvent)

    note over Publisher,Rabbit: Defer publishing until DB transaction commit

    Publisher->>Rabbit: convertAndSend("notification.exchange", "notification.email.send", payload)
    Auth-->>User: 201 Created (Registration Successful)

    Rabbit->>Consumer: @RabbitListener(queues = "notification.email.queue")
    Consumer->>SMTP: sendVerificationEmail(email, tokenLink)
    SMTP-->>User: Verification Email Delivered
```

---

## 5. Multi-Tenancy Isolation Architecture

ForumX uses **Logical Multi-Tenancy** with single-database schema isolation:

```mermaid
graph LR
    subgraph RequestContext ["Request Context"]
        Header["X-Tenant-Slug: default"]
        JWT["JWT Claim: tenantId=1"]
    end

    subgraph Resolver ["Tenant Resolution Engine"]
        TenantResolver["TenantResolver"]
    end

    subgraph DataIsolation ["Data Isolation Filters"]
        JPAQuery["JPA Query: WHERE tenant_id = 1"]
        RedisKey["Redis Namespace: forumx:presence:tenant:1:*"]
        RabbitRouting["RabbitMQ Routing: tenants.1.events"]
    end

    RequestContext --> TenantResolver
    TenantResolver --> JPAQuery
    TenantResolver --> RedisKey
    TenantResolver --> RabbitRouting
```

---

## 6. Resilience & Fault Tolerance Specification

```mermaid
flowchart TD
    Event[Notification Event Triggered] --> CheckRabbit{RabbitMQ Broker Available?}
    
    CheckRabbit -- Yes --> PubRabbit[Publish to CloudAMQP Queue]
    PubRabbit --> ConsumerAck[Consumer Processes & Acknowledges]
    ConsumerAck -- Success --> Done[Delivered]
    ConsumerAck -- Fail --> RetryQueue[Route to Dead Letter Queue (DLX)]
    
    CheckRabbit -- No / Error --> SyncFallback[Fallback: Execute Synchronous Email Dispatch]
    SyncFallback --> Done
```
