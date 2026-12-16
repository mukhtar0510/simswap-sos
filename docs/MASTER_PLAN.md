# SIMSwap SOS --- Master Project Plan

**Document type:** Product, engineering, delivery and pitch master plan\
**Status:** Working plan / build specification\
**Product:** SIMSwap SOS\
**Primary market:** Nigeria\
**Core promise:** Help people respond to suspected or confirmed
unauthorized SIM replacement by turning scattered information into a
clear, evidence-backed recovery process.

------------------------------------------------------------------------

## 1. Executive summary

SIMSwap SOS is a digital-identity incident-response platform. It helps a
person organize what happened, preserve relevant evidence, understand
which accounts may depend on their phone number, and follow a structured
recovery process using verified official guidance.

The product is not a telecom network detector, bank-security system, or
account-recovery authority. It does not independently detect a SIM swap,
reverse a SIM replacement, freeze an account, access a provider's
internal systems, or guarantee that an account will be recovered. It
supports the user in taking the right next steps through official
channels.

**Product thesis:** When a phone number is compromised, the person
affected should not have to figure out the response process from scratch
while under pressure.

**Positioning line:** "When your phone number is compromised, your
digital identity shouldn't be helpless."

The product should be built around trustworthy incident handling---not
around presenting an AI chatbot as the product.

## 2. Problem and opportunity

A phone number can be used as a recovery or verification method for
multiple digital services. If a person suspects that their SIM has been
replaced without authorization, loses access to their number, or
experiences a related incident, they may struggle to:

-   Establish and record what happened.
-   Preserve timestamps, provider messages, complaint references and
    other evidence.
-   Work out which services may depend on the affected number.
-   Find the right official reporting and escalation route.
-   Explain the incident consistently to a provider or regulator.
-   Track what has been reported, what is pending and what has been
    resolved.

SIMSwap SOS aims to reduce this confusion by providing one guided
incident workspace.

### 2.1 Initial user groups

1.  **Individual consumers:** People who suspect unauthorized SIM
    replacement or loss of access to their number.
2.  **Small businesses:** Owners or staff who use a phone number for
    business communications and account recovery.
3.  **Potential institutional users:** Fintechs, service providers or
    consumer-support organizations that may later use structured
    incident intake or referral workflows.

The first release should focus on individuals. Institutional workflows
should be treated as a later validation track, not assumed demand.

### 2.2 Key commercial risk

A SIM-related incident may be infrequent for an individual user. That
can make a one-time consumer subscription difficult to sell. Validate
distribution and willingness to pay before committing to a consumer-only
revenue model. Partnerships or institutional distribution may eventually
be more viable, but they require separate discovery and validation.

## 3. Product goals and non-goals

### 3.1 Goals for the MVP

-   Make it easy to create and classify an incident.
-   Let users record an incident timeline and attach supporting
    evidence.
-   Extract useful facts from supplied evidence with clear uncertainty
    labels.
-   Create an editable, prioritized recovery checklist.
-   Show official sources behind regulatory or provider guidance.
-   Help users prepare complaint drafts for review and manual
    submission.
-   Let users track actions and incident status.
-   Keep sensitive information out of the product wherever it is not
    necessary.

### 3.2 Explicit non-goals

The MVP will not:

-   Detect SIM replacement directly from telecom infrastructure.
-   Claim that an incident is confirmed unless the user supplies
    reliable confirmation.
-   Reverse or block a SIM replacement.
-   Freeze bank accounts, wallets or other services.
-   Log into a user's bank, email, telecom or social accounts.
-   Collect passwords, PINs, OTPs, BVN, full card details or bank login
    credentials.
-   Automatically submit complaints or contact providers on the user's
    behalf.
-   Promise recovery, response times or regulatory outcomes.
-   Present AI-generated statements as official legal or regulatory
    decisions.

## 4. Incident categories and terminology

Use clear categories throughout the interface and data model:

  -------------------------------------------------------------------------------
  Internal value                  User-facing label       Meaning
  ------------------------------- ----------------------- -----------------------
  `suspected_sim_swap`            Suspected unauthorized  The user has warning
                                  SIM replacement         signs but no reliable
                                                          confirmation yet.

  `confirmed_unauthorized_swap`   Provider-confirmed      The user has evidence
                                  unauthorized            from the provider or
                                  replacement             another reliable
                                                          source.

  `lost_or_stolen_phone`          Lost or stolen phone    The device is missing;
                                                          this is not
                                                          automatically a
                                                          SIM-swap incident.

  `network_outage`                Network or service      Loss of service may
                                  outage                  have an ordinary
                                                          network explanation.

  `unsure`                        I'm not sure            The user needs help
                                                          classifying the event.
  -------------------------------------------------------------------------------

Never turn a suspicion into a confirmed incident merely because an AI
model thinks it is likely. Keep user-reported facts, extracted facts and
system interpretations separate.

## 5. Product scope and feature plan

### 5.1 Guided incident intake

Collect only the minimum information needed to help the user:

-   Incident category.
-   Mobile network/provider, if known.
-   Approximate date and time, with timezone or an explicit "not sure"
    option.
-   What the user noticed, in their own words.
-   Whether the provider has confirmed anything.
-   Whether the user can currently access the phone number.
-   Optional complaint/reference number.

Use progressive disclosure. Do not overwhelm a stressed user with a long
form at the start.

### 5.2 Evidence vault

Allow users to attach relevant files or enter evidence manually.
Examples include provider notifications, complaint acknowledgements,
screenshots of service messages and written notes.

For every item, store:

-   File or evidence type.
-   User-provided description.
-   Upload timestamp.
-   Original event timestamp, if known.
-   Extracted text, if processing is enabled.
-   Extraction confidence and review state.
-   Source attribution: user-entered or extracted.

The interface must make it clear that extraction can be wrong and that
the user should review important details.

### 5.3 Incident timeline

Build a chronological timeline from user-entered events and reviewed
evidence. Each event should retain its origin and confidence.

Examples of event types:

-   Loss of service noticed.
-   Provider contacted.
-   Provider response received.
-   Complaint reference recorded.
-   Account recovery action completed.
-   Follow-up required.

Do not silently infer missing dates or events.

### 5.4 AI incident summary

Generate a structured summary containing:

-   What the user reported.
-   What evidence is available.
-   What remains uncertain.
-   What has already been done.
-   What information is missing.
-   Suggested next steps, each linked to a source or clearly marked as
    general guidance.

The summary should distinguish **reported**, **extracted**, **verified
from an official source**, and **inferred** information.

### 5.5 Digital Identity Dependency Map

Let users manually record services that they believe depend on the
affected phone number. Possible groups:

-   Banking and financial services.
-   Primary email.
-   Social accounts.
-   Messaging services.
-   Shopping and delivery accounts.
-   Work or school services.
-   Other services.

This is a user-maintained checklist, not an automated scan of the user's
accounts. Never ask the user to enter credentials or verification codes.

### 5.6 Recovery action plan

Create a prioritized list of actions based on the incident category and
the current information. Each action should include:

-   Action title.
-   Why it matters.
-   Official destination or source.
-   Information the user may need to prepare.
-   Status: `not_started`, `in_progress`, `completed` or `blocked`.
-   Optional notes and completion date.

The plan should prioritize contacting the relevant provider through
official channels and securing dependent accounts through their official
recovery processes. Avoid giving instructions that bypass account
security.

### 5.7 Complaint draft generator

Generate editable complaint drafts using only the facts available in the
incident record and current verified source material.

Drafts should: - Identify unknown or missing details instead of
inventing them. - Avoid unsupported legal conclusions. - Include
incident dates and complaint references only when supplied. - Be
reviewed and edited by the user. - Be submitted manually by the user
through an official channel.

### 5.8 Source-backed knowledge centre

Maintain a curated knowledge base of official material, especially
relevant Nigerian regulator and provider guidance.

Each source record should include: - Issuing organization. -
Document/page title. - Official URL. - Publication or update date, if
available. - Date last checked. - Relevant excerpt or chunk. - Topic
tags. - Whether the source is current, superseded or needs review.

The AI must retrieve relevant source passages and cite them in the
interface. If no reliable source is found, it must say so and avoid
making a definitive claim.

**Important verification requirement:** Any specific regulator process,
complaint deadline, provider response window or escalation rule must be
checked against the current official document before it is presented as
current guidance. Do not treat previously discussed response-time
figures as guaranteed service levels.

### 5.9 Incident progress and closure

Provide a dashboard showing: - Current incident status. - Completed and
outstanding actions. - Latest timeline events. - Evidence attached. -
Complaint drafts. - Follow-up notes. - Closure summary.

Suggested incident statuses:

`draft` → `submitted` → `analyzing` → `action_required` → `in_progress`
→ `awaiting_response` → `resolved` → `closed`

Also support `failed_analysis` and a retry path. Status changes should
be controlled by deterministic application logic, not free-form model
output alone.

## 6. User journeys

### Journey A --- Suspected unauthorized SIM replacement

1.  User opens SIMSwap SOS.
2.  User chooses "Suspected unauthorized SIM replacement."
3.  User records what happened and when.
4.  User adds relevant evidence, if available.
5.  System builds a draft timeline and summary.
6.  User reviews and corrects extracted details.
7.  System creates a prioritized action checklist with official sources.
8.  User follows the official provider and account-recovery channels.
9.  User records responses and updates action statuses.
10. User closes the incident when appropriate.

### Journey B --- Confirmed unauthorized replacement

1.  User selects the confirmed category.
2.  User records how confirmation was received and adds the relevant
    reference or evidence.
3.  System labels the confirmation source and date.
4.  System creates a source-backed response checklist.
5.  User prepares and reviews complaint drafts where needed.
6.  User submits complaints manually and records acknowledgements.
7.  User tracks outstanding actions and records the outcome.

### Journey C --- Unclear loss of service

1.  User selects "I'm not sure."
2.  System asks a small number of clarifying questions.
3.  System avoids assuming a SIM swap.
4.  User receives general, source-backed guidance on checking with the
    provider through official channels.
5.  The incident can be reclassified if reliable new information becomes
    available.

## 7. Technical architecture

### 7.1 Recommended stack

  -----------------------------------------------------------------------
  Layer                   Technology              Responsibility
  ----------------------- ----------------------- -----------------------
  Web application         Next.js App Router,     Pages, layouts and
                          React, TypeScript       client interactions

  Styling                 Tailwind CSS            Responsive UI and
                                                  design system

  Backend                 Next.js Route Handlers  Validation,
                          / server-side modules   authorization and
                                                  business logic

  Database                Supabase PostgreSQL     Users, incidents,
                                                  actions, events and
                                                  knowledge metadata

  Authentication          Supabase Auth           User sessions and
                                                  identity

  File storage            Supabase Storage,       Evidence files
                          private buckets         

  AI                      LLM with structured     Extraction,
                          outputs                 summarization and draft
                                                  generation

  Retrieval               PostgreSQL full-text    Search official
                          search and/or vector    knowledge sources
                          search                  

  OCR                     Document/image text     Extract text from
                          extraction service      supported evidence

  Hosting                 Vercel                  Application deployment

  Source control          GitHub                  Shared codebase and
                                                  review workflow
  -----------------------------------------------------------------------

Keep provider-specific AI and OCR code behind server-side adapters so
that models or vendors can be changed without rewriting product logic.

### 7.2 High-level architecture

``` text
Browser
  |
  v
Next.js UI (React + TypeScript)
  |
  v
Next.js Route Handlers
  |-- Authentication and authorization
  |-- Input validation
  |-- Incident workflow service
  |-- Evidence processing service
  |-- AI orchestration service
  |-- Knowledge retrieval service
  |
  +---- Supabase Auth
  +---- PostgreSQL
  +---- Private Storage
  +---- OCR / LLM provider
  +---- Curated official knowledge sources
```

### 7.3 Core engineering principle

Use deterministic code for permissions, status transitions, validation,
deadlines, audit events and action completion. Use AI for extracting,
organizing, summarizing and drafting. AI must not decide authorization
or perform privileged actions.

## 8. Suggested repository structure

``` text
simswap-sos/
├── app/
│   ├── (auth)/
│   │   ├── login/
│   │   └── signup/
│   ├── (dashboard)/
│   │   ├── dashboard/
│   │   ├── incidents/
│   │   ├── incidents/new/
│   │   ├── incidents/[incidentId]/
│   │   ├── knowledge/
│   │   └── settings/
│   ├── api/
│   │   ├── incidents/
│   │   ├── evidence/
│   │   ├── analysis/
│   │   ├── recovery-plan/
│   │   └── complaints/
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   ├── ui/
│   ├── incidents/
│   ├── evidence/
│   ├── timeline/
│   └── recovery/
├── lib/
│   ├── supabase/
│   ├── auth/
│   ├── validation/
│   ├── incidents/
│   ├── evidence/
│   ├── ai/
│   ├── knowledge/
│   └── security/
├── types/
├── supabase/
│   ├── migrations/
│   └── seed/
├── docs/
│   ├── PRODUCT_SPEC.md
│   ├── API_CONTRACT.md
│   ├── SECURITY_AND_PRIVACY.md
│   └── DECISIONS.md
├── tests/
├── .env.example
├── package.json
└── README.md
```

This is a suggested structure, not a requirement to create every folder
on day one. Keep modules small and create folders when their
responsibilities are implemented.

## 9. Data model

Use UUID primary keys, timestamps and foreign keys. Apply row-level
security (RLS) so a user can access only records they own or are
explicitly authorized to access.

### 9.1 Core tables

**profiles** - `id` --- references authenticated user ID. -
`display_name` --- optional. - `created_at`, `updated_at`.

**incidents** - `id` - `user_id` - `incident_type` - `status` -
`provider_name` --- optional. - `occurred_at` --- optional. -
`user_description` - `confirmation_state` - `created_at`, `updated_at`,
`closed_at`.

**evidence** - `id` - `incident_id` - `user_id` - `storage_path` -
`file_name` - `mime_type` - `description` - `event_at` --- optional. -
`extracted_text` --- optional and access-controlled. -
`extraction_status` - `created_at`.

**incident_events** - `id` - `incident_id` - `user_id` - `event_type` -
`description` - `event_at` - `source_type` --- user, evidence or
system. - `confidence_label` - `created_at`.

**recovery_actions** - `id` - `incident_id` - `user_id` - `title` -
`description` - `priority` - `official_source_id` --- optional. -
`status` - `notes` - `completed_at` - `created_at`, `updated_at`.

**complaint_drafts** - `id` - `incident_id` - `user_id` -
`recipient_type` - `draft_content` - `source_ids` - `review_status` -
`created_at`, `updated_at`.

**knowledge_sources** - `id` - `organization` - `title` - `url` -
`published_at` - `last_checked_at` - `source_status` - `created_at`.

**knowledge_chunks** - `id` - `source_id` - `chunk_text` -
`topic_tags` - `embedding` --- optional, if vector retrieval is
enabled. - `created_at`.

**audit_events** - `id` - `user_id` - `incident_id` --- optional. -
`event_name` - `metadata` --- minimize sensitive content. -
`created_at`.

### 9.2 Additional tables when needed

-   `identity_dependencies`: user-maintained list of services linked to
    a phone number.
-   `incident_reviews`: review decisions for AI-extracted fields.
-   `source_checks`: history of knowledge-source verification.
-   `support_requests`: optional support workflow.

Do not overbuild the schema before the core user journey works.

## 10. API contract

Use consistent JSON responses, validate all inputs on the server and
check ownership on every incident-scoped request.

Suggested routes:

  ----------------------------------------------------------------------------------------
  Method                  Route                                    Purpose
  ----------------------- ---------------------------------------- -----------------------
  `POST`                  `/api/incidents`                         Create an incident

  `GET`                   `/api/incidents`                         List the signed-in
                                                                   user's incidents

  `GET`                   `/api/incidents/:id`                     Retrieve one authorized
                                                                   incident

  `PATCH`                 `/api/incidents/:id`                     Update allowed incident
                                                                   fields

  `POST`                  `/api/incidents/:id/evidence`            Register/upload
                                                                   evidence

  `POST`                  `/api/incidents/:id/analyze`             Start evidence and
                                                                   incident analysis

  `POST`                  `/api/incidents/:id/recovery-plan`       Generate or refresh
                                                                   action plan

  `PATCH`                 `/api/incidents/:id/actions/:actionId`   Update an action status

  `POST`                  `/api/incidents/:id/complaints`          Generate a complaint
                                                                   draft

  `GET`                   `/api/knowledge/sources`                 Search/list approved
                                                                   sources
  ----------------------------------------------------------------------------------------

### API rules

-   Require authentication for private incident routes.
-   Validate request bodies with a schema library.
-   Enforce ownership and RLS.
-   Return safe error messages; never leak secrets or internal prompts.
-   Add rate limits to expensive AI and upload operations.
-   Use idempotency or job tracking for operations that may be retried.
-   Keep AI outputs structured and validate them before saving.

## 11. AI design

### 11.1 AI provider: Google Gemini

Google Gemini API is the selected MVP AI provider. Use Google's official JavaScript SDK, `@google/genai`, from server-side Next.js code.

Install:

```bash
npm install @google/genai
```

Configure server-only environment variables in `.env.local` and Vercel:

```env
GEMINI_API_KEY=
GEMINI_MODEL=
```

Set `GEMINI_MODEL` to a currently supported Gemini model selected and tested by the team. Keep model selection in one server-side configuration module; do not scatter model names through feature code.

Create a provider adapter such as `lib/ai/gemini.ts` and expose application-level functions such as `extractEvidence()`, `summarizeIncident()`, `generateRecoveryPlan()` and `draftComplaint()`. Route handlers call these functions rather than importing the Gemini SDK directly.

Never expose `GEMINI_API_KEY` through a `NEXT_PUBLIC_` variable, client component, browser request, source map, log or Git commit. The key must remain server-side. Use separate development and production keys where practical, with usage monitoring and limits.

Gemini may support structured output and multimodal input, but the backend must validate every response against application schemas (for example, Zod). Model output remains untrusted. Handle malformed output, refusals, rate limits, timeouts and provider errors. Structured output does not guarantee factual accuracy.

Keep the AI adapter replaceable: Gemini is the selected MVP provider, but application logic should depend on your own interfaces rather than Gemini-specific response objects.

### 11.2 AI responsibilities

With Gemini as the provider, AI may: - Extract dates, provider names, reference numbers and event
descriptions from user-supplied evidence. - Summarize a user's account
of events. - Identify missing information and ask for clarification. -
Organize a draft timeline. - Retrieve relevant official guidance. -
Draft editable complaints from known facts. - Explain why an action
appears in the checklist.

AI must not: - Assert that a SIM swap occurred without reliable
confirmation. - Invent provider contacts, complaint references, dates,
rules or deadlines. - Guarantee that a recovery step will work. - claim
to have contacted a provider or secured an account. - Make
access-control decisions. - Ask for passwords, PINs, OTPs, BVN, full
card details or bank credentials.

### 11.2 Structured extraction output

Use a schema similar to:

``` json
{
  "summary": "string",
  "incident_type_suggestion": "suspected_sim_swap",
  "facts": [
    {
      "field": "provider_name",
      "value": "string",
      "source_evidence_id": "uuid-or-null",
      "confidence": "high",
      "needs_user_review": true
    }
  ],
  "timeline_events": [
    {
      "description": "string",
      "event_at": "ISO-8601-or-null",
      "source_evidence_id": "uuid-or-null",
      "confidence": "medium"
    }
  ],
  "unknowns": ["string"],
  "warnings": ["string"]
}
```

The schema is illustrative. Define and version the production schema in
the codebase. Treat all extracted values as unverified until reviewed
where material.

### 11.3 Retrieval-augmented generation (RAG)

1.  Collect official regulator and provider sources.
2.  Record the source URL and date checked.
3.  Extract text and divide it into traceable chunks.
4.  Index chunks for keyword and/or vector retrieval.
5.  Retrieve only relevant passages for the current question.
6.  Ask the model to answer using those passages.
7.  Return source title, organization, URL and relevant excerpt.
8.  If sources conflict, are old or do not answer the question, disclose
    that limitation.

A source being indexed does not automatically make it current. Schedule
periodic source review and provide a way to mark superseded material.

## 12. Security, privacy and trust requirements

This product handles sensitive incident information. Security is a
launch requirement, not a later enhancement.

### Must-have controls

-   Supabase RLS on all user-owned tables.
-   Private evidence storage buckets.
-   Short-lived signed URLs for file access.
-   Server-side authorization checks.
-   Strict file type and size validation.
-   Rate limiting for uploads and AI endpoints.
-   Secret keys stored only in server-side environment variables.
-   No credentials or verification codes in prompts, logs or database
    fields.
-   Minimal audit metadata; do not log evidence contents unnecessarily.
-   Clear retention and deletion policy.
-   User-controlled incident and evidence deletion.
-   Secure error handling and dependency updates.
-   Review of database policies before public launch.

### Sensitive information warning

Never request or store: - Passwords. - PINs. - OTPs or one-time
verification codes. - BVN. - Full payment-card details. - Bank login
credentials. - Recovery codes.

If users include these details in uploaded evidence, the product should
warn them, avoid reproducing them in AI output and provide a safe way to
remove the affected evidence.

### Trust and safety copy

Use direct language such as: - "This is a suggested classification, not
confirmation from your network provider." - "Review extracted details
before using them." - "SIMSwap SOS does not contact your provider or
secure accounts for you." - "Use the official channel shown in the cited
source." - "Do not enter passwords, PINs or one-time codes here."

## 13. Frontend and UX plan

### 13.1 Main screens

1.  Landing page.
2.  Sign up / sign in.
3.  Dashboard.
4.  New incident flow.
5.  Incident detail workspace.
6.  Evidence upload and review.
7.  Timeline.
8.  Digital Identity Dependency Map.
9.  Recovery checklist.
10. Complaint draft editor.
11. Knowledge/source detail.
12. Settings, privacy and deletion controls.

### 13.2 Dashboard priorities

The dashboard should make three things immediately visible:

-   What is the current incident status?
-   What is the next recommended action?
-   What evidence or response is still missing?

Avoid a dashboard filled with decorative charts that do not help users
act.

### 13.3 Visual direction

Use a calm, serious and accessible interface. The implemented design uses
semantic tokens with a light default theme and a dark theme, bluish-black
ink, and one green accent (see `docs/DESIGN.md`). Do not make the product
look like a trading terminal or an alarmist security dashboard.

UX principles: - Mobile-first and responsive. - Clear language, short
steps and visible progress. - Strong contrast and keyboard
accessibility. - No confusing claims of certainty. - Show source
attribution beside guidance. - Make AI-generated content visibly
editable. - Provide clear loading, error and retry states.

Implementation note (2026-12-16): the home page now includes an
interactive step-by-step demo, an explanation of image/file uploads and a
provenance legend. Provenance and AI notices use shadcn Badge and Alert
components. User-facing labels are Typed by you, Read by AI, Changed by
you, Official source, Generated by AI and System. Public `/privacy`,
`/terms` and `/faq` pages exist; privacy and terms remain drafts for
legal review before launch.

### 13.4 Public pages

1.  Privacy Policy (`/privacy`, draft for legal review).
2.  Terms of Use (`/terms`, draft for legal review).
3.  FAQ (`/faq`).
4.  Separate telecom office staff portal (`/office/login`, `/office/dashboard`).

## 14. Shared GitHub collaboration plan

### 14.1 Repository ownership

Create one shared GitHub repository for the project. The repository
owner should invite each group member as a collaborator with the minimum
required access.

Suggested branch model: - `main` --- stable, deployable code. -
`develop` --- optional integration branch if the team needs it. -
`feature/<short-name>` --- individual work branches. -
`fix/<short-name>` --- bug fixes.

For a small team, feature branches and pull requests into `main` may be
sufficient. Avoid unnecessary branch complexity.

### 14.2 Workflow

1.  Team agrees on the task and API/component contract.
2.  Each member creates a branch from the agreed base.
3.  Member implements one bounded feature.
4.  Member runs lint, type-check and relevant tests.
5.  Member commits with a clear message.
6.  Member opens a pull request.
7.  Another member reviews the change.
8.  Resolve conflicts and merge.
9.  Pull the latest base branch before starting the next task.

### 14.3 Collaboration rules

-   Do not commit `.env.local`, API keys, service-role keys or
    credentials.
-   Commit `.env.example` with placeholder values only.
-   Do not let two people edit the same core file without coordinating.
-   Agree on TypeScript types and API response shapes before parallel
    work.
-   Keep pull requests focused.
-   Use GitHub Issues or a shared board for tasks.
-   Record important technical decisions in `docs/DECISIONS.md`.

### 14.4 Initial setup commands

``` bash
npx create-next-app@latest simswap-sos
cd simswap-sos
npm run dev
```

Recommended setup choices: - TypeScript: yes. - ESLint: yes. - Tailwind
CSS: yes. - App Router: yes. - `src/` directory: team choice; be
consistent. - Import alias: `@/*`.

After creating the app, connect the local project to the shared GitHub
repository and push the initial commit. Each collaborator should clone
the same repository and use feature branches.

### 14.5 Environment variables

Create `.env.local` locally and keep it out of Git. Example
placeholders:

``` bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
GEMINI_API_KEY=
GEMINI_MODEL=
```

Only expose variables prefixed with `NEXT_PUBLIC_` when they are
intentionally safe for browser use. The service-role key and AI provider
key must remain server-side. Confirm the current Supabase key
conventions when setting up the project.

## 15. Team responsibilities

The following split is a practical starting point. Adjust it to the
actual skills and availability of the group.

### Technical lead / backend and AI

Own: - Architecture and repository conventions. - Supabase schema,
migrations and RLS. - Authentication and server-side authorization. -
Incident and evidence APIs. - AI orchestration and structured outputs. -
Knowledge retrieval and source citation. - Security review and
integration.

Deliver: - Working API contracts. - Database migrations. - Secure
incident CRUD. - Analysis and recovery-plan endpoints. - Integration
notes for frontend.

### Frontend / UX member

Own: - Design system and responsive layout. - Authentication screens. -
Dashboard and incident flows. - Evidence review interface. - Timeline
and dependency map. - Recovery checklist and complaint editor. -
Loading, empty, error and accessibility states.

Deliver: - Reusable React components. - Screen flows connected to agreed
API contracts. - Responsive implementation. - UI tests or documented
manual test cases.

### Shared responsibilities

Both members should: - Review product claims and safety copy. - Test
complete user journeys. - Review pull requests. - Verify that all
guidance has a traceable source. - Prepare the demo and pitch. - Keep
README and setup instructions current.

## 16. Delivery roadmap

Use the sequence below as a practical MVP plan. The number of days is a
planning estimate, not a guarantee; adjust based on team availability
and buildathon deadlines.

### Phase 0 --- Alignment and setup

-   Confirm the problem statement and MVP boundaries.
-   Agree on user journeys and incident categories.
-   Create GitHub repository and invite members.
-   Create Next.js project.
-   Set up Supabase project and environment variables.
-   Agree on API contracts and TypeScript types.

**Exit criteria:** Every member can run the application locally and
understands their ownership.

### Phase 1 --- Foundation

-   Authentication.
-   Database migrations.
-   RLS policies.
-   Dashboard shell and navigation.
-   Incident create/list/detail APIs.
-   Basic responsive UI.

**Exit criteria:** A signed-in user can create and view only their own
incidents.

### Phase 2 --- Evidence and timeline

-   Private storage bucket.
-   Evidence upload flow.
-   Evidence metadata.
-   Manual timeline events.
-   Evidence review interface.
-   Upload validation and safe error states.

**Exit criteria:** A user can attach evidence and build a usable
incident timeline.

### Phase 3 --- AI and knowledge

-   Structured extraction.
-   User review of extracted facts.
-   Incident summary.
-   Official source ingestion.
-   Retrieval and source citations.
-   Safe fallback when no source supports an answer.

**Exit criteria:** AI output is structured, reviewable and traceable to
evidence or sources.

### Phase 4 --- Recovery workflow

-   Recovery checklist generation.
-   Action status updates.
-   Dependency map.
-   Complaint draft generation and editing.
-   Incident progress and closure summary.

**Exit criteria:** A user can move through the core response workflow
without relying on unsupported claims.

### Phase 5 --- Hardening and demo

-   RLS and authorization tests.
-   File upload tests.
-   AI failure and retry tests.
-   Mobile responsiveness.
-   Accessibility and copy review.
-   Seeded demo scenario using fictional data.
-   Deployment and final pitch preparation.

**Exit criteria:** The demo works end-to-end and clearly communicates
what the product does and does not do.

## 17. MVP acceptance criteria

The MVP is ready for a controlled demonstration when:

-   A user can register and sign in.
-   A user can create an incident using the defined categories.
-   A user can add and review evidence.
-   A user can see a timeline with source attribution.
-   AI-generated facts are marked for review and uncertainty is visible.
-   The knowledge centre displays official source references.
-   Recovery actions can be updated and tracked.
-   Complaint drafts are editable and never submitted automatically.
-   One user cannot access another user's incidents or files.
-   No secrets or sensitive credentials are required.
-   The interface does not claim to detect, reverse or prevent a SIM
    swap.
-   The complete demo journey can be completed using fictional sample
    data.

## 18. Testing strategy

### Functional tests

-   Create, read and update incidents.
-   Validate incident categories and status transitions.
-   Upload permitted evidence types.
-   Add and edit timeline events.
-   Update recovery actions.
-   Create and edit complaint drafts.

### Security tests

-   User A cannot read User B's incidents.
-   User A cannot access User B's evidence files.
-   Unauthorized API requests fail safely.
-   Private storage is not publicly readable.
-   Secrets are not exposed in client bundles.
-   Invalid file types and oversized files are rejected.

### AI quality tests

-   Missing dates remain missing.
-   Uncertain incidents remain uncertain.
-   Unsupported regulatory claims are not generated.
-   Extracted details include evidence references.
-   Complaint drafts do not invent personal details.
-   No-source cases return a clear limitation.
-   Sensitive credentials are not repeated in output.

### Usability tests

-   A first-time user can start an incident without assistance.
-   The next action is easy to identify.
-   The user can distinguish official guidance from AI-generated content (Generated by AI, Read by AI).
-   The mobile layout is usable.
-   Error and retry states are understandable.

## 19. Demo and pitch plan

### Demo story

Use a fictional user and fictional incident evidence. Do not use a real
person's phone number, bank details, OTPs or private documents.

Suggested demo flow: 1. Introduce the problem: a phone number may be
connected to many parts of a person's digital life. 2. Create a
suspected incident. 3. Add fictional provider notification evidence. 4.
Show extracted facts and the review step. 5. Show the incident timeline.
6. Show the dependency checklist. 7. Show source-backed recovery
actions. 8. Generate and edit a complaint draft. 9. Update action
progress. 10. Close with the product's boundaries and next development
stage.

### Pitch narrative

-   **Problem:** People facing possible phone-number compromise may not
    know how to organize evidence or navigate recovery.
-   **Solution:** One guided workspace for incident records, evidence,
    source-backed next steps and progress tracking.
-   **Why now:** More services rely on phone numbers as contact or
    recovery channels; the response process can be fragmented.
-   **Differentiation:** Evidence-backed workflow and incident tracking,
    not a generic chatbot or unsupported promise of automatic
    protection.
-   **Initial market:** Nigerian consumers, with small-business and
    institutional use cases to validate.
-   **Business model:** Treat pricing as a hypothesis. Test consumer
    willingness to pay and explore distribution partnerships before
    choosing a model.
-   **Ask:** Support to validate the workflow, access relevant
    consumer-support channels and test with supervised, consent-based
    user research.

### Metrics to validate

-   Time required to create a complete incident record.
-   Percentage of users who complete the first recommended action.
-   Percentage of extracted facts accepted or corrected.
-   Percentage of guidance items with a current official source.
-   User understanding of the product's limits.
-   Successful completion of the demo recovery workflow.
-   Willingness to use or pay for the service after an incident.
-   Interest from potential institutional partners.

Do not claim market size, incident prevalence, recovery success rate or
partnerships without evidence.

## 20. Business validation plan

Before investing heavily in advanced AI or integrations:

1.  Interview people who have experienced phone-number loss or
    account-recovery difficulty, without asking them to disclose
    credentials or private incident documents.
2.  Interview small-business operators about phone-number dependence and
    incident response.
3.  Ask users to walk through how they currently find provider contacts,
    preserve evidence and track complaints.
4.  Test a clickable prototype before building every feature.
5.  Observe whether the checklist and timeline solve a real problem.
6.  Test whether users trust source-backed guidance.
7.  Test pricing only after users understand the value.
8.  Explore institutional distribution only after confirming a real
    workflow and buyer.

Keep research consent-based. Store notes without unnecessary personal
identifiers.

## 21. Risks and mitigations

  -----------------------------------------------------------------------
  Risk                    Why it matters          Mitigation
  ----------------------- ----------------------- -----------------------
  AI gives incorrect      Could mislead a user    Retrieval from official
  guidance                during a stressful      sources, citations,
                          incident                uncertainty labels and
                                                  human review

  Sensitive evidence      Incident files may      Private storage, RLS,
  exposure                contain private         signed URLs, retention
                          information             controls and security
                                                  testing

  User mistakes outage    Incorrect               Multiple incident
  for SIM swap            classification may      categories and
                          cause confusion         non-assertive wording

  Regulatory information  Old procedures may be   Source review dates,
  becomes outdated        presented as current    status labels and
                                                  periodic checks

  Low consumer usage      Difficult recurring     Validate one-time value
  frequency               revenue proposition     and institutional
                                                  distribution

  Scope becomes too large Team may not finish a   Build the core incident
                          coherent MVP            workflow first; defer
                                                  integrations

  Demo overstates         Damages trust and pitch Use explicit product
  capability              credibility             boundaries and
                                                  fictional data
  -----------------------------------------------------------------------

## 22. Features to defer until after MVP

Do not build these before the core workflow is reliable:

-   Direct telecom integrations.
-   Automated bank or wallet integrations.
-   Automated provider complaint submission.
-   Automated account locking or freezing.
-   Background monitoring of a user's phone number.
-   Browser extensions or mobile apps.
-   Multi-organization admin portals.
-   Paid institutional dashboards.
-   Advanced analytics and risk scoring.
-   Multi-country regulatory coverage.

Each requires separate technical, legal, security and commercial
validation.

## 23. Immediate next actions

Work through this checklist in order:

-   [ ] Confirm the MVP and explicitly defer out-of-scope features.
-   [ ] Agree on team roles and who owns each folder/module.
-   [ ] Create the shared GitHub repository.
-   [ ] Invite collaborators.
-   [ ] Create the Next.js TypeScript application.
-   [ ] Create the Supabase project.
-   [ ] Add local environment variables and `.env.example`.
-   [ ] Write the first database migration for profiles and incidents.
-   [ ] Implement authentication and RLS.
-   [ ] Build incident create/list/detail.
-   [ ] Agree and document the API response format.
-   [ ] Build evidence upload and timeline.
-   [ ] Add source-backed knowledge retrieval.
-   [ ] Add structured AI extraction with user review.
-   [ ] Add recovery checklist and complaint drafts.
-   [ ] Test cross-user data isolation.
-   [ ] Prepare a fictional end-to-end demo.
-   [ ] Validate the product with target users.

## 24. Definition of success

SIMSwap SOS succeeds as an MVP if a user can move from an unclear
incident report to an organized, reviewable and source-backed response
plan---while retaining control of their information and taking all
real-world actions through official channels.

The product should earn trust by being accurate about its limits. A
smaller workflow that works reliably is more valuable than a broad
feature set that implies capabilities the team has not built.

------------------------------------------------------------------------

## Appendix A --- Product language

Prefer: - "Suspected unauthorized SIM replacement" - "Suggested next
step" - "Based on the source shown" - "Review this extracted detail" -
"Contact your provider through its official channel" - "This platform
does not submit the complaint for you"

Avoid: - "We detected your SIM swap" - "We have secured your bank
account" - "Your money is safe" - "Guaranteed recovery" - "Instantly
reverse a SIM swap" - "AI-confirmed fraud"

## Appendix B --- Project documentation to maintain

Keep these files in the shared repository:

-   `README.md` --- project overview and local setup.
-   `docs/MASTER_PLAN.md` --- this document.
-   `docs/PRODUCT_SPEC.md` --- detailed requirements and user stories.
-   `docs/API_CONTRACT.md` --- endpoint request/response schemas.
-   `docs/DATABASE_SCHEMA.md` --- tables, relationships and RLS
    policies.
-   `docs/SECURITY_AND_PRIVACY.md` --- data handling and threat review.
-   `docs/AI_BEHAVIOUR.md` --- prompts, output schemas and
    refusal/fallback rules.
-   `docs/SOURCE_REGISTER.md` --- official sources and last-checked
    dates.
-   `docs/DECISIONS.md` --- dated architecture and product decisions.

**Document maintenance:** Update this master plan when the team changes
scope, architecture, ownership, delivery milestones or product claims.
Record material decisions with a date and rationale.
