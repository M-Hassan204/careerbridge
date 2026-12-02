# Career Bridge Software Requirements Specification

**Document:** Software Requirements Specification (SRS)
**Version:** 1.2
**Implementation review date:** 3 December 2026
**Status:** MVP scope specification. The implementation addendum distinguishes requirements from verified implementation.

> This document defines the intended MVP. For the current codebase and API, see the [Project Guide](PROJECT_GUIDE_AR.md), [API Reference](API_REFERENCE_AR.md), and [Data Model](data-model.md). A requirement in this document is not, by itself, evidence that a feature has been implemented.

## Project Team

| Name | Role |
|---|---|
| Mohamed Hassan | Team member |
| Ahmed Ali | Team member |
| Ali Rady | Team member |
| Abdullah Osama | Team member |
| Noha | Team member |
| Hamdy Mohamed | Team member |

## 1. Introduction

### 1.1 Purpose

This document defines the functional and non-functional requirements for Career Bridge. The project team and academic reviewers can use it to review the first-release scope, design the user experience and data model, track implementation, and assess acceptance criteria.

### 1.2 Product Scope

Career Bridge is a web platform that connects university students and recent graduates with jobs and internships. Recruiters manage company profiles, opportunities, and applications. University representatives review student affiliation requests, recommend opportunities to students who opted in, and refer consenting students to employers. A student referral becomes an application only after the student accepts the employer's invitation. Platform administrators review companies, opportunities, and accounts.

The first release supports mobile and desktop browsers and Arabic and English interfaces. It includes saved opportunities and an in-app notification inbox. Skill overlap may be shown as a deterministic explanation; it does not rank people or make hiring decisions. Live chat, live interviews, AI recommendations, email, and push notifications are outside the first release.

### 1.3 Terms and Abbreviations

| Term | Definition |
|---|---|
| Job seeker | A student or graduate looking for a job or internship |
| Recruiter | A company representative who manages its profile, opportunities, and applications |
| University representative | An authorized person who reviews student affiliation and manages university recommendations and referrals |
| University opportunity recommendation | A published opportunity shown to approved students who opted in to university recommendations |
| Affiliation request | A student request containing a university student ID and consent, reviewed by a university representative |
| Student referral | A referral of an approved student who consented to share their professional profile with an employer |
| Student invitation | An in-app invitation created after a recruiter accepts a university referral; only the student's acceptance creates an application |
| Skill overlap | A deterministic comparison of a student's skills with a job's required skills; it is not a prediction or hiring guarantee |
| In-app notification | A private message about a workflow update associated with a user account |
| MVP | Minimum viable product |
| SRS | Software Requirements Specification |
| EERD | Enhanced Entity-Relationship Diagram |
| Mapping | Mapping entities and relationships to tables, keys, and constraints |

### 1.4 References

References include the [Arabic SRS](Career_Bridge_SRS_AR.md), [Arabic project plan](Career_Bridge_Plan_AR.md), [English project plan](Career_Bridge_Plan_EN.md), [System Analysis](system-analysis.md), [Data Model](data-model.md), [EERD](diagrams/eerd.mmd), and [Use Cases](diagrams/use-cases.md).

## 2. Overall Description

### 2.1 Product Perspective

The product is a web application with areas for job seekers, recruiters, university representatives, and administrators. Access depends on the signed-in user's role, company ownership, university affiliation, and applicable consent. Public search exposes published opportunities only.

### 2.2 Product Functions

- Register, sign in, and manage account roles.
- Create and update a job-seeker profile, including skills, education, and experience.
- Request university affiliation with a student ID; review, approve, or reject the request; and end an affiliation while retaining required history.
- Record separate consent for receiving university recommendations and sharing a professional profile with employers.
- Create and submit a company profile for review.
- Create and manage job and internship opportunities and submit them for moderation.
- Search and filter opportunities by keywords, category, location, type, and skills.
- Apply to opportunities, track application status, and let recruiters manage applications.
- Create a structured resume and download it as a PDF.
- Let administrators review companies and opportunities, manage users and categories, and suspend accounts.
- Recommend a published opportunity to eligible students at a university.
- Refer a consenting student to an employer; let the recruiter review the referral and, if accepted, invite the student.
- Save opportunities privately and show unavailable saved items without exposing their details.
- Provide each signed-in user with an in-app notification inbox.
- Explain skill overlap when required skills are available; do not automatically rank students or opportunities.
- Provide Arabic and English interfaces for mobile and desktop.

### 2.3 User Classes

| User class | Description | Main permissions |
|---|---|---|
| Visitor | A person who is not signed in | Browse published opportunities and their details; cannot apply |
| Job seeker | A student or graduate | Manage their profile and resumes; request affiliation; search, save, and apply; track applications, referrals, invitations, and notifications |
| Recruiter | A company representative | Manage their company and opportunities; review their applications and university referrals; update application statuses |
| University representative | An authorized university or career-center employee | Review affiliation requests and approved students; recommend opportunities or refer a consenting student to a company |
| Administrator | A platform administrator | Review companies and opportunities; suspend users; manage users, categories, skills, and universities |

### 2.4 Operating Environment

- Responsive web interface for mobile and desktop browsers.
- Arabic right-to-left layout and English left-to-right layout.
- Secure communication between users and the platform.
- Private storage for generated PDF files, with resume data and a file key retained by the system.

### 2.5 Constraints and Assumptions

- Public registration does not grant administrator or university-representative privileges; these roles are assigned through an authorized administrative process.
- Unapproved companies and opportunities are not shown in public search.
- A student affiliation request requires a student ID and student consent. Referring the student to an employer requires separate consent to share the profile.
- The scope includes university recommendations to students and university referrals of consenting students to companies. A student invitation creates an application only when the student accepts it.
- Skill overlap is deterministic and explanatory. It does not select students or opportunities automatically, and no score is shown if required skills are missing.
- Notifications are in-app only; email and mobile push notifications are out of scope.
- Saved opportunities that have been withdrawn or expired can be removed, but their private details are not exposed.

## 3. Functional Requirements

Each requirement below is mandatory for the MVP unless it is explicitly deferred or subject to a team decision.

### 3.1 Accounts and Roles

**SRS-F-01:** The system shall let a user register as a job seeker or recruiter with a unique email address and password.

**SRS-F-02:** The system shall support sign-in and sign-out, and account recovery according to a policy approved by the team.

**SRS-F-03:** The system shall enforce role-based access for protected operations and prevent suspended users from performing operations that are not permitted to them.

**SRS-F-04:** A user shall not be able to assign themselves an administrator or university-representative role through public registration. These roles shall be assigned through an authorized administrative process.

### 3.2 Job-Seeker Profile and University Affiliation

**SRS-F-05:** The system shall let a job seeker add and update their name, location, professional summary, education, experience, and skills, and delete profile items they own.

**SRS-F-06:** The system shall let a student request affiliation with a selected university by entering a university-issued student ID and recording consent before submitting the request.

**SRS-F-07:** The system shall let a university representative review affiliation requests, approve or reject them, record the decision time and an optional note, and notify the student of the result.

**SRS-F-08:** The system shall let the student or an authorized representative end the affiliation according to their permissions. Ending it shall clear the active student ID and university consents, prevent new referrals, retain required history, and notify the student.

**SRS-F-09:** The system shall record two independent consents that can be updated or withdrawn: receiving university opportunity recommendations and sharing the student's professional profile with an employer when referred.

### 3.3 Company Profiles and Opportunity Management

**SRS-F-10:** The system shall let a recruiter create and submit a company profile containing a name, location, industry, website, and description for review.

**SRS-F-11:** The system shall let a recruiter create a job or internship with a title, description, category, location, work mode, required skills, optional closing date, and optional salary.

**SRS-F-12:** The system shall support the opportunity states `Draft`, `PendingReview`, `Published`, `Rejected`, and `Closed`. Only approved and published opportunities shall be visible to the public.

**SRS-F-13:** The system shall let a recruiter manage and submit their company's opportunities for review and shall prevent them from editing another company's opportunities.

**SRS-F-14:** The system shall let an administrator review, approve, reject, or close companies and opportunities, recording a reason when appropriate.

**SRS-F-15:** The system shall let administrators manage accounts, categories, and skills and suspend accounts that violate platform rules.

### 3.4 Search, Applications, and Application Management

**SRS-F-16:** The system shall support keyword search and filters for category, location, opportunity type, and skills across published opportunities, with paginated results.

**SRS-F-17:** The system shall show published opportunity details to visitors and job seekers and shall not expose withdrawn or expired opportunity details publicly.

**SRS-F-18:** The system shall let a signed-in job seeker apply to an opportunity once, attach a resume they own, and optionally include a cover letter.

**SRS-F-19:** The system shall support application states `Submitted`, `UnderReview`, `Accepted`, `Rejected`, and `Withdrawn`, and show the current state to the job seeker and the company's recruiter.

**SRS-F-20:** The system shall let a recruiter review applications for their company's opportunities only and update their states according to the approved transitions.

### 3.5 Resumes

**SRS-F-21:** The system shall let a job seeker create and save a structured resume from their profile data and select a default resume when they have more than one.

**SRS-F-22:** The system shall let a job seeker preview and download their resume as a PDF. Generated files shall be stored in a private, non-public location.

### 3.6 University Recommendations and Referrals

**SRS-F-23:** The system shall let a university representative recommend a published opportunity to approved students affiliated with that university who opted in to university recommendations, individually or as a target group.

**SRS-F-24:** The system shall show an opportunity recommendation only to its target students, including the opportunity, university, and recommendation date. This flow shall not send student data to the employer.

**SRS-F-25:** The system shall let a university representative refer an approved student to an available published opportunity if the student consented to share their profile with employers.

**SRS-F-26:** The system shall prevent referrals of students from another university, students who are not approved, students who withdrew consent, and duplicate referrals of the same student to the same opportunity.

**SRS-F-27:** The system shall let the recruiter who owns the opportunity review and accept or reject its referral. Referral details shall be limited to that recruiter, and relevant parties shall be notified of the decision.

**SRS-F-28:** When a recruiter accepts a referral, the system shall send an in-app invitation to the student. It shall not create an application until the student accepts the invitation.

**SRS-F-29:** The system shall let the student accept or decline an invitation. On acceptance, the student may choose a resume, and the system shall create a regular application without duplicating an existing application.

### 3.7 Saved Opportunities and Notifications

**SRS-F-30:** The system shall let a job seeker save or remove a published opportunity in a private list. Other users shall not be able to read the list.

**SRS-F-31:** The system shall indicate when a saved opportunity is no longer available without showing its details and shall let the job seeker remove the saved reference.

**SRS-F-32:** The system shall provide each signed-in user with a paginated, owner-private in-app inbox for affiliation, referral, invitation, application, and moderation updates.

**SRS-F-33:** The system shall show the unread notification count and let the user mark one notification or all notifications as read.

### 3.8 Language, Skills, and Interface

**SRS-F-34:** The system shall provide Arabic and English interfaces, use right-to-left layout for Arabic and left-to-right layout for English, and retain user-entered text as provided.

**SRS-F-35:** When required skills are available, the system shall show a clear deterministic comparison of matched and missing skills. It shall not show a percentage when requirements are missing or automatically rank people.

**SRS-F-36:** Core features shall work on mobile and desktop. Forms shall provide understandable validation messages and support keyboard navigation.

## 4. External Interface Requirements

### 4.1 User Interface

Required interfaces include registration and sign-in; opportunity search and details; the professional profile and affiliation request; education, experience, and skills; resume creation; saved opportunities; company, application, and referral management; university affiliation, recommendations, and referrals; administration; notifications; and Arabic/English language switching.

### 4.2 Software and File Interfaces

- The system requires a relational data store for accounts, profiles, companies, opportunities, applications, and referrals.
- The system requires file storage for generated PDF resumes.
- The system requires an internal notification inbox. The MVP does not depend on external email or push-notification providers.
- The MVP does not require payment, chat, or video-interview integrations.

### 4.3 Communications Interface

Data shall travel between users and the platform over a secure connection. Passwords and private candidate data shall not be exposed in logs or public pages.

## 5. Data Requirements

### 5.1 Data Entities

The conceptual model includes accounts and roles; universities and their representatives; job-seeker profiles; companies; categories and skills; opportunities; applications and resumes; education and experience; university recommendations and referrals; saved opportunities; and notifications. See the [EERD and Data Model](data-model.md) for relationships and constraints. The implemented Identity table names and schema details may differ from the conceptual model.

### 5.2 Key Relationships

- Each account is associated with one job-seeker profile or one company, depending on its role. The intended university-delegation model may allow a representative to manage multiple universities; the current implementation associates each representative with one university, as noted in the implementation addendum.
- A university may have multiple representatives and student profiles. A student profile retains affiliation status, student ID, request and review times, and two independent consents.
- A company publishes multiple opportunities. Each opportunity belongs to one category and may require multiple skills.
- A job seeker may apply to multiple opportunities, and an opportunity may receive multiple applications.
- An opportunity recommendation links a university, an opportunity, and its creating representative. It is visible only to eligible students who opted in.
- A student referral links a university, a student, an opportunity, and its creating representative. It may be associated with one application after the student accepts the invitation.
- A job seeker may save multiple opportunities. Notifications belong to an individual user account.

### 5.3 Data Quality Rules

- Email addresses shall be unique.
- A job seeker shall not submit duplicate applications to the same opportunity.
- A student ID shall be unique within its university, and a job seeker shall not have more than one active university affiliation.
- A student shall not have duplicate referrals for the same opportunity or duplicate saved entries for an opportunity.
- Accepting a referral invitation shall not create a duplicate application if the student already applied to that opportunity.
- A minimum salary shall not exceed a maximum salary when both are supplied.
- Opportunities and universities with linked history shall not be deleted; they shall be closed or archived.

## 6. Non-Functional Requirements

**SRS-NF-01 Security:** Passwords shall be stored securely, and authentication shall be required for private operations.

**SRS-NF-02 Authorization:** The system shall check user roles and record ownership, preventing recruiters from reading another company's applications and representatives from accessing another university's records.

**SRS-NF-03 Privacy:** A student affiliation shall not be approved without student consent and university review. Consent to receive university recommendations shall be separate from consent to share a profile with an employer. The system shall stop new access and referrals when consent is withdrawn or an affiliation is removed.

**SRS-NF-04 File Protection:** Generated PDFs shall be stored outside public web paths. Downloads shall be limited to the owner or a recruiter authorized through a related application. If file uploads are supported, the system shall validate file type and size before storage.

**SRS-NF-05 Data Integrity:** Applications, referrals, invitations, saved opportunities, and notifications shall be persisted consistently with their required relationships. The system shall prevent orphaned and duplicate records.

**SRS-NF-06 Performance:** Search results shall be paginated rather than loaded in one large response. The team shall estimate demo data volume before setting numeric response-time targets.

**SRS-NF-07 Compatibility:** Core features shall work on mobile and desktop screens. Arabic shall render right-to-left and English left-to-right.

**SRS-NF-08 Usability:** Forms shall use clear labels and validation messages in the selected language and support keyboard navigation and readable contrast.

**SRS-NF-09 Notifications:** Notifications shall be private to their owner. A user shall not read or change another user's notification state.

**SRS-NF-10 Backup:** Backups shall include data and resume files, and the recovery plan shall be reviewed before release or final presentation.

## 7. Business Rules

1. Public registration is limited to job seekers and recruiters. Administrator and university-representative roles are assigned through an authorized administrative process.
2. A company profile begins in `Pending`. A company opportunity is not public until the company and opportunity are approved.
3. A student affiliation request requires a student ID unique within the university and approval by its representative. Removing a student ends the active affiliation, withdraws current university consents, and retains referral history.
4. Consent to receive university recommendations and consent to share a profile with employers are separate and can be withdrawn separately.
5. A job seeker must be signed in to apply and may apply only once per opportunity. An attached resume must belong to that job seeker.
6. Recruiters may review only applications and referrals for their own company's opportunities.
7. A university representative shall not recommend an unpublished opportunity or refer a student who is not approved or affiliated with that representative's university.
8. General opportunity recommendations do not send student data to the employer. Referring a student to an employer requires separate consent.
9. A recruiter accepting a student referral sends an in-app invitation only. Only the student's acceptance creates an application.
10. Only published opportunities may be saved. If an opportunity is closed or expires, its saved reference remains removable but does not reveal its details.
11. Application states are `Submitted`, `UnderReview`, `Accepted`, `Rejected`, and `Withdrawn`. Accepting an invitation shall not create a duplicate application.
12. Opportunity states are `Draft`, `PendingReview`, `Published`, `Rejected`, and `Closed`.
13. Skill overlap is deterministic and explanatory, not an automatic recommendation or employment promise. No score is shown when required skills are absent.
14. Notifications are in-app only in the MVP; email and push delivery are not included.
15. The first release supports Arabic and English.

## 8. Primary Use Cases

### UC-01 Register, Create a Profile, and Request University Affiliation

The job seeker creates an account, completes their profile, education, experience, and skills, then selects a university, enters a student ID, and consents to the affiliation request. The request remains pending until a university representative reviews it.

### UC-02 Review an Affiliation and Manage Student Membership

The university representative reviews pending requests for their university, checks the student ID and information, and approves or rejects the request with an optional note. If an approved affiliation is removed or withdrawn, the active membership and consents end, the student is notified, and prior referral history is retained.

### UC-03 Create a Company and Opportunity and Obtain Approval

The recruiter creates a company profile and opportunity and submits them for review. The administrator reviews both. Only an approved, published opportunity belonging to an approved company is shown publicly.

### UC-04 Search, Apply, and Track an Application

The job seeker searches published opportunities and applies filters, opens an opportunity, selects a resume, optionally adds a cover letter, and submits an application. The system stores one `Submitted` application and displays status changes to its owner.

### UC-05 Manage Company Applications

The recruiter opens applications for their company's opportunities and updates a status using permitted transitions. The job seeker can see the current status and its update time in their account.

### UC-06 Create and Download a Resume

The job seeker creates a resume from structured profile data, previews it, and downloads a private PDF file.

### UC-07 Recommend an Opportunity to Students

The university representative selects a published opportunity and recommends it to approved students at their university who opted in to recommendations. Only target students see the recommendation; their data is not sent to the employer.

### UC-08 Refer a Student to a Company and Respond to an Invitation

The university representative refers an approved student who consented to profile sharing to a published opportunity. The opportunity's recruiter reviews and accepts or declines the referral. If accepted, the system sends an in-app invitation. The student accepts or declines it. Only the student's acceptance creates a regular application, without a duplicate.

### UC-09 Save an Opportunity and Manage the Saved List

The job seeker saves or removes a published opportunity in a private list. If it closes or expires, the system indicates that it is unavailable without showing its details and lets the job seeker remove the saved reference.

### UC-10 Read Notifications

The user opens their private notification inbox, reviews role-relevant updates, and marks one or all notifications as read. The user cannot read another account's notifications.

### UC-11 Administer the Platform

The administrator reviews companies, opportunities, accounts, and categories, approves or rejects content, closes opportunities, or suspends an account. The affected user receives an in-app notification.

## 9. System Acceptance Criteria

- A user can create an account only with an allowed public role and cannot grant themselves an administrative role.
- A student can request affiliation with a student ID; representatives cannot see the student in the approved roster before approval.
- A representative can remove an approved student; active membership and consents end, history remains, and the student is notified.
- A recruiter can publish an opportunity, and the opportunity is public only after administrator approval.
- A job seeker can search and apply once, then see the updated application status.
- A job seeker can download their resume PDF; another user cannot access it without an authorized application relationship.
- A university representative can recommend opportunities only to opted-in students and refer a consenting student to a company without exposing that referral to another company.
- A student referral becomes an application only after the student accepts the company invitation, and duplicate applications are prevented.
- A job seeker can privately save an opportunity and remove an unavailable saved reference without seeing its details.
- Each user sees only their own notifications and can update their read state.
- Available skill comparisons explain overlap without automatic ranking and show no score when required skills are absent.
- The interfaces work in Arabic and English on mobile and desktop.
- The EERD and Mapping reflect the requirements and constraints for uniqueness, ownership, and consent.

## 10. Decisions for Team Approval

| Decision | Current assumption | Team action |
|---|---|---|
| Student ID verification | Unique within a university and reviewed by its representative | Decide whether documents or additional verification are required |
| University representative permissions | Administrative assignment; the target model may support multiple universities | Confirm the assigning authority and the student-profile data representatives can view |
| Referral decisions | Recruiter accepts or declines; student accepts or declines the invitation | Approve terminal states and referral-retry policy |
| Skill comparison | Deterministic and explanatory, with no automatic ranking or recommendation | Approve presentation and behavior when skill data is incomplete |
| Service locations | Free-text location and EGP as the default currency | Confirm Egypt-only or multi-country and city support |
| Opportunity publication | Company and opportunity require administrator review | Set the review target time and publishing permissions |
| Application withdrawal | Withdrawal is permitted before a final decision | Approve the final state transitions |
| PDF storage | Private file storage separate from structured database rows | Select local storage for demos or external storage for production |
| Language review | Arabic and English are in scope | Assign owners for reviewing translations |

The team should approve this document after recording decisions, owners, and target dates.

### Implementation Addendum

The implemented product is a React/TypeScript frontend, an ASP.NET Core 10 API, and SQL Server. See the [Project Guide](PROJECT_GUIDE_AR.md) and [API Reference](API_REFERENCE_AR.md) for implementation entry points and routes. The application uses ASP.NET Core Identity, so the actual account and role tables use the `AspNet*` schema rather than the custom conceptual tables. The implementation also includes `Projects`, `Gender`, and `UserNotifications`; the [Data Model](data-model.md) documents current constraints.

Each university-representative account is currently associated with one university through `UniversityRepresentatives.UserId` and `UniversityId`. Supporting multiple universities for one representative requires changes to the data model and authorization rules, not only a user-interface change.

GPA, projects, certifications, languages, and extended skill fields are part of the saved `ResumeContent`. GPA is not a column on the profile's `Education` entity. Updating profile education does not automatically update saved resume content. The project guide describes PDF generation and local file storage. The repository currently has no tracked test project; the acceptance criteria in this SRS are requirements and are not proof of automated test results.
