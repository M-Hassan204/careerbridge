# Career Bridge Project Plan

> This is a scope and delivery plan; its week-by-week schedule is a planning estimate, not a live project status. For implemented technology and workflows, start with the [project guide](PROJECT_GUIDE_AR.md) and [run instructions](../README.md). Planned test or deployment work is not evidence that it has been completed.

## 1. Project Overview and Goal

**Career Bridge** is a web platform that helps university students and recent graduates find jobs and internships, connect with the labor market, and prepare stronger applications.

The platform addresses common challenges: not knowing where to start, difficulty finding relevant opportunities, and uncertainty about the skills employers expect.

### User types

- **Job seeker:** A student or graduate looking for a job or internship.
- **Recruiter or company:** Publishes opportunities and reviews applications.
- **University or career-center representative:** Recommends relevant jobs and internships to students and supports their career search.
- **Administrator:** Manages users, companies, jobs, and platform content.

**Current scope decisions:** The first release is a web application for phones and computers with Arabic and English interfaces. It supports two university flows: recommending opportunities to students and referring a consenting student to a company. Recruiter acceptance sends an in-app invitation; only the student's acceptance creates an application.

## 2. First Release Scope (MVP)

Start with these core features:

1. Account creation and sign-in based on user type.
2. Create and update a job seeker profile, request university affiliation with the university-issued student ID, and obtain student consent and university approval.
3. Create a company profile.
4. Publish and manage job and internship opportunities.
5. Search and filter opportunities by field, location, and opportunity type.
6. Apply to opportunities and track application status.
7. Create a basic resume and download it as a PDF.
8. Admin dashboard to review companies and jobs and manage users.
9. Let a university representative review affiliation requests and approved students, recommend opportunities to consenting students, or refer a consenting student to a company.
10. Let job seekers privately save published opportunities and use an in-app notification inbox.
11. Show deterministic, explainable skill overlap when enough data is available; do not rank candidates automatically or use AI recommendations.

Defer live interviews, chat, external email or push notifications, and AI-based recommendations to a later release. University opportunity recommendations and student referrals remain human-selected; skill overlap is informational only.

## 3. Phased Implementation Plan

The schedule below assumes approximately 12 weeks. Adjust it to match the project duration and team size.

| Phase | Timing | Main work | Deliverable |
|---|---:|---|---|
| 1. Problem discovery | Week 1 | Identify student, graduate, and university needs; review similar solutions | Research summary, problem statement and goals, and a draft opportunity-recommendation flow |
| 2. Requirements and scope | Week 2 | Define MVP features, university/recruiter/job-seeker roles, permissions, and user scenarios | Requirements and use cases |
| 3. User experience design | Weeks 3–4 | Map screen flows, create prototypes, and review them | Wireframes and UI designs |
| 4. System and data design | Week 4 | Define system components, tables, relationships, and permissions | Database ERD and system design |
| 5. Project foundation | Week 5 | Set up the project, database, authentication, and permissions | Runnable initial version |
| 6. Job seeker features | Weeks 6–7 | Profile, search, applications, status tracking, and resume creation | Job seeker flow |
| 7. Company features | Week 8 | Company profile, job publishing, and application management | Recruiter flow |
| 8. Administration and university workflows | Week 9 | Review companies, jobs, and affiliations; manage the platform; recommend opportunities, refer students, and handle invitations | Admin, university, recruiter, and student flows |
| 9. Testing and refinement | Week 10 | Test scenarios, fix defects, and review security and usability | Stable release |
| 10. Deployment, documentation, and presentation | Weeks 11–12 | Deploy the project, prepare sample data, document the system, and prepare the presentation | Submission-ready project |

### Phase 1: Problem discovery

**Research questions:** How do students and recent graduates find jobs and internships? What makes it difficult to find relevant opportunities? How should universities review student affiliations, recommend opportunities, and refer consenting students to employers?

**Suggested starting sample:** 5–6 university students, 3–4 recent graduates, and 2–3 university career-center or alumni-services representatives. If possible, add one recruiter interview to understand employer requirements. This is a small discovery sample, not a statistical survey.

**Phase deliverables:** Interview summary, problem statement and goals, needs by user group, prioritized needs, a brief review of similar solutions, and reviewed flows for university recommendations and consent-based student referrals.

### Phase 2: Requirements

Write clear scenarios for each user type, for example:

- As a student, I want to create a profile and search for a suitable internship.
- As a recruiter, I want to publish a job and review applications.
- As a university representative, I want to review affiliation requests, recommend opportunities, and refer consenting students to companies.
- As a job seeker, I want to save opportunities and follow my invitations and notifications.
- As an administrator, I want to review jobs before they become visible to users.

Define application statuses, such as **Applied, Under review, Accepted, and Rejected**.

### Phase 3: Interface design

Design the main screens before implementation:

- Sign-up and sign-in.
- Home page and opportunity listings.
- Job or internship details.
- Job seeker profile.
- Resume builder.
- Company dashboard and application management.
- University dashboard for affiliations, opportunity recommendations, and student referrals.
- Saved opportunities, in-app notifications, and student invitations.
- Admin dashboard.

### Phase 4: Database and system design

Suggested database entities:

- Users
- Universities
- UniversityRecommendations
- UniversityStudentReferrals
- UniversityRepresentatives
- JobSeekerProfiles
- Companies
- Jobs
- Applications
- Skills
- UserSkills
- Resumes
- SavedJobs
- UserNotifications
- Categories

Map the relationships between entities and define who can read or update each type of data.

### Phases 5 and 6: Job seeker features

Start with account creation, the profile, and linking the student to their university with consent and the university-issued student ID, then add search, filters, and applications. The ID is unique within the university and visible only to that university's representatives. A representative can remove an approved student, which clears the active affiliation and consents, notifies the student, and preserves earlier referral history. Job seekers should be able to add education, skills, and experience; create a resume from a ready-made template and download it as a PDF; and track the status of each application.

### Phase 7: Company features

Companies can create a profile and publish opportunities with a title, description, location, opportunity type, and required skills. They can review applicants and university referrals. Accepting a referral sends an invitation; it does not apply on the student's behalf.

### Phase 8: Administration and university recommendations

The admin dashboard should support reviewing companies and jobs, suspending accounts that violate platform rules, and managing job and skill categories. University representatives review affiliation requests, approve or remove students while preserving referral history, recommend opportunities to students who opted in, and refer students to employers only when they separately consented to share their professional profile.

Keep the opportunity and student selections with university staff, recruiters, and students. A deterministic skills comparison may explain matching and missing skills to the student, but it does not rank or automatically select people. Show no score when a job has no required skills. Do not share the profile with a company before the student's separate referral consent; only the student's acceptance of an invitation creates an application.

## 4. First Release Completion Criteria

The first release is ready when this end-to-end scenario works:

1. A student creates an account, adds their skills and university-issued ID, and requests affiliation with consent.
2. A company creates a job or internship opportunity.
3. An administrator reviews and approves the opportunity.
4. A university representative reviews and approves the student affiliation, then recommends an opportunity or refers a consenting student to a company.
5. The recruiter reviews the referral. If accepted, the student receives an in-app invitation and accepts or declines.
6. The student finds the opportunity or accepts the invitation and submits at most one application.
7. The company reviews the application and updates its status; the student follows updates through the application and notification inbox.
8. The student privately saves opportunities and creates and downloads a resume.

## 5. Testing and Quality Assurance

At minimum, test the following:

- Sign-in and permissions for every user type.
- University ID validation, representative approval/removal, student notice, reapplication, and referral-history retention.
- The separate recommendation and employer-referral consent choices.
- Recruiter referral decisions, student invitation responses, and duplicate-application prevention.
- Creating, editing, and reviewing job listings.
- Search and filters returning correct results.
- Applying to a job and handling duplicate applications according to your decision.
- Application status changes appearing for both parties.
- Resume download and the accuracy of its contents.
- Saving/removing opportunities, unavailable-item privacy, and notification ownership/read states.
- Using the site on phones and computers.
- Handling missing data and invalid input.

## 6. Team Responsibilities

Assign responsibilities based on team size and experience:

- **Analysis and design:** Requirements, use cases, and interface design.
- **Frontend:** Website pages and user interactions.
- **Backend:** APIs, authentication, and permissions.
- **Database:** Tables and relationships.
- **Testing and documentation:** Test scenarios, documentation, and presentation preparation.

One person can own more than one area, but assign a clear owner and due date to every feature. Integrate the work regularly.

## 7. Risks and Mitigations

- **Feature creep:** Keep the first-release scope fixed and record extra ideas for a later phase.
- **Too few sample opportunities:** Prepare realistic sample company and job data for the demo.
- **Referral complexity:** Keep opportunity recommendations and student referrals manually selected with separate consent checks; use skill overlap only as an explanation.
- **Delayed team integration:** Merge work regularly and review the integrated system every week.
- **Privacy and permissions:** Collect only necessary data and define permissions for each user type clearly.

## 8. Future Enhancements

After the first release, consider adding:

- Email or push notifications when a relevant opportunity is posted; the first release covers in-app workflow updates only.
- Company reports on applicant numbers.
- Learning resources for skill gaps.
- Interview practice or skill assessments.
- Additional languages if needed.

## 9. Suggested Final Submission

The final submission should include a deployed or runnable version, sample accounts for all four user types, sample university, company, and job data, concise system and database documentation, and a presentation that explains the problem, the solution, and an end-to-end user scenario.
