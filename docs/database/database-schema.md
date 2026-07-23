# ForumX – Database Schema & Data Dictionary

> **Neon PostgreSQL Entity Relationship (ER) Models, Flyway Migration Rules & Index Strategy**

---

## 1. Entity Relationship (ER) Diagram

```mermaid
erDiagram
    TENANTS ||--o{ USERS : "owns"
    TENANTS ||--o{ QUESTIONS : "owns"
    TENANTS ||--o{ TICKETS : "owns"
    
    USERS ||--o{ USER_ROLES : "has"
    USERS ||--o{ QUESTIONS : "creates"
    USERS ||--o{ ANSWERS : "creates"
    USERS ||--o{ VOTES : "casts"
    USERS ||--o{ TICKETS : "creates"
    USERS ||--o{ CHAT_MESSAGES : "sends"

    QUESTIONS ||--o{ ANSWERS : "contains"
    QUESTIONS ||--o{ QUESTION_TAGS : "tagged"
    TAGS ||--o{ QUESTION_TAGS : "associates"

    TICKETS ||--o{ CHAT_SESSIONS : "opens"
    CHAT_SESSIONS ||--o{ CHAT_MESSAGES : "contains"

    USERS {
        bigint id PK
        string username
        string email
        string password_hash
        bigint tenant_id FK
        boolean enabled
        timestamp created_at
    }

    TENANTS {
        bigint id PK
        string name
        string slug UK
        timestamp created_at
    }

    QUESTIONS {
        bigint id PK
        string title
        text content
        bigint author_id FK
        bigint tenant_id FK
        int vote_count
        timestamp created_at
    }

    ANSWERS {
        bigint id PK
        text content
        bigint question_id FK
        bigint author_id FK
        boolean is_accepted
        timestamp created_at
    }

    TICKETS {
        bigint id PK
        string subject
        text description
        string status
        string priority
        bigint creator_id FK
        bigint assigned_to_id FK
        bigint tenant_id FK
        timestamp created_at
    }

    CHAT_SESSIONS {
        bigint id PK
        bigint ticket_id FK
        bigint tenant_id FK
        bigint customer_id FK
        bigint moderator_id FK
        string status
    }

    CHAT_MESSAGES {
        bigint id PK
        bigint session_id FK
        bigint sender_id FK
        text content
        string message_type
        string delivery_status
        timestamp created_at
    }
```

---

## 2. Database Migration Lifecycle (Flyway)

```mermaid
flowchart LR
    Dev[Developer Adds Migration SQL] --> File[src/main/resources/db/migration/V{Version}__{Name}.sql]
    File --> Boot[Spring Boot Application Startup]
    Boot --> Flyway[Flyway Migration Engine]
    Flyway --> CheckSchema{Schema Up to Date?}
    CheckSchema -- No --> ExecuteSQL[Execute Delta Migration Scripts on Neon PostgreSQL]
    ExecuteSQL --> UpdateHistory[Update flyway_schema_history Table]
    CheckSchema -- Yes --> Ready[Database Schema Validated & Ready]
```

---

## 3. Core Tables & Indexing Strategy

| Table Name | Primary Key | Foreign Keys | Key Indexes | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `tenants` | `id` | None | `uk_tenants_slug` | Multi-tenant organization boundaries |
| `users` | `id` | `tenant_id` | `idx_users_email_tenant`, `idx_users_username` | Platform users & credentials |
| `questions` | `id` | `tenant_id`, `author_id` | `idx_questions_tenant_created`, `idx_questions_author` | Forum question posts |
| `answers` | `id` | `question_id`, `author_id` | `idx_answers_question_id` | Question answers & replies |
| `tickets` | `id` | `tenant_id`, `creator_id` | `idx_tickets_tenant_status`, `idx_tickets_assigned` | Customer support tickets |
| `chat_sessions` | `id` | `ticket_id`, `tenant_id` | `idx_chat_sessions_ticket` | Live chat session headers |
| `chat_messages` | `id` | `session_id`, `sender_id` | `idx_chat_messages_session_id` | Individual chat messages |
