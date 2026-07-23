# ForumX – Testing & Quality Assurance Guide

> **Test Architecture, Execution Workflows, Mocking Strategies, and Postman API Collection**

---

## 1. Test Architecture & Execution Lifecycle

```mermaid
flowchart TD
    BuildTrigger[Developer / CI Pipeline Trigger] --> TestPhase[Maven Test Execution]
    
    subgraph UnitTests ["Unit & Service Level Tests"]
        ServiceTest["ChatServiceTest / PresenceServiceTest"]
        SecurityTest["ChatSecurityIntegrationTest"]
    end

    subgraph IntegrationTests ["Integration Tests (Mocked Cloud Services)"]
        RealtimeTest["ChatRealtimeIntegrationTest"]
        QueueTest["SupportQueueRealtimeIntegrationTest"]
        NotificationTest["NotificationEmailIntegrationTest"]
    end

    TestPhase --> UnitTests
    TestPhase --> IntegrationTests
    
    IntegrationTests --> Report[Generate Surefire Test Reports]
    Report --> StatusCheck{All Tests Pass?}
    StatusCheck -- Yes --> BuildPass[BUILD SUCCESS]
    StatusCheck -- No --> BuildFail[BUILD FAILURE]
```

---

## 2. Running Backend Tests via Maven

### **Run Full Test Suite**
```bash
mvn test
```

### **Run Specific Integration Test Classes**
```bash
mvn test -Dtest=ChatRealtimeIntegrationTest
mvn test -Dtest=PresenceRealtimeIntegrationTest
```

### **Run Quick Compilation Check (No Test Execution)**
```bash
mvn test-compile
```

---

## 3. Postman API Test Workflow

```mermaid
sequenceDiagram
    autonumber
    actor Dev as QA / Developer
    participant Postman as Postman Collection
    participant App as Spring Boot Backend

    Dev->>Postman: Select 01 Authentication -> Login User
    Postman->>App: POST /api/v1/auth/login
    App-->>Postman: 200 OK (JWT accessToken)
    
    note over Postman: Auto-sets {{accessToken}} global environment variable

    Dev->>Postman: Select 03 Support Tickets & Chat -> Send Chat Message
    Postman->>App: POST /api/v1/chat/111/messages
    App-->>Postman: 201 Created (Message ID=37)

    Dev->>Postman: Select 04 Search & Notifications -> Get Online Presence
    Postman->>App: GET /api/presence/online
    App-->>Postman: 200 OK (onlineUsers list from Redis)
```
