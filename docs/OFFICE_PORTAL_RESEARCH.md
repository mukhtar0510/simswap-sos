# SIM Office Staff Portal — Research and Prototype Notes

## Goal
Give SIM office staff (MTN, Airtel, Glo, 9mobile) a separate sign-in and case queue. Staff see reports for their own network, verify identity through the official steps, and record whether a SIM replacement was found. The customer still submits their own complaint through official channels.

## What the research says

### 1. Identity checks come first (Nigeria rules)
The NCC SIM Replacement Guidelines 2022 set out the process for SIM replacement, including:
- Verify the subscriber's NIN through NIMC.
- Use biometric or facial verification and record the result.
- For a proxy replacement, check both parties, the proxy authorisation letter, the owner's NIN, and details such as last recharge or frequently dialled numbers.
- Keep a case record of the process.

Source: NCC — Business Rules & Operational Processes for the Implementation of the SIM Replacement Guidelines 2022
https://www.ncc.gov.ng/sites/default/files/2024-10/Legal-Guidelines-Business_Rules_SIM_Replacement_202204.pdf

NCC press release on the SIM replacement policy (NIN, NIMC verification, guidelines):
https://www.ncc.gov.ng/media-centre/press-releases/press-release-sim-replacement-policy-nigerian-telecommunications

### 2. Staff portals combine care tools, checks and audit
A telecom care and franchise portal case study describes these staff features:
- One portal for agents, franchise staff and supervisors instead of many separate systems.
- Role-based access for agents, supervisors and franchisees.
- Verification gates on sensitive operations such as SIM swap.
- A full audit trail of every action on every customer.
- Guided workflows that cut handling time.

Source: NetSingularity — Customer Care & Franchise Enablement Portal
https://netsingularity.tech/resources/case-studies/customer-care-franchise-enablement-portal

MTN Nigeria's SIM swap page shows the in-store process and the "Welcome Back" replacement form:
https://www.mtn.ng/sim/sim-swap

### 3. Agent apps already handle registration and SIM swap
TNM's agent app lets authorised agents do customer registration, SIM swap requests and mobile money operations with identity checks and KYC compliance. This confirms staff need a guided workflow, not just a list of names.

Source: TNM — Agent App
https://tnm.co.mw/personal/downloads/apps/agent-app/

### 4. AI checks can help, but staff decide
A SIM swap check agent use case shows a checklist per request and a fraud desk view for requests with a recent SIM change or account change. A member of staff still approves or refuses every swap.

Source: Katonic — SIM swap check agent for telcos
https://www.katonic.ai/use-cases/telecom-sim-swap-check-agent

## Features built in this prototype
- Separate office login: choose a network (with its logo), choose a branch, then enter a staff email and password. Add "supervisor" to the email to preview the supervisor role.
- Demo session saved in the browser only. No real staff accounts exist yet.
- Office dashboard scoped to the signed-in network.
- Demo case queue with 12 fictional cases (3 per network).
- Search by case ID, customer name, phone or report; filter by status.
- Case detail: customer report, evidence summary, reported type, current confirmation label.
- Verification checklist: NIN check, biometric check, form review, proxy authorisation. NIN and biometric checks are required before a decision.
- Record a decision: "replacement confirmed (not requested)" or "no replacement found". This updates the prototype case and its confirmation label.
- Request more information from the customer.
- Office notes and a timestamped action history.
- Office guide tab with the research sources, safety rules, and a demo reset button.

## Features to build next (in priority order)
1. **Real staff accounts and roles**: agents, supervisors, office admins. Use server-side auth with per-office access rules. Never trust a browser-only session.
2. **Connect to real customer cases**: add an `offices` table, a `staff` profile with role and office, and a secure server route that returns only cases for that office. Add a clear consent choice for customers to share their record with the named provider.
3. **Sync confirmation back to the customer**: when staff record a decision, update the customer's incident confirmation state and add a provenance label (official source) with a timestamp and staff role.
4. **Supervisor approval**: urgent or high-risk replacements need a second check before the case closes.
5. **Fraud flags**: show recent SIM change, recent account change, multiple requests for the same number, or missing verification steps.
6. **Timers and escalation**: track how long a case waits for the office or the customer. Avoid promising specific response times until the provider confirms them.
7. **Customer updates**: in-app notice to the customer when the office records a decision or asks for information. Use only official channels for messages.
8. **Evidence viewer and export**: open evidence safely with short-lived links and export a case summary as a text or PDF file.
9. **Shift handover**: assign cases to staff on duty, add bulk actions, and show office workload.
10. **Audit and privacy**: full audit log, data retention rules, and no raw NIN, biometrics, passwords, PINs, OTPs or card numbers in notes.

## Security and privacy notes
- This prototype uses fictional demo cases only. It does not read real customer incidents.
- The session is stored in `localStorage` and is not real authentication. Production must use server-side auth and role checks.
- Verification steps are checkboxes only. The portal never asks for or stores raw NIN, biometrics or one-time codes.
- Logos in `/public/offices` come from the community repository `josephajibodu/utility-providers-assets` (MIT-licensed collection; trademarks belong to their owners). They are used for identification only.
