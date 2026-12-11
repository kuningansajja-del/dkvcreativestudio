import { supabase } from './supabase';
import type { Json, Phase7FeatureKey } from '../types/database';

function client() {
  if (!supabase) throw new Error('Supabase belum dikonfigurasi.');
  return supabase;
}

export interface Phase7Features {
  flags: Record<Phase7FeatureKey, boolean>;
  maintenanceMessage: string;
}

export async function getPhase7Features(): Promise<Phase7Features> {
  const { data, error } = await client().rpc('dkv_phase7_feature_flags');
  if (error) throw error;
  const raw = (data ?? {}) as Record<string, Json>;
  const keys: Phase7FeatureKey[] = ['ai_tutor_enabled','career_simulator_enabled','freelance_simulator_enabled','competitions_enabled','certificates_enabled','competency_analytics_enabled','teacher_reports_enabled','achievement_dashboard_enabled','equipment_enabled','studio_booking_enabled','notifications_enabled'];
  const flags = Object.fromEntries(keys.map((key) => [key, raw[key] === true])) as Record<Phase7FeatureKey, boolean>;
  const messageValue = raw.maintenance_message;
  return { flags, maintenanceMessage: typeof messageValue === 'string' ? messageValue : '' };
}

export type TutorSession = { id: string; user_id: string; class_id: string | null; project_id: string | null; title: string; created_at: string; updated_at: string };
export type TutorTurn = { id: string; session_id: string; role: 'user' | 'assistant'; content: string; created_at: string };
export type TutorProject = { id: string; title: string; project_type: string; status: string };
export async function listTutorProjects(classId: string): Promise<TutorProject[]> {
  const { data, error } = await client().from('creative_projects').select('id,title,project_type,status').eq('class_id', classId).order('updated_at', { ascending: false }).limit(100);
  if (error) throw error;
  return data ?? [];
}
export async function listTutorSessions(classId: string): Promise<TutorSession[]> {
  const { data, error } = await client().from('phase7_ai_tutor_sessions').select('id,user_id,class_id,project_id,title,created_at,updated_at').eq('class_id', classId).order('updated_at', { ascending: false }).limit(30);
  if (error) throw error;
  return data ?? [];
}
export async function listTutorTurns(sessionId: string): Promise<TutorTurn[]> {
  const { data, error } = await client().from('phase7_ai_tutor_turns').select('id,session_id,role,content,created_at').eq('session_id', sessionId).order('created_at', { ascending: true }).limit(100);
  if (error) throw error;
  return data ?? [];
}
export async function askAITutor(input: { question: string; classId: string; projectId?: string | null; includeProjectContext: boolean; sessionId?: string | null }): Promise<{ sessionId: string; answer: string }> {
  const { data, error } = await client().functions.invoke('creative-ai-tutor', {
    body: { question: input.question, classId: input.classId, projectId: input.projectId ?? null, includeProjectContext: input.includeProjectContext, sessionId: input.sessionId ?? null },
  });
  if (error) throw error;
  const answer = typeof data?.answer === 'string' ? data.answer : '';
  const sessionId = typeof data?.sessionId === 'string' ? data.sessionId : '';
  if (!answer.trim() || !sessionId) throw new Error('AI Tutor tidak mengembalikan jawaban tersimpan. Coba lagi.');
  return { sessionId, answer };
}
export async function deleteTutorSession(sessionId: string): Promise<void> {
  const { error } = await client().rpc('dkv_phase7_delete_tutor_session', { p_session_id: sessionId });
  if (error) throw error;
}

export type CareerAttempt = { id: string; class_id: string; user_id: string; career_track: string; scenario_code: string; selected_option: string; score: number; reflection: string; created_at: string };
export async function saveCareerAttempt(input: { classId: string; careerTrack: string; scenarioCode: string; selectedOption: string; score: number; reflection: string }): Promise<string> {
  const { data, error } = await client().rpc('dkv_phase7_save_career_attempt', { p_class_id: input.classId, p_career_track: input.careerTrack, p_scenario_code: input.scenarioCode, p_selected_option: input.selectedOption, p_score: input.score, p_reflection: input.reflection });
  if (error) throw error;
  return data;
}
export async function listCareerAttempts(classId: string): Promise<CareerAttempt[]> {
  const { data, error } = await client().from('phase7_career_attempts').select('id,class_id,user_id,career_track,scenario_code,selected_option,score,reflection,created_at').eq('class_id', classId).order('created_at', { ascending: false }).limit(50);
  if (error) throw error;
  return data ?? [];
}

export type FreelanceRun = { id: string; class_id: string; user_id: string; service_code: string; estimated_hours: number; quote_amount: number; direct_cost: number; scope_decision: 'change-order' | 'decline' | 'absorb'; simulated_profit: number; score: number; reflection: string; created_at: string };
export async function saveFreelanceRun(input: { classId: string; serviceCode: string; estimatedHours: number; quoteAmount: number; directCost: number; scopeDecision: FreelanceRun['scope_decision']; reflection: string }): Promise<string> {
  const { data, error } = await client().rpc('dkv_phase7_save_freelance_run', { p_class_id: input.classId, p_service_code: input.serviceCode, p_estimated_hours: input.estimatedHours, p_quote_amount: input.quoteAmount, p_direct_cost: input.directCost, p_scope_decision: input.scopeDecision, p_reflection: input.reflection });
  if (error) throw error;
  return data;
}
export async function listFreelanceRuns(classId: string): Promise<FreelanceRun[]> {
  const { data, error } = await client().from('phase7_freelance_runs').select('id,class_id,user_id,service_code,estimated_hours,quote_amount,direct_cost,scope_decision,simulated_profit,score,reflection,created_at').eq('class_id', classId).order('created_at', { ascending: false }).limit(50);
  if (error) throw error;
  return data ?? [];
}

export type Competition = { id: string; class_id: string; title: string; brief: string; rules: string; due_at: string; announce_at: string | null; status: 'draft' | 'open' | 'judging' | 'closed'; created_by: string; created_at: string; updated_at: string };
export type CompetitionEntry = { id: string; competition_id: string; class_id: string; student_id: string; portfolio_item_id: string; project_id: string; title: string; statement: string; status: 'submitted' | 'shortlisted' | 'awarded' | 'not_selected' | 'withdrawn'; award_title: string; reviewer_feedback: string; reviewed_by: string | null; reviewed_at: string | null; submitted_at: string };
export type PortfolioChoice = { id: string; class_id: string | null; student_id: string; title: string; status: string; project_id: string | null; updated_at: string };
export type CompletedProjectChoice = { id: string; title: string; owner_id: string; status: string; due_at: string };
export async function listCompetitions(classId: string): Promise<Competition[]> {
  const { data, error } = await client().from('phase7_competitions').select('id,class_id,title,brief,rules,due_at,announce_at,status,created_by,created_at,updated_at').eq('class_id', classId).order('created_at', { ascending: false }).limit(100);
  if (error) throw error;
  return data ?? [];
}
export async function listCompetitionEntries(classId: string): Promise<CompetitionEntry[]> {
  const { data, error } = await client().from('phase7_competition_entries').select('id,competition_id,class_id,student_id,portfolio_item_id,project_id,title,statement,status,award_title,reviewer_feedback,reviewed_by,reviewed_at,submitted_at').eq('class_id', classId).order('submitted_at', { ascending: false }).limit(250);
  if (error) throw error;
  return data ?? [];
}
export async function listClassPortfolios(classId: string): Promise<PortfolioChoice[]> {
  const { data, error } = await client().from('portfolio_items').select('id,class_id,student_id,title,status,project_id,updated_at').eq('class_id', classId).in('status', ['approved','published']).order('updated_at', { ascending: false }).limit(250);
  if (error) throw error;
  return data ?? [];
}
export async function listClassProjectMemberships(classId: string): Promise<Array<{ project_id: string; user_id: string }>> {
  const { data, error } = await client().from('creative_project_members').select('project_id,user_id').eq('class_id', classId).limit(1000);
  if (error) throw error;
  return data ?? [];
}
export type CompetencyCertificateSource = { id: string; student_id: string; competency_code: string; score: number };
export async function listCompetencyCertificateSources(classId: string): Promise<CompetencyCertificateSource[]> {
  const { data, error } = await client().from('lms_competency_assessments').select('id,student_id,competency_code,score').eq('class_id', classId).order('reviewed_at', { ascending: false }).limit(500);
  if (error) throw error;
  return data ?? [];
}
export async function listCompletedProjects(classId: string): Promise<CompletedProjectChoice[]> {
  const { data, error } = await client().from('creative_projects').select('id,title,owner_id,status,due_at').eq('class_id', classId).in('status', ['completed','archived']).order('updated_at', { ascending: false }).limit(250);
  if (error) throw error;
  return data ?? [];
}
export async function listMyProjectIds(classId: string, userId: string): Promise<string[]> {
  const { data, error } = await client().from('creative_project_members').select('project_id').eq('class_id', classId).eq('user_id', userId).limit(250);
  if (error) throw error;
  return (data ?? []).map((row) => row.project_id);
}
export async function createCompetition(input: { classId: string; title: string; brief: string; rules: string; dueAt: string; announceAt: string | null }): Promise<string> {
  const { data, error } = await client().rpc('dkv_phase7_create_competition', { p_class_id: input.classId, p_title: input.title, p_brief: input.brief, p_rules: input.rules, p_due_at: input.dueAt, p_announce_at: input.announceAt });
  if (error) throw error;
  return data;
}
export async function setCompetitionStatus(competitionId: string, status: Competition['status']): Promise<void> {
  const { error } = await client().rpc('dkv_phase7_set_competition_status', { p_competition_id: competitionId, p_status: status });
  if (error) throw error;
}
export async function submitCompetitionEntry(input: { competitionId: string; portfolioItemId: string; title: string; statement: string }): Promise<string> {
  const { data, error } = await client().rpc('dkv_phase7_submit_competition_entry', { p_competition_id: input.competitionId, p_portfolio_item_id: input.portfolioItemId, p_title: input.title, p_statement: input.statement });
  if (error) throw error;
  return data;
}
export async function reviewCompetitionEntry(input: { entryId: string; decision: 'shortlist' | 'award' | 'not_selected' | 'comment'; score: number; feedback: string; awardTitle: string }): Promise<string> {
  const { data, error } = await client().rpc('dkv_phase7_review_competition_entry', { p_entry_id: input.entryId, p_decision: input.decision, p_score: input.score, p_feedback: input.feedback, p_award_title: input.awardTitle });
  if (error) throw error;
  return data;
}

export type Certificate = { id: string; class_id: string; student_id: string; recipient_name: string; title: string; description: string; source_kind: 'portfolio' | 'project' | 'competition' | 'competency'; source_id: string; competency_codes: string[]; credential_code: string; status: 'active' | 'revoked'; issued_by: string; issued_at: string; revoked_by: string | null; revoked_at: string | null; revoke_reason: string };
export async function listCertificates(classId: string): Promise<Certificate[]> {
  const { data, error } = await client().from('phase7_certificates').select('id,class_id,student_id,recipient_name,title,description,source_kind,source_id,competency_codes,credential_code,status,issued_by,issued_at,revoked_by,revoked_at,revoke_reason').eq('class_id', classId).order('issued_at', { ascending: false }).limit(250);
  if (error) throw error;
  return data ?? [];
}
export async function issueCertificate(input: { classId: string; studentId: string; sourceKind: Certificate['source_kind']; sourceId: string; title: string; description: string; competencyCodes: string[] }): Promise<string> {
  const { data, error } = await client().rpc('dkv_phase7_issue_certificate', { p_class_id: input.classId, p_student_id: input.studentId, p_source_kind: input.sourceKind, p_source_id: input.sourceId, p_title: input.title, p_description: input.description, p_competency_codes: input.competencyCodes });
  if (error) throw error;
  return data;
}
export async function revokeCertificate(certificateId: string, reason: string): Promise<void> {
  const { error } = await client().rpc('dkv_phase7_revoke_certificate', { p_certificate_id: certificateId, p_reason: reason });
  if (error) throw error;
}

export type AnalyticsRow = { student_id: string; full_name: string; competency_code: string; competency_title: string; academy_code: string; source_type: string; score: number; mastery_level: number; reviewed_at: string };
export async function listCompetencyAnalytics(classId: string, studentId: string | null): Promise<AnalyticsRow[]> {
  const { data, error } = await client().rpc('dkv_phase7_competency_analytics', { p_class_id: classId, p_student_id: studentId });
  if (error) throw error;
  return data ?? [];
}
export interface TeacherReportStudent { user_id: string; full_name: string; competency_evidence: number; competency_average: number; project_contributions: number; approved_portfolio_items: number; certificates: number; competition_entries: number; career_scenarios: number; freelance_simulations: number }
export interface TeacherReport { class_name: string; generated_at: string; student_count: number; project_count: number; completed_projects: number; approved_portfolios: number; certificate_count: number; competency_evidence_count: number; competency_average: number; factory_jobs_evaluated: number; competition_entries: number; students: TeacherReportStudent[] }
export async function getTeacherReport(classId: string): Promise<TeacherReport> {
  const { data, error } = await client().rpc('dkv_phase7_teacher_report', { p_class_id: classId });
  if (error) throw error;
  return data as unknown as TeacherReport;
}
export interface AdminOverview { profiles: number; classes: number; tutor_sessions: number; competition_entries: number; certificates: number; equipment: number; studio_bookings: number; unread_notifications: number }
export async function getAdminOverview(): Promise<AdminOverview> {
  const { data, error } = await client().rpc('dkv_phase7_admin_overview');
  if (error) throw error;
  return data as unknown as AdminOverview;
}

export type Equipment = { id: string; class_id: string; asset_tag: string; name: string; category: string; description: string; quantity: number; status: 'available' | 'maintenance' | 'retired'; created_by: string; created_at: string; updated_at: string };
export type EquipmentLoan = { id: string; equipment_id: string; class_id: string; borrower_id: string; project_id: string | null; factory_job_id: string | null; units: number; starts_at: string; due_at: string; status: 'requested' | 'approved' | 'rejected' | 'checked_out' | 'returned' | 'cancelled'; note: string; condition_out: string; condition_in: string; approved_by: string | null; requested_at: string; updated_at: string; checked_out_at: string | null; returned_at: string | null };
export async function listEquipment(classId: string): Promise<Equipment[]> {
  const { data, error } = await client().from('phase7_equipment').select('id,class_id,asset_tag,name,category,description,quantity,status,created_by,created_at,updated_at').eq('class_id', classId).order('name');
  if (error) throw error;
  return data ?? [];
}
export async function listEquipmentLoans(classId: string): Promise<EquipmentLoan[]> {
  const { data, error } = await client().from('phase7_equipment_loans').select('id,equipment_id,class_id,borrower_id,project_id,factory_job_id,units,starts_at,due_at,status,note,condition_out,condition_in,approved_by,requested_at,updated_at,checked_out_at,returned_at').eq('class_id', classId).order('requested_at', { ascending: false }).limit(250);
  if (error) throw error;
  return data ?? [];
}
export async function saveEquipment(input: { id: string | null; classId: string; assetTag: string; name: string; category: string; description: string; quantity: number; status: Equipment['status'] }): Promise<string> {
  const { data, error } = await client().rpc('dkv_phase7_save_equipment', { p_equipment_id: input.id, p_class_id: input.classId, p_asset_tag: input.assetTag, p_name: input.name, p_category: input.category, p_description: input.description, p_quantity: input.quantity, p_status: input.status });
  if (error) throw error;
  return data;
}
export async function requestEquipment(input: { equipmentId: string; units: number; startsAt: string; dueAt: string; projectId: string | null; factoryJobId: string | null; note: string }): Promise<string> {
  const { data, error } = await client().rpc('dkv_phase7_request_equipment', { p_equipment_id: input.equipmentId, p_units: input.units, p_starts_at: input.startsAt, p_due_at: input.dueAt, p_project_id: input.projectId, p_factory_job_id: input.factoryJobId, p_note: input.note });
  if (error) throw error;
  return data;
}
export async function equipmentAction(loanId: string, action: 'approve' | 'reject' | 'checkout' | 'return' | 'cancel', note = ''): Promise<void> {
  const { error } = await client().rpc('dkv_phase7_equipment_action', { p_loan_id: loanId, p_action: action, p_note: note });
  if (error) throw error;
}

export type Studio = { id: string; class_id: string; name: string; room: string; capacity: number; amenities: Json; is_active: boolean; created_by: string; created_at: string; updated_at: string };
export type StudioBooking = { id: string; studio_id: string; class_id: string; requested_by: string; project_id: string | null; factory_job_id: string | null; purpose: string; starts_at: string; ends_at: string; attendee_count: number; status: 'pending' | 'approved' | 'rejected' | 'cancelled' | 'completed'; note: string; reviewed_by: string | null; reviewed_at: string | null; created_at: string; updated_at: string };
export async function listStudios(classId: string): Promise<Studio[]> {
  const { data, error } = await client().from('phase7_studios').select('id,class_id,name,room,capacity,amenities,is_active,created_by,created_at,updated_at').eq('class_id', classId).order('name');
  if (error) throw error;
  return data ?? [];
}
export async function listStudioBookings(classId: string): Promise<StudioBooking[]> {
  const { data, error } = await client().from('phase7_studio_bookings').select('id,studio_id,class_id,requested_by,project_id,factory_job_id,purpose,starts_at,ends_at,attendee_count,status,note,reviewed_by,reviewed_at,created_at,updated_at').eq('class_id', classId).order('starts_at', { ascending: false }).limit(250);
  if (error) throw error;
  return data ?? [];
}
export type StudioBusySlot = { studio_id: string; starts_at: string; ends_at: string; status: string };
export async function listStudioAvailability(classId: string, from: string, to: string): Promise<StudioBusySlot[]> {
  const { data, error } = await client().rpc('dkv_phase7_studio_availability', { p_class_id: classId, p_from: from, p_to: to });
  if (error) throw error;
  return data ?? [];
}
export async function saveStudio(input: { id: string | null; classId: string; name: string; room: string; capacity: number; amenities: string[]; isActive: boolean }): Promise<string> {
  const { data, error } = await client().rpc('dkv_phase7_save_studio', { p_studio_id: input.id, p_class_id: input.classId, p_name: input.name, p_room: input.room, p_capacity: input.capacity, p_amenities: input.amenities as unknown as Json, p_is_active: input.isActive });
  if (error) throw error;
  return data;
}
export async function bookStudio(input: { studioId: string; startsAt: string; endsAt: string; attendeeCount: number; projectId: string | null; factoryJobId: string | null; purpose: string; note: string }): Promise<string> {
  const { data, error } = await client().rpc('dkv_phase7_book_studio', { p_studio_id: input.studioId, p_starts_at: input.startsAt, p_ends_at: input.endsAt, p_attendee_count: input.attendeeCount, p_project_id: input.projectId, p_factory_job_id: input.factoryJobId, p_purpose: input.purpose, p_note: input.note });
  if (error) throw error;
  return data;
}
export async function reviewStudioBooking(bookingId: string, decision: 'approve' | 'reject' | 'complete', note = ''): Promise<void> {
  const { error } = await client().rpc('dkv_phase7_review_booking', { p_booking_id: bookingId, p_decision: decision, p_note: note });
  if (error) throw error;
}
export async function cancelStudioBooking(bookingId: string): Promise<void> {
  const { error } = await client().rpc('dkv_phase7_cancel_booking', { p_booking_id: bookingId });
  if (error) throw error;
}

export type Phase7Notification = { id: string; recipient_id: string; class_id: string | null; kind: string; title: string; body: string; href: string; created_at: string; read_at: string | null };
export async function listPhase7Notifications(): Promise<Phase7Notification[]> {
  const { data, error } = await client().from('phase7_notifications').select('id,recipient_id,class_id,kind,title,body,href,created_at,read_at').order('created_at', { ascending: false }).limit(100);
  if (error) throw error;
  return data ?? [];
}
export async function markNotificationsRead(ids: string[]): Promise<void> {
  if (!ids.length) return;
  const { error } = await client().rpc('dkv_phase7_mark_notifications_read', { p_notification_ids: ids });
  if (error) throw error;
}

export type AdminSetting = { setting_key: string; setting_value: Json; updated_by: string | null; updated_at: string };
export type AdminAudit = { id: string; actor_id: string; action: string; target: string; details: Json; created_at: string };
export async function listAdminSettings(): Promise<AdminSetting[]> {
  const { data, error } = await client().from('phase7_system_settings').select('setting_key,setting_value,updated_by,updated_at').order('setting_key');
  if (error) throw error;
  return data ?? [];
}
export async function listAdminAudit(): Promise<AdminAudit[]> {
  const { data, error } = await client().from('phase7_admin_audit').select('id,actor_id,action,target,details,created_at').order('created_at', { ascending: false }).limit(50);
  if (error) throw error;
  return data ?? [];
}
export async function updateAdminSetting(key: string, value: Json): Promise<void> {
  const { error } = await client().rpc('dkv_phase7_update_setting', { p_key: key, p_value: value });
  if (error) throw error;
}
