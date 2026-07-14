# Runtime Validation Checklist

Use this checklist to verify the correct local startup and operational status of the ForumX application.

- [ ] **Java 21 Installed**
  - Run `java -version` and ensure Java 21 or higher is on the path.
- [ ] **Maven Configured for Java 21**
  - Verify that Maven executes using Java 21. If using multiple JDKs, set `JAVA_HOME` pointing to the JDK 21 directory.
- [ ] **`.env` Configured**
  - Verify that `backend/.env` exists and contains correct variables for `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD`, and `JWT_SECRET`.
- [ ] **Neon Database Reachable**
  - Confirm connection to Neon PostgreSQL works and that the JDBC connection url includes `sslmode=require` if required by the cloud host.
- [ ] **Spring Boot Starts Successfully**
  - Run `mvn spring-boot:run` under the `dev` profile.
  - Confirm the logs end with `Started ForumxApplication in X.XXX seconds`.
- [ ] **Hikari Connection Pool Initialized**
  - Verify the log shows: `HikariPool-1 - Start completed.` or `ForumXHikariPool - Start completed.`
- [ ] **Hibernate Initialized**
  - Verify the logs show DDL generation and statement execution mapping for all tables (under `ddl-auto: create-drop` in the dev profile).
- [ ] **Swagger UI Reachable**
  - Access `http://localhost:8080/swagger-ui/index.html` via browser or client. The API interactive dashboard must load correctly.
- [ ] **Actuator Health Endpoint returns UP**
  - Query `GET http://localhost:8080/actuator/health` and verify the status is `"UP"`.
