# ForumX Runtime Startup & Local Verification Guide

This guide describes how to configure, run, and verify the ForumX backend application in your local environment.

---

## 1. Startup Steps

### Step 1: Configure Environment Variables
Copy the template `backend/.env.example` to `backend/.env` and configure the following variables (e.g. for Neon PostgreSQL):
```env
SPRING_PROFILES_ACTIVE=dev
SPRING_DATASOURCE_URL=jdbc:postgresql://ep-xxx.neon.tech:5432/forumx?sslmode=require
SPRING_DATASOURCE_USERNAME=my_neon_user
SPRING_DATASOURCE_PASSWORD=my_neon_password
JWT_SECRET=my_super_secure_base64_encoded_signing_key_here_32_bytes_min
JWT_ISSUER=ForumX
JWT_ACCESS_TOKEN_EXPIRATION=15m
JWT_REFRESH_TOKEN_EXPIRATION=7d
```

### Step 2: Verify Java 21 & Maven
Ensure JDK 21 is configured on your system:
```bash
java -version
mvn -version
```

### Step 3: Compile and Launch the Application
In your terminal, navigate to the `backend/` directory and execute:
```bash
mvn clean compile
mvn spring-boot:run
```

---

## 2. Expected Startup Logs

Upon a successful startup, you should see the following logs output in the console:
- **Hikari Connection Pool**: `HikariPool-1 - Start completed.` or `ForumXHikariPool - Start completed.`
- **Hibernate Schema Generation**: Table DDL lines showing schema creation (due to `ddl-auto: create-drop`).
- **Tomcat Boot**: `Tomcat initialized with port 8080 (http)`
- **OpenAPI Doc Mapping**: `Initializing SpringMvc servlet 'dispatcherServlet'` and `SpringDoc OpenAPI Starter WebMvc UI mapped to /swagger-ui/index.html`
- **Application Startup Status**: `Started ForumxApplication in X.XXX seconds (process running for X.X)`

---

## 3. Swagger & Health Validation

### Swagger UI Verification
To verify the REST API documents and trigger integration test calls:
- Navigate to: **`http://localhost:8080/swagger-ui/index.html`** or **`http://localhost:8080/swagger-ui.html`**
- Check that the `Authentication` tag appears with POST `/api/v1/auth/register`, `/api/v1/auth/login`, `/api/v1/auth/refresh`, and `/api/v1/auth/logout`.

### Health Check Endpoint
Query the Spring Actuator health endpoint:
- **Request**: `GET http://localhost:8080/actuator/health`
- **Expected Success Response (200 OK)**:
```json
{
  "status": "UP"
}
```

---

## 4. Common Startup Failures & Resolutions

### `BeanCreationException` / `UnsatisfiedDependencyException` / `NoSuchBeanDefinitionException`
- **Cause**: Spring Boot cannot resolve a constructor dependency (e.g. `TenantResolver`).
- **Resolution**: Confirm that the `@Component` annotated `HttpTenantResolver` class exists in `com.forumx.tenant.resolver` and is covered by package scanning.

### Failed to Bind Properties
- **Cause**: Missing or incorrectly formatted properties in `.env` or `application.yml` (e.g. binding duration strings to Java `Duration` properties).
- **Resolution**: Verify that `JWT_ACCESS_TOKEN_EXPIRATION` is set to standard ISO-8601 or Spring Boot duration formats (e.g. `15m`, `7d`).

### Database Authentication Failure
- **Cause**: Incorrect database URL, username, or password configured in `.env`.
- **Resolution**: Test database access directly via visual clients (pgAdmin, DBeaver) using the same connection parameters.

### Missing Tables
- **Cause**: JPA `ddl-auto` is set to `validate` while the database is empty.
- **Resolution**: In development profile (`dev`), ensure `spring.jpa.hibernate.ddl-auto` is set to `create-drop` to automatically create tables.

### Port Already in Use
- **Cause**: Another service or Java process is running on port `8080`.
- **Resolution**: Kill the running process, or configure a different port in `.env` by adding `SERVER_PORT=8081`.

### Flyway Migration Failure
- **Cause**: No migrations exist in `db/migration`, causing Flyway to fail initialization.
- **Resolution**: Ensure `spring.flyway.enabled` is temporarily set to `false` in `application-dev.yml` (or the dev profile block in `application.yml`). Re-enable Flyway only after the initial migration file is created.

---

## 5. Startup Logging Review & Security

To prevent leakage of sensitive configuration keys, ensure that the application's logging configuration never outputs passwords, JWT secret keys, HTTP cookies, or authentication tokens to log output or Actuator endpoints.

### Recommended Log Levels (`application-dev.yml`)
- `root`: `INFO`
- `com.forumx`: `DEBUG` (to trace user logins and tenant resolution steps)
- `org.springframework.security`: `INFO`
- `org.hibernate.SQL`: `DEBUG`
