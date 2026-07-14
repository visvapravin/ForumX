# ForumX Monorepo

Welcome to the **ForumX** enterprise monorepo. ForumX is a modern, high-performance, multi-tenant Q&A discussion platform built using Spring Boot, React, and PostgreSQL.

## Project Overview

ForumX is designed as a secure, scalable, multi-tenant application where users can create discussions, ask questions, write answers, comment, vote, bookmark, and follow threads. The platform enforces strict security guidelines, modularity, and tenant isolation at both the service and data layers.

## High-Level Architecture

ForumX utilizes a monorepo layout separating frontend and backend modules to optimize compilation, resource sharing, and cross-team development.

```mermaid
graph TD
    Client[React SPA Client] -->|HTTP / JSON| API[Spring Boot REST API]
    API -->|JWT & Tenant Resolution| Auth[Authentication Layer]
    API -->|Multi-Tenant Routing| DB[(PostgreSQL Database)]
```

## Technology Stack

### Backend
- **Core**: Java 21, Spring Boot 3.3.x, Spring Security 6
- **Database**: Hibernate / JPA, PostgreSQL / Neon Database (UUID and bigint indexing)
- **Token Processing**: JJWT 0.12.6, MapStruct 1.5.5.Final
- **Tools**: Lombok, Maven, Flyway (future)

### Frontend
- **Core**: React 18, TypeScript, Vite
- **Styling**: TailwindCSS / CSS Variables
- **State Management**: Redux Toolkit / React Query

---

## Folder Structure

```
ForumX/
├── .github/                  # GitHub workflows, issue & pull request templates
├── backend/                  # Spring Boot 3.x module (Maven)
├── frontend/                 # React 18 / Vite / TS module (Node.js)
├── database/                 # SQL schemas, migration scripts
├── docker/                   # Deployment containers (future)
├── scripts/                  # Development and helper scripts
├── docs/                     # Technical specifications and guides
│   ├── api/                  # OpenAPI / Swagger JSONs
│   ├── architecture/         # System design diagrams
│   ├── backend/              # Java specific configurations
│   ├── database/             # ERDs and schema documentation
│   ├── deployment/           # Production configs
│   ├── frontend/             # Node setup guides
│   └── github/               # Git workflow guidelines
├── README.md                 # Primary project overview
├── CONTRIBUTING.md           # Developer guidelines
├── SECURITY.md               # Vulnerability reporting policies
└── LICENSE                   # MIT License text
```

---

## Backend Modules

The backend resides in `/backend` and exposes a secure REST API. Key sub-modules include:
- `com.forumx.auth`: Authentication Services, DTOs, and mapping layers.
- `com.forumx.security`: JWT Token Provider, Custom User Details, and Request Filters.
- `com.forumx.tenant`: Multi-tenant resolution middleware.

## Frontend Modules

The frontend resides in `/frontend` (React Single Page Application).
- Contains components for Feed, Profile, Questions, and Admin dashboard.

## Database Overview

- Enforces strict tenant separation.
- Primary tables (`users`, `user_profiles`, `refresh_tokens`, `tenants`) use indexing for fast tenant lookup queries.

---

## Getting Started

### Local Development Requirements
- **Java 21**: Verify via `java -version` and ensure `JAVA_HOME` is set to JDK 21.
- **Maven**: Verify via `mvn -version`.
- **Database**: PostgreSQL or Neon Cloud Database.

### Environment Variables
For local execution, copy the template `backend/.env.example` to `backend/.env` and configure the following variables:
- `SPRING_DATASOURCE_URL`: PostgreSQL JDBC connection URL (e.g. `jdbc:postgresql://ep-xxx.neon.tech/forumx?sslmode=require`).
- `SPRING_DATASOURCE_USERNAME`: Database username.
- `SPRING_DATASOURCE_PASSWORD`: Database password.
- `JWT_SECRET`: Base64 encoded secure 256-bit signing key.
- `JWT_ISSUER`: Token issuer identifier.
- `JWT_ACCESS_TOKEN_EXPIRATION`: Access token duration (e.g. `15m`).
- `JWT_REFRESH_TOKEN_EXPIRATION`: Refresh token duration (e.g. `7d`).

### Build & Execution Instructions

From the root directory:

**Backend Build & Compilation**:
```bash
cd backend
mvn clean compile
```

**Running Backend in Development Mode**:
```bash
cd backend
mvn spring-boot:run -Dspring-boot.run.profiles=dev
```

### Running Frontend

```bash
cd frontend
npm run dev
```

---

## Git Workflow

ForumX follows the **Hybrid Git Flow** strategy:
- `main` contains stable, production-ready code only.
- `develop` acts as the integration and testing branch.
- Developers commit to local `feature/*` or `bugfix/*` branches, merge to their designated developer branch (e.g. `dev/backend-visva`), and submit a Pull Request to `develop`.

For more details, see the [Git Workflow Guide](docs/github/repository_setup_guide.md).

## Contributing

We welcome contributions! Please read [CONTRIBUTING.md](CONTRIBUTING.md) to get started.

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
