# ForumX – Production Deployment & Infrastructure Guide

> **Production Topology, Environment Variables, Security Hardening, and Health Monitoring**

---

## 1. Production Deployment Topology

```mermaid
graph TD
    Internet([Internet Users & Clients]) --> Cloudflare[Cloudflare CDN / WAF]
    Cloudflare --> Ingress[Ingress Controller / Load Balancer]

    subgraph AppTier ["Application Tier (K8s / Container Cluster / AWS ECS / Railway)"]
        AppNode1["ForumX Backend Instance 1"]
        AppNode2["ForumX Backend Instance 2"]
    end

    subgraph ManagedCloudTier ["Managed Cloud Services Tier (Cloud-First)"]
        NeonDB[("Neon Cloud PostgreSQL\n(Serverless DB, TLS 1.3)")]
        UpstashRedis[("Upstash Cloud Redis\n(Session Presence, TLS)")]
        CloudAMQP[("CloudAMQP Cloud RabbitMQ\n(Cluster Node, AMQPS 5671)")]
        GmailSMTP["Gmail SMTP Server\n(Outbound Verification Emails)"]
    end

    Ingress --> AppNode1
    Ingress --> AppNode2

    AppNode1 --> NeonDB
    AppNode1 --> UpstashRedis
    AppNode1 --> CloudAMQP
    AppNode1 --> GmailSMTP

    AppNode2 --> NeonDB
    AppNode2 --> UpstashRedis
    AppNode2 --> CloudAMQP
    AppNode2 --> GmailSMTP
```

---

## 2. Environment Variables Checklist

For production deployments, pass the following environment variables to the container or application process:

```bash
# ---------------------------------------------------------------
# Core Application Settings
# ---------------------------------------------------------------
SPRING_PROFILES_ACTIVE=prod
SERVER_PORT=8080

# ---------------------------------------------------------------
# Database – Neon PostgreSQL (Pooled SSL Connection String)
# ---------------------------------------------------------------
SPRING_DATASOURCE_URL=jdbc:postgresql://ep-example-123456.ap-southeast-1.aws.neon.tech/neondb?sslmode=require
SPRING_DATASOURCE_USERNAME=forumx_prod_user
SPRING_DATASOURCE_PASSWORD=YourSecureNeonPasswordHere

# ---------------------------------------------------------------
# Redis – Upstash Cloud Redis (SSL Enabled)
# ---------------------------------------------------------------
FORUMX_REDIS_ENABLED=true
FORUMX_REDIS_HOST=national-liger-179032.upstash.io
FORUMX_REDIS_PORT=6379
FORUMX_REDIS_PASSWORD=YourUpstashPasswordHere
FORUMX_REDIS_SSL=true

# ---------------------------------------------------------------
# Message Broker – CloudAMQP RabbitMQ (AMQPS)
# ---------------------------------------------------------------
FORUMX_MESSAGING_ENABLED=true
FORUMX_MESSAGING_HOST=puffin.rmq2.cloudamqp.com
FORUMX_MESSAGING_PORT=5671
FORUMX_MESSAGING_USERNAME=bjqdpchc
FORUMX_MESSAGING_PASSWORD=YourCloudAmqpPasswordHere
FORUMX_MESSAGING_VIRTUAL_HOST=bjqdpchc
FORUMX_MESSAGING_SSL=true

# ---------------------------------------------------------------
# Security & JWT Token Secrets
# ---------------------------------------------------------------
APP_SECURITY_JWT_SECRET=QXOD/DAudr+HAihW+OyEhRlp47+XzvBpLrPzbNTbDhR7MqQSTxSImzckXajMAWTjsECRmHJXbyM4IGuLCgqZqQ==
APP_FRONTEND_BASE_URL=https://app.forumx.com
WEBSOCKET_ALLOWED_ORIGINS=https://app.forumx.com
```

---

## 3. Production Health Monitoring & Probes

ForumX exposes Spring Boot Actuator health probes for Kubernetes readiness and liveness checks:

```mermaid
flowchart LR
    K8s[Kubernetes / Health Checker] --> LivenessProbe["GET /actuator/health/liveness"]
    K8s --> ReadinessProbe["GET /actuator/health/readiness"]
    
    LivenessProbe --> LivenessStatus{Process Alive?}
    LivenessStatus -- Yes --> HTTP200_1[200 OK]
    
    ReadinessProbe --> CheckDB{Neon DB Connected?}
    CheckDB -- Yes --> CheckRedis{Upstash Redis Connected?}
    CheckRedis -- Yes --> HTTP200_2[200 OK - Ready for Traffic]
```

### Probes Endpoints:
- **Liveness Probe**: `GET http://localhost:8080/actuator/health/liveness`
- **Readiness Probe**: `GET http://localhost:8080/actuator/health/readiness`
- **Full Health Status**: `GET http://localhost:8080/actuator/health`
