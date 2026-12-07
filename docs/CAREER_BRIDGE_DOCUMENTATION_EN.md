# Career Bridge Project Documentation

**Project repository:** [Career Bridge on GitHub](https://github.com/M-Hassan204/careerbridge)

**Arabic first career platform for students, graduates, recruiters, universities, and administrators**  
**Project report for review and presentation — Version 1.2 — December 2026**

> This report explains the project idea, users, implemented features, tools, architecture, development approach, and local setup. It includes runtime screenshots of the application alongside clearly labeled interface concepts. Screens show demo accounts and local sample data; names, counts, and states may differ between runs.

## Contents

1. Executive summary and objectives.
2. Problem, audience, and first release scope.
3. Roles and end to end user journeys.
4. Features, business rules, and privacy.
5. Technology, architecture, and data model.
6. Interface design, runtime screenshots, and presentation guidance.
7. Development process, checks, and local setup.
8. GitHub contribution evidence and its limits.
9. Current limitations, next steps, and references.

## 1. Executive summary

Career Bridge is a web application that helps university students and recent graduates discover jobs and internships, build a professional profile, apply, and follow application updates. Recruiters publish opportunities and review applicants. University representatives review student affiliations, recommend opportunities, and refer consenting students to employers. Administrators review companies and opportunities before publication.

The current stack is React and TypeScript on the frontend, ASP.NET Core 10 on the backend, and SQL Server through Entity Framework Core and ASP.NET Core Identity. The interface supports Arabic and English. Authentication uses an HTTP-only cookie, and state-changing API calls use an anti-forgery token. The repository includes public search, profiles, applications, resumes and PDF generation, saved opportunities, private in-app notifications, university workflows, and administration pages.

**Project value:** The system brings the candidate, employer, university, and review steps into one role-aware workflow. Decisions remain with people. Skill overlap explains matched and missing skills when required skills exist; it does not rank candidates automatically.

This report describes the behavior supported by the current code and distinguishes it from plans and acceptance criteria that have not been verified as completed. It does not claim guaranteed employment, real employer endorsements, or production deployment.

## 2. Problem and project idea

Students and recent graduates may not know where to search for suitable work, how to present their skills, or how to track an application after submitting it. Employers need an organized way to publish opportunities and review applicants. Universities need a way to verify affiliation and connect students with relevant opportunities while respecting student consent and data privacy.

Career Bridge provides one connected path: create a professional profile, discover approved opportunities, save or apply to them, track status updates, and download a resume PDF. It also supports two distinct university workflows: general opportunity recommendations for opted-in students, and individual student referrals to an employer after a separate consent to share the profile.

### What changes for each user?

- Job seekers can work from a searchable list of published opportunities and follow their applications in one account.
- Recruiters submit company and opportunity information for review, then manage their own opportunities and applicants.
- University representatives review affiliation requests and share opportunities or refer eligible students with consent.
- Administrators use queues and catalog tools to review companies, jobs, users, skills, categories, and universities.

The application does not claim that an opportunity will lead to employment. Demo data, when explicitly enabled, is fictional and marked as demo data.

## 3. Objectives and expected acceptance outcomes

- Make published jobs and internships easier to find and filter.
- Let candidates maintain profile data, skills, education, experience, projects, and resume content.
- Give recruiters a controlled publishing workflow and a private applicant workspace.
- Let universities review student affiliation and use two consent-aware opportunity workflows.
- Enforce role, ownership, and consent checks on the server.
- Support Arabic and English layouts on desktop and mobile.

The intended acceptance outcomes include one application per candidate and opportunity, publishing only after company and opportunity approval, private notifications and saved items, and an explicit invitation response before a university referral becomes an application. These are product acceptance goals; their presence in this report does not prove that every scenario has passed automated or end to end testing.

## 4. Users and permissions

| User | Main tasks |
|---|---|
| Visitor | Browse, search, filter, and read details for published opportunities. |
| Job seeker | Manage a profile and resume, request university affiliation, search and save jobs, apply, follow status, read notifications, and respond to invitations. |
| Recruiter | Manage one company profile, create and submit its opportunities, review applicants and resumes, update application status, and review university referrals for the company. |
| University representative | Review affiliations, approve or remove students, recommend published opportunities to opted-in students, and refer consenting students to employers. One representative is linked to one university in the current model. |
| Administrator | Review companies and jobs, suspend or reactivate accounts, manage categories, skills and universities, and create university representative accounts. |

Public registration creates job-seeker and recruiter accounts only. Administrators provision university-representative accounts. The backend checks role and record ownership; hiding a button in React is not treated as authorization.

### Local demo accounts

The README documents optional demo accounts: `recruiter.demo@careerbridge.test`, `university.demo@careerbridge.test`, and `student.demo@careerbridge.test`. The operator sets a local password through `DemoData__Password`; this report does not include a password. The first administrator is provisioned through `Admin__Email` and `Admin__Password`. Demo seeding is opt-in and runs only in Development.

## 5. End to end journeys

### Direct application journey

1. A job seeker registers and adds profile details, skills, education, and experience.
2. A recruiter registers and creates a company profile.
3. The recruiter creates a job or internship and submits it for review.
4. An administrator reviews the company and opportunity. The public search only returns qualifying published opportunities.
5. The job seeker searches or filters, opens the opportunity, and submits one application with an optional owned resume and cover letter.
6. The recruiter reviews applicants for the recruiter’s own company and updates application status.
7. The job seeker follows status changes and notifications in their account.

### University referral journey

1. The student requests affiliation with a university, provides a student ID, and opts in to university recommendations.
2. A representative reviews the request. The backend requires a student ID before approval.
3. To be referred to an employer, the student separately consents to sharing their professional profile.
4. The representative selects an approved student and a published, non-expired opportunity. The server prevents a duplicate referral or referring someone who already applied.
5. The owning recruiter reviews the referral and accepts or declines it. Acceptance sends an in-app invitation; it does not create an application.
6. The student accepts or declines. On acceptance, the student can select an owned resume and the server creates a normal `Submitted` application.

![University student referral workflow](images/documentation/university-referral-flow.png)

A general university recommendation is a separate flow. It shows an opportunity to eligible students and does not share student details with the employer.

### Workflow states

| Record | State transitions |
|---|---|
| Company | Pending → Approved or Rejected. Updating a rejected company returns it to review. |
| Opportunity | Draft → PendingReview → Published or Rejected; a published opportunity can be Closed. |
| Application | Submitted → UnderReview → Accepted or Rejected; the job seeker can withdraw before a final decision. |
| University affiliation | NotRequested → Pending → Approved or Rejected; a rejected request can be submitted again. |
| Student referral | PendingRecruiter → PendingStudent or RecruiterDeclined → StudentAccepted or StudentDeclined. |

The domain and services enforce the allowed transitions. Clients do not directly set database state.

## 6. Features by role

### Job seeker

- Profile headline, summary, location, optional gender, education, experience, projects, and skills.
- Opportunity search by keyword, category, location, type, work mode, and skill.
- Deterministic skill overlap showing matched and missing skills. No score is displayed when the job has no required skills.
- One application per job seeker and opportunity, with an optional owned resume and cover letter; withdrawal before a final decision.
- Private saved-job list. If a saved opportunity becomes unavailable, its details are hidden and the saved marker can be removed.
- Structured resume content, one optional default resume, and downloadable Arabic or English PDF.
- Private inbox for affiliation, referral, invitation, application, and moderation updates.

### Recruiter

- One company profile per recruiter account. A company starts in review.
- Job and internship forms with description, category, location, work mode, required skills, optional salary, and optional deadline.
- Opportunity submission after company approval, and closure for published opportunities.
- Applicant and resume access only for the recruiter’s company; status transitions are checked by the API.
- Review of university referrals linked to opportunities owned by the company.

### University representative

- A representative account is linked to one university in the current data model.
- Review student affiliation requests and student IDs; only approved students appear in the approved roster.
- Remove an approved student. Removal clears the active affiliation and university consents, prevents new university referrals and recommendations, notifies the student, and preserves prior referral history.
- Recommend published opportunities to approved students who opted in.
- Refer one eligible, consenting student to one published opportunity, with duplicate and prior-application checks.

### Administrator

- Dashboard counts for pending companies, pending opportunities, published opportunities, and active universities.
- Company and opportunity review with rejection reasons.
- Account search and suspension or reactivation.
- Management of categories, skills, and universities; creation of university representative accounts.

## 7. Technology and tools

| Area | Technology | Purpose |
|---|---|---|
| Frontend | React 19, TypeScript 5, Vite 8 | Component-based UI and development/build tooling. |
| Routing and data | React Router 8, TanStack Query 5 | Role-aware routes and server-state fetching/cache. |
| Forms | React Hook Form, Zod | Form state and input validation. |
| UI | CSS, Bootstrap 5, Lucide, IBM Plex Sans Arabic | Responsive styling, icons, and Arabic-first typography. |
| Backend | ASP.NET Core 10, C# | REST API, HTTP middleware, and application hosting. |
| Data | SQL Server 2022 or Azure SQL, EF Core 10 | Relational data, constraints, queries, and migrations. |
| Identity | ASP.NET Core Identity | Password hashing, roles, lockout policy, and cookie sessions. |
| PDF | QuestPDF, local file storage | Locally generated resume PDF stored outside the web root. |
| Development | .NET SDK 10, Node.js 22.12+, npm, dotnet-ef | Build, package restore, local hosting, and database migrations. |

### Why these tools?

React and TypeScript provide interactive pages with typed client-side contracts. ASP.NET Core hosts REST endpoints and middleware. EF Core maps domain records to SQL Server and tracks schema changes through migrations. Identity manages passwords and sessions rather than relying on custom password storage. QuestPDF builds resume files locally; the project includes Arabic font files. TanStack Query handles server data, while React Hook Form and Zod structure and validate input.

## 8. Architecture and request flow

The frontend sends JSON requests through feature-specific API clients. Controllers under `/api/v1` pass work to Application services; services apply ownership, role, and domain checks before calling EF Core and SQL Server. Identity manages users and roles. Writes include `X-CSRF-TOKEN` and the HTTP-only session cookie. ResumeService creates a PDF through QuestPDF and stores it outside the public web root.

```text
Browser: React + TypeScript + Router + Query
        │ JSON + session cookie + CSRF header for writes
        ▼
ASP.NET Core API (/api/v1)
  Controllers → Application Services → Domain Rules
        │
        ├─ ASP.NET Core Identity
        ├─ EF Core → SQL Server
        └─ ResumeService → QuestPDF → LocalFileStorage (outside web root)
```

| Layer | Main location | Responsibility |
|---|---|---|
| Frontend | `frontend/src/features`, `api`, `i18n` | Pages, API calls/contracts, language and direction. |
| API | `backend/CareerBridge.Api` | Controllers, auth, CSRF, error and suspension middleware, hosting. |
| Application | `backend/CareerBridge.Application` | Use-case services, DTOs, interfaces, validation and ownership checks. |
| Domain | `backend/CareerBridge.Domain` | Entities, enums, invariants, and state transitions. |
| Infrastructure | `backend/CareerBridge.Infrastructure` | EF Core, Identity, PDF generation, and local file storage. |

![Career Bridge layered architecture](images/documentation/architecture-flow.png)

This is a layered modular monolith. Features do not run as separate HTTP services.

## 9. Data model and privacy

| Data group | Entities | Purpose |
|---|---|---|
| Accounts | ASP.NET Identity `AspNet*`, `JobSeekerProfiles`, `Companies`, `UniversityRepresentatives` | Login, roles, seeker profile, recruiter company, and university mapping. |
| Opportunities | `Categories`, `Skills`, `Jobs`, `JobSkills` | Company opportunities and required skills. |
| Professional profile | `Educations`, `Experiences`, `Projects`, `UserSkills`, `Resumes` | Candidate details and separately stored structured resume JSON. |
| Career workflow | `JobApplications`, `SavedJobs`, `UserNotifications` | Applications, private bookmarks, and private messages. |
| University | `Universities`, `UniversityRecommendations`, `UniversityStudentReferrals` | Affiliation context, general recommendations, and individual referrals. |

### Important data constraints

- Identity enforces unique email addresses.
- `(JobId, ProfileId)` is unique for applications, preventing a duplicate application.
- Student ID is unique within a university when both values are present.
- University/job recommendations and job/student referrals have uniqueness constraints.
- A filtered unique index allows one default resume per seeker profile.
- Salary minimum cannot exceed the maximum; row versions detect conflicting updates.
- A job with applications is retained rather than deleted; closing preserves history.

There is no separate roster table: affiliation, student ID, and current university consents live in `JobSeekerProfiles`. `Education` has no GPA column; optional GPA is part of the separately saved resume content.

### Privacy and access safeguards

- The API checks ownership and role on protected reads and writes.
- A user can read only their own saved jobs and notifications.
- Recommendation consent and employer profile-sharing consent are separate.
- University representatives cannot see private applications or resumes.
- An employer sees a student referral only through the permitted consent and company workflow.
- Unavailable saved jobs do not reveal job details.
- Passwords are handled by ASP.NET Core Identity; secrets are supplied through environment variables or user secrets, not committed to Git.

## 10. Development process and implementation

The repository is organized as four .NET projects (Domain, Application, Infrastructure, and API) plus a React frontend. EF Core migrations define the SQL Server schema. REST controllers and Application services implement the role-specific workflows. React pages use dedicated API clients and bilingual message catalogs.

The feature work represented in the current code includes public opportunity search, candidate profile and resumes, employer opportunity and applicant management, university affiliation/recommendation/referral flows, moderation and catalogs, saved jobs, private notifications, and deterministic skill overlap.

### How the repository work was organized

1. Create the .NET solution and separate the frontend, API, application services, domain, and infrastructure.
2. Model entities, state enums, relationships, constraints, and migrations.
3. Add controller routes, DTO contracts, service logic, and server-side ownership checks.
4. Build public pages and role-specific pages, then wire them to feature API clients.
5. Complete the university flows and their separate consent rules.
6. Add resumes/PDF, saved jobs, notifications, account settings, and admin catalogs.
7. Document local setup, API routes, data model, product goals, and system analysis.

This sequence summarizes the implementation structure, not a precise commit-by-commit schedule. Individual ownership is based on the GitHub record summarized later.

## 11. Application screenshots and interface concepts

The screenshots below were captured from a local application session on December 7, 2026. They cover the public site, job seeker, recruiter, university representative, administrator, and resume export flows. Some screens show demo accounts and local sample data, so names, counts, and states can differ between runs.

### Public site and opportunities

![Arabic home page](images/documentation/Screenshot%202026-12-07%20064516.png)

![English home page](images/documentation/Screenshot%202026-12-07%20064525.png)

### Recruiter workspace

![Recruiter opportunities](images/documentation/Screenshot%202026-12-07%20065220.png)

![Opportunity creation form](images/documentation/Screenshot%202026-12-07%20065236.png)

![Company profile and opportunities](images/documentation/Screenshot%202026-12-07%20065247.png)

### Job seeker workspace

![Job seeker dashboard and recent applications](images/documentation/Screenshot%202026-12-07%20065500.png)

![Skill-matched opportunities](images/documentation/Screenshot%202026-12-07%20065514.png)

![Saved opportunities](images/documentation/Screenshot%202026-12-07%20065525.png)

![Company invitations](images/documentation/Screenshot%202026-12-07%20065533.png)

![Applications](images/documentation/Screenshot%202026-12-07%20065545.png)

![Resume editor](images/documentation/Screenshot%202026-12-07%20065601.png)

![Arabic resume PDF preview](images/documentation/Screenshot%202026-12-07%20065620.png)

![Resume PDF preview using the English template](images/documentation/Screenshot%202026-12-07%20065636.png)

### University workspace

![University dashboard](images/documentation/Screenshot%202026-12-07%20065318.png)

![Approved student roster](images/documentation/Screenshot%202026-12-07%20065327.png)

![University referral tracking](images/documentation/Screenshot%202026-12-07%20065337.png)

![Refer a student or recommend an opportunity](images/documentation/Screenshot%202026-12-07%20065359.png)

### Administrator workspace

![Platform administration dashboard](images/documentation/Screenshot%202026-12-07%20064855.png)

![User account management](images/documentation/Screenshot%202026-12-07%20064913.png)

![University management](images/documentation/Screenshot%202026-12-07%20064927.png)

![Category and skill management](images/documentation/Screenshot%202026-12-07%20064943.png)

### Interface concepts

The following illustrations are concepts based on pages and components in `frontend/src/features` and `frontend/src/components`; they are not screenshots of the running application.

![Concept: public opportunity search](images/documentation/jobs-screen-concept.png)

![Concept: job seeker dashboard](images/documentation/seeker-screen-concept.png)

![Concept: recruiter workspace](images/documentation/recruiter-screen-concept.png)

![Concept: university and admin workspace](images/documentation/operations-screen-concept.png)

## 12. Local setup and run instructions

### Requirements

- .NET 10 SDK.
- Node.js 22.12 or later and npm.
- SQL Server 2022 or Azure SQL. SQL Server in Docker is an alternative if Docker is installed and available.

### Create or update the database

Run PowerShell from the repository root:

```powershell
dotnet tool restore
$env:ConnectionStrings__Default = 'Server=localhost;Database=CareerBridge;Trusted_Connection=True;TrustServerCertificate=True;MultipleActiveResultSets=True'
dotnet tool run dotnet-ef database update --project backend/CareerBridge.Infrastructure --startup-project backend/CareerBridge.Api
```

For another server or login, set `ConnectionStrings__Default` to the appropriate connection string. The checked-in development configuration uses a local SQL Server connection.

### Start the API

```powershell
$env:DemoData__Enabled = 'true'
$env:DemoData__Password = Read-Host 'Set a local demo password'
dotnet run --project backend/CareerBridge.Api --launch-profile http
```

The API listens at `http://localhost:5018`. Demo data is created only in Development, with `DemoData__Enabled=true` and a password that meets the Identity policy. To provision the first administrator, set `Admin__Email` and `Admin__Password` before API startup.

### Start the frontend

In a second PowerShell window:

```powershell
npm ci --prefix frontend
npm run dev --prefix frontend
```

The Vite site listens at `http://localhost:5173` and proxies `/api` and `/health` requests to the local API.

### Build checks documented in the repository

```powershell
dotnet restore backend/CareerBridge.sln
dotnet build backend/CareerBridge.sln -c Release --no-restore
npm ci --prefix frontend
npm run lint --prefix frontend
npm run typecheck --prefix frontend
npm run build --prefix frontend
```

There is currently no tracked test project in the solution. These commands restore/build the code and lint/type-check the frontend; they are not evidence of end-to-end testing.

### Suggested live demonstration order

1. Search and filter the public opportunity list.
2. Sign in as the demo seeker and show the profile, skills, saved jobs, and applications.
3. Open a saved resume and download its PDF.
4. Sign in as the recruiter and show company status, opportunities, applicants, and referrals.
5. Show affiliation review and university recommendations/referrals.
6. Show the admin review queue and catalog management.

Keep passwords off the screen and explain that local sample records are fictional demo data.

## 13. Current limits and future work

- Resume PDFs use local file storage. Production needs private durable storage, secret management, and backups.
- External email and push notifications, live chat, video interviews, and AI recommendations are outside the MVP.
- One university representative is linked to one university in the current data model.
- Requirements and acceptance criteria are not proof that a feature has been tested or deployed.
- The current repository does not include a tracked automated test project.

Possible next steps are to complete a documented manual acceptance walkthrough, add automated tests for permissions and state transitions, and define production storage and backup procedures.

## 14. GitHub contribution record

The public GitHub `main` commit history and pull requests were reviewed on 6 December 2026. This table describes evidence visible in that record; it does not measure effort or cover work outside GitHub.

| Team member / GitHub identity | Evidence in repository | Work visible in the record |
|---|---|---|
| Mohamed Hassan / `M-Hassan204`, commit name `moe's Pc` | Multiple commits and PR merges | Repository structure, skill/category integration, university/admin pages, account settings, resume PDF, and documentation updates. |
| Ahmed Ali / `ahmedali960-creator` | [PR #3](https://github.com/M-Hassan204/careerbridge/pull/3) and multiple commits | Frontend pages, API/service updates, domain entities, company/project migration, and styling. |
| Noha Rabie / `Noha-Rabie` | [PR #2](https://github.com/M-Hassan204/careerbridge/pull/2) and commits | Fix for recruiter job creation/saving, login page edits, and registration gender field. |
| Abdullah Osama / `abdullahShadow` | [PR #5](https://github.com/M-Hassan204/careerbridge/pull/5) | Bilingual UI and resume-language options, plus local launch script. |
| Ali Radi / `Ali-Radi` | [PR #4](https://github.com/M-Hassan204/careerbridge/pull/4) | Category-aware skill filtering across the API and job filters. |
| Hamdy Mohamed | [RP #5](https://github.com/M-Hassan204/careerbridge) | Resolved an issue in the university account linking form, helping make the account linking process clearer and more reliable. |

### Fair follow-up for contributors with little visible evidence

Work should be attributed accurately and backed by reviewable evidence. Useful follow-up work includes fixing a real issue, improving one named workflow, documenting manual validation, or reviewing the bilingual strings. Add each contributor's implementation details after confirming the corresponding work.

## 15. Important project files

| File | What it contains |
|---|---|
| `README.md` | Requirements, local setup, and build/check commands. |
| `PRODUCT.md` | Product scope and constraints. |
| `DESIGN.md`, `frontend/src/styles.css` | Visual system and frontend styles. |
| `docs/PROJECT_GUIDE_AR.md` | Code map and feature flow. |
| `docs/API_REFERENCE_AR.md` | API routes and role access. |
| `docs/data-model.md`, `docs/diagrams/eerd.mmd` | Data model and entity relationships. |
| `docs/Career_Bridge_SRS_AR.md`, `docs/system-analysis.md` | Product requirements and system analysis. |
| `backend/CareerBridge.sln` | Backend solution. |
| `frontend/package.json` | Frontend dependencies and scripts. |

## 16. Conclusion

Career Bridge connects profile creation, opportunity discovery, applications, and status tracking with distinct recruiter, university, and administrator workflows. Its core safeguards are moderation before publication, server-side role and ownership checks, and separate student consents for university recommendations and employer referrals. This report describes the product, implementation, local setup, current limits, and visible GitHub contributions while distinguishing real evidence from planned work.

## Project references

- [Repository README and setup](../README.md)
- [Arabic project guide](PROJECT_GUIDE_AR.md)
- [API reference](API_REFERENCE_AR.md)
- [Data model](data-model.md)
- [System analysis](system-analysis.md)
- [Arabic SRS](Career_Bridge_SRS_AR.md)
