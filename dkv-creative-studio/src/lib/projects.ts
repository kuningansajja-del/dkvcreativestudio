import { supabase } from './supabase';
import type { Database, Json } from '../types/database';
import type { CreativeProjectType } from './projectCatalog';

export const PROJECT_BUCKET = 'dkv-projects';
export const MAX_PROJECT_UPLOAD_BYTES = 50 * 1024 * 1024;

export type CreativeProject = Database['public']['Tables']['creative_projects']['Row'];
export type CreativeProjectMember = Database['public']['Tables']['creative_project_members']['Row'];
export type CreativeProjectStage = Database['public']['Tables']['creative_project_stages']['Row'];
export type CreativeProjectReview = Database['public']['Tables']['creative_project_reviews']['Row'];
export type CreativeProjectAsset = Database['public']['Tables']['creative_project_assets']['Row'];
export type StoryboardFrame = Database['public']['Tables']['creative_storyboard_frames']['Row'];
export type ShotListItem = Database['public']['Tables']['creative_shot_list_items']['Row'];
export type ProductionTask = Database['public']['Tables']['creative_production_tasks']['Row'];
export type ProjectAssessment = Database['public']['Tables']['creative_project_assessments']['Row'];
export type ProjectReflection = Database['public']['Tables']['creative_project_reflections']['Row'];
export type ProjectPresentation = Database['public']['Tables']['creative_project_presentations']['Row'];
export type PortfolioItem = Database['public']['Tables']['portfolio_items']['Row'];
export type ProjectRosterMember = Database['public']['Functions']['dkv_project_roster']['Returns'][number];

export interface CreativeProjectSummary {
  project: CreativeProject;
  memberCount: number;
  approvedStages: number;
  stageCount: number;
  submittedStages: number;
}

export interface ProjectWorkspace {
  project: CreativeProject;
  members: CreativeProjectMember[];
  roster: ProjectRosterMember[];
  stages: CreativeProjectStage[];
  reviews: CreativeProjectReview[];
  assets: CreativeProjectAsset[];
  storyboard: StoryboardFrame[];
  shotList: ShotListItem[];
  tasks: ProductionTask[];
  assessments: ProjectAssessment[];
  reflections: ProjectReflection[];
  presentation: ProjectPresentation | null;
  portfolio: PortfolioItem | null;
}

const allowedProjectMimeTypes = new Set([
  'application/pdf', 'text/plain', 'text/markdown',
  'image/jpeg', 'image/png', 'image/webp',
  'video/mp4', 'video/webm', 'video/quicktime',
  'audio/mpeg', 'audio/wav', 'audio/mp4',
]);

function client() {
  if (!supabase) throw new Error('Supabase belum dikonfigurasi. Isi .env.local lalu restart aplikasi.');
  return supabase;
}

function cleanFileName(name: string) {
  return name.normalize('NFKC').replace(/[^\p{L}\p{N}._-]+/gu, '_').replace(/^\.+/, '').slice(-140) || 'evidence-file';
}

export async function listProjectRoster(classId: string): Promise<ProjectRosterMember[]> {
  const { data, error } = await client().rpc('dkv_project_roster', { p_class_id: classId });
  if (error) throw error;
  return data ?? [];
}

export async function listCreativeProjectSummaries(classId: string): Promise<CreativeProjectSummary[]> {
  const db = client();
  const [{ data: projects, error: projectsError }, { data: members, error: membersError }, { data: stages, error: stagesError }] = await Promise.all([
    db.from('creative_projects').select('*').eq('class_id', classId).order('due_at'),
    db.from('creative_project_members').select('project_id,user_id').eq('class_id', classId),
    db.from('creative_project_stages').select('project_id,status').eq('class_id', classId),
  ]);
  if (projectsError) throw projectsError;
  if (membersError) throw membersError;
  if (stagesError) throw stagesError;
  const memberCounts = new Map<string, number>();
  const stageCounts = new Map<string, { approved: number; submitted: number; total: number }>();
  for (const member of members ?? []) memberCounts.set(member.project_id, (memberCounts.get(member.project_id) ?? 0) + 1);
  for (const stage of stages ?? []) {
    const count = stageCounts.get(stage.project_id) ?? { approved: 0, submitted: 0, total: 0 };
    count.total += 1;
    if (stage.status === 'approved') count.approved += 1;
    if (stage.status === 'submitted') count.submitted += 1;
    stageCounts.set(stage.project_id, count);
  }
  return (projects ?? []).map((project) => {
    const counts = stageCounts.get(project.id) ?? { approved: 0, submitted: 0, total: 0 };
    return { project, memberCount: memberCounts.get(project.id) ?? 0, approvedStages: counts.approved, submittedStages: counts.submitted, stageCount: counts.total };
  });
}

export async function listClassProjectPortfolios(classId: string): Promise<PortfolioItem[]> {
  const { data, error } = await client().from('portfolio_items').select('*').eq('class_id', classId).not('project_id', 'is', null).in('status', ['pending', 'approved', 'published']);
  if (error) throw error;
  return data ?? [];
}

export async function createCreativeProject(input: {
  classId: string;
  projectType: CreativeProjectType;
  title: string;
  brief: string;
  dueAt: string;
  crew: Array<{ user_id: string; crew_role: string; responsibility: string }>;
}): Promise<string> {
  const { data, error } = await client().rpc('dkv_create_creative_project', {
    p_class_id: input.classId,
    p_project_type: input.projectType,
    p_title: input.title.trim(),
    p_brief: input.brief.trim(),
    p_due_at: input.dueAt,
    p_crew: input.crew as unknown as Json,
  });
  if (error) throw error;
  return data;
}

export async function loadProjectWorkspace(project: CreativeProject): Promise<ProjectWorkspace> {
  const db = client();
  const [members, roster, stages, reviews, assets, storyboard, shotList, tasks, assessments, reflections, presentation, portfolio] = await Promise.all([
    db.from('creative_project_members').select('*').eq('project_id', project.id).order('joined_at'),
    listProjectRoster(project.class_id),
    db.from('creative_project_stages').select('*').eq('project_id', project.id).order('position'),
    db.from('creative_project_reviews').select('*').eq('project_id', project.id).order('created_at', { ascending: false }),
    db.from('creative_project_assets').select('*').eq('project_id', project.id).order('created_at', { ascending: false }),
    db.from('creative_storyboard_frames').select('*').eq('project_id', project.id).order('position'),
    db.from('creative_shot_list_items').select('*').eq('project_id', project.id).order('position'),
    db.from('creative_production_tasks').select('*').eq('project_id', project.id).order('due_at'),
    db.from('creative_project_assessments').select('*').eq('project_id', project.id).order('reviewed_at', { ascending: false }),
    db.from('creative_project_reflections').select('*').eq('project_id', project.id).order('created_at'),
    db.from('creative_project_presentations').select('*').eq('project_id', project.id).maybeSingle(),
    db.from('portfolio_items').select('*').eq('project_id', project.id).maybeSingle(),
  ]);
  for (const result of [members, stages, reviews, assets, storyboard, shotList, tasks, assessments, reflections, presentation, portfolio]) {
    if (result.error) throw result.error;
  }
  return {
    project,
    members: members.data ?? [],
    roster,
    stages: stages.data ?? [],
    reviews: reviews.data ?? [],
    assets: assets.data ?? [],
    storyboard: storyboard.data ?? [],
    shotList: shotList.data ?? [],
    tasks: tasks.data ?? [],
    assessments: assessments.data ?? [],
    reflections: reflections.data ?? [],
    presentation: presentation.data,
    portfolio: portfolio.data,
  };
}

export async function addProjectMember(input: { projectId: string; userId: string; role: string; responsibility: string }) {
  const { data, error } = await client().rpc('dkv_project_add_member', {
    p_project_id: input.projectId, p_user_id: input.userId, p_crew_role: input.role.trim(), p_responsibility: input.responsibility.trim(),
  });
  if (error) throw error;
  if (!data) throw new Error('Anggota kru tidak ditambahkan.');
}

export async function updateProjectMember(input: { projectId: string; userId: string; role: string; responsibility: string }) {
  const { data, error } = await client().rpc('dkv_project_update_member', {
    p_project_id: input.projectId, p_user_id: input.userId, p_crew_role: input.role.trim(), p_responsibility: input.responsibility.trim(),
  });
  if (error) throw error;
  if (!data) throw new Error('Peran kru tidak diperbarui.');
}

export async function uploadProjectEvidence(input: {
  project: CreativeProject;
  userId: string;
  stageId: string | null;
  assetType: 'process' | 'storyboard' | 'shot_list' | 'presentation' | 'final' | 'other';
  caption: string;
  file: File;
}): Promise<CreativeProjectAsset> {
  if (!allowedProjectMimeTypes.has(input.file.type)) throw new Error(`Tipe file ${input.file.type || '(tidak terdeteksi)'} tidak diizinkan.`);
  if (input.file.size < 1 || input.file.size > MAX_PROJECT_UPLOAD_BYTES) throw new Error('Ukuran bukti harus antara 1 byte dan 50 MB.');
  const name = cleanFileName(input.file.name);
  const path = `projects/${input.project.class_id}/${input.project.id}/${input.userId}/${crypto.randomUUID()}_${name}`;
  const db = client();
  const { error: uploadError } = await db.storage.from(PROJECT_BUCKET).upload(path, input.file, {
    cacheControl: '3600', contentType: input.file.type, upsert: false,
  });
  if (uploadError) throw uploadError;
  const { data, error } = await db.from('creative_project_assets').insert({
    project_id: input.project.id,
    class_id: input.project.class_id,
    stage_id: input.stageId,
    uploaded_by: input.userId,
    asset_type: input.assetType,
    storage_path: path,
    file_name: name,
    mime_type: input.file.type,
    byte_size: input.file.size,
    caption: input.caption.trim(),
  }).select('*').single();
  if (error) {
    await db.storage.from(PROJECT_BUCKET).remove([path]).catch(() => undefined);
    throw error;
  }
  return data;
}

export async function createSignedProjectAssetUrl(path: string, expiresIn = 120): Promise<string> {
  const { data, error } = await client().storage.from(PROJECT_BUCKET).createSignedUrl(path, expiresIn);
  if (error) throw error;
  return data.signedUrl;
}

export async function submitProjectStage(stageId: string, note: string) {
  const { data, error } = await client().rpc('dkv_submit_creative_project_stage', { p_stage_id: stageId, p_submission_note: note.trim() });
  if (error) throw error;
  if (!data) throw new Error('Tahap proyek belum dapat dikirim.');
}

export async function reviewProjectStage(input: { stageId: string; decision: 'approved' | 'changes_requested'; feedback: string }) {
  const { data, error } = await client().rpc('dkv_review_creative_project_stage', {
    p_stage_id: input.stageId, p_decision: input.decision, p_feedback: input.feedback.trim(),
  });
  if (error) throw error;
  if (!data) throw new Error('Review tahap proyek belum tersimpan.');
}

export async function saveStoryboardFrame(input: {
  id?: string;
  project: CreativeProject;
  userId: string;
  position: number;
  sceneNo: string;
  shotSize: string;
  cameraAngle: string;
  action: string;
  dialogueAudio: string;
  durationSeconds: number;
}): Promise<StoryboardFrame> {
  const payload = {
    position: input.position, scene_no: input.sceneNo.trim(), shot_size: input.shotSize.trim(), camera_angle: input.cameraAngle.trim(),
    action: input.action.trim(), dialogue_audio: input.dialogueAudio.trim(), duration_seconds: input.durationSeconds,
  };
  const result = input.id
    ? await client().from('creative_storyboard_frames').update(payload).eq('id', input.id).select('*').single()
    : await client().from('creative_storyboard_frames').insert({ ...payload, project_id: input.project.id, class_id: input.project.class_id, created_by: input.userId }).select('*').single();
  if (result.error) throw result.error;
  return result.data;
}

export async function saveShotListItem(input: {
  id?: string;
  project: CreativeProject;
  userId: string;
  position: number;
  sceneNo: string;
  shotNo: string;
  shotSize: string;
  cameraAngle: string;
  focalLengthMm: number | null;
  cameraMovement: string;
  action: string;
  assignedTo: string | null;
  notes: string;
}): Promise<ShotListItem> {
  const payload = {
    position: input.position, scene_no: input.sceneNo.trim(), shot_no: input.shotNo.trim(), shot_size: input.shotSize.trim(), camera_angle: input.cameraAngle.trim(),
    focal_length_mm: input.focalLengthMm, camera_movement: input.cameraMovement.trim(), action: input.action.trim(), assigned_to: input.assignedTo, notes: input.notes.trim(),
  };
  const result = input.id
    ? await client().from('creative_shot_list_items').update(payload).eq('id', input.id).select('*').single()
    : await client().from('creative_shot_list_items').insert({ ...payload, project_id: input.project.id, class_id: input.project.class_id, created_by: input.userId }).select('*').single();
  if (result.error) throw result.error;
  return result.data;
}

export async function updateShotListStatus(shotId: string, status: ShotListItem['status']) {
  const { data, error } = await client().from('creative_shot_list_items').update({ status }).eq('id', shotId).select('id').maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('Shot list item tidak ditemukan atau akses ditolak.');
}

export async function saveProductionTask(input: {
  id?: string;
  project: CreativeProject;
  userId: string;
  stageId: string | null;
  title: string;
  responsibleUserId: string;
  startsAt: string;
  dueAt: string;
  notes: string;
}): Promise<ProductionTask> {
  const payload = {
    stage_id: input.stageId, title: input.title.trim(), responsible_user_id: input.responsibleUserId,
    starts_at: input.startsAt, due_at: input.dueAt, notes: input.notes.trim(),
  };
  const result = input.id
    ? await client().from('creative_production_tasks').update(payload).eq('id', input.id).select('*').single()
    : await client().from('creative_production_tasks').insert({ ...payload, project_id: input.project.id, class_id: input.project.class_id, created_by: input.userId }).select('*').single();
  if (result.error) throw result.error;
  return result.data;
}

export async function updateProductionTaskStatus(taskId: string, status: ProductionTask['status']) {
  const { data, error } = await client().from('creative_production_tasks').update({ status }).eq('id', taskId).select('id').maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('Tugas jadwal tidak ditemukan atau akses ditolak.');
}

export async function saveProjectReflection(input: {
  project: CreativeProject;
  userId: string;
  scope: 'individual' | 'team';
  contribution: string;
  learning: string;
  nextStep: string;
}): Promise<ProjectReflection> {
  const db = client();
  let query = db.from('creative_project_reflections').select('id').eq('project_id', input.project.id).eq('scope', input.scope);
  query = input.scope === 'individual' ? query.eq('student_id', input.userId) : query.is('student_id', null);
  const { data: existing, error: lookupError } = await query.maybeSingle();
  if (lookupError) throw lookupError;
  const payload = { contribution: input.contribution.trim(), learning: input.learning.trim(), next_step: input.nextStep.trim() };
  const result = existing
    ? await db.from('creative_project_reflections').update(payload).eq('id', existing.id).select('*').single()
    : await db.from('creative_project_reflections').insert({ ...payload, project_id: input.project.id, class_id: input.project.class_id, scope: input.scope, student_id: input.scope === 'individual' ? input.userId : null }).select('*').single();
  if (result.error) throw result.error;
  return result.data;
}

export async function saveProjectPresentation(input: {
  project: CreativeProject;
  userId: string;
  title: string;
  presentationText: string;
  status: 'draft' | 'scheduled' | 'presented';
  scheduledAt: string | null;
}): Promise<ProjectPresentation> {
  const db = client();
  const { data: existing, error: lookupError } = await db.from('creative_project_presentations').select('id,presented_at').eq('project_id', input.project.id).maybeSingle();
  if (lookupError) throw lookupError;
  const payload = {
    title: input.title.trim(), presentation_text: input.presentationText.trim(), status: input.status,
    scheduled_at: input.status === 'scheduled' ? input.scheduledAt : null,
    presented_at: input.status === 'presented' ? existing?.presented_at ?? new Date().toISOString() : null,
  };
  const result = existing
    ? await db.from('creative_project_presentations').update(payload).eq('id', existing.id).select('*').single()
    : await db.from('creative_project_presentations').insert({ ...payload, project_id: input.project.id, class_id: input.project.class_id, presenter_id: input.userId }).select('*').single();
  if (result.error) throw result.error;
  return result.data;
}

export async function reviewProjectPresentation(input: { presentationId: string; feedback: string }) {
  const { data, error } = await client().from('creative_project_presentations').update({ teacher_feedback: input.feedback.trim() }).eq('id', input.presentationId).select('id').maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('Presentasi tidak ditemukan atau akses review ditolak.');
}

export async function saveProjectAssessment(input: {
  projectId: string;
  scope: 'individual' | 'team';
  studentId: string | null;
  rubricScores: Record<string, number>;
  score: number;
  feedback: string;
}) {
  const { data, error } = await client().rpc('dkv_save_creative_project_assessment', {
    p_project_id: input.projectId, p_scope: input.scope, p_student_id: input.studentId,
    p_rubric_scores: input.rubricScores as unknown as Json, p_score: input.score, p_feedback: input.feedback.trim(),
  });
  if (error) throw error;
  return data;
}

export async function setProjectPublicConsent(projectId: string, consented: boolean) {
  const { data, error } = await client().rpc('dkv_set_project_public_consent', { p_project_id: projectId, p_consented: consented });
  if (error) throw error;
  return data;
}

export async function saveCreativePortfolioDraft(input: {
  itemId: string | null;
  projectId: string;
  title: string;
  description: string;
  publicTitle: string;
  publicDescription: string;
  creditLine: string;
  coverAssetId: string | null;
  rightsConfirmed: boolean;
}): Promise<string> {
  const { data, error } = await client().rpc('dkv_save_creative_portfolio_draft', {
    p_item_id: input.itemId, p_project_id: input.projectId, p_title: input.title.trim(), p_description: input.description.trim(),
    p_public_title: input.publicTitle.trim(), p_public_description: input.publicDescription.trim(), p_credit_line: input.creditLine.trim(),
    p_cover_asset_id: input.coverAssetId, p_rights_confirmed: input.rightsConfirmed,
  });
  if (error) throw error;
  return data;
}

export async function requestCreativePortfolioReview(itemId: string) {
  const { data, error } = await client().rpc('dkv_request_creative_portfolio_review', { p_item_id: itemId });
  if (error) throw error;
  if (!data) throw new Error('Permintaan review portofolio belum terkirim.');
}

export async function cancelCreativePortfolioReview(itemId: string) {
  const { data, error } = await client().rpc('dkv_cancel_creative_portfolio_review', { p_item_id: itemId });
  if (error) throw error;
  if (!data) throw new Error('Permintaan review tidak dapat dibatalkan.');
}

export async function reviewCreativePortfolio(input: { itemId: string; decision: 'approved' | 'rejected'; feedback: string }) {
  const { data, error } = await client().rpc('dkv_review_creative_portfolio', {
    p_item_id: input.itemId, p_decision: input.decision, p_feedback: input.feedback.trim(),
  });
  if (error) throw error;
  return data;
}

export async function publishCreativePortfolio(itemId: string, publish: boolean) {
  const { data, error } = await client().rpc('dkv_publish_creative_portfolio', { p_item_id: itemId, p_publish: publish });
  if (error) throw error;
  return data;
}

export interface PublicShowcaseEntry {
  id: string;
  title: string;
  description: string;
  creditLine: string;
  projectType: CreativeProjectType;
  coverUrl: string;
  publishedAt: string;
}

export async function listPublicShowcase(): Promise<PublicShowcaseEntry[]> {
  const db = client();
  const { data, error } = await db.functions.invoke<{ entries?: PublicShowcaseEntry[]; error?: string }>('creative-showcase', { body: {} });
  if (error) throw error;
  if (data?.error) throw new Error(data.error);
  return data?.entries ?? [];
}
