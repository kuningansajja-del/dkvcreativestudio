# Phase 5 · Creative Project Management & Digital Portfolio

## Delivery state

Phase 5 now has application source, a typed project catalog, a Supabase migration, a public showcase Edge Function, and a staging/QA procedure. **The migration has not been applied, parsed by a live PostgreSQL/Supabase project, or tested against a staging database.** The UI depends on the Phase 1 baseline and Phase 2/3 objects already being present. Do not use with student data until the complete staging checklist below passes.

This delivery includes client-side MIME/size checks and database/Storage allowlists, but those checks inspect declared MIME metadata, not file bytes. They are not malware scanning, content moderation, guardian consent, a legal release form, or an institutional privacy review.

## Included workflow

The project catalog offers six templates:

1. **Individual photography** — research/brief, shot plan, capture/process evidence, edit/QC, presentation/reflection.
2. **Photojournalism** — pitch/research, access/ethics, reporting/evidence, verification/edit, presentation/reflection.
3. **Product photography** — brief/style guide, lighting test, capture/evidence, color/QC, presentation/reflection.
4. **Group short film** — development/script, pre-production, production evidence, edit/review/revision, screening/reflection.
5. **Videography** — concept/storyboard, shot list/schedule, capture evidence, edit/audio/QC, presentation/reflection.
6. **Group live streaming** — rundown/crew, system plan, rehearsal evidence, simulated operation/revision, presentation/debrief.

Each created project receives five stages with proportional deadlines derived from its project deadline. The creation flow requires a role and responsibility for every project member. Group templates require 2–8 enrolled students and an explicitly listed owner. Every stage submission requires a note and at least one private evidence file. A teacher reviews each stage and either approves it or requests changes before the next stage opens. Workspace planning includes an editable storyboard, shot list, assigned production tasks, start dates, deadlines, status, and crew roles.

After all stages are approved, a class teacher can record rubric-based **individual assessments for every member** and a **team/project assessment**. On an individual template, the team/project scope is the overall work assessment. Students record individual reflections; the project owner records the team/project reflection. Students prepare/schedule/mark their presentation as presented; a teacher can record presentation feedback.

The project owner can save one private portfolio draft per project. Before review, the server requires completion, approved stages, an image cover, rights confirmation, individual and team assessments, individual and team reflections, a completed presentation, and explicit current consent from every member. A teacher then approves or returns the portfolio. Approval alone does **not** make it public: an assigned teacher must perform a separate publish action. Consent can be revoked later; the database trigger withdraws a published entry when a member opts out. Teachers can also withdraw a published entry.

## Source files

- Catalog: `src/lib/projectCatalog.ts`
- Database migration: `supabase/migrations/20261210130000_phase5_creative_project_management.sql`
- Client data operations and private uploads: `src/lib/projects.ts`
- Project board/workspace: `src/pages/ProjectsPage.tsx`, `src/components/projects/ProjectWorkspaceView.tsx`
- Public gallery: `src/pages/ShowcasePage.tsx`
- Public, sanitized read endpoint: `supabase/functions/creative-showcase/index.ts`

The Phase 5 migration extends the Phase 1 `portfolio_items` table. It creates a private `dkv-projects` Storage bucket. Do not make that bucket public and do not expose a service-role key to browser code.

## Staging deployment

1. Create a **disposable Supabase staging project** with synthetic test accounts and no real student work. Back up and inspect the current schema first.
2. Apply the Phase 1 baseline `supabase-schema.sql` only to a clean staging project. Apply Phase 2 and Phase 3 migrations in the documented order. Verify their tables, helper functions, buckets, and policies before moving on.
3. Read the full Phase 5 SQL migration and compare all referenced Phase 1/2/3 objects, constraints, trigger behavior, grants, and Storage policy behavior. Check especially the updated `portfolio_items` trigger/state machine and the project-plan/reflection/presentation guards.
4. Apply the Phase 5 migration once using a migration/deployment role, not a browser session. Capture the SQL tool output. Confirm all expected tables, RPCs, triggers, policies, grants, indexes, and the private `dkv-projects` bucket exist. Confirm the six active template rows and five stage blueprint entries per template.
5. Configure the browser with only `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`; restart the app. Do not use `service_role` under any `VITE_*` variable.
6. Deploy the showcase function and keep its secret server-side:

   ```sh
   supabase functions deploy creative-showcase
   supabase secrets set SUPABASE_SERVICE_ROLE_KEY=SECRET_SERVICE_ROLE_SERVER
   ```

   Supabase supplies `SUPABASE_URL` to the Edge Function. The function is configured with `verify_jwt = false` because the only public response is a fixed, sanitized list of already-published portfolio fields plus short-lived signed cover URLs. It does not return student IDs, class IDs, private descriptions, process assets, assessment/reflection data, or raw Storage paths. It rechecks portfolio readiness and every member's current consent before returning a cover. Keep response fields allowlisted if the endpoint changes.
7. Deploy the React app, or use the staging Vite server, and open `/projects` (authenticated) and `/showcase` (public). Verify browser CORS, Auth redirects, private bucket access, signed URL expiry, and Edge Function logs. Set the Supabase Auth Site URL and redirect URLs to the actual staging/production origins.

## Staging acceptance and security tests

Record the actor, expected result, actual result, and evidence for each test. Do not mark an item passed based solely on UI behavior; repeat restricted operations through the Supabase API/SQL client with test accounts.

### Project types and access

- As an enrolled student, create each of the six project types. Confirm each template's collaboration rule, five stages, stage deadlines, project deadline, and initial owner responsibility.
- Confirm a student cannot create a project for a non-enrolled class, add a non-enrolled student, duplicate a crew member, exceed eight group members, or omit their own owner row.
- Confirm a student sees only projects where they are a member; a teacher sees only the classes assigned to them; an unrelated teacher, non-enrolled student, and anon user cannot read private project records.
- Confirm only the project owner can add/update the crew. Verify role/responsibility changes are stored and the project locks planning/crew updates after final review.

### Stages, evidence, planning, review

- Confirm an active stage cannot be submitted without a 5+ character note and a private evidence asset. Confirm a later stage cannot be submitted before every prior stage is approved.
- Upload an allowed image/PDF/video file and confirm file name, declared MIME, size, stage, uploader, caption, and timestamp. Verify only members/assigned teacher can request a short-lived signed URL. Test rejected MIME types, empty files, oversized files, path traversal, foreign project IDs, and direct Storage API writes.
- Confirm storyboard frames, shot-list rows and assigned crew, and production schedule tasks persist. Reject a schedule task assigned to a non-member or extending past the project deadline.
- Submit a stage, approve it as the assigned teacher, and request a revision on a different stage. Confirm the next stage opens only after approval and the changed stage can be resubmitted.
- Confirm project stage evidence and review feedback remain private; anon must not read table rows, private object paths, reviews, or signed URLs.

### Assessment, reflection, presentation, portfolio

- Complete every stage. As an unrelated account, attempt to save a teacher assessment and verify it is denied. As the assigned teacher, save a team/project assessment and an individual assessment for every member.
- Save one individual reflection per member and one team reflection. Verify a student cannot read another student's individual reflection or assessment, while the team reflection and team assessment are readable by members. Verify the teacher can review project evidence.
- Save a presentation, schedule it, mark it presented, and add teacher feedback. Verify only a project member can edit student presentation content and only the class teacher can change feedback.
- Confirm the portfolio request is rejected until *every* readiness gate passes, including each member consent. Confirm draft edits cannot set approval/publication metadata.
- Confirm an assigned teacher can review a pending portfolio with feedback, but a student cannot approve or publish. Confirm an approved portfolio is still absent from `/showcase` until the separate teacher publish action.
- After publishing, confirm only the public title/description, optional credit line, project type, publication date, and short-lived cover URL are returned. Confirm raw `student_id`, `class_id`, storage path, private description, files, reviews, assessment, and reflection are absent.
- Revoke one member's consent and confirm the database withdraws the published entry; then verify the Edge Function stops listing it on its next request. Unenroll a consenting member from the class and confirm the migration revokes that consent and withdraws any live entry. Confirm the teacher can also withdraw publication. A previously issued signed cover URL may remain usable only until its short expiry (currently 120 seconds); account for that short revocation window in school policy.
- Verify existing Phase 1 portfolio rows remain private and editable/reviewable only through their established approved flow. Verify migration does not accidentally publish or delete old rows.

### Release gate

- Run `npm run validate:phase5`, `npm run typecheck`, and `npm run build`.
- Apply SQL successfully in staging and run every acceptance case above as Admin, assigned Teacher, project Owner, project Member, other enrolled student, non-enrolled student, and anon.
- Have the school privacy/security owner review copyright, subject/talent consent, public student work, data retention, guardian consent requirements, file scanning/quarantine, backup, incident response, and student account deletion before production.
- Production is not ready until the school explicitly accepts the remaining file scanning/moderation and privacy-policy controls.

## Known limits

- No staging database or Supabase project is connected to this workspace. Database application, PostgreSQL parsing against the target version, RLS/storage tests, Edge Function deployment, and live public showcase behavior remain unverified.
- Upload checks validate declared MIME type, allowlist, and size; they do not inspect actual file bytes, macros, malware, or media contents. Add an approved server-side quarantine/scanning workflow before accepting untrusted student files in production.
- The consent control is a technical opt-in and withdrawal mechanism, not a substitute for school policy, subject/talent release forms, or guardian permission.
- The public cover URL expires after 120 seconds. A URL already issued cannot be revoked instantly; it expires naturally. Gallery consumers must re-request the endpoint for fresh URLs.
- The project portfolio UI covers Phase 5 project-linked portfolios. It does not replace or expose other legacy/Phase 1 portfolio records.
