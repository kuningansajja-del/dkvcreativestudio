# Phase 3 · Creative Competency Academies

## Scope delivered in source

`src/lib/academyCatalog.ts` contains the complete authored curriculum for the ten requested DKV academies: Photography, Product Photography, Photojournalism, Videography, Cinematography, Short Film Production, Live Streaming, Audio Production, Photo Editing, and Video Editing. The catalog currently includes:

- 10 academy plans, 30 lessons, and 30 competency outcomes (3 per academy).
- 48 HTTPS references from official/vendor and professional ethics/film-learning sources.
- Learning objectives, required materials, tutorial steps, demonstrations, practice steps, expected evidence, and lesson-to-competency links.
- A four-question, 100-point, teacher-reviewed short-answer quiz; one assignment and one final project with rubric criteria per academy.
- Safety, consent, privacy, rights, and workflow notes appropriate to the medium.

`src/components/lms/AcademyPane.tsx` previews the content and lets an assigned teacher/Admin add a package to the selected class as a draft. The server-side `dkv_assign_competency_academy` RPC creates a shared Phase 3 subject, one class-scoped module, lessons, reference links, a quiz, task/project assignments, and lesson/outcome mappings in a single transaction. Content stays unpublished until an assigned teacher explicitly publishes it. `CompetencyMapPane.tsx` separates student self-reported lesson completion from teacher-reviewed competency evidence.

## Apply only after Phase 1 and Phase 2 are live in staging

1. Take and verify the required database backup. Use an isolated Supabase staging project with test-only users/data.
2. Ensure the Phase 1 baseline and Phase 2 migration have been reviewed and applied successfully. Phase 3 depends on `profiles`, `classes`, `class_memberships`, Phase 2 subjects/modules/lessons/resources/quizzes/attempts/assignments/submissions/progress, RLS helper functions, and `dkv_touch_updated_at`.
3. Review `supabase/migrations/20261210120000_phase3_creative_academies.sql` in source control and apply it once through the team's normal migration process.
4. Confirm the 10 catalog rows and 30 competency rows exist; check the four Phase 3 tables (`dkv_academy_catalog`, `dkv_competency_catalog`, `lms_academy_assignments`, `lms_lesson_competencies`) and teacher-reviewed evidence table (`lms_competency_assessments`), RLS policies, indexes, RPC grants, and triggers.
5. Authenticate a test teacher assigned to one class. Open Learning Studio → select the test class → Akademi DKV → Tugaskan ke kelas. The package should exist as a draft; no student should see it before publication.
6. Publish that package, test as an enrolled student, and confirm the LMS contains all three lesson records, published reference links, quiz, task, project, lesson progress markers, and competency map. Confirm another/non-enrolled student cannot read this class data.
7. Submit/review a quiz and assignment. Only after a Teacher review can that source appear in the Peta kompetensi evidence selector. Record a competency level and outcome-specific feedback, then verify the student sees only their own result.
8. Test withdrawing an academy: module, lessons, resource links, quiz, and assignments should become unpublished together; records/submissions remain retained.
9. Repeat with each of the remaining nine academies in the approved test class or separate test class. Validate unique assignment, references, learning objectives, task/project rubric, and class-scoped visibility.

## Competency mastery scale

- **1 · Mulai berkembang** — recognition/attempt is emerging; needs frequent guidance.
- **2 · Berkembang** — partial or inconsistent performance; can improve with targeted feedback.
- **3 · Terbukti** — evidence meets the expected outcome in the reviewed brief.
- **4 · Mahir / transfer** — accurate, intentional performance that transfers to a new constraint/context.

The level and 0–100 score are teacher judgements tied to a reviewed quiz attempt or assignment submission. Lesson completion is stored and displayed separately; it must not be interpreted as mastery or an academic grade. A review record for the same student/outcome/source is updated on revision; it is not an immutable grade history.

## Verification status and boundaries

- `npm run validate:academies` validates all ten codes, all lessons, 30 competencies, coverage mapping, quiz totals, rubric presence, content-length bounds, and HTTPS reference URLs.
- `npm run typecheck` and `npm run build` validate and bundle frontend source.
- Local `pglast` parsing confirms SQL grammar only. The new migration has **not** been executed against PostgreSQL/Supabase in this workspace; relational compatibility, triggers, RPC behavior, RLS enforcement, publication flows, and storage integration remain unverified live.
- `.env.local` and a connected staging project are absent. No lesson, assignment, competency, or student record has been deployed.
- The catalog's tutorial/demonstration materials are authored text and step-by-step activities with linked references. This package does not embed or guarantee third-party video/media availability.
