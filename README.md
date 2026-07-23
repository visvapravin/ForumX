# ForumX Platform

> **Enterprise Multi-Tenant Q&A Forum & Real-Time Support Platform**

Welcome to the **ForumX** platform repository. ForumX is a modern, high-performance, multi-tenant Q&A discussion platform and real-time customer support engine built using **Spring Boot 3**, **Java 21**, **Neon PostgreSQL**, **Upstash Redis**, **CloudAMQP RabbitMQ**, and **Spring STOMP WebSockets**.

---

## 🏗️ Architecture Overview

```mermaid
flowchart TD
    Client["Client Layer (React / Next.js / Postman / WebSocket Tester)"]
    
    subgraph Backend ["Spring Boot 3 Backend Platform"]
        API["REST Controllers & Security (JWT)"]
        Service["Service Layer & Multi-Tenant Resolver"]
        TxEvents["@TransactionalEventListener (AFTER_COMMIT)"]
        STOMP["Spring STOMP WebSocket Gateway"]
    end
    
    subgraph CloudInfra ["Cloud Infrastructure Tier"]
        DB[("Neon PostgreSQL Database\n(Schema & Data Persistence)")]
        Redis[("Upstash Redis\n(Online Presence & Caching)")]
        RabbitMQ[("CloudAMQP RabbitMQ\n(Event Exchanges & Queues)")]
        Mail["Gmail SMTP Server\n(Async Email Dispatch)"]
    end

    Client -->|HTTP REST / JWT| API
    Client <-->|STOMP WebSockets| STOMP
    API --> Service
    Service --> DB
    Service --> Redis
    TxEvents --> STOMP
    TxEvents --> RabbitMQ
    RabbitMQ --> Mail
```

---

## 📚 Technical Documentation Index

Complete production-ready technical guides are maintained in the [`docs/`](docs/) directory:

- 🏗️ **[System Architecture & Design](docs/architecture/system-architecture.md)** — C4 context models, subsystem interaction, STOMP sequence diagrams, Redis presence flows, and resilience specifications.
- 📡 **[API Reference Manual](docs/api/api-overview.md)** — Complete REST API dictionary, request/response contracts, JWT authentication flows, and error response schemas.
- ☕ **[Backend Developer Guide](docs/backend/backend-guide.md)** — Spring Boot 3 & Java 21 engineering standards, package structure, transactional event publisher pattern, and MapStruct mappers.
- 🗄️ **[Database Schema & ERD](docs/database/database-schema.md)** — Entity Relationship diagrams, database tables dictionary, Flyway migration lifecycle, and index optimizations.
- 🚀 **[Production Deployment Guide](docs/deployment/production-deployment.md)** — Cloud deployment topology, environment variable checklist, SSL/TLS security hardening, and Kubernetes liveness/readiness probes.
- 💻 **[Frontend Developer Integration Guide](docs/frontend/frontend-integration.md)** — Complete frontend integration manual, STOMP WebSocket client implementation (`@stomp/stompjs`), chat UI specs, online presence badges, and notification bell specifications.
- 🧪 **[Testing & QA Guide](docs/testing/testing-guide.md)** — Maven test execution commands, integration test suite details, and Postman API collection guide.

---

## 📁 Clean Repository Layout

```text
ForumX/
├── .github/                  # GitHub Issue & PR Templates, Workflows
├── backend/                  # Spring Boot 3.3.x Maven Backend Application
├── docs/                     # Production Technical Documentation & Architecture
│   ├── api/                  # REST API Specification & Schemas (api-overview.md)
│   ├── architecture/         # System Architecture & Diagrams (system-architecture.md)
│   ├── backend/              # Java & Spring Engineering Manual (backend-guide.md)
│   ├── database/             # ER Diagrams & Flyway Migrations (database-schema.md)
│   ├── deployment/           # Production Deployment & Probes (production-deployment.md)
│   ├── frontend/             # Frontend Integration & UI Specs (frontend-integration.md)
│   └── testing/              # Maven Testing & Postman Guide (testing-guide.md)
├── postman/                  # Postman API Collection & Environment Exports
├── websocket-test.html       # Standalone HTML/JS Live STOMP WebSocket Tester
├── README.md                 # Primary Project Readme & Overview
├── CONTRIBUTING.md           # Developer Guidelines & Conventions
├── SECURITY.md               # Security Reporting Policy
└── LICENSE                   # MIT License
```

---

## 🚀 Quick Start for Development

### 1. Requirements
- **Java 21 LTS** (`java -version`)
- **Maven 3.9+** (`mvn -version`)
- Cloud Service Access (Neon PostgreSQL, Upstash Redis, CloudAMQP RabbitMQ)

### 2. Build & Run Backend
```bash
cd backend
mvn clean compile
mvn spring-boot:run
```

### 3. Verification & Health Check
- **API Health**: `http://localhost:8080/actuator/health`
- **Swagger Documentation**: `http://localhost:8080/swagger-ui.html`
