# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

React and TypeScript with Vite on the frontend, ASP.NET Core 10 with SQL Server and Entity Framework Core on the backend, organized as a layered modular monolith. For implementation entry points, see `docs/PROJECT_GUIDE_AR.md`.

## Users

- Students and recent graduates who need to build a professional profile, find jobs or internships, apply, track progress, and create a resume.
- Recruiters who need to represent one company, publish opportunities, and review applicants.
- University or career-center representatives who review student affiliation requests, manage their approved student roster, recommend published opportunities to opted-in students, and refer consenting students to employers.
- Administrators who review companies and opportunities and manage platform users and taxonomy.

## Product Purpose

Career Bridge connects early-career candidates with employment and internship opportunities. Success is a complete journey from profile creation and job discovery through company and administrator review, application status updates, and resume PDF download.

## Positioning

Career Bridge combines moderated job publishing with university-selected opportunity recommendations and explainable skill overlap, giving students an early-career discovery path without AI-based ranking.

## Operating Context

The first release serves an Egypt-first audience, with editable text locations and EGP as the default salary currency. Job seekers, recruiters, university representatives, and administrators use role-specific areas of one responsive web application. Arabic is the default language; the product requirements also call for English.

## Capabilities and Constraints

- Public visitors can browse published jobs and internships. Public registration creates only job-seeker or recruiter accounts; administrators provision university-representative accounts.
- Recruiters own one company. Companies begin pending review, and their opportunities remain private until the company and job are approved.
- A candidate can apply once to a published opportunity, attach an owned resume, track status, and withdraw before a final decision.
- A job seeker can privately save published opportunities, see saved items that are still available, recognize withdrawn or expired items without exposing their details, and remove either kind from the list.
- Every signed-in role has a private in-app notification inbox for relevant affiliation, referral, application, and moderation events. Notifications support pagination, unread counts, individual read state, and mark-all-read; the header count refreshes every 60 seconds.
- Students submit their university student ID with an affiliation request and remain outside the roster until a representative approves. The ID is unique within that university and visible only to the student and their university representatives. A representative can remove an approved student; removal clears the affiliation and university consents, blocks new recommendations and referrals, notifies the student, and preserves prior referral history.
- A representative can recommend a published opportunity to opted-in students or refer one approved, consenting student to one published opportunity. The recruiter accepts or declines a referral; acceptance creates an in-app invitation. Only the student's acceptance creates a normal job application with an optional resume.
- A deterministic skill-overlap indicator explains matched and missing skills. It does not rank or select users automatically; jobs without required skills have no percentage score.
- Resume content is structured in the database; generated PDFs are stored outside the web root.
- Live chat, AI recommendations, and native mobile apps are outside the MVP.
- The SRS, system analysis, EERD, and Mapping define and document university affiliation, both recommendation flows, consent, saved opportunities, and private notifications. Keep product and data documentation aligned when those requirements change.
- Notification delivery stays in-app so a local demo does not depend on an external email or push provider. Credentials and secrets are supplied through environment variables or user-secrets.

## Evidence on Hand

Product scope and workflows are documented in `docs/system-analysis.md`, `docs/data-model.md`, `docs/diagrams/`, and both Career Bridge plans. No production users, company endorsements, job listings, testimonials, or brand assets are supplied; the interface must not imply otherwise.

## Product Principles

- Verify role and record ownership on the server for every protected operation.
- Show the public only approved, published, unexpired opportunities.
- Make recommendations explainable and avoid scores when required data is absent.
- Keep student consent and applicant privacy explicit.
- Prefer complete end-to-end workflows over decorative or simulated features.

## Accessibility & Inclusion

Support Arabic and English, right-to-left Arabic layout, mobile and desktop use, keyboard navigation, visible focus, semantic labels, accessible validation messages, and reduced motion.
