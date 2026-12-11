import { supabase } from './supabase';
import type { Database, Json } from '../types/database';

export const FACTORY_BUCKET = 'dkv-factory';
export const MAX_FACTORY_UPLOAD_BYTES = 50 * 1024 * 1024;

export type FactoryClient = Database['public']['Tables']['creative_factory_clients']['Row'];
export type FactoryJob = Database['public']['Tables']['creative_factory_jobs']['Row'];
export type FactoryTeamMember = Database['public']['Tables']['creative_factory_team']['Row'];
export type FactoryDocument = Database['public']['Tables']['creative_factory_documents']['Row'];
export type FactoryMilestone = Database['public']['Tables']['creative_factory_milestones']['Row'];
export type FactoryReview = Database['public']['Tables']['creative_factory_reviews']['Row'];
export type FactoryAsset = Database['public']['Tables']['creative_factory_assets']['Row'];
export type FactoryWorklog = Database['public']['Tables']['creative_factory_worklogs']['Row'];
export type FactoryCostEntry = Database['public']['Tables']['creative_factory_cost_entries']['Row'];
export type FactoryEvaluation = Database['public']['Tables']['creative_factory_evaluations']['Row'];
export type FactoryRosterMember = Database['public']['Functions']['dkv_factory_roster']['Returns'][number];
export type FactoryDocumentKind = FactoryDocument['kind'];
export type FactoryDocumentStatus = FactoryDocument['status'];
export type FactoryJobStatus = FactoryJob['status'];
export type FactoryPayload = Record<string, unknown>;

export interface FactoryWorkspace {
  job: FactoryJob;
  client: FactoryClient | null;
  roster: FactoryRosterMember[];
  team: FactoryTeamMember[];
  documents: FactoryDocument[];
  milestones: FactoryMilestone[];
  reviews: FactoryReview[];
  assets: FactoryAsset[];
  worklogs: FactoryWorklog[];
  costs: FactoryCostEntry[];
  evaluations: FactoryEvaluation[];
}

const allowedMimeTypes = new Set([
  'application/pdf', 'text/plain', 'text/markdown', 'image/jpeg', 'image/png', 'image/webp',
  'video/mp4', 'video/webm', 'video/quicktime', 'audio/mpeg', 'audio/wav', 'audio/mp4',
]);

function db() {
  if (!supabase) throw new Error('Supabase belum dikonfigurasi. Isi .env.local lalu restart aplikasi.');
  return supabase;
}

function cleanFileName(name: string) {
  return name.normalize('NFKC').replace(/[^\p{L}\p{N}._-]+/gu, '_').replace(/^\.+/, '').slice(-140) || 'factory-file';
}

export async function listFactoryClients(classId: string): Promise<FactoryClient[]> {
  const { data, error } = await db().from('creative_factory_clients').select('*').eq('class_id', classId).order('client_name');
  if (error) throw error;
  return data ?? [];
}

export async function listFactoryJobs(classId: string): Promise<FactoryJob[]> {
  const { data, error } = await db().from('creative_factory_jobs').select('*').eq('class_id', classId).order('due_at');
  if (error) throw error;
  return data ?? [];
}

export async function listFactoryRoster(classId: string, jobId: string | null): Promise<FactoryRosterMember[]> {
  const { data, error } = await db().rpc('dkv_factory_roster', { p_class_id: classId, p_job_id: jobId });
  if (error) throw error;
  return data ?? [];
}

export async function loadFactoryWorkspace(job: FactoryJob): Promise<FactoryWorkspace> {
  const client = db();
  const [clientResult, teamResult, documentResult, milestoneResult, reviewResult, assetResult, worklogResult, costResult, evaluationResult, roster] = await Promise.all([
    client.from('creative_factory_clients').select('*').eq('id', job.client_id).maybeSingle(),
    client.from('creative_factory_team').select('*').eq('job_id', job.id).order('joined_at'),
    client.from('creative_factory_documents').select('*').eq('job_id', job.id).order('kind'),
    client.from('creative_factory_milestones').select('*').eq('job_id', job.id).order('position'),
    client.from('creative_factory_reviews').select('*').eq('job_id', job.id).order('created_at', { ascending: false }),
    client.from('creative_factory_assets').select('*').eq('job_id', job.id).order('created_at', { ascending: false }),
    client.from('creative_factory_worklogs').select('*').eq('job_id', job.id).order('created_at', { ascending: false }),
    client.from('creative_factory_cost_entries').select('*').eq('job_id', job.id).order('occurred_on', { ascending: false }),
    client.from('creative_factory_evaluations').select('*').eq('job_id', job.id).order('scope').order('reviewed_at', { ascending: false }),
    client.rpc('dkv_factory_roster', { p_class_id: job.class_id, p_job_id: job.id }),
  ]);
  for (const result of [clientResult, teamResult, documentResult, milestoneResult, reviewResult, assetResult, worklogResult, costResult, evaluationResult, roster]) {
    if (result.error) throw result.error;
  }
  return {
    job,
    client: clientResult.data,
    team: teamResult.data ?? [],
    documents: documentResult.data ?? [],
    milestones: milestoneResult.data ?? [],
    reviews: reviewResult.data ?? [],
    assets: assetResult.data ?? [],
    worklogs: worklogResult.data ?? [],
    costs: costResult.data ?? [],
    evaluations: evaluationResult.data ?? [],
    roster: roster.data ?? [],
  };
}

export async function saveFactoryClient(input: {
  id?: string | null; classId: string; name: string; organization: string; clientType: FactoryClient['client_type'];
  contactName: string; contactEmail: string; contactPhone: string; notes: string; isActive: boolean;
}): Promise<string> {
  const { data, error } = await db().rpc('dkv_factory_save_client', {
    p_client_id: input.id ?? null, p_class_id: input.classId, p_client_name: input.name.trim(),
    p_organization: input.organization.trim(), p_client_type: input.clientType, p_contact_name: input.contactName.trim(),
    p_contact_email: input.contactEmail.trim(), p_contact_phone: input.contactPhone.trim(), p_notes: input.notes.trim(), p_is_active: input.isActive,
  });
  if (error) throw error;
  return data;
}

export async function createFactoryJob(input: {
  classId: string; clientId: string; title: string; serviceType: string; clientBrief: string;
  targetAudience: string; objective: string; deliverables: string[]; constraints: string; dueAt: string;
  team: Array<{ user_id: string; production_role: string; responsibility: string }>;
}): Promise<string> {
  const { data, error } = await db().rpc('dkv_factory_create_job', {
    p_class_id: input.classId, p_client_id: input.clientId, p_title: input.title.trim(), p_service_type: input.serviceType,
    p_client_brief: input.clientBrief.trim(), p_target_audience: input.targetAudience.trim(), p_objective: input.objective.trim(),
    p_deliverables: input.deliverables as unknown as Json, p_constraints: input.constraints.trim(), p_due_at: input.dueAt,
    p_team: input.team as unknown as Json,
  });
  if (error) throw error;
  return data;
}

export async function saveFactoryDocument(input: { jobId: string; kind: FactoryDocumentKind; title: string; payload: FactoryPayload }): Promise<string> {
  const { data, error } = await db().rpc('dkv_factory_save_document', {
    p_job_id: input.jobId, p_kind: input.kind, p_title: input.title.trim(), p_payload: input.payload as unknown as Json,
  });
  if (error) throw error;
  return data;
}

export async function submitFactoryDocument(jobId: string, kind: FactoryDocumentKind) {
  const { data, error } = await db().rpc('dkv_factory_submit_document', { p_job_id: jobId, p_kind: kind });
  if (error) throw error;
  if (!data) throw new Error('Dokumen tidak berhasil dikirim ke supervisor.');
}

export async function reviewFactoryDocument(documentId: string, decision: 'approved' | 'rejected', feedback: string) {
  const { data, error } = await db().rpc('dkv_factory_review_document', { p_document_id: documentId, p_decision: decision, p_feedback: feedback.trim() });
  if (error) throw error;
  if (!data) throw new Error('Keputusan supervisor tidak tersimpan.');
}

export async function acceptFactoryDocument(documentId: string, action: 'accept_quote' | 'sign_contract') {
  const { data, error } = await db().rpc('dkv_factory_accept_document', { p_document_id: documentId, p_action: action });
  if (error) throw error;
  if (!data) throw new Error('Keputusan simulasi tidak tersimpan.');
}

export async function authorizeFactoryProduction(jobId: string) {
  const { data, error } = await db().rpc('dkv_factory_authorize_production', { p_job_id: jobId });
  if (error) throw error;
  if (!data) throw new Error('Otorisasi produksi tidak tersimpan.');
}

export async function uploadFactoryAsset(input: {
  job: FactoryJob; userId: string; milestoneId: string | null; assetType: FactoryAsset['asset_type']; file: File; caption: string;
}): Promise<FactoryAsset> {
  if (!allowedMimeTypes.has(input.file.type)) throw new Error(`Tipe file ${input.file.type || '(tidak terdeteksi)'} tidak diizinkan.`);
  if (input.file.size < 1 || input.file.size > MAX_FACTORY_UPLOAD_BYTES) throw new Error('Ukuran file harus antara 1 byte dan 50 MB.');
  const name = cleanFileName(input.file.name);
  const path = `factory/${input.job.class_id}/${input.job.id}/${input.userId}/${crypto.randomUUID()}_${name}`;
  const client = db();
  const { error: uploadError } = await client.storage.from(FACTORY_BUCKET).upload(path, input.file, { cacheControl: '3600', contentType: input.file.type, upsert: false });
  if (uploadError) throw uploadError;
  const { data, error } = await client.rpc('dkv_factory_register_asset', {
    p_job_id: input.job.id, p_milestone_id: input.milestoneId, p_asset_type: input.assetType,
    p_storage_path: path, p_file_name: name, p_mime_type: input.file.type, p_byte_size: input.file.size, p_caption: input.caption.trim(),
  });
  if (error) {
    await client.storage.from(FACTORY_BUCKET).remove([path]).catch(() => undefined);
    throw error;
  }
  const { data: asset, error: assetError } = await client.from('creative_factory_assets').select('*').eq('id', data).single();
  if (assetError) throw assetError;
  return asset;
}

export async function createSignedFactoryAssetUrl(path: string): Promise<string> {
  const { data, error } = await db().storage.from(FACTORY_BUCKET).createSignedUrl(path, 15 * 60);
  if (error) throw error;
  return data.signedUrl;
}

export async function submitFactoryMilestone(milestoneId: string, note: string) {
  const { data, error } = await db().rpc('dkv_factory_submit_milestone', { p_milestone_id: milestoneId, p_submission_note: note.trim() });
  if (error) throw error;
  if (!data) throw new Error('Tahapan belum berhasil dikirim.');
}

export async function reviewFactoryMilestone(milestoneId: string, decision: 'approved' | 'changes_requested', feedback: string) {
  const { data, error } = await db().rpc('dkv_factory_review_milestone', { p_milestone_id: milestoneId, p_decision: decision, p_feedback: feedback.trim() });
  if (error) throw error;
  if (!data) throw new Error('Review tahapan tidak tersimpan.');
}

export async function addFactoryWorklog(input: { jobId: string; classId: string; milestoneId: string | null; userId: string; activity: string; minutes: number; note: string }) {
  const { error } = await db().from('creative_factory_worklogs').insert({
    job_id: input.jobId, class_id: input.classId, milestone_id: input.milestoneId, user_id: input.userId,
    activity: input.activity.trim(), minutes: input.minutes, note: input.note.trim(),
  });
  if (error) throw error;
}

export async function addFactoryCost(input: { jobId: string; classId: string; userId: string; category: string; description: string; amount: number; occurredOn: string }) {
  const { error } = await db().from('creative_factory_cost_entries').insert({
    job_id: input.jobId, class_id: input.classId, entered_by: input.userId, category: input.category.trim(),
    description: input.description.trim(), amount: input.amount, occurred_on: input.occurredOn,
  });
  if (error) throw error;
}

export async function issueFactoryInvoice(jobId: string, dueAt: string, notes: string): Promise<string> {
  const { data, error } = await db().rpc('dkv_factory_issue_invoice', { p_job_id: jobId, p_due_at: dueAt, p_notes: notes.trim() });
  if (error) throw error;
  return data;
}

export async function markFactoryInvoicePaid(jobId: string) {
  const { data, error } = await db().rpc('dkv_factory_mark_invoice_paid', { p_job_id: jobId });
  if (error) throw error;
  if (!data) throw new Error('Status pembayaran simulasi tidak tersimpan.');
}

export async function saveFactoryEvaluation(input: {
  jobId: string; scope: 'team' | 'individual'; studentId: string | null; qualityScore: number; contributionScore: number | null;
  rubricScores: FactoryPayload; feedback: string;
}): Promise<string> {
  const { data, error } = await db().rpc('dkv_factory_save_evaluation', {
    p_job_id: input.jobId, p_scope: input.scope, p_student_id: input.studentId, p_quality_score: input.qualityScore,
    p_contribution_score: input.contributionScore, p_rubric_scores: input.rubricScores as unknown as Json, p_feedback: input.feedback.trim(),
  });
  if (error) throw error;
  return data;
}
