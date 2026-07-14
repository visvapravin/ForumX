# Local Development Startup Checklist

Verify that the local environment is fully configured and ready for authentication integration testing.

- [ ] **Java Version Checked**
  - Run `java -version` and confirm version `17` or `21` is active.
- [ ] **Maven Version Checked**
  - Run `mvn -version` and verify Apache Maven is installed.
- [ ] **Environment Variables Configured**
  - Copy `backend/.env.example` to `backend/.env` and fill in correct database variables, `JWT_SECRET`, etc.
- [ ] **Neon PostgreSQL Reachable**
  - Confirm the backend can reach the Neon PostgreSQL instance specified in `SPRING_DATASOURCE_URL`.
- [ ] **Flyway Migrations Present**
  - Verify if any migration files exist under `db/migration`.
  - *Note*: If no migrations exist, Flyway is disabled temporarily in the `dev` profile, and the schema will auto-generate using Hibernate `create-drop` strategy. **Flyway must be re-enabled after the initial migration file is created.**
- [ ] **Application Starts Successfully**
  - Boot the application using the `dev` profile:
    ```bash
    mvn spring-boot:run -Dspring-boot.run.profiles=dev
    ```
  - Confirm no connection timeouts occur for Redis, RabbitMQ, or Kafka (since their auto-configurations are excluded).
- [ ] **Swagger UI Accessible**
  - Navigate to `http://localhost:8080/swagger-ui/index.html` and verify the REST API documents load.
- [ ] **Health Endpoint Returns UP**
  - Query `http://localhost:8080/actuator/health` and verify the status is `"UP"`.
