# ForumX Application Startup Checklist

Verify that the local environment and application are fully configured and running before commencing integration testing.

- [ ] **Java 21 / 17 Installed**
  - Run `java -version` in terminal. It should return version `17` or `21` (or newer).
- [ ] **JAVA_HOME Configured**
  - Verify that the `JAVA_HOME` environment variable points to the path of your active JDK installation directory.
- [ ] **PostgreSQL / Neon Reachable**
  - Ensure your database instance is active and reachable via standard CLI or visual tools (e.g. pgAdmin, DBeaver) on the specified port.
- [ ] **application.yml Configured**
  - Check that `backend/src/main/resources/application.yml` contains correct JDBC credentials, dialet dialect classes, and multi-tenant flags.
- [ ] **JWT Secrets Configured**
  - Ensure `app.security.jwt.secret` is populated with a secret key that is at least 256 bits (32 bytes) long and encoded in base64.
- [ ] **Maven Compilation Successful**
  - Run the compilation build check and verify that it results in a success:
    ```powershell
    mvn clean compile
    ```
- [ ] **Spring Boot Starts Successfully**
  - Start the application using your IDE or run the Maven plugin command:
    ```powershell
    mvn spring-boot:run
    ```
  - Verify the logs show: `Started ForumxApplication in X seconds`.
- [ ] **Swagger UI Reachable**
  - Navigate to `http://localhost:8080/swagger-ui/index.html` or `http://localhost:8080/swagger-ui.html` on your browser.
  - Verify that the OpenAPI documentation renders successfully.
- [ ] **Database Connection Verified**
  - Confirm in the boot logs that the Hikari connection pool initialized successfully and connected to PostgreSQL.
