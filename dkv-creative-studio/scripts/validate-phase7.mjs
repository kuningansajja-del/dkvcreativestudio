import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const read = (path) => readFileSync(resolve(root, path), 'utf8');
const assert = (condition, message) => { if (!condition) throw new Error(message); };
const migration = read('supabase/migrations/20261210150000_phase7_future_skills_hub.sql');
const app = read('src/App.tsx') + read('src/components/AppShell.tsx') + read('src/pages/DashboardPage.tsx');
const page = read('src/pages/Phase7Page.tsx') + read('src/components/phase7/Phase7Tools.tsx');
const tools = ['AIAndSimulators.tsx','ShowcaseAndCredentials.tsx','InsightsAndFacilities.tsx','OperationsTools.tsx'].map((file) => read(`src/components/phase7/${file}`)).join('\n');
const service = read('src/lib/phase7.ts');
const types = read('src/types/database.ts');
const edge = read('supabase/functions/creative-ai-tutor/index.ts');
const config = read('supabase/config.toml');
const docs = read('docs/PHASE7_FUTURE_SKILLS_HUB.md');
const setup = read('docs/SUPABASE_SETUP.md');

for (const table of [
  'phase7_ai_tutor_sessions','phase7_ai_tutor_turns','phase7_ai_tutor_usage','phase7_career_attempts','phase7_freelance_runs',
  'phase7_competitions','phase7_competition_entries','phase7_competition_reviews','phase7_certificates',
  'phase7_equipment','phase7_equipment_loans','phase7_studios','phase7_studio_bookings',
  'phase7_notifications','phase7_system_settings','phase7_admin_audit',
]) {
  assert(migration.includes(`create table if not exists public.${table}`), `Missing Phase 7 table: ${table}`);
  assert(migration.includes(`alter table public.${table} enable row level security`), `RLS not enabled for: ${table}`);
}

for (const fn of [
  'dkv_phase7_feature_flags','dkv_phase7_can_tutor','dkv_phase7_reserve_tutor_turn','dkv_phase7_save_tutor_exchange','dkv_phase7_delete_tutor_session',
  'dkv_phase7_save_career_attempt','dkv_phase7_save_freelance_run','dkv_phase7_create_competition','dkv_phase7_submit_competition_entry',
  'dkv_phase7_review_competition_entry','dkv_phase7_issue_certificate','dkv_phase7_revoke_certificate','dkv_phase7_save_equipment',
  'dkv_phase7_request_equipment','dkv_phase7_equipment_action','dkv_phase7_save_studio','dkv_phase7_book_studio',
  'dkv_phase7_review_booking','dkv_phase7_cancel_booking','dkv_phase7_studio_availability','dkv_phase7_mark_notifications_read',
  'dkv_phase7_update_setting','dkv_phase7_competency_analytics','dkv_phase7_teacher_report','dkv_phase7_admin_overview',
]) assert(migration.includes(`function public.${fn}`), `Missing Phase 7 protected RPC: ${fn}`);

assert(migration.includes("user_id=auth.uid()") && migration.includes("recipient_id=auth.uid()"), 'Private user and notification ownership policies are missing.');
assert(migration.includes('public.dkv_is_teacher') && migration.includes('public.dkv_is_class_member'), 'Class/role checks are missing from Phase 7 access rules.');
assert(migration.includes("status in ('requested','approved','checked_out')") && migration.includes('for update'), 'Equipment reservation lock/conflict checks are missing.');
assert(migration.includes("status in ('pending','approved')") && migration.includes('p_ends_at'), 'Studio booking conflict checks are missing.');
assert(migration.includes("v_portfolio.status in ('approved','published')") || migration.includes("status in ('approved','published')"), 'Competition/certificate source must require reviewed portfolio evidence.');
assert(migration.includes("v_competition_entries") || migration.includes('status=\'awarded\''), 'Award-bound certificate checks are missing.');
assert(migration.includes("verify_jwt") || config.includes('[functions.creative-ai-tutor]'), 'AI Tutor JWT function config is missing.');
assert(config.includes('[functions.creative-ai-tutor]') && config.includes('verify_jwt = true'), 'AI Tutor must require verified JWT.');
assert(edge.includes('AI_TUTOR_API_URL') && edge.includes('AI_TUTOR_API_KEY') && edge.includes('AI_TUTOR_MODEL'), 'AI provider secrets must remain server-side.');
assert(!edge.includes('VITE_') && !service.includes('AI_TUTOR_API_KEY'), 'AI provider secret must not appear in browser code.');
assert(edge.includes('dkv_phase7_reserve_tutor_turn') && edge.includes('includeProjectContext') && edge.includes('sessionId'), 'AI Tutor must reserve usage and enforce opt-in project context server-side.');
assert(migration.includes('phase7_ai_tutor_usage') && migration.includes('for update') && migration.includes('reserved_at'), 'AI Tutor usage must use serialized, deletion-resistant quota reservations.');
assert(migration.includes('coalesce((select (s.setting_value #>>') && migration.includes(',false)'), 'Missing feature flags must fail closed.');
assert(!migration.includes('pg_catalog.coalesce(') && !migration.includes('pg_catalog.least(') && !migration.includes('pg_catalog.trim('), 'Special SQL expressions COALESCE/LEAST/TRIM must not be schema-qualified; use catalog functions such as btrim.');
assert(app.includes("'/phase7'") && app.includes("'phase7'") && app.includes('Future Skills Hub'), 'Phase 7 route/navigation/dashboard entry is missing.');
for (const label of ['AI Tutor','Creative Career Simulator','Freelance Business Simulator','Photography & Film Competition','Digital Certificate','Competency Analytics','Teacher Reports','Student Achievement Dashboard','Equipment Management','Studio Booking','Notification Center','System Administration']) {
  assert(tools.toLowerCase().includes(label.toLowerCase()) || page.toLowerCase().includes(label.toLowerCase()), `Missing Phase 7 UI feature: ${label}`);
}
assert(service.includes('dkv_phase7_teacher_report') && service.includes('dkv_phase7_competency_analytics') && service.includes('dkv_phase7_studio_availability'), 'Phase 7 reports/analytics/availability service is incomplete.');
assert(types.includes('phase7_certificates: DbTable') && types.includes('dkv_phase7_issue_certificate'), 'Phase 7 database types are incomplete.');
assert(docs.includes('has not been applied') && docs.includes('provider') && docs.includes('RLS') && setup.includes('20261210150000_phase7_future_skills_hub.sql'), 'Phase 7 deployment/privacy documentation is incomplete.');

console.log('Phase 7 source validation passed: 12 feature areas, class-scoped records, protected workflows, AI Edge Function, analytics, operations, and admin controls.');
console.log('Reminder: static checks do not apply SQL or verify Supabase RLS, Storage, provider setup, or live user journeys.');
