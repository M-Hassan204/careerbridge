# Career Bridge — One-Pass Implementation Instructions

> **Execution directive:** Read this entire file and the existing project documents before changing code. Then implement the complete, working Career Bridge MVP in this repository in one continuous pass. Do not respond with another plan, stop after scaffolding, leave placeholder endpoints, or ask routine clarification questions. Make reasonable decisions using the defaults below, record any material assumptions in the README, and continue until the application is built, verified, and documented. Preserve existing work and inspect `git status` before edits. Do not commit or push changes.

## 1. Product and source of truth

Career Bridge connects university students and recent graduates with jobs and internships. Job seekers create professional profiles, discover suitable opportunities, apply, track application status, and create downloadable resumes. Recruiters manage a company profile, publish opportunities, and review applicants. Administrators review companies and opportunities and manage platform data.

Before implementation, read and reconcile these repository documents:

- `docs/system-analysis.md` — product scope, roles, requirements, workflows, and business rules.
- `docs/data-model.md` — entities, relationships, constraints, and deletion policy.
- `docs/diagrams/eerd.mmd` and `docs/diagrams/use-cases.md` — visual/domain references.
- `docs/Career_Bridge_Plan_EN.md` and `docs/Career_Bridge_Plan_AR.md` — staged project plan.
- Any root `README.md`, `AGENTS.md`, solution, package manifests, and existing source files.

Treat the approved MVP scope and rules in `system-analysis.md` and `data-model.md` as the implementation baseline. If two documents conflict, prefer the more specific business rule in `system-analysis.md`, make the smallest coherent decision, and document the resolution. Keep existing analysis documents intact unless a factual implementation decision requires a clearly labeled update.

The current repository may contain only empty .NET scaffold folders and generated `bin/` or `obj/` output. Inspect actual source files before deciding whether to extend or rebuild anything. Never delete or overwrite useful user-authored files merely to match the suggested layout. Ignore generated output with `.gitignore`.

## 2. Required stack and architecture

### Frontend

- React with TypeScript, built by Vite.
- Bootstrap 5, React-Bootstrap where useful, and Bootstrap RTL styling for the Arabic interface.
- React Router for route structure.
- TanStack Query for API state, caching, and invalidation.
- React Hook Form and Zod for typed forms and client-side validation; repeat all security-sensitive validation on the server.
- Keep API calls in a typed client/service layer. Keep generated or shared API types aligned with the OpenAPI contract.
- Use npm lockfiles and reproducible install/build scripts.

### Backend

- ASP.NET Core Web API on .NET 10 / C# (the repository environment has the .NET 10 SDK). If the target environment lacks .NET 10, use its installed supported LTS release and document the adjustment.
- SQL Server with Entity Framework Core migrations.
- ASP.NET Core Identity for user and password management; role-based authorization and explicit resource-ownership checks.
- OpenAPI/Swagger for local development and API documentation.
- Use maintained, compatible packages only. Avoid adding libraries when the platform already provides the needed behavior.

### Architecture decision

Build a **modular monolith with Clean Architecture**, not microservices. Keep dependencies pointing inward:

```text
CareerBridge.Api  ->  CareerBridge.Application  ->  CareerBridge.Domain
CareerBridge.Infrastructure  ->  CareerBridge.Application + CareerBridge.Domain
CareerBridge.Api  ->  CareerBridge.Infrastructure (composition root only)
```

Recommended solution layout (adapt without moving valuable existing work):

```text
src/
  backend/
    CareerBridge.sln
    Directory.Build.props
    CareerBridge.Domain/
    CareerBridge.Application/
    CareerBridge.Infrastructure/
    CareerBridge.Api/
  frontend/
    package.json
    vite.config.ts
    src/
tests/
  backend/
    CareerBridge.Domain.Tests/
    CareerBridge.Application.Tests/
    CareerBridge.Api.IntegrationTests/
  frontend/
    ...
docs/
```

Layer responsibilities:

- **Domain:** Entities, value objects where useful, enums, invariants, and domain behavior. No dependency on EF Core, ASP.NET, or the UI.
- **Application:** Use cases/application services, input and output DTOs, validation, authorization-relevant checks, pagination contracts, and abstractions for persistence, file storage, and PDF generation. Do not return EF entities from the API.
- **Infrastructure:** EF Core `DbContext` and mappings, Identity persistence, repository/query implementations where they add value, file storage, PDF generation, and external adapters.
- **API:** Thin controllers/endpoints, authentication and authorization configuration, dependency registration, request/response mapping, middleware, and OpenAPI. Controllers must not contain business rules or database queries.
- **Frontend:** Feature-oriented pages/components plus shared API, auth, form, and UI utilities. Do not put all pages and API logic in a single component or file.

Do not create generic repository/unit-of-work layers that merely wrap every EF Core call. Use `DbContext` directly in infrastructure/application handlers where appropriate, and add focused repositories only when they clarify aggregate boundaries or complex queries. Avoid both a monolithic “God service” and one class per trivial line of code.

## 3. Product defaults and decisions

Use these defaults so implementation can proceed without waiting for clarification:

- **MVP language:** Arabic-first UI with right-to-left layout. Centralize user-facing strings so English localization can be added later; do not claim full English UI support unless it is actually implemented.
- **Audience/market:** Egypt-first demo with EGP as the default salary currency, while storing currency as a three-letter code and keeping locations as editable text.
- **Accounts:** Public registration may create only `JobSeeker` or `Recruiter`. Never allow public self-registration as `Admin`. Bootstrap the first admin from environment variables or .NET user-secrets; never commit credentials.
- **Company model:** One recruiter account owns one company in the MVP, matching the current data model.
- **University affiliation:** Require a university-issued student ID to request affiliation; keep it unique within its university and visible only to the student and that university's representatives. Representatives can remove approved students, which clears affiliation and consents, notifies the student, and retains prior referral history.
- **Company review:** A company starts `Pending`. A recruiter may save/edit a draft job while the company is pending, but cannot submit it for public review until the company is approved.
- **Job review:** A job is not public until an admin approves it and it is `Published`. Recruiters can manage only their own company’s jobs.
- **Application status:** `Submitted -> UnderReview -> Accepted | Rejected`; the job seeker may withdraw before a final decision. Enforce valid transitions in the application/domain layer.
- **Recommendations:** Deterministic skill overlap only: matching required skills divided by required skills, multiplied by 100. Return matched and missing skills. Do not show a misleading score when a job has no required skills.
- **Saved jobs:** Treat as optional/future scope because the current analysis excludes the user-facing feature from the MVP. Do not expose a nonfunctional button or endpoint. If you implement it, complete the whole flow and update the scope docs.
- **Email:** Do not require an external email provider for the demo. Make email delivery an optional adapter/configuration, not a reason the local app cannot run.
- **Visual direction:** A focused career navigator for early-career users: professional, optimistic, clear, and credible. Use a restrained “bridge/path to work” motif in small brand details, not stock-photo hero imagery or decorative gradients.

## 4. Backend implementation requirements

### Identity, authentication, and access control

- Implement registration, login, logout, current-user, and CSRF-token endpoints.
- Use ASP.NET Core Identity with a secure `HttpOnly` authentication cookie for the first-party SPA. Configure `Secure` cookies in production, an appropriate `SameSite` policy, exact allowed CORS origins, credentialed requests, and antiforgery validation on unsafe methods. Never store auth tokens in `localStorage`.
- Configure login lockout/rate limiting and password policy. Return `401`/`403` JSON problem responses instead of redirecting API calls to HTML login pages.
- Seed roles idempotently. Create an initial admin only through a configured secret in environment/user-secrets. Never print secrets in logs or commit a real credential.
- Check role **and** record ownership on every protected read or write. A recruiter must not access another company’s applicants by changing an ID; a job seeker must not read another person’s profile, resume, or applications. Never trust a role, owner ID, status, or price supplied by the client.

### Domain and persistence

Implement the entities and relationships in `docs/data-model.md`, including the applicable MVP entities:

- Identity users/roles, job seeker profiles, companies, jobs, categories, and skills.
- University affiliation state, consent flags, and the university-issued student ID on the job seeker profile.
- `UserSkills` and `JobSkills` relationships.
- Educations, experiences, resumes, job applications, and their ownership relationships.
- Optional `SavedJobs` only if its full MVP flow is chosen and documented.

Use Identity’s user tables rather than creating a second, competing password store. Use explicit EF Core configurations and migrations. Add database constraints/indexes for at least:

- Unique normalized email through Identity.
- Unique `(JobId, JobSeekerProfileId)` application pair.
- Composite uniqueness for skill join tables.
- One default resume per job seeker (filtered unique index where supported).
- Valid salary range and sane required lengths/precision.
- Search indexes for job status, category, location, company, and application/profile lookups.
- Restrictive deletion for jobs with applications; close/archive historical jobs instead of cascading away applicant history.

Use UTC `DateTimeOffset` for timestamps, decimal salary fields, and explicit enums/string conversion for status/type values. Apply concurrency protection to mutable job/application status where practical. Do not run migrations automatically against production databases on every startup.

### Application rules and API

- Version the HTTP API under `/api/v1` and publish an OpenAPI document.
- Use request/response DTOs, server-side validation, cancellation tokens for asynchronous I/O, and consistent `ProblemDetails` errors. Do not expose stack traces, secrets, or internal entity fields.
- Implement bounded pagination and stable sorting for job lists and applicant lists; validate filter inputs and avoid returning every row.
- Return consistent JSON casing and document status codes, authentication, permissions, and pagination in OpenAPI.
- Implement endpoints for:
  - Auth: register job seeker/recruiter, login, logout, current user, CSRF token.
  - Public: published job list/search/filter, job detail, public categories/skills as needed.
  - Job seeker: own profile, education, experience, skills, resume CRUD/PDF download, applications, recommendations.
  - Recruiter: own company profile, own jobs/drafts, submit job for review, own job applicants, permitted application status transitions.
  - University representative: review affiliation requests, view student IDs only for their university, remove approved students, and manage only their university's recommendations and referrals.
  - Admin: pending company/job queues, approve/reject with reason, user suspension/reactivation, categories and skills management.
- Keep routes resource-oriented and consistent. Do not build an endpoint that bypasses the business rules just because it is convenient for a screen.
- Use central exception handling, structured logs, and health endpoints. Do not log passwords, auth cookies, resume contents, or unnecessary personal data.

### Resume PDF and file handling

- Store resume content as structured data and generate a downloadable PDF from a maintainable template.
- Place PDF generation behind `IResumePdfGenerator`; select a maintained library whose license permits this educational use and document the selection.
- Place file access behind `IFileStorage`. Local development may use a configured local folder outside web root; production storage must be configurable.
- Validate owner, content type, file size, generated file path, and download authorization. Prevent path traversal. Do not trust a client-supplied storage key.
- A resume used on an application must belong to the applicant. Preserve the application record if a resume is later deleted; clear the optional reference as described in `data-model.md`.

## 5. Frontend implementation requirements

### Routes and user journeys

Implement real, API-connected screens for:

- **Public:** landing page, job search/list, filters, job detail, sign-up, and sign-in.
- **Job seeker:** dashboard, profile (education/experience/skills), job search, recommendations, application history/status, resume builder, PDF preview/download.
- **Recruiter:** company profile/review status, job list, create/edit job, job review state, and applicants/status management.
- **Admin:** overview, pending company queue, pending job queue with approve/reject reason, user status management, categories, and skills.

Suggested route groups:

```text
/
/jobs, /jobs/:jobId
/login, /register/job-seeker, /register/recruiter
/seeker/*
/recruiter/*
/admin/*
```

Use guarded route layouts for usability, but treat backend authorization as the security boundary. After login, route users to the correct area based on the server-returned identity and role. Show company pending/approval status clearly.

### Design system and user experience

- Use Arabic-first content, `<html lang="ar" dir="rtl">`, Bootstrap RTL, and layouts that remain correct when controls, icons, tables, and navigation are mirrored. Isolate any LTR values such as email addresses, URLs, and English identifiers.
- Suggested palette: deep navy `#17364D`, teal `#087E83`, pale mint `#DCEFE8`, warm paper `#F5F6F2`, ink `#1D2B32`, and amber `#E7A64B`. Use accessible contrast and reserve amber for status/highlight, not body text.
- Use IBM Plex Sans Arabic (with a robust local/system fallback) for Arabic typography. Establish consistent type sizes, spacing, focus, and status colors with CSS variables.
- Make job discovery the primary action. Use readable job rows/listings, meaningful hierarchy, filters that collapse well on mobile, clear application status timelines, and role-specific navigation. Avoid turning every section into identical rounded cards.
- Use a small, consistent bridge/path visual motif only where it helps explain progress from profile to skills to application. Do not use generic gradient blobs, placeholder charts, stock imagery, or fake statistics.
- All buttons must perform real actions. Provide loading, success, validation, empty, offline/API-error, forbidden, and not-found states with actionable Arabic copy. Confirm destructive/admin actions.
- Support mobile and desktop, keyboard navigation, visible focus, semantic headings/labels, accessible form errors, reduced motion, and non-color-only status cues. Avoid horizontal overflow at narrow widths.
- Format currency and dates with `Intl`; display EGP as the default and respect the stored currency.

### Frontend code organization

Use feature-based folders, for example:

```text
src/
  app/                 # router, providers, app shell
  features/
    auth/
    jobs/
    seeker/
    recruiter/
    applications/
    resumes/
    admin/
  components/          # small reusable UI primitives
  lib/                 # API client, config, formatting
  types/                # shared/generated API types
```

Keep API calls out of page components, avoid `any`, centralize auth/CSRF handling, invalidate/refetch affected query keys after mutations, and do not hide failed requests. Keep environment variables in `.env.local`; commit only `.env.example` placeholders. Vite variables are public and must never contain secrets.

## 6. One-pass execution stages

Complete the stages in order. Work in vertical slices where useful so each main user journey is connected end to end.

### Stage 0 — Repository inventory and decisions

1. Read the source documents listed above and inspect all existing source/config files and `git status`.
2. Preserve user-authored content and existing local changes. Identify generated `bin/`, `obj/`, and build output; do not treat it as source.
3. Record the stack, defaults, architecture, and any conflict resolution in the README or a short architecture note. Do not add extra planning documents unless they support actual setup/maintenance.

### Stage 1 — Solution foundation

1. Create the backend solution and four projects with correct dependency references.
2. Create the Vite React TypeScript app and install the required frontend packages with lockfile.
3. Add `.gitignore`, `.editorconfig`, environment examples, development scripts, and a root README.
4. Configure local SQL Server access (document both Docker/local connection options; never commit real passwords).
5. Add `/health/live` and `/health/ready`, basic OpenAPI, CORS, and centralized error handling.
6. Verify the empty solution and frontend build before proceeding.

### Stage 2 — Identity and protected shells

1. Implement Identity, role seeding, admin bootstrap, cookie/CSRF/CORS settings, registration, login, logout, and current-user endpoint.
2. Implement protected application shells and role-aware navigation on the frontend.
3. Prove that public registration cannot create an admin and that API routes reject unauthenticated/unauthorized access.

### Stage 3 — Database and domain core

1. Implement domain entities, enums, and invariants for profiles, companies, jobs, applications, and resumes.
2. Implement EF configurations, indexes, delete behavior, initial migration, and idempotent category/skill seed data.
3. Implement profile, education, experience, company, and skill management with ownership rules.
4. Verify migrations can create a clean database from scratch and seed without duplication.

### Stage 4 — Jobs and moderation vertical slice

1. Implement job create/edit/draft/submit-for-review and public list/detail/search/filter/page flows.
2. Implement admin company and job review queues, approval/rejection reasons, and status transitions.
3. Implement matching frontend forms, list/detail pages, empty/error states, and recruiter/admin dashboards.
4. Verify that pending/rejected/closed/expired jobs never appear publicly and recruiters can only edit their own company’s jobs.

### Stage 5 — Applications vertical slice

1. Implement application creation, duplicate prevention at both application and database layers, candidate history, recruiter applicant list, and allowed status transitions.
2. Add pagination and filters for recruiter applications.
3. Implement the full frontend journey and status timeline.
4. Verify applicant privacy and prevent recruiters from accessing other companies’ candidates.

### Stage 6 — Resume builder and skill recommendations

1. Implement structured resume create/edit/default selection and PDF generation/download.
2. Implement authorization and file validation for every resume operation.
3. Implement deterministic skill matching and matched/missing-skill explanations.
4. Integrate resume and recommendations screens; do not show misleading empty-data scores.

### Stage 7 — Admin completion and UI quality

1. Finish admin user suspension/reactivation, taxonomy management, review audit details, and consistent permission/error handling.
2. Complete Arabic RTL responsive UI, visual consistency, keyboard/accessibility behavior, and all loading/empty/error states.
3. Remove dead links, fake data, placeholder pages, console errors, and unused code.
4. If the Impeccable skill is available in the implementation environment, follow its greenfield workflow for the real interface and perform its recommended design/quality review; do not stop implementation to ask routine visual questions.

### Stage 8 — Verification, delivery, and documentation

1. Create automated tests described in section 7 and run all available checks.
2. Fix failures; do not claim a command passed unless it was actually run successfully.
3. Verify a clean database migration/seed, the critical end-to-end user journey, and production frontend build.
4. Update root and docs README files with prerequisites, environment variables, migration steps, run commands, demo setup, project structure, tests, and known limitations.
5. Provide a concise final handoff listing implemented functionality, architecture, run instructions, verification commands/results, and any genuine remaining blocker. Do not leave unfinished work disguised as complete.

## 7. Clean-code and verification bar

### Code quality

- Enable nullable reference types and sensible warnings in .NET; keep frontend TypeScript strict.
- Use async APIs with cancellation tokens for I/O; dispose resources correctly.
- Keep validation close to the boundary and business invariants in the application/domain layer.
- Use dependency injection and constructor injection. Avoid service locator patterns, static mutable state, giant controllers, giant components, and duplicated validation rules.
- Use named constants/options for configuration; validate required settings at startup.
- Format consistently. Add ESLint/Prettier and .NET formatting/analyzers where practical. Add no unexplained `TODO`, empty catch block, mock production data, or disabled security check.
- Keep SQL and EF migrations in source control; exclude build output, local databases, secrets, generated PDFs, and coverage output.

### Required automated checks

Add tests and scripts, then execute what the environment supports:

- **Domain/application unit tests:** role-independent invariants, salary/date validation, job/application status transitions, duplicate application rules, skill-match calculation, and edge cases.
- **API integration tests:** auth/role boundaries, resource ownership, moderation visibility, duplicate applications, application transitions, and validation/error responses. Use a relational test setup; document any environment dependency.
- **Frontend tests:** critical form validation, route guards, loading/error/empty states, and key user interactions using Vitest and React Testing Library or equivalent.
- **End-to-end smoke journey:** recruiter/company setup and job publication (including admin approval), job seeker registration/profile/search/application, recruiter status update, job seeker status check, and resume PDF download. Use Playwright if the environment supports browser automation.
- **Build/static checks:** .NET restore/build/test and frontend install/lint/typecheck/test/build.

Suggested checks (adjust names only to match the actual solution layout):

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

Do not skip verification silently. If Docker, SQL Server, or a browser is unavailable, run all independent checks, state exactly which integration/e2e checks could not run and why, and provide reproducible commands for them.

### Definition of done

- All three roles have complete, working, permission-checked workflows.
- Public visitors can find and view only published opportunities.
- A recruiter can manage only their own company, jobs, and applicants.
- A job seeker can manage only their own profile, resumes, and applications and cannot apply twice to the same job.
- Admin review gates work for companies and jobs; admin cannot be self-assigned through public registration.
- Resume PDF generation/download and skill recommendations work with real persisted data.
- The frontend uses the API rather than hardcoded demo records for application flows.
- Database migrations recreate the database; seed routines are safe to run repeatedly.
- Arabic RTL UI works on narrow and wide screens with usable error, loading, and empty states.
- Builds and available automated checks pass, or unavailable checks are precisely disclosed.
- README setup steps work from a fresh checkout with sample environment configuration.
- No secrets are committed, no user-authored files are lost, and no endpoint or screen needed by the MVP is a stub.

## 8. Scope guardrails

Do not add payments, chat, real-time interviews, AI/LLM recommendations, a native mobile app, or a complex microservice/cloud architecture in this pass. Keep integrations optional, the local demo reproducible, and the code structured so later features can be added without rewriting the core. Prefer a smaller fully working feature over a broad collection of incomplete screens.
