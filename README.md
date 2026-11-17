# Career Bridge

Career Bridge connects university students and recent graduates with jobs and internships. Job seekers manage profiles, save opportunities, apply, follow application status, and build downloadable resumes. Recruiters manage company opportunities and university referrals. University representatives review affiliation requests, manage approved students, and refer consenting students to employers. Administrators review companies and jobs.

The project is an Arabic-first, right-to-left React application backed by an ASP.NET Core 10 modular monolith and SQL Server. Public registration is limited to job seekers and recruiters. An administrator provisions university representatives.

## Requirements

- .NET 10 SDK
- Node.js 22 or newer and npm
- SQL Server 2022 or Azure SQL; local Windows SQL Server works with the development settings

## Start locally

1. Create the local database from the checked-in EF Core migration:

   ```powershell
   dotnet tool restore
   $env:ConnectionStrings__Default = 'Server=localhost;Database=CareerBridge;Trusted_Connection=True;TrustServerCertificate=True;MultipleActiveResultSets=True'
   dotnet tool run dotnet-ef database update --project src/backend/CareerBridge.Infrastructure --startup-project src/backend/CareerBridge.Api
   ```

   Development defaults use the same local SQL Server connection. Set `ConnectionStrings__Default` for another server or SQL login.

   Alternatively, run SQL Server 2022 in Docker. Choose a strong local password when prompted; it stays in this PowerShell session and is not written to the repository:

   ```powershell
   $env:CAREER_BRIDGE_SA_PASSWORD = Read-Host 'Set a local SQL Server password'
   docker run --name careerbridge-sql -e ACCEPT_EULA=Y -e MSSQL_SA_PASSWORD=$env:CAREER_BRIDGE_SA_PASSWORD -p 1433:1433 -d mcr.microsoft.com/mssql/server:2022-latest
   $env:ConnectionStrings__Default = "Server=localhost,1433;Database=CareerBridge;User Id=sa;Password=$env:CAREER_BRIDGE_SA_PASSWORD;Encrypt=True;TrustServerCertificate=True;MultipleActiveResultSets=True"
   dotnet tool run dotnet-ef database update --project src/backend/CareerBridge.Infrastructure --startup-project src/backend/CareerBridge.Api
   ```

   Stop the container with `docker stop careerbridge-sql`. Docker retains its data in the container; use a named volume if you need it to persist when the container is removed.

2. Start the API:

   ```powershell
   $env:DemoData__Enabled = 'true'
   $env:DemoData__Password = Read-Host 'Set a local demo password'
   dotnet run --project src/backend/CareerBridge.Api --launch-profile http
   ```

   The API listens on `http://localhost:5018`. OpenAPI is available at `/openapi/v1.json`; readiness and liveness are at `/health/ready` and `/health/live`. Demo data is created only when the API runs in Development and `DemoData__Enabled` is `true`. Set a password of at least 10 characters with uppercase, lowercase, and a digit; the same password is used for all demo accounts and is read from this PowerShell session, never stored in the repository. Leave the flag unset or set it to `false` to run without demo accounts.

3. Install and start the frontend:

   ```powershell
   npm ci --prefix src/frontend
   npm run dev --prefix src/frontend
   ```

4. To provision the first administrator, set both `Admin__Email` and `Admin__Password` before the first API start in step 2. If the API is already running without an administrator, stop it and restart it after setting these values. In PowerShell:

   ```powershell
   $env:Admin__Email = 'admin@example.test'
   $env:Admin__Password = Read-Host 'Enter an administrator password'
   dotnet run --project src/backend/CareerBridge.Api --launch-profile http
   ```

   The password must meet the Identity policy. The API creates the administrator at startup when both values are configured. Public registration cannot create administrator or university-representative accounts. The opt-in demo accounts are:

   - Recruiter: `recruiter.demo@careerbridge.test`
   - University representative: `university.demo@careerbridge.test`
   - Student: `student.demo@careerbridge.test`

   All three use the `DemoData__Password` value from step 2. The demo student's sample university ID is `CB-DEMO-2026-001`. The demo company, university, job, recommendation, resume, and sample application are fictional and labeled as demo data. Seeding is idempotent and does not reset existing demo-account passwords or restore a university affiliation that was removed.

## Checks

```powershell
dotnet restore src/backend/CareerBridge.sln
dotnet build src/backend/CareerBridge.sln -c Release --no-restore
dotnet test src/backend/CareerBridge.sln -c Release --no-build
npm ci --prefix src/frontend
npm run lint --prefix src/frontend
npm run typecheck --prefix src/frontend
npm run test --prefix src/frontend -- --run
npm run build --prefix src/frontend
```

API integration tests create and delete uniquely named `CareerBridge_Test_*` databases on the local SQL Server. To use another server, set `CAREERBRIDGE_TEST_SQL_SERVER`. The test login needs permission to create and drop those test databases. Tests never reuse the development `CareerBridge` database.

## Project layout

- `src/backend`: Domain, Application, Infrastructure, API, and SQL Server migrations.
- `src/frontend`: React/TypeScript application.
- `tests/backend`: domain, application, and API integration tests.
- `docs`: product analysis, data model, diagrams, and project plan.
- `PRODUCT.md`: implementation scope and product truth.

## Decisions and limits

- `system-analysis.md` names a university representative role and bilingual experience, while the original data model omits university entities and the implementation directive specifies an Arabic-first MVP. The implementation follows the more specific system analysis for the role and represents its recommendation workflow in the domain model; the UI is Arabic-first with centralized translations and only claims English support where it is implemented.
- University affiliation requests include a university student ID, unique within that university and visible only to the student and its representatives. University representatives can remove approved students; removal clears affiliation and consents, disables new recommendations and referrals, notifies the student, and retains prior referrals as history.
- University affiliation and employer referral use separate student consents. The company sees the agreed professional details only after the student opts into referrals. Recruiter acceptance creates an in-app student invitation; no email delivery is configured.
- Saved opportunities are private to the signed-in job seeker. Only published opportunities can be saved; unavailable items remain removable in the saved list without exposing withdrawn job details.
- All roles have a private in-app notification inbox for student affiliation, recruiter referral decisions, applications, and moderation outcomes. The unread badge refreshes every 60 seconds; email and push delivery are not configured.
- MVP recommendation scores are deterministic skill overlap and explain matched and missing skills. They are not AI predictions or hiring guarantees.
- Resume PDFs are generated locally and stored outside the public web root. Production deployments should configure a durable private storage adapter and secrets provider.
- External email delivery is not included in this MVP.
