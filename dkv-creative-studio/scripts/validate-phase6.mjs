import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const read = (path) => readFileSync(resolve(root, path), 'utf8');
const assert = (condition, message) => { if (!condition) throw new Error(message); };
const migration = read('supabase/migrations/20261210140000_phase6_teaching_factory.sql');
const page = read('src/pages/TeachingFactoryPage.tsx');
const client = read('src/lib/teachingFactory.ts');
const types = read('src/types/database.ts');
const app = read('src/App.tsx') + read('src/components/AppShell.tsx') + read('src/pages/DashboardPage.tsx');
const docs = read('docs/PHASE6_TEACHING_FACTORY.md');

for (const table of [
  'creative_factory_clients','creative_factory_jobs','creative_factory_team','creative_factory_documents',
  'creative_factory_milestones','creative_factory_reviews','creative_factory_assets','creative_factory_worklogs',
  'creative_factory_cost_entries','creative_factory_evaluations',
]) assert(migration.includes(`create table if not exists public.${table}`), `Missing Teaching Factory table: ${table}`);

for (const fn of [
  'dkv_factory_roster','dkv_factory_save_client','dkv_factory_create_job','dkv_factory_save_document',
  'dkv_factory_submit_document','dkv_factory_review_document','dkv_factory_accept_document','dkv_factory_authorize_production',
  'dkv_factory_register_asset','dkv_factory_submit_milestone','dkv_factory_review_milestone','dkv_factory_issue_invoice',
  'dkv_factory_mark_invoice_paid','dkv_factory_save_evaluation',
]) assert(migration.includes(`function public.${fn}`), `Missing protected Teaching Factory RPC: ${fn}`);

assert((migration.match(/\('kickoff'|'preproduction'|'production'|'quality-review'|'delivery'/g) ?? []).length >= 5, 'Production workflow must seed five ordered milestones.');
assert(migration.includes("values('dkv-factory','dkv-factory',false"), 'Factory file bucket must be private.');
assert(migration.includes('public.dkv_is_factory_member') && migration.includes('public.dkv_is_factory_teacher'), 'Factory RLS must scope active team members and assigned supervisors.');
assert(migration.includes('status=\'signed\'') && migration.includes('dkv_factory_authorize_production'), 'Production must be gated by approved quotation and signed training contract.');
assert(migration.includes("asset_type=v_asset_type") && migration.includes("v_m.code='delivery'"), 'Milestone submissions must require evidence and final delivery assets.');
assert(migration.includes('total_amount=v_quote.total_amount') && migration.includes("status='issued'"), 'Invoice amount must follow the accepted quotation and remain simulated.');
assert(migration.includes('creative_factory_individual_eval_once') && migration.includes('creative_factory_team_eval_once'), 'Evaluation must store team quality and individual contributions.');

for (const text of ['Client brief','Creative proposal','Production budget','Quotation','Invoice simulasi','Kontrak layanan simulasi','Production workflow','Final delivery','Laporan produksi','kontribusi','portfolio']) {
  assert(page.toLowerCase().includes(text.toLowerCase()), `Teaching Factory UI is missing ${text}.`);
}
assert(page.includes('reviewFactoryMilestone') && page.includes('reviewFactoryDocument'), 'Supervisor approval/revision actions are missing from UI.');
assert(client.includes("createSignedUrl(path, 15 * 60)") && client.includes("from(FACTORY_BUCKET).upload"), 'Private upload and expiring signed-link workflow is missing.');
assert(types.includes('creative_factory_documents: DbTable') && types.includes('dkv_factory_create_job'), 'Phase 6 database types are missing.');
assert(app.includes("'/factory'") && app.includes("'factory'") && app.includes('Teaching Factory'), 'Teaching Factory route/navigation is missing.');
assert(docs.includes('invoice issuer') && docs.includes('staging') && docs.includes('contact'), 'Phase 6 safety/deployment documentation is incomplete.');

console.log('Phase 6 source validation passed: client CRM, approval-gated document workflow, private delivery, team reporting, evaluation, and portfolio.');
console.log('Reminder: static checks do not apply SQL or verify Supabase RLS, Storage, or live workflow behavior.');
