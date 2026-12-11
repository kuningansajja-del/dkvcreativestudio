# Phase 6 · Teaching Factory: Creative Media Production

## Delivery state

Phase 6 adds a class-scoped production-studio simulation for client intake, creative service design, budgeting and quotation, a supervised training contract, production teams and workflow, private evidence/final delivery, invoice simulation, project evaluation, cost reporting, and a classroom portfolio. The project source and migration are prepared; **the migration has not been applied to a live PostgreSQL/Supabase project, and RLS, Storage, or the end-to-end workflow have not been tested with real accounts.** Do not put real client/student contact data into this module until staging acceptance and school privacy review have passed.

This is a teaching simulation, not a client-facing CRM, payment system, legal contract generator, tax service, invoice issuer, or public portfolio host. Do not use the sample contract or invoice for real transactions. Use fictional client records by default. If a real client is involved, obtain the necessary institutional authorization and consent before recording contact details, files, likenesses, trademarks, or other personal/IP material.

## Studio workflow

1. **Client registry and intake (Guru/Admin):** create or maintain a class-scoped client record (simulation, internal, community, or business) and create a job order from the client's brief. Capture service type, audience, objective, deliverables, constraints, and deadline.
2. **Team assignment (Guru/Admin):** assign 1–8 enrolled students, with a professional production role and written responsibility for each.
3. **Creative proposal (student team):** describe the problem, creative direction, audience, deliverables, timeline, assumptions, and risks. The job cannot proceed until a class supervisor approves it.
4. **Production budget (student team):** enter estimated internal costs as quantity × unit cost. Supervisor approval is required before the quotation can be submitted.
5. **Quotation (student team):** price the client deliverables in IDR. The supervisor reviews it; a separate supervisor action records simulated client acceptance. This is an exercise, not a real quote.
6. **Contract template (student team + supervisor):** adapt the educational template for scope, schedule, revision limits, acceptance, permissions, rights, and cancellation. The supervisor reviews it and records a simulated signature. Production remains locked until that approval and signature are present.
7. **Production authorization (Guru/Admin):** the supervisor explicitly opens production. Five sequential milestones are created: kickoff/creative direction, pre-production, production, quality review/revisions, and final delivery/handoff. Each requires a written submission and private evidence; only supervisor approval opens the next stage. A revision request reopens the submitted stage and is retained in the review history.
8. **Cost and contribution logs (student team):** append production worklogs and actual cost entries. Rows are read-only after creation so the report has a basic activity trail.
9. **Final delivery and invoice simulation:** the delivery milestone requires a private delivery asset. The supervisor must approve delivery before issuing an invoice. The system calculates the simulated invoice amount from the accepted quotation; a supervisor may mark the exercise as paid.
10. **Project evaluation (Guru/Admin):** after approved delivery, save a team quality assessment and an individual quality/contribution assessment for each assigned student. The job becomes evaluated when all team members and the team scope have been assessed.
11. **Classroom portfolio:** after evaluation, the team may submit a portfolio summary, credit line, and final-file reference for supervisor approval. The portfolio file and record remain private to the assigned class team and supervisor; this Phase 6 flow does not publish work to the public showcase.

## Reports

The per-job report brings together approved internal budget, actual cost entries, quotation, simulated invoice, budget variance (actual minus estimate), simulated margin (quotation minus actual cost), aggregate production worklog hours, team quality score/feedback, individual contribution scores (visible to the supervisor and the individual student), and portfolio status. These are educational indicators—not audited accounting, payroll, tax calculations, or objective measures of a student's worth.

## Roles and access

- **Guru/Admin for the class:** manage client records and job intake, assign the student team, review and approve/revise documents and milestones, record simulated client acceptance/signature, authorize production, issue/mark the training invoice, and enter team/individual evaluations.
- **Assigned students:** read only jobs they are actively assigned to; draft/submit proposal, budget, quotation, contract, and portfolio; upload private evidence and delivery assets; and append their own worklog/cost entries. They cannot approve documents, accept/sign a simulated agreement, authorize production, review milestones, issue invoices, or write evaluations.
- **Unassigned students and unrelated teachers:** receive no access to the job, client contacts, documents, costs, files, or evaluation rows. The factory roster RPC shows class students to the assigned class supervisor; a job-team member only sees that job's active team.
- **Public/anon:** no direct access to factory tables or the private `dkv-factory` Storage bucket.

## Source files

- Page: `src/pages/TeachingFactoryPage.tsx`
- Supabase data operations and private asset upload: `src/lib/teachingFactory.ts`
- Database types: `src/types/database.ts`
- Migration: `supabase/migrations/20261210140000_phase6_teaching_factory.sql`
- Static source checks: `scripts/validate-phase6.mjs`
- App route/navigation: `src/App.tsx`, `src/components/AppShell.tsx`, `src/pages/DashboardPage.tsx`

## Staging deployment

1. Use a disposable Supabase staging project and synthetic accounts/client details. Back up and inspect the existing schema first.
2. Apply the Phase 1 baseline to a clean project, then apply the documented Phase 2, Phase 3, and Phase 5 migrations in order. Verify their objects before Phase 6; Phase 6 depends on `profiles`, `classes`, `class_memberships`, `dkv_role`, `dkv_current_role`, `dkv_is_teacher`, and `dkv_is_class_member`.
3. Review `20261210140000_phase6_teaching_factory.sql` with a PostgreSQL operator. Apply it using a migration/deployment role, not from the browser. Verify the ten factory tables, helper functions/RPCs, policies/grants, and private `dkv-factory` bucket.
4. Configure only the Supabase URL and anon key in the frontend. Never expose the service-role key through a `VITE_*` variable.
5. Run the role/negative tests below using independent student, assigned teacher, unrelated teacher, non-enrolled student, and anon sessions. Check Storage operations with the actual Supabase Storage API, not only the UI.
6. Do not enable external client work, public publication, or real billing until legal/privacy/financial controls are designed and approved separately.

## Staging acceptance checklist

### Client, brief, and team

- As an assigned Guru, create, edit, deactivate, and re-activate a client. Confirm a student cannot modify the client registry.
- Create a job with 1–8 enrolled students, distinct roles/responsibilities, deliverables, service type, and due date. Reject non-enrolled IDs, duplicate users, invalid deadline, empty brief, invalid service type, and out-of-scope client IDs.
- Confirm the supervisor sees class jobs, assigned students see only their own jobs and active team roster, and unrelated users cannot query client contacts or documents.
- Confirm job/client deletion is not granted through browser SQL; preserve records for audit.

### Document approvals and production gates

- Submit a proposal; verify the student cannot approve it. As assigned supervisor approve it or return it with feedback.
- Confirm the budget cannot be submitted before proposal approval; confirm quotation cannot be submitted before proposal and budget approvals. Test line quantity/amount boundaries and totals with direct RPC/API input.
- Confirm only a supervisor can record client quotation acceptance. Require approved quotation before the contract submission and supervisor approval/signature.
- Attempt production authorization with each prerequisite missing; every attempt must fail. Authorize only after approved proposal/budget, accepted quotation, and signed training contract.
- Confirm direct inserts/updates to jobs, team, documents, milestones, reviews, assets, and evaluations are denied for authenticated browser sessions.

### Evidence, workflow, delivery, finance

- Upload a permitted private evidence file and submit each milestone in sequence. Reject a submission with no evidence, no written note, the wrong stage, or an earlier stage still awaiting approval.
- Review as assigned supervisor: approve one milestone and request a revision on another. Confirm only approved milestones open the next stage and the review trail persists.
- Reject MIME/size/path spoofing and cross-job object reads. Confirm an asset registration fails if its private Storage object does not exist. Test signed URL expiry and class/team access from a second account.
- Confirm delivery milestone submission requires a `delivery` asset and teacher approval before final-delivery status.
- Confirm invoice can be issued only by supervisor after delivery; amount must equal the accepted quote, and invoice/payment status is explicitly labelled simulated. Ensure a student cannot issue or mark it paid.
- Add sample worklogs and cost entries; check the report's hours, actual costs, budget variance, quote margin, and permission boundaries.

### Evaluation and portfolio

- After delivery approval, save a team evaluation and one individual quality/contribution evaluation per team member. Reject missing feedback, out-of-range scores, unrelated target students, and student attempts to write evaluations.
- Confirm a student can read their own evaluation and team quality result but cannot read another student's individual evaluation. Confirm the supervisor can read the class report.
- Confirm the job becomes evaluated only after the team and every assigned student have an evaluation.
- Submit a portfolio only after evaluation and delivery asset exist. Require title, project summary, credit line, and a valid final file belonging to this job. Confirm supervisor review is required and assets stay private to the class team/supervisor.

## Local source checks

```sh
npm run typecheck
npm run validate:phase6
npm run build
```

The Phase 6 static validator checks source wiring and expected workflow markers; it is not a substitute for a live migration/RLS/Storage test. SQL parsing with a local parser is syntax assistance only, not proof that every referenced Phase 1/2/3/5 object and database behavior matches the school project.
