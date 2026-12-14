# Local demonstration

The project can be run locally with the included H2 profile. From the project directory, run:

```powershell
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=local"
```

Open <http://localhost:8081> in a browser. The local database is stored in `data/kyrgyzfood`.

To bootstrap an administrator account, set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in the environment before starting the application. The password must contain at least eight characters. Do not commit real credentials to the repository.

To run the test suite:

```powershell
.\mvnw.cmd test
```

The Spring context test uses the `local` profile so it does not require a PostgreSQL server.
