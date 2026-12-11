# Phase 7 · Future Skills Hub

## Status and release boundary

Phase 7 source is integrated at `/phase7` and the dashboard/sidebar. It adds twelve feature areas to the authenticated React app and a new Supabase migration. **The migration is source-only: it has not been applied to a Supabase project, and RLS, triggers, RPC workflows, AI provider, or real role behavior have not been tested live. This is not a release-readiness sign-off.** Run the staging acceptance checklist before exposing student accounts.

The phase depends on the Phase 1 baseline plus Phase 2 LMS, Phase 3 competencies, Phase 5 projects/portfolio, and Phase 6 Teaching Factory. Apply `supabase/migrations/20261210150000_phase7_future_skills_hub.sql` only after those migrations have passed their own staging checks. Do not apply the baseline or any migration blindly to a school project.

## Feature map

| Feature | What is implemented | Access / source of truth |
|---|---|---|
| AI Tutor | Indonesian-first creative-process coach, private conversation history, optional project context, daily request cap | Verified JWT Edge Function; class/project access RPC; prompt and reply are private to the account |
| Creative Career Simulator | Photography, film crew, post-production, and creative-business scenarios with decision feedback and reflection | Account + selected class; formative simulation, not a grade |
| Freelance Business Simulator | Simulated labor/cost/quote calculation, scope-change decision, margin and score | Account + class; server computes a transparent practice score; no real quotation/payment |
| Photography & Film Competition | Class competition, submission from approved/published project portfolio, Guru judging and award status | Guru/Admin manage; student submits own approved portfolio only |
| Digital Certificate | Teacher-issued printable credential linked to an approved portfolio, completed project, competition award, or reviewed competency record | Student recipient + class Guru/Admin; revocation is recorded; no public verification endpoint |
| Competency Analytics | Aggregates reviewed academy evidence, project assessment, and Teaching Factory evaluation; separates team and individual sources | Student sees own evidence; Guru/Admin sees accessible class |
| Teacher Reports | Class and per-student rollup for reviewed evidence, projects, portfolios, certificates, competitions, and simulator participation; local CSV export | Guru/Admin for their class; never a student ranking or automated judgment |
| Student Achievement Dashboard | Personal portfolio, project participation, competition outcomes, certificates, and simulator history | Account-owned rows, scoped to the selected class |
| Equipment Management | Class equipment inventory, maintenance state, time-window request, teacher approval/check-out, return condition | Class Guru/Admin manage; borrower and class supervisor read the loan |
| Studio Booking | Class studio resources, capacity/amenities, private request, server-side conflict checks, approve/reject/complete/cancel, privacy-preserving busy-slot view | Class Guru/Admin manage/approve; enrolled students request |
| Notification Center | In-app notifications for competition opening/results, issued certificates, equipment and studio decisions/requests | Recipient-only read; mark-read RPC |
| System Administration | Global Phase 7 feature flags, maintenance banner, aggregate health counts, append-only setting audit, link to existing account-role admin | Super Admin only |

## Account, class, project, and portfolio integration

- `/phase7` requires a real authenticated profile and at least one class visible through current RLS. The class selector is shared by every class-scoped module; records do not mix across classes.
- RPCs, not browser table writes, create/review competition entries, certificates, simulator runs, loans, bookings, feature settings, and notifications. Direct `INSERT`, `UPDATE`, and `DELETE` are revoked from authenticated clients for Phase 7 tables.
- Project-linked AI context is opt-in. Competitions require a project-linked portfolio with `approved` or `published` status. Certificates validate the selected source against existing reviewed records. Analytics reads Phase 3, Phase 5, and Phase 6 evidence; self-reported lesson progress is excluded.
- A student sees their own AI chat, simulator attempts, certificates, submissions, equipment requests, bookings, and notifications. Guru/Admin class reports are aggregate and class-scoped; the AI conversation is not readable by teachers.
- Phase 7 does not create a new Storage bucket and does not publish certificates or new works publicly. Existing private Phase 5/6 project/portfolio policies remain authoritative.

## AI Tutor provider setup and privacy

The Edge Function is `supabase/functions/creative-ai-tutor/index.ts`; `supabase/config.toml` requires JWT verification. It uses the user's bearer token and an authenticated RPC to check class/project membership; it does **not** use the service-role key. A provider endpoint must use HTTPS and support the Chat Completions request/response shape.

Set these as protected Supabase Function secrets only after school privacy review:

- `AI_TUTOR_API_URL` — provider endpoint (HTTPS)
- `AI_TUTOR_API_KEY` — provider credential
- `AI_TUTOR_MODEL` — model identifier configured by the school

Deploy with `supabase functions deploy creative-ai-tutor`. Do not expose these values in `VITE_*`, browser bundles, source, or support screenshots. Provider secrets are not included in this repository.

The question and generated answer are stored in the user's private tutor history. A student must explicitly check **Kirim brief proyek ke AI** before the Edge Function reads/sends the selected project's title and brief. The UI warns not to submit personal data, client secrets, or unlicensed material. The function caps input size and reserves a per-user quota of 40 requests per rolling 24 hours in a separate server-only usage table, serialized against concurrent requests and unaffected by deleting chat history. A provider failure after reservation still consumes one request. It prompts the model to coach rather than complete graded work. These are application safeguards, not a guarantee that the provider will retain no data or that the model is accurate. Review provider retention, subprocessors, residency, age requirements, content policy, and school consent before enabling the feature. The Admin feature flag defaults on in the migration seed; keep it off until the provider and privacy controls are approved.

## Staging rollout

1. Create a disposable Supabase staging project with synthetic Admin, class Guru, enrolled students, non-enrolled student, and unrelated-class accounts. Back up schema/data and verify a restore path.
2. Apply the Phase 1 baseline and Phase 2, 3, 5, and 6 migrations in documented order. Verify each prerequisite function, table, policy, bucket, and Edge Function before Phase 7.
3. Review the Phase 7 SQL with a PostgreSQL operator. Apply the migration with the deployment role, not from the browser. Confirm all 16 tables, RLS policies, grants, RPCs, triggers, constraints, and indexes exist, including the private tutor-usage reservation table.
4. Run `npm run validate:phase7`, `npm run typecheck`, and `npm run build`. These are source/build checks only; they do not test database semantics or account isolation.
5. Deploy `creative-ai-tutor` with `verify_jwt=true`. Configure protected provider secrets after privacy approval. First test with AI disabled, then enable and test opted-in project context using synthetic text.
6. Run every role/negative test below. Record actual account, class, action, result, and server logs; do not infer a pass from the UI hiding a control.
7. Obtain school privacy, safeguarding, accessibility, records-retention, and equipment safety sign-off before student use. Keep global feature flags off for any module that has not passed acceptance.

## Staging acceptance checklist

### Cross-class/account isolation

- Verify an enrolled student sees only their own tutor sessions, career/freelance runs, certificates, entries, loans, bookings, and notifications.
- Verify another student, a non-enrolled student, and an unrelated class teacher cannot select private records, call protected RPCs, or mutate data by direct REST/API requests.
- Verify an assigned Guru/Admin can see only the class reports and operational records they are authorized to manage. Confirm a Guru cannot access System Administration or change global settings.
- Verify service-role credentials never appear in frontend assets, browser storage, network requests, or source maps. No Phase 7 table grants `anon` access.

### AI Tutor

- Verify missing/expired JWT is rejected, user access to an unassigned project is rejected, class/project mismatch is rejected, provider-not-configured returns a clear safe error, and 41st daily request is rate-limited.
- Verify the standard request sends only the question; project title/brief is sent only after the explicit opt-in. Never use real student/client/private content for this test.
- Verify project prompt/history is treated as untrusted content, response-size limit, provider timeout/error handling, no answer is presented as a grade/certificate, and chat rows remain owner-only.
- Verify deleting a session deletes its turns and does not affect project/portfolio records.

### Simulators, competitions, credentials

- Confirm students can save career decisions only in an accessible class and see only their own attempts. Verify simulator language identifies scores as formative/self-reported.
- Check freelance calculation boundaries and scope-decision scoring against the documented server formula. Verify the result cannot issue an invoice or be interpreted as market advice.
- Verify only a Guru/Admin can open/close a class competition or judge. A student can submit only a portfolio they own that is approved/published and linked to a completed class project; reject duplicate entries, cross-class IDs, past deadlines, and unapproved portfolio status.
- Verify judge score, decision, award title, and feedback are persisted; only the owner/Guru can read result details. Verify opening/results produce recipient-safe notifications.
- Issue certificates only from a valid portfolio, project membership, competition award, or real reviewed competency assessment. Reject a forged source ID, non-enrolled recipient, arbitrary competency code, duplicate issuance, and student issue/revoke attempt. Revoke and verify the active credential view changes. Verify only recipient and class supervisors can read the row; public lookup is intentionally absent.

### Analytics, reports, achievements

- Compare competency analytics with selected source assessment rows and project/factory evaluations for both individual and team scopes. Confirm self-reported lesson progress is excluded and class filter is honored.
- Verify students cannot query other students' analytics or teacher reports. Verify teacher report is limited to the teacher's class and the CSV contains only documented aggregate fields.
- Confirm Achievement Dashboard filters teacher/admin views to the current account and does not show another student's portfolio/certificate.
- Test empty, large, and mixed-source datasets; verify the UI labels averages as descriptive indicators and avoids automatic rank/eligibility decisions.

### Equipment, rooms, notifications

- As Guru, create equipment, change it to maintenance/available/retired, and verify students cannot edit inventory. Request overlapping units from two accounts; server locking must prevent quantity overbooking. Check due-time boundaries and project/class mismatch.
- Exercise request → approve/reject → checkout → return. Verify only supervisor can approve/reject/check out, only borrower or supervisor can return, and condition notes remain scoped. Confirm status notifications go only to the right users.
- As Guru, create a room/capacity, then send overlapping booking requests concurrently. Verify studio-row lock and conflict RPC prevent simultaneous pending/approved overlap. Enforce future dates, duration/capacity bounds, project/class mismatch, cancellation rules, and teacher review.
- Verify the busy-slot RPC returns only room/time/status—not requester, purpose, or notes. Confirm students cannot read other users' booking rows directly.
- Verify marking one/all notifications read affects only the signed-in recipient, and feature disable does not grant extra table access.

### Administration and rollout

- Confirm global flag updates require Super Admin, reject unknown keys/type mismatch, write audit before/after values, and disable new use of the corresponding Edge/RPC workflow. With Equipment/Studio paused, requests/approvals stop while safe returns, rejects, cancellations, and completed-booking closeout remain available.
- Confirm maintenance notice is length limited and rendered as text, not HTML. Verify admin overview contains aggregate counts only.
- Test route deep link `/phase7`, browser back/forward, narrow/mobile layout, keyboard focus, empty/loading/error state, and browser console/network errors for each role.
- Run a backup/restore drill after migration. Record migration rollback/recovery plan; do not delete source activity records to clear operational errors.

## Local source checks

```sh
npm run validate:phase7
npm run typecheck
npm run build
```

The validator checks source wiring and expected policy/function markers. A successful build, static SQL parse, or HTTP route response does **not** apply the migration or prove RLS, Storage, database locking, provider privacy, concurrency, or end-to-end behavior. Live staging acceptance remains required.
