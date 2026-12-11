import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const read = (path) => readFileSync(resolve(root, path), 'utf8');
const assert = (condition, message) => { if (!condition) throw new Error(message); };
const expectedTypes = ['photography', 'photojournalism', 'product-photography', 'short-film', 'videography', 'live-streaming'];

const catalog = read('src/lib/projectCatalog.ts');
const migration = read('supabase/migrations/20261210130000_phase5_creative_project_management.sql');
const projectClient = read('src/lib/projects.ts');
const projectUi = read('src/pages/ProjectsPage.tsx') + read('src/components/projects/ProjectWorkspaceView.tsx');
const app = read('src/App.tsx') + read('src/components/AppShell.tsx');
const showcase = read('src/pages/ShowcasePage.tsx') + read('supabase/functions/creative-showcase/index.ts');
const docs = read('docs/PHASE5_PROJECTS_PORTFOLIO.md');

for (const code of expectedTypes) {
  assert(catalog.includes(`code: '${code}'`), `Missing project catalog type: ${code}`);
  assert(migration.includes(`('${code}',`), `Missing seeded Supabase template: ${code}`);
}
assert((catalog.match(/stages: commonStages\(\[/g) ?? []).length === 6, 'Each project type must define a stage blueprint.');
assert((catalog.match(/^\s{6}\['[^']+',/gm) ?? []).length >= 30, 'Each template must provide multiple production stages.');

for (const table of [
  'creative_project_templates', 'creative_projects', 'creative_project_members', 'creative_project_stages', 'creative_project_reviews',
  'creative_project_assets', 'creative_storyboard_frames', 'creative_shot_list_items', 'creative_production_tasks',
  'creative_project_assessments', 'creative_project_reflections', 'creative_project_presentations',
]) assert(migration.includes(`create table if not exists public.${table}`), `Missing project table: ${table}`);

for (const functionName of [
  'dkv_create_creative_project', 'dkv_project_add_member', 'dkv_submit_creative_project_stage', 'dkv_review_creative_project_stage',
  'dkv_save_creative_project_assessment', 'dkv_set_project_public_consent', 'dkv_project_portfolio_ready',
  'dkv_save_creative_portfolio_draft', 'dkv_request_creative_portfolio_review', 'dkv_cancel_creative_portfolio_review',
  'dkv_review_creative_portfolio', 'dkv_publish_creative_portfolio',
]) assert(migration.includes(`function public.${functionName}`), `Missing protected workflow RPC: ${functionName}`);

assert(migration.includes("values('dkv-projects','dkv-projects',false"), 'The project file bucket must remain private.');
assert(migration.includes('create policy creative_project_assets_member_teacher_read'), 'Missing private project asset RLS.');
assert(migration.includes("status='approved' and new.status='published'"), 'Publishing must follow a prior teacher approval state.');
assert(migration.includes('public.dkv_project_portfolio_ready'), 'Portfolio review/publication must recheck readiness.');
assert(migration.includes('join public.class_memberships cm on cm.class_id=p.class_id and cm.user_id=m.user_id'), 'Project read access must require active class membership.');
assert(migration.includes('(user_id=auth.uid() and public.dkv_is_class_member(class_id))'), 'Former members must not retain access to project membership rows after leaving class.');
assert(migration.includes('student_id=auth.uid() and public.dkv_is_project_member(project_id)'), 'Former members must not retain project assessment/reflection access after leaving class.');
assert(migration.includes('creative_project_class_departure_consent') && migration.includes('pg_catalog.pg_trigger_depth()>1'), 'Consent withdrawal on unenrollment must withdraw publication.');

for (const feature of ['storyboard', 'shot list', 'jadwal', 'Bukti proses', 'Asesmen individu', 'Asesmen kelompok', 'Refleksi', 'Presentasi siswa', 'consent']) {
  assert(projectUi.toLowerCase().includes(feature.toLowerCase()), `Project UI is missing workflow feature: ${feature}`);
}
assert(projectUi.includes('dkv_review_creative_project_stage') || projectClient.includes('dkv_review_creative_project_stage'), 'Missing teacher stage-review client.');
assert(app.includes("'/showcase'") && app.includes("'projects'"), 'Project/showcase routes are not connected to the app shell.');
assert(showcase.includes("'creative-showcase'") && showcase.includes('Karya pilihan') || showcase.includes('listPublicShowcase'), 'Public showcase page or endpoint is missing.');
assert(showcase.includes('signedUrl') || projectClient.includes('createSignedUrl'), 'Showcase/private files need signed URLs.');
assert(docs.includes('not been applied') && docs.includes('staging') && docs.includes('consent'), 'Phase 5 staging/security documentation is missing.');

console.log(`Phase 5 source validation passed: ${expectedTypes.length} project types, staged production templates, protected project workflows, and public approval-gated showcase.`);
console.log('Reminder: this static check does not parse/apply SQL, test RLS/Storage, or verify a live Supabase deployment.');
