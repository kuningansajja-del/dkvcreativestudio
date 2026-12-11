import { useMemo, useState, type FormEvent } from 'react';
import { AlertTriangle, CalendarDays, Camera, Check, CheckCircle2, Clock, Download, Eye, FileText, Film, Heart, Image, ListChecks, LockKeyhole, MessageSquare, Pencil, Plus, Presentation, RefreshCw, Save, Send, ShieldCheck, Upload, Users, Video } from 'lucide-react';
import { Button, Card, EmptyState } from '../Ui';
import { useToast } from '../ToastProvider';
import { errorMessage, formatDate } from '../../lib/format';
import {
  addProjectMember, cancelCreativePortfolioReview, createSignedProjectAssetUrl, publishCreativePortfolio, requestCreativePortfolioReview,
  reviewCreativePortfolio, reviewProjectPresentation, reviewProjectStage, saveCreativePortfolioDraft, saveProjectAssessment,
  saveProjectPresentation, saveProjectReflection, saveProductionTask, saveShotListItem, saveStoryboardFrame, setProjectPublicConsent,
  submitProjectStage, updateProjectMember, updateProductionTaskStatus, updateShotListStatus, uploadProjectEvidence,
  type CreativeProjectAsset, type CreativeProjectStage, type ProjectWorkspace,
} from '../../lib/projects';
import { PROJECT_TEMPLATES } from '../../lib/projectCatalog';
import type { CreativeProjectSummary, ProjectRosterMember, ProductionTask, ShotListItem, StoryboardFrame } from '../../lib/projects';
import type { Profile } from '../../types/database';

interface ProjectWorkspaceViewProps {
  workspace: ProjectWorkspace;
  summary: CreativeProjectSummary;
  profile: Profile;
  canManage: boolean;
  roster: ProjectRosterMember[];
  onRun: (action: () => Promise<unknown>, success: string) => Promise<boolean>;
}

type WorkspaceTab = 'overview' | 'planning' | 'evidence' | 'reflection' | 'portfolio';
type RunAction = ProjectWorkspaceViewProps['onRun'];

const WORKSPACE_TABS: Array<{ id: WorkspaceTab; label: string; icon: typeof Camera }> = [
  { id: 'overview', label: 'Ringkasan & tahapan', icon: ListChecks },
  { id: 'planning', label: 'Storyboard, shot list & jadwal', icon: Film },
  { id: 'evidence', label: 'Bukti proses & review', icon: Upload },
  { id: 'reflection', label: 'Asesmen, refleksi & presentasi', icon: MessageSquare },
  { id: 'portfolio', label: 'Portfolio & showcase', icon: ShieldCheck },
];

export function ProjectWorkspaceView({ workspace, summary, profile, canManage, roster, onRun }: ProjectWorkspaceViewProps) {
  const [tab, setTab] = useState<WorkspaceTab>('overview');
  const template = PROJECT_TEMPLATES.find((item) => item.code === workspace.project.project_type) ?? PROJECT_TEMPLATES[0]!;
  const progress = workspace.stages.length ? Math.round(workspace.stages.filter((stage) => stage.status === 'approved').length / workspace.stages.length * 100) : 0;
  const isMember = workspace.members.some((member) => member.user_id === profile.id);

  return <div className="space-y-4">
    <Card className="overflow-hidden">
      <div className="relative overflow-hidden border-b border-line bg-gradient-to-br from-[#211a17] via-[#171514] to-[#101114] p-5 sm:p-6">
        <div className="absolute -right-12 -top-20 h-48 w-48 rounded-full bg-accent/10 blur-[70px]" />
        <div className="relative flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <div className="max-w-3xl"><div className="flex flex-wrap items-center gap-2"><span className="rounded-full border border-accent/20 bg-accent/[.07] px-2.5 py-1 text-[8px] font-extrabold uppercase tracking-[.14em] text-accent-soft">{template.shortTitle}</span><WorkspaceStatus status={workspace.project.status} /><span className="rounded-full border border-line bg-black/15 px-2.5 py-1 text-[8px] font-semibold text-[#c2c5cb]">{workspace.project.collaboration === 'group' ? 'Proyek kelompok' : 'Proyek individual'}</span></div><h2 className="mt-3 text-xl font-bold tracking-tight text-white sm:text-2xl">{workspace.project.title}</h2><p className="mt-2 whitespace-pre-wrap text-xs leading-6 text-[#b9bdc5]">{workspace.project.brief}</p></div>
          <div className="grid grid-cols-2 gap-2 sm:min-w-[280px]"><QuickMeta icon={<CalendarDays size={14} />} label="Tenggat proyek" value={formatDate(workspace.project.due_at)} /><QuickMeta icon={<Users size={14} />} label="Anggota kru" value={`${workspace.members.length} siswa`} /></div>
        </div>
        <div className="relative mt-5"><div className="flex justify-between text-[9px] text-muted"><span>Progres review tahapan</span><span>{summary.approvedStages}/{summary.stageCount} disetujui · {progress}%</span></div><div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[.08]"><div className="h-full rounded-full bg-accent transition-all" style={{ width: `${progress}%` }} /></div></div>
      </div>
      <nav className="flex gap-1 overflow-x-auto p-1.5 scrollbar-dark" role="tablist" aria-label="Bagian workspace proyek">{WORKSPACE_TABS.map((item) => { const Icon = item.icon; const active = item.id === tab; return <button key={item.id} id={`project-tab-${item.id}`} role="tab" aria-selected={active} aria-controls="project-tab-panel" onClick={() => setTab(item.id)} className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2.5 text-[9px] font-semibold transition sm:px-4 ${active ? 'bg-accent/[.1] text-white' : 'text-[#9ca2ac] hover:bg-white/[.04] hover:text-white'}`}><Icon size={13} className={active ? 'text-accent' : ''} />{item.label}</button>;})}</nav>
    </Card>
    <section id="project-tab-panel" role="tabpanel" aria-labelledby={`project-tab-${tab}`} className="min-w-0">
      {tab === 'overview' ? <ProjectOverview workspace={workspace} progress={progress} /> : null}
      {tab === 'planning' ? <PlanningWorkspace workspace={workspace} profile={profile} roster={roster} isMember={isMember} onRun={onRun} /> : null}
      {tab === 'evidence' ? <EvidenceWorkspace workspace={workspace} profile={profile} canManage={canManage} isMember={isMember} onRun={onRun} /> : null}
      {tab === 'reflection' ? <ReflectionAssessmentWorkspace workspace={workspace} profile={profile} canManage={canManage} isMember={isMember} onRun={onRun} /> : null}
      {tab === 'portfolio' ? <ProjectPortfolioWorkspace workspace={workspace} profile={profile} canManage={canManage} onRun={onRun} /> : null}
    </section>
  </div>;
}

function QuickMeta({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return <div className="rounded-xl border border-white/[.08] bg-black/15 px-3 py-2.5"><div className="flex items-center gap-1.5 text-[8px] text-muted">{icon}{label}</div><p className="mt-1.5 text-[10px] font-bold text-white">{value}</p></div>;
}

function WorkspaceStatus({ status }: { status: ProjectWorkspace['project']['status'] }) {
  const labels: Record<ProjectWorkspace['project']['status'], string> = { in_progress: 'Berjalan', in_review: 'Menunggu review', needs_revision: 'Revisi diminta', completed: 'Tahap selesai', archived: 'Diarsipkan' };
  const styles = status === 'completed' ? 'border-mint/20 bg-mint/[.06] text-[#a8e0ce]' : status === 'in_review' ? 'border-blue-400/20 bg-blue-400/[.06] text-blue-200' : status === 'needs_revision' ? 'border-amber-400/20 bg-amber-400/[.06] text-amber-100' : 'border-line bg-white/[.035] text-[#b9bec7]';
  return <span className={`rounded-full border px-2.5 py-1 text-[8px] font-bold ${styles}`}>{labels[status]}</span>;
}

function ProjectOverview({ workspace, progress }: { workspace: ProjectWorkspace; progress: number }) {
  const rosterById = new Map(workspace.roster.map((member) => [member.user_id, member.full_name]));
  return <div className="grid gap-4 lg:grid-cols-[1.2fr_.8fr]">
    <Card className="overflow-hidden"><div className="flex items-center justify-between border-b border-line px-4 py-4 sm:px-5"><div><p className="text-sm font-bold text-white">Tahapan & tenggat</p><p className="mt-1 text-[10px] text-muted">Setiap tahap memerlukan bukti proses dan review Guru.</p></div><ListChecks size={16} className="text-accent" /></div><div className="divide-y divide-line">{workspace.stages.map((stage, index) => <div key={stage.id} className="flex gap-3 p-4"><div className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-[10px] font-bold ${stage.status === 'approved' ? 'border-mint/20 bg-mint/[.06] text-mint' : stage.status === 'submitted' ? 'border-blue-400/20 bg-blue-400/[.06] text-blue-200' : 'border-line bg-[#0d0f12] text-[#8f959e]'}`}>{stage.status === 'approved' ? <Check size={13} /> : String(index + 1).padStart(2, '0')}</div><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-xs font-bold text-white">{stage.title}</h3><StageStatus status={stage.status} /></div><p className="mt-1.5 text-[10px] leading-5 text-[#a0a6af]">{stage.instructions}</p><div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[9px] text-muted"><span className="inline-flex items-center gap-1"><Clock size={11} />Tenggat {formatDate(stage.due_at)}</span><span>{workspace.assets.filter((asset) => asset.stage_id === stage.id).length} bukti file</span></div></div></div>)}</div><div className="border-t border-line px-4 py-3 text-[9px] text-muted sm:px-5">Progres penyelesaian tahap: <span className="font-bold text-white">{progress}%</span></div></Card>
    <div className="space-y-4">
      <Card className="overflow-hidden"><div className="flex items-center justify-between border-b border-line px-4 py-4"><div><p className="text-sm font-bold text-white">Kru & tanggung jawab</p><p className="mt-1 text-[10px] text-muted">Alokasi tugas tiap anggota proyek.</p></div><Users size={15} className="text-accent" /></div><div className="divide-y divide-line">{workspace.members.map((member) => <div key={member.user_id} className="px-4 py-3"><div className="flex items-center justify-between gap-2"><p className="truncate text-[10px] font-bold text-white">{rosterById.get(member.user_id) ?? 'Anggota proyek'}{member.is_owner ? <span className="ml-1.5 text-[8px] font-medium text-accent-soft">Pemilik</span> : null}</p><span className="shrink-0 rounded-md border border-line px-2 py-1 text-[8px] text-[#c2c6ce]">{member.crew_role}</span></div><p className="mt-1.5 text-[9px] leading-5 text-muted">{member.responsibility}</p></div>)}</div></Card>
      <Card className="p-4"><div className="flex items-start gap-3"><span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-blue-400/15 bg-blue-400/[.05] text-blue-200"><ShieldCheck size={14} /></span><div><p className="text-[11px] font-bold text-white">Privat sampai disetujui</p><p className="mt-1.5 text-[10px] leading-5 text-muted">File proses hanya dapat dibuka anggota proyek dan Guru kelas. Karya tidak masuk ke showcase publik sampai seluruh anggota memberi persetujuan dan Guru menyetujui serta menerbitkan portfolio.</p></div></div></Card>
    </div>
  </div>;
}

function StageStatus({ status }: { status: CreativeProjectStage['status'] }) {
  const labels: Record<CreativeProjectStage['status'], string> = { not_started: 'Belum dimulai', in_progress: 'Sedang dikerjakan', submitted: 'Menunggu review', changes_requested: 'Revisi diminta', approved: 'Disetujui' };
  const style = status === 'approved' ? 'bg-mint/[.07] text-[#a8e0ce]' : status === 'submitted' ? 'bg-blue-400/[.08] text-blue-200' : status === 'changes_requested' ? 'bg-amber-400/[.08] text-amber-100' : 'bg-white/[.04] text-[#a6abb4]';
  return <span className={`rounded-full px-2 py-1 text-[8px] font-bold ${style}`}>{labels[status]}</span>;
}

function PlanningWorkspace({ workspace, profile, roster, isMember, onRun }: { workspace: ProjectWorkspace; profile: Profile; roster: ProjectRosterMember[]; isMember: boolean; onRun: RunAction }) {
  const [plannerTab, setPlannerTab] = useState<'storyboard' | 'shots' | 'schedule' | 'crew'>('storyboard');
  const canPlan = isMember && ['in_progress', 'needs_revision'].includes(workspace.project.status);
  const tabs = [{ id: 'storyboard' as const, label: 'Storyboard' }, { id: 'shots' as const, label: 'Shot list' }, { id: 'schedule' as const, label: 'Jadwal produksi' }, { id: 'crew' as const, label: 'Kru' }];
  return <div className="space-y-4"><Card className="overflow-hidden"><div className="flex items-center gap-3 border-b border-line px-4 py-4"><span className="flex h-9 w-9 items-center justify-center rounded-xl border border-accent/15 bg-accent/[.06] text-accent"><Film size={16} /></span><div><p className="text-sm font-bold text-white">Perencanaan produksi</p><p className="mt-1 text-[10px] text-muted">Storyboard, daftar shot, tugas, PIC, tanggal mulai, dan tenggat.</p></div></div><div className="flex gap-1 overflow-x-auto border-b border-line px-3 py-2 scrollbar-dark">{tabs.map((item) => <button key={item.id} onClick={() => setPlannerTab(item.id)} className={`shrink-0 rounded-lg px-3 py-2 text-[9px] font-semibold ${plannerTab === item.id ? 'bg-accent/[.1] text-white' : 'text-muted hover:bg-white/[.04] hover:text-white'}`}>{item.label}</button>)}</div><div className="p-4 sm:p-5">{plannerTab === 'storyboard' ? <StoryboardPlanner workspace={workspace} profile={profile} canPlan={canPlan} onRun={onRun} /> : null}{plannerTab === 'shots' ? <ShotListPlanner workspace={workspace} profile={profile} canPlan={canPlan} onRun={onRun} /> : null}{plannerTab === 'schedule' ? <SchedulePlanner workspace={workspace} profile={profile} canPlan={canPlan} onRun={onRun} /> : null}{plannerTab === 'crew' ? <CrewPlanner workspace={workspace} roster={roster} profile={profile} isOwner={workspace.project.owner_id === profile.id} onRun={onRun} /> : null}</div></Card>{!canPlan && plannerTab !== 'crew' ? <p className="px-1 text-[9px] text-muted">Perencanaan terkunci setelah review tahap akhir; anggota kru dapat melihat daftar rencana.</p> : null}</div>;
}

interface StoryboardDraft { sceneNo: string; shotSize: string; cameraAngle: string; action: string; dialogueAudio: string; duration: string }
const EMPTY_STORYBOARD: StoryboardDraft = { sceneNo: '1', shotSize: 'Medium', cameraAngle: 'Eye level', action: '', dialogueAudio: '', duration: '4' };

function StoryboardPlanner({ workspace, profile, canPlan, onRun }: { workspace: ProjectWorkspace; profile: Profile; canPlan: boolean; onRun: RunAction }) {
  const [draft, setDraft] = useState<StoryboardDraft>(EMPTY_STORYBOARD);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const nextPosition = workspace.storyboard.reduce((max, frame) => Math.max(max, frame.position), 0) + 1;
  const editingFrame = workspace.storyboard.find((frame) => frame.id === editingId);
  function edit(frame: StoryboardFrame) { setEditingId(frame.id); setDraft({ sceneNo: frame.scene_no, shotSize: frame.shot_size, cameraAngle: frame.camera_angle, action: frame.action, dialogueAudio: frame.dialogue_audio, duration: String(frame.duration_seconds) }); }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true);
    const ok = await onRun(() => saveStoryboardFrame({ id: editingId ?? undefined, project: workspace.project, userId: profile.id, position: editingFrame?.position ?? nextPosition, sceneNo: draft.sceneNo, shotSize: draft.shotSize, cameraAngle: draft.cameraAngle, action: draft.action, dialogueAudio: draft.dialogueAudio, durationSeconds: Number(draft.duration) }), editingId ? 'Frame storyboard diperbarui.' : 'Frame storyboard ditambahkan.');
    if (ok) { setDraft(EMPTY_STORYBOARD); setEditingId(null); }
    setBusy(false);
  }
  return <div className="space-y-4"><div><h3 className="text-xs font-bold text-white">Storyboard builder</h3><p className="mt-1 text-[10px] leading-5 text-muted">Tentukan nomor adegan, ukuran shot, sudut kamera, aksi, audio/dialog, dan durasi estimasi.</p></div>{canPlan ? <form className="grid gap-3 rounded-xl border border-line bg-[#0e1013] p-3 sm:grid-cols-2" onSubmit={(event) => void save(event)}><Field label="Adegan" value={draft.sceneNo} onChange={(value) => setDraft({ ...draft, sceneNo: value })} required maxLength={30} /><Field label="Ukuran shot" value={draft.shotSize} onChange={(value) => setDraft({ ...draft, shotSize: value })} required maxLength={40} /><Field label="Sudut kamera" value={draft.cameraAngle} onChange={(value) => setDraft({ ...draft, cameraAngle: value })} required maxLength={60} /><Field label="Durasi (detik)" value={draft.duration} onChange={(value) => setDraft({ ...draft, duration: value })} type="number" required min="0.1" max="900" step="0.1" /><div className="sm:col-span-2"><label className="label">Aksi / visual frame</label><textarea className="field min-h-16 resize-y text-[10px]" value={draft.action} onChange={(event) => setDraft({ ...draft, action: event.target.value })} required minLength={2} maxLength={2000} /></div><div className="sm:col-span-2"><label className="label">Dialog / audio</label><textarea className="field min-h-14 resize-y text-[10px]" value={draft.dialogueAudio} onChange={(event) => setDraft({ ...draft, dialogueAudio: event.target.value })} maxLength={2000} /></div><div className="flex gap-2 sm:col-span-2"><Button type="submit" variant="primary" disabled={busy} icon={busy ? <RefreshCw size={12} className="animate-spin" /> : editingId ? <Save size={12} /> : <Plus size={12} />}>{busy ? 'Menyimpan…' : editingId ? 'Simpan perubahan' : 'Tambah frame'}</Button>{editingId ? <Button type="button" variant="secondary" onClick={() => { setEditingId(null); setDraft(EMPTY_STORYBOARD); }}>Batal edit</Button> : null}</div></form> : null}
    {workspace.storyboard.length ? <div className="grid gap-2 md:grid-cols-2">{workspace.storyboard.map((frame) => <div key={frame.id} className="rounded-xl border border-line bg-[#111316] p-3"><div className="flex items-start justify-between gap-2"><div><span className="text-[8px] font-bold uppercase tracking-wider text-accent">Scene {frame.scene_no} · Frame {frame.position}</span><p className="mt-1 text-[10px] font-bold text-white">{frame.shot_size} · {frame.camera_angle}</p></div>{canPlan ? <button className="rounded-lg border border-line p-1.5 text-muted hover:text-white" onClick={() => edit(frame)} aria-label={`Edit frame ${frame.position}`}><Pencil size={12} /></button> : null}</div><p className="mt-2 text-[9px] leading-5 text-[#b1b6bf]">{frame.action}</p>{frame.dialogue_audio ? <p className="mt-2 text-[9px] text-muted">Audio: {frame.dialogue_audio}</p> : null}<p className="mt-2 text-[8px] text-muted">Durasi {frame.duration_seconds}s</p></div>)}</div> : <EmptyState icon={<Film size={18} />} title="Storyboard belum dibuat" description="Tambahkan frame untuk mengubah ide produksi menjadi urutan visual yang dapat ditinjau kru." />}</div>;
}

interface ShotDraft { sceneNo: string; shotNo: string; shotSize: string; cameraAngle: string; focalLength: string; movement: string; action: string; assignedTo: string; notes: string }
const EMPTY_SHOT: ShotDraft = { sceneNo: '1', shotNo: '1', shotSize: 'Medium', cameraAngle: 'Eye level', focalLength: '', movement: 'Static', action: '', assignedTo: '', notes: '' };

function ShotListPlanner({ workspace, profile, canPlan, onRun }: { workspace: ProjectWorkspace; profile: Profile; canPlan: boolean; onRun: RunAction }) {
  const [draft, setDraft] = useState<ShotDraft>(EMPTY_SHOT);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const nextPosition = workspace.shotList.reduce((max, shot) => Math.max(max, shot.position), 0) + 1;
  const editingShot = workspace.shotList.find((shot) => shot.id === editingId);
  const crewNames = new Map(workspace.roster.map((member) => [member.user_id, member.full_name]));
  function edit(shot: ShotListItem) { setEditingId(shot.id); setDraft({ sceneNo: shot.scene_no, shotNo: shot.shot_no, shotSize: shot.shot_size, cameraAngle: shot.camera_angle, focalLength: shot.focal_length_mm === null ? '' : String(shot.focal_length_mm), movement: shot.camera_movement, action: shot.action, assignedTo: shot.assigned_to ?? '', notes: shot.notes }); }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true);
    const ok = await onRun(() => saveShotListItem({ id: editingId ?? undefined, project: workspace.project, userId: profile.id, position: editingShot?.position ?? nextPosition, sceneNo: draft.sceneNo, shotNo: draft.shotNo, shotSize: draft.shotSize, cameraAngle: draft.cameraAngle, focalLengthMm: draft.focalLength ? Number(draft.focalLength) : null, cameraMovement: draft.movement, action: draft.action, assignedTo: draft.assignedTo || null, notes: draft.notes }), editingId ? 'Shot list diperbarui.' : 'Shot list ditambahkan.');
    if (ok) { setDraft(EMPTY_SHOT); setEditingId(null); }
    setBusy(false);
  }
  return <div className="space-y-4"><div><h3 className="text-xs font-bold text-white">Shot list produksi</h3><p className="mt-1 text-[10px] leading-5 text-muted">Tautkan nomor adegan, setup kamera, action, PIC kru, status capture, dan catatan.</p></div>{canPlan ? <form className="grid gap-3 rounded-xl border border-line bg-[#0e1013] p-3 sm:grid-cols-2 lg:grid-cols-3" onSubmit={(event) => void save(event)}><Field label="Adegan" value={draft.sceneNo} onChange={(value) => setDraft({ ...draft, sceneNo: value })} required maxLength={30} /><Field label="Nomor shot" value={draft.shotNo} onChange={(value) => setDraft({ ...draft, shotNo: value })} required maxLength={30} /><Field label="Ukuran shot" value={draft.shotSize} onChange={(value) => setDraft({ ...draft, shotSize: value })} required maxLength={40} /><Field label="Sudut kamera" value={draft.cameraAngle} onChange={(value) => setDraft({ ...draft, cameraAngle: value })} required maxLength={60} /><Field label="Focal length (mm)" value={draft.focalLength} onChange={(value) => setDraft({ ...draft, focalLength: value })} type="number" min="4" max="2000" step="0.1" /><Field label="Pergerakan" value={draft.movement} onChange={(value) => setDraft({ ...draft, movement: value })} required maxLength={80} /><div className="lg:col-span-2"><label className="label">Action / cakupan shot</label><textarea className="field min-h-16 resize-y text-[10px]" value={draft.action} onChange={(event) => setDraft({ ...draft, action: event.target.value })} required minLength={2} maxLength={2000} /></div><div><label className="label">PIC kru</label><select className="field text-[10px]" value={draft.assignedTo} onChange={(event) => setDraft({ ...draft, assignedTo: event.target.value })}><option value="">Pilih PIC (opsional)</option>{workspace.members.map((member) => <option key={member.user_id} value={member.user_id}>{crewNames.get(member.user_id) ?? 'Anggota'}</option>)}</select></div><div className="sm:col-span-2 lg:col-span-3"><label className="label">Catatan</label><input className="field text-[10px]" value={draft.notes} onChange={(event) => setDraft({ ...draft, notes: event.target.value })} maxLength={1500} /></div><div className="flex gap-2 sm:col-span-2 lg:col-span-3"><Button type="submit" variant="primary" disabled={busy} icon={busy ? <RefreshCw size={12} className="animate-spin" /> : <Plus size={12} />}>{busy ? 'Menyimpan…' : editingId ? 'Simpan shot' : 'Tambah shot'}</Button>{editingId ? <Button type="button" variant="secondary" onClick={() => { setEditingId(null); setDraft(EMPTY_SHOT); }}>Batal edit</Button> : null}</div></form> : null}
    {workspace.shotList.length ? <div className="space-y-2">{workspace.shotList.map((shot) => <div key={shot.id} className="rounded-xl border border-line bg-[#111316] p-3"><div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0 flex-1"><p className="text-[8px] font-bold uppercase tracking-wider text-accent">Scene {shot.scene_no} · Shot {shot.shot_no}</p><p className="mt-1 text-[10px] font-bold text-white">{shot.shot_size} · {shot.camera_angle} · {shot.camera_movement}</p><p className="mt-1 text-[9px] leading-5 text-[#b1b6bf]">{shot.action}</p><p className="mt-1 text-[8px] text-muted">{shot.assigned_to ? `PIC: ${crewNames.get(shot.assigned_to) ?? 'Kru'}` : 'PIC belum ditentukan'}{shot.focal_length_mm ? ` · ${shot.focal_length_mm} mm` : ''}{shot.notes ? ` · ${shot.notes}` : ''}</p></div><div className="flex items-center gap-1.5"><select className="field w-auto py-1.5 text-[8px]" value={shot.status} disabled={!canPlan} onChange={(event) => void onRun(() => updateShotListStatus(shot.id, event.target.value as ShotListItem['status']), 'Status shot diperbarui.')}><option value="planned">Planned</option><option value="ready">Ready</option><option value="captured">Captured</option><option value="redo">Redo</option></select>{canPlan ? <button className="rounded-lg border border-line p-1.5 text-muted hover:text-white" onClick={() => edit(shot)} aria-label={`Edit shot ${shot.shot_no}`}><Pencil size={12} /></button> : null}</div></div></div>)}</div> : <EmptyState icon={<Camera size={18} />} title="Shot list masih kosong" description="Tambahkan coverage yang dibutuhkan dan tetapkan PIC untuk setiap shot." />}</div>;
}

function SchedulePlanner({ workspace, profile, canPlan, onRun }: { workspace: ProjectWorkspace; profile: Profile; canPlan: boolean; onRun: RunAction }) {
  const [title, setTitle] = useState('');
  const [responsibleUserId, setResponsibleUserId] = useState(workspace.members[0]?.user_id ?? '');
  const [stageId, setStageId] = useState('');
  const [startsAt, setStartsAt] = useState(() => localDateTime(1));
  const [dueAt, setDueAt] = useState(() => localDateTime(2));
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const nameMap = new Map(workspace.roster.map((member) => [member.user_id, member.full_name]));
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true);
    const ok = await onRun(() => saveProductionTask({ project: workspace.project, userId: profile.id, stageId: stageId || null, title, responsibleUserId, startsAt: new Date(startsAt).toISOString(), dueAt: new Date(dueAt).toISOString(), notes }), 'Tugas jadwal produksi tersimpan.');
    if (ok) { setTitle(''); setNotes(''); }
    setBusy(false);
  }
  return <div className="space-y-4"><div><h3 className="text-xs font-bold text-white">Jadwal produksi & alokasi PIC</h3><p className="mt-1 text-[10px] leading-5 text-muted">Setiap pekerjaan memiliki penanggung jawab, waktu mulai, tenggat, dan status. Tenggat tidak boleh melewati tenggat proyek.</p></div>{canPlan ? <form className="grid gap-3 rounded-xl border border-line bg-[#0e1013] p-3 sm:grid-cols-2" onSubmit={(event) => void save(event)}><div className="sm:col-span-2"><label className="label">Nama pekerjaan</label><input className="field text-[10px]" value={title} onChange={(event) => setTitle(event.target.value)} required minLength={2} maxLength={160} placeholder="Contoh: Rehearsal sound dan blocking" /></div><div><label className="label">PIC kru</label><select className="field text-[10px]" value={responsibleUserId} onChange={(event) => setResponsibleUserId(event.target.value)} required>{workspace.members.map((member) => <option key={member.user_id} value={member.user_id}>{nameMap.get(member.user_id) ?? 'Anggota kru'} · {member.crew_role}</option>)}</select></div><div><label className="label">Tahap terkait</label><select className="field text-[10px]" value={stageId} onChange={(event) => setStageId(event.target.value)}><option value="">Umum</option>{workspace.stages.map((stage) => <option key={stage.id} value={stage.id}>{stage.title}</option>)}</select></div><div><label className="label">Mulai</label><input className="field text-[10px]" type="datetime-local" value={startsAt} max={localDateTimeAt(workspace.project.due_at)} onChange={(event) => setStartsAt(event.target.value)} required /></div><div><label className="label">Tenggat</label><input className="field text-[10px]" type="datetime-local" value={dueAt} min={startsAt} max={localDateTimeAt(workspace.project.due_at)} onChange={(event) => setDueAt(event.target.value)} required /></div><div className="sm:col-span-2"><label className="label">Catatan</label><input className="field text-[10px]" value={notes} onChange={(event) => setNotes(event.target.value)} maxLength={2000} /></div><div className="sm:col-span-2"><Button type="submit" variant="primary" disabled={busy || !workspace.members.length} icon={busy ? <RefreshCw size={12} className="animate-spin" /> : <Plus size={12} />}>{busy ? 'Menyimpan…' : 'Tambah ke jadwal'}</Button></div></form> : null}
    {workspace.tasks.length ? <div className="space-y-2">{workspace.tasks.map((task) => <ProductionTaskCard key={task.id} task={task} name={nameMap.get(task.responsible_user_id) ?? 'Anggota kru'} canEdit={canPlan} onStatus={(status) => void onRun(() => updateProductionTaskStatus(task.id, status), 'Status pekerjaan diperbarui.')} />)}</div> : <EmptyState icon={<CalendarDays size={18} />} title="Jadwal belum diisi" description="Bagi pekerjaan menjadi tugas kecil dengan PIC dan tenggat yang jelas." />}</div>;
}

function ProductionTaskCard({ task, name, canEdit, onStatus }: { task: ProductionTask; name: string; canEdit: boolean; onStatus: (status: ProductionTask['status']) => void }) {
  const labels: Record<ProductionTask['status'], string> = { todo: 'To do', doing: 'Dikerjakan', done: 'Selesai', blocked: 'Terhambat' };
  return <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-[#111316] p-3"><div className="min-w-0 flex-1"><p className="text-[10px] font-bold text-white">{task.title}</p><p className="mt-1 text-[9px] text-muted">PIC {name} · {formatDate(task.starts_at)} – {formatDate(task.due_at)}{task.notes ? ` · ${task.notes}` : ''}</p></div><select className="field w-auto py-1.5 text-[8px]" disabled={!canEdit} value={task.status} onChange={(event) => onStatus(event.target.value as ProductionTask['status'])}>{Object.entries(labels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></div>;
}

function CrewPlanner({ workspace, roster, profile, isOwner, onRun }: { workspace: ProjectWorkspace; roster: ProjectRosterMember[]; profile: Profile; isOwner: boolean; onRun: RunAction }) {
  const [editing, setEditing] = useState<Record<string, { role: string; responsibility: string }>>({});
  const [newUser, setNewUser] = useState('');
  const [newRole, setNewRole] = useState('Kru produksi');
  const [newResponsibility, setNewResponsibility] = useState('Bertanggung jawab pada tugas dan bukti proses yang disepakati.');
  const [busy, setBusy] = useState(false);
  const allowedToChange = isOwner && ['in_progress', 'needs_revision'].includes(workspace.project.status);
  const membersById = new Map(workspace.members.map((member) => [member.user_id, member]));
  const currentUsers = new Set(membersById.keys());
  const available = roster.filter((member) => member.role === 'siswa' && !currentUsers.has(member.user_id));
  const names = new Map(roster.map((member) => [member.user_id, member.full_name]));
  function setField(id: string, key: 'role' | 'responsibility', value: string) {
    const member = membersById.get(id);
    setEditing((current) => ({ ...current, [id]: { role: current[id]?.role ?? member?.crew_role ?? '', responsibility: current[id]?.responsibility ?? member?.responsibility ?? '', [key]: value } }));
  }
  async function saveMember(id: string) {
    const member = membersById.get(id); if (!member) return;
    const values = editing[id] ?? { role: member.crew_role, responsibility: member.responsibility };
    await onRun(() => updateProjectMember({ projectId: workspace.project.id, userId: id, role: values.role, responsibility: values.responsibility }), 'Tanggung jawab anggota diperbarui.');
  }
  async function addMember(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true);
    const ok = await onRun(() => addProjectMember({ projectId: workspace.project.id, userId: newUser, role: newRole, responsibility: newResponsibility }), 'Anggota berhasil ditambahkan ke kru.');
    if (ok) { setNewUser(''); setNewRole('Kru produksi'); setNewResponsibility('Bertanggung jawab pada tugas dan bukti proses yang disepakati.'); }
    setBusy(false);
  }
  return <div className="space-y-4"><div><h3 className="text-xs font-bold text-white">Manajemen tim & tanggung jawab</h3><p className="mt-1 text-[10px] leading-5 text-muted">Pemilik proyek dapat menambah kru dan memperbarui peran; semua perubahan mengikuti keanggotaan kelas dan status proyek.</p></div><div className="space-y-2">{workspace.members.map((member) => { const values = editing[member.user_id] ?? { role: member.crew_role, responsibility: member.responsibility }; return <div key={member.user_id} className="rounded-xl border border-line bg-[#111316] p-3"><div className="mb-2 flex items-center justify-between gap-2"><p className="text-[10px] font-bold text-white">{names.get(member.user_id) ?? 'Anggota kru'}{member.is_owner ? ' · Pemilik' : ''}</p>{member.public_consent ? <span className="inline-flex items-center gap-1 text-[8px] text-mint"><Check size={10} />Consent showcase</span> : <span className="text-[8px] text-muted">Belum consent publik</span>}</div>{allowedToChange ? <div className="grid gap-2 sm:grid-cols-[.7fr_1.3fr_auto]"><input className="field py-2 text-[9px]" value={values.role} onChange={(event) => setField(member.user_id, 'role', event.target.value)} maxLength={60} aria-label={`Peran ${names.get(member.user_id) ?? 'anggota'}`} /><input className="field py-2 text-[9px]" value={values.responsibility} onChange={(event) => setField(member.user_id, 'responsibility', event.target.value)} maxLength={500} aria-label={`Tanggung jawab ${names.get(member.user_id) ?? 'anggota'}`} /><Button variant="secondary" className="py-2 text-[9px]" onClick={() => void saveMember(member.user_id)} icon={<Save size={11} />}>Simpan</Button></div> : <p className="text-[9px] leading-5 text-muted">{member.crew_role} · {member.responsibility}</p>}</div>; })}</div>
    {allowedToChange && workspace.project.collaboration === 'group' ? available.length ? <form className="grid gap-2 rounded-xl border border-dashed border-line p-3 sm:grid-cols-2" onSubmit={(event) => void addMember(event)}><label className="sm:col-span-2 text-[10px] font-bold text-white">Tambah anggota terdaftar</label><select className="field text-[10px]" value={newUser} onChange={(event) => setNewUser(event.target.value)} required><option value="">Pilih siswa…</option>{available.map((member) => <option key={member.user_id} value={member.user_id}>{member.full_name}</option>)}</select><input className="field text-[10px]" value={newRole} onChange={(event) => setNewRole(event.target.value)} minLength={2} maxLength={60} required placeholder="Peran" /><input className="field text-[10px] sm:col-span-2" value={newResponsibility} onChange={(event) => setNewResponsibility(event.target.value)} minLength={2} maxLength={500} required placeholder="Tanggung jawab" /><div className="sm:col-span-2"><Button type="submit" variant="primary" disabled={busy} icon={<Plus size={12} />}>{busy ? 'Menambahkan…' : 'Tambahkan kru'}</Button></div></form> : <p className="text-[9px] text-muted">Tidak ada siswa lain yang belum menjadi anggota proyek.</p> : null}
    <p className="text-[9px] text-muted">Pemilik: {names.get(workspace.project.owner_id) ?? profile.full_name}. Kru maksimal 8 siswa untuk proyek kelompok.</p></div>;
}

function EvidenceWorkspace({ workspace, profile, canManage, isMember, onRun }: { workspace: ProjectWorkspace; profile: Profile; canManage: boolean; isMember: boolean; onRun: RunAction }) {
  const activeStage = workspace.stages.find((stage) => ['in_progress', 'changes_requested'].includes(stage.status)) ?? workspace.stages.find((stage) => stage.status !== 'approved') ?? workspace.stages[0];
  const [stageId, setStageId] = useState(activeStage?.id ?? '');
  const [assetType, setAssetType] = useState<CreativeProjectAsset['asset_type']>('process');
  const [caption, setCaption] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [submissionNotes, setSubmissionNotes] = useState<Record<string, string>>({});
  const [reviewFeedback, setReviewFeedback] = useState<Record<string, string>>({});
  const [reviewing, setReviewing] = useState<string | null>(null);
  const canUpload = isMember && ['in_progress', 'needs_revision'].includes(workspace.project.status);
  const stageNames = new Map(workspace.stages.map((stage) => [stage.id, stage.title]));
  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!file) return;
    setUploading(true);
    const ok = await onRun(() => uploadProjectEvidence({ project: workspace.project, userId: profile.id, stageId: stageId || null, assetType, caption, file }), 'Bukti proses berhasil diunggah ke penyimpanan privat.');
    if (ok) { setFile(null); setCaption(''); }
    setUploading(false);
  }
  async function submitStage(stage: CreativeProjectStage) {
    await onRun(() => submitProjectStage(stage.id, submissionNotes[stage.id] ?? stage.submission_note), 'Tahap dikirim untuk review Guru. Pastikan ada minimal satu bukti file.');
  }
  async function review(stage: CreativeProjectStage, decision: 'approved' | 'changes_requested') {
    setReviewing(stage.id);
    await onRun(() => reviewProjectStage({ stageId: stage.id, decision, feedback: reviewFeedback[stage.id] ?? '' }), decision === 'approved' ? 'Tahap disetujui; tahap berikutnya dibuka.' : 'Perubahan diminta; tahap dikembalikan ke siswa.');
    setReviewing(null);
  }
  return <div className="space-y-4">
    <Card className="overflow-hidden"><div className="flex items-center gap-3 border-b border-line px-4 py-4 sm:px-5"><span className="flex h-9 w-9 items-center justify-center rounded-xl border border-blue-400/15 bg-blue-400/[.06] text-blue-200"><LockKeyhole size={15} /></span><div><p className="text-sm font-bold text-white">Bukti proses privat</p><p className="mt-1 text-[10px] text-muted">Metadata upload dicatat bersama nama berkas, MIME type, ukuran, waktu, tahap, dan caption.</p></div></div>
      {canUpload ? <form className="grid gap-3 p-4 sm:grid-cols-2 sm:p-5" onSubmit={(event) => void upload(event)}><div><label className="label">Tahap terkait</label><select className="field text-[10px]" value={stageId} onChange={(event) => setStageId(event.target.value)} required><option value="">Pilih tahap…</option>{workspace.stages.map((stage) => <option key={stage.id} value={stage.id}>{stage.position}. {stage.title}</option>)}</select></div><div><label className="label">Jenis bukti</label><select className="field text-[10px]" value={assetType} onChange={(event) => setAssetType(event.target.value as CreativeProjectAsset['asset_type'])}><option value="process">Bukti proses</option><option value="storyboard">Storyboard</option><option value="shot_list">Shot list</option><option value="presentation">Presentasi</option><option value="final">Karya final</option><option value="other">Lainnya</option></select></div><div className="sm:col-span-2"><label className="label">Pilih file · maksimal 50 MB</label><input className="field cursor-pointer py-2 text-[10px] file:mr-3 file:rounded-lg file:border-0 file:bg-white/[.08] file:px-3 file:py-1 file:text-[9px] file:font-bold file:text-white" type="file" accept=".pdf,.txt,.md,.jpg,.jpeg,.png,.webp,.mp4,.webm,.mov,.mp3,.wav,.m4a,application/pdf,text/plain,text/markdown,image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime,audio/mpeg,audio/wav,audio/mp4" onChange={(event) => setFile(event.target.files?.[0] ?? null)} required /></div><div className="sm:col-span-2"><label className="label">Caption / konteks bukti</label><input className="field text-[10px]" value={caption} onChange={(event) => setCaption(event.target.value)} maxLength={1500} placeholder="Contoh: lighting test sebelum pengambilan utama" /></div><div className="flex items-center gap-3 sm:col-span-2"><Button type="submit" variant="primary" disabled={uploading || !file} icon={uploading ? <RefreshCw size={12} className="animate-spin" /> : <Upload size={12} />}>{uploading ? 'Mengunggah…' : 'Upload bukti privat'}</Button><span className="text-[9px] text-muted">Bucket privat · bukan tautan publik</span></div></form> : <p className="px-4 py-4 text-[10px] leading-5 text-muted sm:px-5">Guru dan anggota proyek dapat melihat file sesuai akses kelas/proyek. Siswa dapat menambah bukti saat proyek berjalan atau revisi.</p>}</Card>
    <div className="space-y-3">{workspace.stages.map((stage) => {
      const stageAssets = workspace.assets.filter((asset) => asset.stage_id === stage.id);
      const canSubmit = isMember && ['in_progress', 'changes_requested'].includes(stage.status) && ['in_progress', 'needs_revision'].includes(workspace.project.status);
      return <Card key={stage.id} className="overflow-hidden"><div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3.5"><div className="min-w-0"><p className="text-[8px] font-bold uppercase tracking-wider text-accent">Tahap {stage.position} · Tenggat {formatDate(stage.due_at)}</p><h3 className="mt-1 truncate text-xs font-bold text-white">{stage.title}</h3></div><StageStatus status={stage.status} /></div><div className="space-y-3 p-4">
        {stage.submission_note ? <div className="rounded-xl border border-line bg-[#0d0f12] p-3"><p className="text-[8px] font-bold uppercase tracking-wider text-muted">Catatan pengumpulan siswa</p><p className="mt-1.5 whitespace-pre-wrap text-[10px] leading-5 text-[#c2c6cd]">{stage.submission_note}</p></div> : null}
        {stageAssets.length ? <div><p className="mb-2 text-[9px] font-bold text-[#d8dbe0]">Berkas bukti · {stageAssets.length}</p><div className="grid gap-2 md:grid-cols-2">{stageAssets.map((asset) => <EvidenceFile key={asset.id} asset={asset} stageTitle={stageNames.get(stage.id) ?? ''} />)}</div></div> : <p className="text-[9px] text-muted">Belum ada bukti file untuk tahap ini.</p>}
        {canSubmit ? <div className="space-y-2 rounded-xl border border-accent/15 bg-accent/[.025] p-3"><label className="label">Catatan hasil tahap (min. 5 karakter)</label><textarea className="field min-h-16 resize-y text-[10px]" value={submissionNotes[stage.id] ?? stage.submission_note} onChange={(event) => setSubmissionNotes((current) => ({ ...current, [stage.id]: event.target.value }))} minLength={5} maxLength={3000} placeholder="Jelaskan pekerjaan selesai dan kaitkan bukti file dengan kriteria tahap…" /><Button variant="primary" onClick={() => void submitStage(stage)} icon={<Send size={12} />}>Kirim tahap untuk review</Button><p className="text-[8px] text-muted">Server menolak pengumpulan tanpa setidaknya satu file bukti dan persetujuan semua tahap sebelumnya.</p></div> : null}
        {canManage && stage.status === 'submitted' ? <div className="space-y-2 rounded-xl border border-blue-400/15 bg-blue-400/[.025] p-3"><label className="label">Feedback Guru (wajib, 3–3000 karakter)</label><textarea className="field min-h-16 resize-y text-[10px]" value={reviewFeedback[stage.id] ?? ''} onChange={(event) => setReviewFeedback((current) => ({ ...current, [stage.id]: event.target.value }))} required minLength={3} maxLength={3000} placeholder="Catatan review spesifik dan langkah revisi…" /><div className="flex flex-wrap gap-2"><Button variant="primary" disabled={reviewing === stage.id || (reviewFeedback[stage.id] ?? '').trim().length < 3} onClick={() => void review(stage, 'approved')} icon={<Check size={12} />}>Setujui tahap</Button><Button variant="secondary" disabled={reviewing === stage.id || (reviewFeedback[stage.id] ?? '').trim().length < 3} onClick={() => void review(stage, 'changes_requested')} icon={<RefreshCw size={12} />}>Minta revisi</Button></div></div> : null}
        {!canManage && stage.status === 'submitted' ? <p className="rounded-lg border border-blue-400/15 bg-blue-400/[.04] p-2.5 text-[9px] text-blue-100">Menunggu feedback Guru sebelum tahap berikutnya dibuka.</p> : null}
        {workspace.reviews.filter((review) => review.stage_id === stage.id).length ? <div className="space-y-2 border-t border-line pt-3"><p className="text-[8px] font-bold uppercase tracking-wider text-muted">Riwayat review Guru</p>{workspace.reviews.filter((review) => review.stage_id === stage.id).map((review) => <div key={review.id} className="rounded-lg border border-line bg-[#0d0f12] p-2.5"><div className="flex items-center justify-between gap-2"><span className={`text-[8px] font-bold ${review.decision === 'approved' ? 'text-mint' : 'text-amber-200'}`}>{review.decision === 'approved' ? 'Disetujui' : 'Revisi diminta'}</span><span className="text-[8px] text-muted">{formatDate(review.created_at)}</span></div><p className="mt-1.5 text-[9px] leading-5 text-[#bdc2ca]">{review.feedback}</p></div>)}</div> : null}
      </div></Card>;
    })}</div>
    {workspace.assets.some((asset) => asset.stage_id === null) ? <Card className="p-4"><p className="text-[10px] font-bold text-white">Aset umum proyek</p><div className="mt-2 grid gap-2 md:grid-cols-2">{workspace.assets.filter((asset) => asset.stage_id === null).map((asset) => <EvidenceFile key={asset.id} asset={asset} stageTitle="Umum" />)}</div></Card> : null}
  </div>;
}

function EvidenceFile({ asset, stageTitle }: { asset: CreativeProjectAsset; stageTitle: string }) {
  return <div className="flex min-w-0 items-center justify-between gap-3 rounded-lg border border-line bg-[#0d0f12] p-2.5"><span className="flex min-w-0 items-center gap-2"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-line text-[#9ca2ac]">{asset.mime_type.startsWith('image/') ? <Image size={13} /> : asset.mime_type.startsWith('video/') ? <Video size={13} /> : <FileText size={13} />}</span><span className="min-w-0"><span className="block truncate text-[9px] font-semibold text-white">{asset.file_name}</span><span className="mt-0.5 block truncate text-[8px] text-muted">{stageTitle} · {Math.max(1, Math.round(asset.byte_size / 1024))} KB{asset.caption ? ` · ${asset.caption}` : ''}</span></span></span><SignedAssetLink asset={asset} /></div>;
}

function SignedAssetLink({ asset }: { asset: CreativeProjectAsset }) {
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const { notify } = useToast();
  async function prepare() {
    setBusy(true);
    try { setUrl(await createSignedProjectAssetUrl(asset.storage_path)); }
    catch (cause) { notify(errorMessage(cause), 'error'); }
    finally { setBusy(false); }
  }
  return url ? <a className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-line px-2 py-1.5 text-[8px] font-bold text-[#d6d9de] hover:border-accent/30 hover:text-white" href={url} target="_blank" rel="noreferrer" aria-label={`Buka ${asset.file_name}`}><Eye size={11} />Buka</a> : <button className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-line px-2 py-1.5 text-[8px] font-bold text-[#d6d9de] hover:border-accent/30 hover:text-white" disabled={busy} onClick={() => void prepare()} aria-label={`Siapkan tautan privat untuk ${asset.file_name}`}>{busy ? <RefreshCw size={11} className="animate-spin" /> : <Download size={11} />}URL sementara</button>;
}

function ReflectionAssessmentWorkspace({ workspace, profile, canManage, isMember, onRun }: { workspace: ProjectWorkspace; profile: Profile; canManage: boolean; isMember: boolean; onRun: RunAction }) {
  const individualReflection = workspace.reflections.find((item) => item.scope === 'individual' && item.student_id === profile.id) ?? null;
  const teamReflection = workspace.reflections.find((item) => item.scope === 'team') ?? null;
  const names = new Map(workspace.roster.map((member) => [member.user_id, member.full_name]));
  return <div className="space-y-4">
    {canManage ? <TeacherReflectionReview reflections={workspace.reflections} teamReflection={teamReflection} names={names} /> : <div className="grid gap-4 xl:grid-cols-2"><ReflectionForm key={`individual-${individualReflection?.updated_at ?? 'empty'}`} workspace={workspace} profile={profile} scope="individual" reflection={individualReflection} canEdit={isMember} onRun={onRun} /><ReflectionForm key={`team-${teamReflection?.updated_at ?? 'empty'}`} workspace={workspace} profile={profile} scope="team" reflection={teamReflection} canEdit={isMember && workspace.project.owner_id === profile.id} onRun={onRun} /></div>}
    <PresentationWorkspace workspace={workspace} profile={profile} isMember={isMember} canManage={canManage} onRun={onRun} />
    <AssessmentWorkspace workspace={workspace} canManage={canManage} onRun={onRun} />
  </div>;
}

function TeacherReflectionReview({ reflections, teamReflection, names }: { reflections: ProjectWorkspace['reflections']; teamReflection: ProjectWorkspace['reflections'][number] | null; names: Map<string, string> }) {
  const individual = reflections.filter((item) => item.scope === 'individual');
  return <Card className="overflow-hidden"><div className="flex items-center justify-between border-b border-line px-4 py-4"><div><p className="text-sm font-bold text-white">Refleksi siswa & kelompok</p><p className="mt-1 text-[9px] text-muted">Guru dapat meninjau refleksi tiap anggota dan refleksi proyek.</p></div><MessageSquare size={15} className="text-accent" /></div>{teamReflection ? <div className="space-y-3 border-b border-line p-4"><p className="text-[9px] font-bold text-accent">Refleksi kelompok / keseluruhan proyek</p><ReflectionRead label="Kontribusi tim" value={teamReflection.contribution} /><ReflectionRead label="Pembelajaran" value={teamReflection.learning} /><ReflectionRead label="Langkah berikutnya" value={teamReflection.next_step} /></div> : <p className="border-b border-line p-4 text-[9px] text-muted">Refleksi kelompok belum diisi pemilik proyek.</p>}{individual.length ? <div className="space-y-3 p-4">{individual.map((item) => <div key={item.id} className="rounded-xl border border-line bg-[#0d0f12] p-3"><p className="mb-2 text-[9px] font-bold text-white">{names.get(item.student_id ?? '') ?? 'Anggota proyek'} · refleksi individu</p><div className="space-y-2"><ReflectionRead label="Kontribusi" value={item.contribution} /><ReflectionRead label="Pembelajaran" value={item.learning} /><ReflectionRead label="Langkah berikutnya" value={item.next_step} /></div></div>)}</div> : <p className="p-4 text-[9px] text-muted">Belum ada refleksi individu yang disimpan.</p>}</Card>;
}

function ReflectionForm({ workspace, profile, scope, reflection, canEdit, onRun }: { workspace: ProjectWorkspace; profile: Profile; scope: 'individual' | 'team'; reflection: ProjectWorkspace['reflections'][number] | null; canEdit: boolean; onRun: RunAction }) {
  const [contribution, setContribution] = useState(reflection?.contribution ?? '');
  const [learning, setLearning] = useState(reflection?.learning ?? '');
  const [nextStep, setNextStep] = useState(reflection?.next_step ?? '');
  const [busy, setBusy] = useState(false);
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true);
    await onRun(() => saveProjectReflection({ project: workspace.project, userId: profile.id, scope, contribution, learning, nextStep }), `${scope === 'team' ? 'Refleksi kelompok' : 'Refleksi individu'} tersimpan.`);
    setBusy(false);
  }
  const label = scope === 'individual' ? 'Refleksi individu' : 'Refleksi kelompok / proyek';
  return <Card className="overflow-hidden"><div className="flex items-center justify-between border-b border-line px-4 py-4"><div><p className="text-sm font-bold text-white">{label}</p><p className="mt-1 text-[9px] text-muted">Kontribusi · pembelajaran · langkah berikutnya.</p></div><MessageSquare size={15} className="text-accent" /></div>{canEdit ? <form className="space-y-3 p-4" onSubmit={(event) => void save(event)}><ReflectionInput label="Kontribusi / peran yang benar-benar saya lakukan" value={contribution} onChange={setContribution} max={1500} /><ReflectionInput label="Hal yang dipelajari dan keputusan yang akan saya pertahankan" value={learning} onChange={setLearning} max={2000} /><ReflectionInput label="Langkah perbaikan berikutnya" value={nextStep} onChange={setNextStep} max={1500} /><Button variant="primary" type="submit" disabled={busy} icon={busy ? <RefreshCw size={12} className="animate-spin" /> : <Save size={12} />}>{busy ? 'Menyimpan…' : 'Simpan refleksi'}</Button></form> : reflection ? <div className="space-y-3 p-4"><ReflectionRead label="Kontribusi" value={reflection.contribution} /><ReflectionRead label="Pembelajaran" value={reflection.learning} /><ReflectionRead label="Langkah berikutnya" value={reflection.next_step} /></div> : <p className="p-4 text-[10px] text-muted">{scope === 'team' ? 'Pemilik proyek akan menulis refleksi kelompok setelah diskusi kru.' : 'Refleksi akan muncul untuk akun anggota yang bersangkutan.'}</p>}</Card>;
}

function ReflectionInput({ label, value, onChange, max }: { label: string; value: string; onChange: (value: string) => void; max: number }) {
  return <div><label className="label">{label}</label><textarea className="field min-h-20 resize-y text-[10px]" value={value} onChange={(event) => onChange(event.target.value)} required minLength={3} maxLength={max} /></div>;
}
function ReflectionRead({ label, value }: { label: string; value: string }) { return <div><p className="text-[8px] font-bold uppercase tracking-wider text-muted">{label}</p><p className="mt-1 whitespace-pre-wrap text-[10px] leading-5 text-[#d1d4da]">{value}</p></div>; }

function PresentationWorkspace({ workspace, profile, isMember, canManage, onRun }: { workspace: ProjectWorkspace; profile: Profile; isMember: boolean; canManage: boolean; onRun: RunAction }) {
  const presentation = workspace.presentation;
  const [title, setTitle] = useState(presentation?.title ?? `${workspace.project.title} · Presentasi`);
  const [text, setText] = useState(presentation?.presentation_text ?? '');
  const [status, setStatus] = useState<'draft' | 'scheduled' | 'presented'>(presentation?.status ?? 'draft');
  const [scheduledAt, setScheduledAt] = useState(presentation?.scheduled_at ? localDateTimeAt(presentation.scheduled_at) : localDateTime(2));
  const [teacherFeedback, setTeacherFeedback] = useState(presentation?.teacher_feedback ?? '');
  const [busy, setBusy] = useState(false);
  async function saveStudentPresentation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true);
    await onRun(() => saveProjectPresentation({ project: workspace.project, userId: profile.id, title, presentationText: text, status, scheduledAt: status === 'scheduled' ? new Date(scheduledAt).toISOString() : null }), 'Presentasi siswa tersimpan.');
    setBusy(false);
  }
  async function saveTeacherFeedback(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true);
    await onRun(() => reviewProjectPresentation({ presentationId: presentation!.id, feedback: teacherFeedback }), 'Feedback presentasi Guru tersimpan.');
    setBusy(false);
  }
  return <Card className="overflow-hidden"><div className="flex items-center justify-between border-b border-line px-4 py-4"><div><p className="text-sm font-bold text-white">Presentasi siswa</p><p className="mt-1 text-[9px] text-muted">Buat materi presentasi, jadwalkan, lalu tandai telah dipresentasikan.</p></div><Presentation size={15} className="text-accent" /></div>{isMember ? <form className="grid gap-3 p-4 sm:grid-cols-2" onSubmit={(event) => void saveStudentPresentation(event)}><div className="sm:col-span-2"><label className="label">Judul presentasi</label><input className="field text-[10px]" value={title} onChange={(event) => setTitle(event.target.value)} required minLength={3} maxLength={160} /></div><div className="sm:col-span-2"><label className="label">Narasi presentasi / keputusan kreatif</label><textarea className="field min-h-24 resize-y text-[10px]" value={text} onChange={(event) => setText(event.target.value)} required minLength={10} maxLength={5000} placeholder="Riset, tujuan, proses, keputusan, hasil, pembagian kontribusi, dan hal yang dipelajari…" /></div><div><label className="label">Status presentasi</label><select className="field text-[10px]" value={status} onChange={(event) => setStatus(event.target.value as typeof status)}><option value="draft">Draft</option><option value="scheduled">Dijadwalkan</option><option value="presented">Sudah dipresentasikan</option></select></div>{status === 'scheduled' ? <div><label className="label">Jadwal</label><input className="field text-[10px]" type="datetime-local" value={scheduledAt} onChange={(event) => setScheduledAt(event.target.value)} required /></div> : null}<div className="sm:col-span-2"><Button variant="primary" disabled={busy} icon={<Save size={12} />}>{busy ? 'Menyimpan…' : 'Simpan presentasi'}</Button></div></form> : presentation ? <div className="space-y-2 p-4"><p className="text-[10px] font-bold text-white">{presentation.title}</p><p className="whitespace-pre-wrap text-[9px] leading-5 text-[#c3c7ce]">{presentation.presentation_text}</p><p className="text-[8px] text-muted">Status: {presentation.status === 'presented' ? 'Sudah dipresentasikan' : presentation.status === 'scheduled' ? `Dijadwalkan ${presentation.scheduled_at ? formatDate(presentation.scheduled_at) : ''}` : 'Draft'}</p></div> : <p className="p-4 text-[10px] text-muted">Presentasi akan muncul di sini setelah disiapkan oleh kru.</p>}{canManage && presentation ? <form className="space-y-2 border-t border-line bg-[#0d0f12] p-4" onSubmit={(event) => void saveTeacherFeedback(event)}><label className="label">Feedback Guru</label><textarea className="field min-h-16 resize-y text-[10px]" value={teacherFeedback} onChange={(event) => setTeacherFeedback(event.target.value)} maxLength={3000} placeholder="Catatan presentasi, penguasaan karya, dan saran pengembangan…" /><Button variant="secondary" disabled={busy} icon={<Save size={12} />}>Simpan feedback</Button></form> : null}{presentation?.teacher_feedback ? <p className="border-t border-line px-4 py-3 text-[9px] leading-5 text-[#c6cad1]">Feedback Guru: {presentation.teacher_feedback}</p> : null}</Card>;
}

function AssessmentWorkspace({ workspace, canManage, onRun }: { workspace: ProjectWorkspace; canManage: boolean; onRun: RunAction }) {
  const template = PROJECT_TEMPLATES.find((item) => item.code === workspace.project.project_type) ?? PROJECT_TEMPLATES[0]!;
  const [scope, setScope] = useState<'individual' | 'team'>('individual');
  const [studentId, setStudentId] = useState(workspace.members.find((member) => !member.is_owner)?.user_id ?? workspace.project.owner_id);
  const [scores, setScores] = useState<Record<string, number>>(() => Object.fromEntries(template.rubricCriteria.map((criterion) => [criterion, 3])));
  const [feedback, setFeedback] = useState('');
  const [busy, setBusy] = useState(false);
  const names = new Map(workspace.roster.map((member) => [member.user_id, member.full_name]));
  const rubric = useMemo(() => template.rubricCriteria, [template.rubricCriteria]);
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true);
    const total = rubric.reduce((sum, item) => sum + (scores[item] ?? 0), 0);
    const finalScore = Math.round((total / Math.max(1, rubric.length) / 5) * 10000) / 100;
    await onRun(() => saveProjectAssessment({ projectId: workspace.project.id, scope, studentId: scope === 'individual' ? studentId : null, rubricScores: scores, score: finalScore, feedback }), scope === 'team' ? 'Asesmen kelompok / proyek tersimpan.' : 'Asesmen individu tersimpan.');
    setBusy(false);
  }
  const teamAssessment = workspace.assessments.some((item) => item.scope === 'team' && item.student_id === null);
  const assessedIds = new Set(workspace.assessments.filter((item) => item.scope === 'individual').map((item) => item.student_id));
  const individualCount = workspace.members.filter((member) => assessedIds.has(member.user_id)).length;
  return <Card className="overflow-hidden"><div className="flex items-center justify-between border-b border-line px-4 py-4"><div><p className="text-sm font-bold text-white">Asesmen individu & kelompok</p><p className="mt-1 text-[9px] leading-5 text-muted">Rubrik mengikuti tipe proyek. Nilai tersimpan sebagai record penilaian Guru; skor 0–5 tiap kriteria dikonversi ke 0–100.</p></div><CheckCircle2 size={15} className="text-accent" /></div>
    <div className="grid gap-3 border-b border-line bg-[#0e1013] p-4 sm:grid-cols-3"><AssessmentStatus label="Asesmen kelompok / proyek" done={teamAssessment} detail={workspace.project.collaboration === 'individual' ? 'Untuk proyek solo, ini menilai karya secara keseluruhan.' : 'Penilaian hasil kerja bersama.'} /><AssessmentStatus label="Asesmen individu" done={individualCount === workspace.members.length} detail={`${individualCount}/${workspace.members.length} anggota dinilai`} /><AssessmentStatus label="Tahapan" done={workspace.project.status === 'completed'} detail={workspace.project.status === 'completed' ? 'Seluruh tahap disetujui.' : 'Review tahap akhir diperlukan sebelum asesmen final.'} /></div>
    {canManage ? workspace.project.status === 'completed' ? <form className="space-y-3 p-4" onSubmit={(event) => void save(event)}><div className="grid gap-3 sm:grid-cols-2"><div><label className="label">Cakupan asesmen</label><select className="field text-[10px]" value={scope} onChange={(event) => setScope(event.target.value as typeof scope)}><option value="individual">Individu</option><option value="team">Kelompok / karya keseluruhan</option></select></div>{scope === 'individual' ? <div><label className="label">Siswa</label><select className="field text-[10px]" value={studentId} onChange={(event) => setStudentId(event.target.value)}>{workspace.members.map((member) => <option key={member.user_id} value={member.user_id}>{names.get(member.user_id) ?? 'Anggota proyek'}</option>)}</select></div> : null}</div><div className="grid gap-2 sm:grid-cols-2">{rubric.map((criterion) => <label key={criterion} className="rounded-xl border border-line bg-[#0d0f12] p-3"><span className="block text-[9px] font-semibold text-white">{criterion}</span><span className="mt-2 flex items-center gap-2"><input className="field py-2 text-[10px]" type="number" min="0" max="5" step="0.5" value={scores[criterion] ?? 0} onChange={(event) => setScores((current) => ({ ...current, [criterion]: Number(event.target.value) }))} /><span className="shrink-0 text-[8px] text-muted">/ 5</span></span></label>)}</div><div><label className="label">Feedback naratif</label><textarea className="field min-h-20 resize-y text-[10px]" value={feedback} onChange={(event) => setFeedback(event.target.value)} required minLength={3} maxLength={3000} placeholder="Kekuatan karya, bukti proses, kolaborasi/kontribusi, dan area pengembangan…" /></div><div className="flex items-center gap-3"><Button variant="primary" disabled={busy} icon={busy ? <RefreshCw size={12} className="animate-spin" /> : <Save size={12} />}>{busy ? 'Menyimpan…' : `Simpan asesmen · ${Math.round(rubric.reduce((sum, item) => sum + (scores[item] ?? 0), 0) / Math.max(1, rubric.length) * 20)} / 100`}</Button><span className="text-[8px] text-muted">Khusus Guru kelas / Admin</span></div></form> : <p className="p-4 text-[10px] text-muted">Asesmen final akan terbuka setelah semua tahapan mendapatkan keputusan disetujui dari Guru.</p> : <div className="p-4 text-[10px] text-muted">Penilaian hanya dapat dibuat Guru kelas. Siswa melihat asesmen individu miliknya dan asesmen kelompok/proyek.</div>}
    {workspace.assessments.length ? <div className="space-y-2 border-t border-line p-4"><p className="text-[9px] font-bold uppercase tracking-wider text-muted">Riwayat asesmen</p>{workspace.assessments.map((item) => <div key={item.id} className="flex flex-wrap items-start justify-between gap-2 rounded-lg border border-line bg-[#0d0f12] p-3"><div><p className="text-[9px] font-bold text-white">{item.scope === 'team' ? 'Kelompok / keseluruhan karya' : `Individu · ${names.get(item.student_id ?? '') ?? 'Siswa'}`}</p><p className="mt-1 text-[8px] leading-5 text-muted">{item.feedback}</p></div><span className="rounded-md bg-white/[.05] px-2 py-1 text-[9px] font-bold text-white">{item.score}/100</span></div>)}</div> : null}
  </Card>;
}

function AssessmentStatus({ label, done, detail }: { label: string; done: boolean; detail: string }) {
  return <div className="flex gap-2.5 rounded-xl border border-line bg-[#111316] p-3"><span className={`mt-0.5 ${done ? 'text-mint' : 'text-[#6f7680]'}`}>{done ? <CheckCircle2 size={14} /> : <Clock size={14} />}</span><span><span className="block text-[9px] font-bold text-white">{label}</span><span className="mt-1 block text-[8px] leading-4 text-muted">{detail}</span></span></div>;
}

function ProjectPortfolioWorkspace({ workspace, profile, canManage, onRun }: { workspace: ProjectWorkspace; profile: Profile; canManage: boolean; onRun: RunAction }) {
  const item = workspace.portfolio;
  const owner = workspace.project.owner_id === profile.id;
  const [title, setTitle] = useState(item?.title ?? workspace.project.title);
  const [description, setDescription] = useState(item?.description ?? workspace.project.brief);
  const [publicTitle, setPublicTitle] = useState(item?.public_title ?? workspace.project.title);
  const [publicDescription, setPublicDescription] = useState(item?.public_description ?? workspace.project.brief);
  const [creditLine, setCreditLine] = useState(item?.credit_line ?? '');
  const [coverAssetId, setCoverAssetId] = useState(item?.cover_asset_id ?? '');
  const [rightsConfirmed, setRightsConfirmed] = useState(item?.rights_confirmed ?? false);
  const [portfolioId, setPortfolioId] = useState(item?.id ?? '');
  const [reviewFeedback, setReviewFeedback] = useState(item?.review_feedback ?? '');
  const [busy, setBusy] = useState(false);
  const [decisionBusy, setDecisionBusy] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [cancelBusy, setCancelBusy] = useState(false);
  const checks = portfolioReadiness(workspace, item);
  const status = item?.status ?? 'draft';
  const editable = owner && ['draft', 'rejected', 'withdrawn'].includes(status);
  const currentMember = workspace.members.find((member) => member.user_id === profile.id);
  const imageAssets = workspace.assets.filter((asset) => ['image/jpeg', 'image/png', 'image/webp'].includes(asset.mime_type));
  const rosterNames = new Map(workspace.roster.map((member) => [member.user_id, member.full_name]));

  async function saveDraft(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true);
    const ok = await onRun(async () => {
      const id = await saveCreativePortfolioDraft({ itemId: portfolioId || null, projectId: workspace.project.id, title, description, publicTitle, publicDescription, creditLine, coverAssetId: coverAssetId || null, rightsConfirmed });
      setPortfolioId(id); return id;
    }, 'Draft portfolio disimpan secara privat.');
    if (!ok) setBusy(false); else setBusy(false);
  }
  async function requestReview() {
    if (!portfolioId) return;
    setDecisionBusy(true); await onRun(() => requestCreativePortfolioReview(portfolioId), 'Permintaan review portofolio terkirim ke Guru.'); setDecisionBusy(false);
  }
  async function cancelReview() {
    if (!portfolioId) return;
    setCancelBusy(true); await onRun(() => cancelCreativePortfolioReview(portfolioId), 'Permintaan review dibatalkan; draft dapat diedit kembali.'); setCancelBusy(false);
  }
  async function teacherDecision(decision: 'approved' | 'rejected') {
    if (!item) return;
    setDecisionBusy(true); await onRun(() => reviewCreativePortfolio({ itemId: item.id, decision, feedback: reviewFeedback }), decision === 'approved' ? 'Portfolio disetujui Guru. Karya tetap privat sampai diterbitkan.' : 'Portfolio dikembalikan kepada siswa dengan feedback.'); setDecisionBusy(false);
  }
  async function togglePublication(publish: boolean) {
    if (!item) return;
    setPublishing(true); await onRun(() => publishCreativePortfolio(item.id, publish), publish ? 'Showcase publikasi oleh Guru.' : 'Karya ditarik dari showcase publik.'); setPublishing(false);
  }
  async function toggleConsent(consented: boolean) {
    await onRun(() => setProjectPublicConsent(workspace.project.id, consented), consented ? 'Persetujuan publikasi dicatat. Persetujuan ini dapat dicabut kapan saja.' : 'Persetujuan dicabut; publikasi yang ada otomatis ditarik.');
  }
  const ownerName = rosterNames.get(workspace.project.owner_id) ?? 'Pemilik proyek';

  return <div className="space-y-4">
    <Card className="overflow-hidden"><div className="flex items-center justify-between gap-3 border-b border-line px-4 py-4"><div><p className="text-sm font-bold text-white">Portfolio digital</p><p className="mt-1 text-[9px] leading-5 text-muted">Metadata publik terpisah dari catatan internal. File cover tetap privat dan dibagikan melalui URL bertanda tangan setelah diterbitkan.</p></div><ShieldCheck size={15} className="text-accent" /></div>
      {currentMember && profile.role === 'siswa' ? <div className="border-b border-line bg-[#0e1013] p-4"><div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center"><div><p className="text-[10px] font-bold text-white">Consent anggota: {currentMember.public_consent ? 'diberikan' : 'belum diberikan'}</p><p className="mt-1 text-[9px] leading-5 text-muted">Publikasi butuh persetujuan eksplisit dari setiap anggota proyek. Consent bukan otomatis aktif dan dapat dicabut kapan saja.</p></div><Button variant={currentMember.public_consent ? 'secondary' : 'primary'} onClick={() => void toggleConsent(!currentMember.public_consent)} icon={<Heart size={12} />}>{currentMember.public_consent ? 'Cabut consent' : 'Setujui showcase'}</Button></div></div> : null}
      <div className="space-y-2 p-4"><div className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-[10px] font-bold text-white">Persyaratan sebelum minta review</p><p className="mt-1 text-[9px] text-muted">Seluruh cek harus lulus; server memvalidasi ulang saat request, review, dan publish.</p></div><StatusChip status={status} /></div><div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{checks.map((check) => <div key={check.label} className={`flex items-start gap-2 rounded-lg border px-2.5 py-2 ${check.done ? 'border-mint/15 bg-mint/[.035]' : 'border-line bg-[#0d0f12]'}`}><span className={check.done ? 'text-mint' : 'text-[#737a84]'}>{check.done ? <CheckCircle2 size={12} /> : <Clock size={12} />}</span><span><span className="block text-[8px] font-bold text-white">{check.label}</span><span className="mt-0.5 block text-[8px] leading-4 text-muted">{check.detail}</span></span></div>)}</div></div>
      {item?.review_feedback ? <div className="border-t border-line bg-amber-400/[.025] px-4 py-3"><p className="text-[8px] font-bold uppercase tracking-wider text-amber-200">Feedback Guru / catatan status</p><p className="mt-1 text-[9px] leading-5 text-[#d0d3d9]">{item.review_feedback}</p></div> : null}
      {owner && editable ? <form className="space-y-3 border-t border-line p-4" onSubmit={(event) => void saveDraft(event)}><div className="flex items-start gap-2 rounded-lg border border-line bg-[#0d0f12] p-2.5 text-[9px] leading-5 text-muted"><LockKeyhole size={12} className="mt-0.5 shrink-0" />Draft hanya terlihat pemilik proyek dan Guru kelas. Judul/deskripsi publik akan muncul hanya setelah review Guru dan publikasi.</div><div className="grid gap-3 sm:grid-cols-2"><div><label className="label">Judul portfolio internal</label><input className="field text-[10px]" value={title} onChange={(event) => setTitle(event.target.value)} required minLength={3} maxLength={160} /></div><div><label className="label">Judul showcase publik</label><input className="field text-[10px]" value={publicTitle} onChange={(event) => setPublicTitle(event.target.value)} required minLength={3} maxLength={160} /></div><div className="sm:col-span-2"><label className="label">Deskripsi internal</label><textarea className="field min-h-16 resize-y text-[10px]" value={description} onChange={(event) => setDescription(event.target.value)} maxLength={3000} /></div><div className="sm:col-span-2"><label className="label">Deskripsi publik</label><textarea className="field min-h-20 resize-y text-[10px]" value={publicDescription} onChange={(event) => setPublicDescription(event.target.value)} required minLength={10} maxLength={3000} /></div><div><label className="label">Cover karya · wajib foto/JPG/PNG/WebP</label><select className="field text-[10px]" value={coverAssetId} onChange={(event) => setCoverAssetId(event.target.value)}><option value="">Pilih gambar bukti…</option>{imageAssets.map((asset) => <option key={asset.id} value={asset.id}>{asset.file_name}{asset.caption ? ` · ${asset.caption}` : ''}</option>)}</select></div><div><label className="label">Kredit kru (opsional)</label><input className="field text-[10px]" value={creditLine} onChange={(event) => setCreditLine(event.target.value)} maxLength={500} placeholder="Contoh: Sutradara · Kamera · Editor" /><p className="mt-1 text-[8px] text-muted">Jangan menulis data pribadi tanpa izin.</p></div><label className="flex cursor-pointer items-start gap-2 rounded-xl border border-line bg-[#0d0f12] p-3 text-[9px] leading-5 text-[#bfc4cc] sm:col-span-2"><input className="mt-0.5 accent-orange-500" type="checkbox" checked={rightsConfirmed} onChange={(event) => setRightsConfirmed(event.target.checked)} /><span>Saya memeriksa hak cipta, izin subjek/lokasi/talent, privasi, kredit, dan materi pihak ketiga. Konten publik layak dibagikan sesuai kebijakan sekolah.</span></label></div><div className="flex flex-wrap gap-2"><Button type="submit" variant="primary" disabled={busy} icon={busy ? <RefreshCw size={12} className="animate-spin" /> : <Save size={12} />}>{busy ? 'Menyimpan…' : 'Simpan draft privat'}</Button>{portfolioId ? <Button type="button" variant="secondary" disabled={decisionBusy || !checks.every((check) => check.done)} onClick={() => void requestReview()} icon={<Send size={12} />}>Minta review Guru</Button> : null}</div></form> : null}
      {owner && status === 'pending' ? <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line p-4"><p className="text-[9px] text-muted">Permintaan sedang diperiksa Guru. Batalkan bila perlu memperbaiki draft.</p><Button variant="secondary" disabled={cancelBusy} onClick={() => void cancelReview()} icon={<RefreshCw size={12} />}>{cancelBusy ? 'Memproses…' : 'Batalkan review'}</Button></div> : null}
      {canManage && item?.status === 'pending' ? <div className="space-y-3 border-t border-line bg-blue-400/[.02] p-4"><div><p className="text-[10px] font-bold text-white">Keputusan review Guru · {ownerName}</p><p className="mt-1 text-[9px] text-muted">Approval belum memublikasikan karya. Persetujuan dan kelengkapan diperiksa ulang saat publikasi.</p></div><label className="label">Feedback wajib (3–3000 karakter)</label><textarea className="field min-h-20 resize-y text-[10px]" value={reviewFeedback} onChange={(event) => setReviewFeedback(event.target.value)} required minLength={3} maxLength={3000} placeholder="Berikan alasan dan langkah perbaikan atau catatan persetujuan…" /><div className="flex flex-wrap gap-2"><Button variant="primary" disabled={decisionBusy || reviewFeedback.trim().length < 3} onClick={() => void teacherDecision('approved')} icon={<Check size={12} />}>Setujui portfolio</Button><Button variant="secondary" disabled={decisionBusy || reviewFeedback.trim().length < 3} onClick={() => void teacherDecision('rejected')} icon={<AlertTriangle size={12} />}>Kembalikan untuk revisi</Button></div></div> : null}
      {canManage && item?.status === 'approved' ? <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-mint/[.025] p-4"><div><p className="text-[10px] font-bold text-white">Disetujui Guru · belum publik</p><p className="mt-1 text-[9px] text-muted">Publikasikan hanya jika hak penggunaan, privasi, consent setiap anggota, dan readiness tetap valid.</p></div><Button variant="primary" disabled={publishing || !checks.every((check) => check.done)} onClick={() => void togglePublication(true)} icon={<Eye size={12} />}>Publikasikan showcase</Button></div> : null}
      {canManage && item?.status === 'published' ? <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line p-4"><div><p className="text-[10px] font-bold text-mint">Sedang tampil di showcase publik</p><p className="mt-1 text-[9px] text-muted">Guru dapat menarik publikasi. Anggota juga dapat mencabut consent; sistem akan otomatis menarik karya.</p></div><Button variant="secondary" disabled={publishing} onClick={() => void togglePublication(false)} icon={<Eye size={12} />}>Tarik dari showcase</Button></div> : null}
      {!owner && !canManage ? <div className="border-t border-line p-4"><p className="text-[9px] leading-5 text-muted">Pemilik proyek adalah <strong className="text-white">{ownerName}</strong>; hanya pemilik yang menyusun draft portfolio. Semua anggota tetap mengatur consent masing-masing.</p></div> : null}
    </Card>
    {item?.status === 'published' ? <Card className="flex items-start gap-3 border border-mint/15 p-4"><span className="mt-0.5 text-mint"><CheckCircle2 size={15} /></span><div><p className="text-[10px] font-bold text-white">Karya telah lolos persetujuan Guru dan dipublikasikan</p><p className="mt-1 text-[9px] leading-5 text-muted">Etalase publik hanya menerima metadata tersanitasi dan cover bertanda tangan berumur pendek. Data siswa privat tidak dikirim ke halaman publik.</p></div></Card> : null}
  </div>;
}

function portfolioReadiness(workspace: ProjectWorkspace, item: ProjectWorkspace['portfolio']) {
  const members = workspace.members;
  const teamAssessment = workspace.assessments.some((row) => row.scope === 'team' && row.student_id === null);
  const individualAssessments = new Set(workspace.assessments.filter((row) => row.scope === 'individual').map((row) => row.student_id));
  const teamReflection = workspace.reflections.some((row) => row.scope === 'team' && row.student_id === null);
  const individualReflections = new Set(workspace.reflections.filter((row) => row.scope === 'individual').map((row) => row.student_id));
  const cover = item?.cover_asset_id ? workspace.assets.find((asset) => asset.id === item.cover_asset_id && ['image/jpeg', 'image/png', 'image/webp'].includes(asset.mime_type)) : null;
  const allConsent = members.length > 0 && members.every((member) => member.public_consent && member.consent_at);
  const readyStages = workspace.project.status === 'completed' && workspace.stages.length > 0 && workspace.stages.every((stage) => stage.status === 'approved');
  const readyIndividuals = members.length > 0 && members.every((member) => individualAssessments.has(member.user_id));
  const readyReflections = members.length > 0 && teamReflection && members.every((member) => individualReflections.has(member.user_id));
  const presented = workspace.presentation?.status === 'presented' && Boolean(workspace.presentation.presented_at);
  return [
    { label: 'Tahap & bukti proses', detail: `${workspace.stages.filter((stage) => stage.status === 'approved').length}/${workspace.stages.length} tahap disetujui`, done: readyStages },
    { label: 'Asesmen kelompok / karya', detail: teamAssessment ? 'Tersimpan oleh Guru' : 'Menunggu Guru', done: teamAssessment },
    { label: 'Asesmen individu', detail: `${members.filter((member) => individualAssessments.has(member.user_id)).length}/${members.length} anggota`, done: readyIndividuals },
    { label: 'Refleksi tim & tiap anggota', detail: `${members.filter((member) => individualReflections.has(member.user_id)).length}/${members.length} refleksi individu`, done: readyReflections },
    { label: 'Presentasi siswa', detail: presented ? 'Telah dipresentasikan' : 'Jadwalkan dan tandai selesai', done: Boolean(presented) },
    { label: 'Consent publik semua anggota', detail: `${members.filter((member) => member.public_consent).length}/${members.length} setuju`, done: Boolean(allConsent) },
    { label: 'Cover & pemeriksaan hak', detail: `${cover ? 'Cover terpilih' : 'Pilih gambar'} · ${item?.rights_confirmed ? 'hak dikonfirmasi' : 'hak belum dicentang'}`, done: Boolean(cover && item?.rights_confirmed) },
  ];
}

function StatusChip({ status }: { status: string }) {
  const names: Record<string, string> = { draft: 'Draft privat', pending: 'Menunggu Guru', approved: 'Disetujui · belum publik', rejected: 'Perlu revisi', published: 'Dipublikasikan', withdrawn: 'Ditarik' };
  const style = status === 'published' ? 'border-mint/20 bg-mint/[.06] text-mint' : status === 'pending' ? 'border-blue-400/20 bg-blue-400/[.06] text-blue-200' : status === 'approved' ? 'border-amber-400/20 bg-amber-400/[.06] text-amber-100' : 'border-line bg-white/[.035] text-[#b9bec7]';
  return <span className={`rounded-full border px-2.5 py-1 text-[8px] font-bold ${style}`}>{names[status] ?? status}</span>;
}

function Field({ label, value, onChange, type = 'text', ...props }: { label: string; value: string; onChange: (value: string) => void; type?: string; required?: boolean; minLength?: number; maxLength?: number; min?: string; max?: string; step?: string }) {
  return <label className="block"><span className="label">{label}</span><input className="field py-2 text-[10px]" type={type} value={value} onChange={(event) => onChange(event.target.value)} {...props} /></label>;
}

function localDateTime(daysFromNow: number) {
  const date = new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000);
  return localDateTimeAt(date.toISOString());
}
function localDateTimeAt(value: string) {
  const date = new Date(value);
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}
