# ForumX – Backend Developer & Engineering Guide

> **Spring Boot 3, Java 21, Event-Driven Architecture & Code Conventions**

---

## 1. Backend Layer Architecture

```mermaid
graph TD
    subgraph ControllerLayer ["1. Controller Layer (@RestController)"]
        Controllers["REST Controllers (DTO Validation, Swagger Annotations)"]
    end

    subgraph ServiceLayer ["2. Service Layer (@Service)"]
        BusinessLogic["Business Logic & Domain Validation"]
        TxBoundary["@Transactional Boundary"]
    end

    subgraph MapperLayer ["3. Mapping Layer (MapStruct / Component)"]
        Mappers["DTO <-> Entity Mappers"]
    end

    subgraph EventLayer ["4. Event Layer (Spring & RabbitMQ)"]
        AppPublisher["ApplicationEventPublisher"]
        TxListener["@TransactionalEventListener (AFTER_COMMIT)"]
        RabbitPublisher["EventGateway (CloudAMQP)"]
        StompGateway["RealtimeGateway (STOMP WebSocket)"]
    end

    subgraph DataLayer ["5. Persistence & Cache Layer"]
        Repositories["Spring Data JPA Repositories (PostgreSQL)"]
        RedisGateway["RedisGateway (Upstash Redis)"]
    end

    Controllers --> BusinessLogic
    BusinessLogic --> Mappers
    BusinessLogic --> Repositories
    BusinessLogic --> RedisGateway
    BusinessLogic --> AppPublisher
    AppPublisher --> TxListener
    TxListener --> StompGateway
    TxListener --> RabbitPublisher
```

---

## 2. Package Structure & Modular Organization

```text
com.forumx
├── auth                   # Authentication, User, Role, Password Reset, Verification Tokens
├── answer                 # Forum Answer management & Voting connections
├── bookmark               # Question & Answer bookmarking
├── comment                # Hierarchical comments
├── mail                   # Email service abstraction (Gmail SMTP)
├── messaging              # RabbitMQ configuration, EventGateway, AMQP Exchanges/Queues
├── moderation             # Report management & Content moderation
├── notification           # In-app notifications & Async notification dispatchers
├── presence               # Real-time online presence, heartbeat, & Redis session tracking
├── question               # Forum Questions, Tags, Categories, Search indexing
├── redis                  # Redis infrastructure configuration, Lettuce pooling, & Pub/Sub
├── security               # Spring Security configuration, JWT filters, CustomUserDetails
├── support
│   ├── chat               # Support Ticket Live Chat (Entities, STOMP Event Publishers)
│   ├── queue              # Support Ticket Queue management
│   └── ticket             # Support Ticket lifecycle & Assignment
├── tenant                 # Multi-tenant context resolver & tenant entities
├── vote                   # Upvote / Downvote logic
└── websocket              # STOMP WebSocket Gateway, Handshake interceptors, Sessions
```

---

## 3. Transactional Event Publisher Pattern

To guarantee that real-time WebSocket events and RabbitMQ messages are **only sent when database transactions successfully commit**, ForumX implements the Transactional Event Publisher pattern:

```mermaid
sequenceDiagram
    autonumber
    participant Controller as REST Controller
    participant Service as Business Service
    participant DB as Neon PostgreSQL
    participant EventPublisher as ApplicationEventPublisher
    participant Listener as TransactionalEventListener
    participant Rabbit as CloudAMQP Broker
    participant WebSocket as STOMP Gateway

    Controller->>Service: Execute business method
    Service->>DB: Perform SQL writes / updates
    Service->>EventPublisher: publishEvent(DomainEvent)
    
    note over Service,DB: Transaction Commit Window
    
    alt Transaction Commits
        Service-->>Controller: Return Success DTO
        EventPublisher->>Listener: Trigger @TransactionalEventListener(phase = AFTER_COMMIT)
        Listener->>WebSocket: Push to STOMP Topic
        Listener->>Rabbit: Publish to AMQP Exchange
    else Transaction Rolls Back
        DB-->>Service: Transaction Exception / Rollback
        note over Listener: Event Listener is SKIPPED (No stale messages published!)
    end
```

---

## 4. Coding Conventions & Best Practices

1. **Explicit DTO Mapping**: Entities are never exposed directly to REST clients. All request and response objects use dedicated DTOs mapped via MapStruct or component mappers.
2. **Standardized Exception Handling**: Exceptions are caught by `GlobalExceptionHandler` and mapped to uniform `ApiErrorResponse` payloads.
3. **Multi-Tenant Scoping**: All database queries and Redis presence lookups must be scoped to the active tenant ID provided by `TenantResolver`.
