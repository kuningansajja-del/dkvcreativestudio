import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowRight, CalendarDays, Camera, CheckCircle2, ClipboardList, Film, Plus, RefreshCw, ShieldCheck, Users } from 'lucide-react';
import { Button, Card, EmptyState, FieldError, PageHeading, Skeleton } from '../components/Ui';
import { ProjectWorkspaceView } from '../components/projects/ProjectWorkspaceView';
import { useToast } from '../components/ToastProvider';
import { errorMessage, formatDate } from '../lib/format';
import { listClasses } from '../lib/classes';
import {
  createCreativeProject, listClassProjectPortfolios, listCreativeProjectSummaries, listProjectRoster,
  loadProjectWorkspace, type CreativeProjectSummary, type ProjectRosterMember, type ProjectWorkspace, type PortfolioItem,
} from '../lib/projects';
import { PROJECT_TEMPLATES, type CreativeProjectType } from '../lib/projectCatalog';
import type { DkvClass, Profile } from '../types/database';

interface ProjectsPageProps {
  profile: Profile;
  onNavigate?: (view: 'showcase') => void;
}

export function ProjectsPage({ profile, onNavigate }: ProjectsPageProps) {
  const { notify } = useToast();
  const canManage = profile.role === 'admin' || profile.role === 'guru';
  const [classes, setClasses] = useState<DkvClass[]>([]);
  const [classId, setClassId] = useState('');
  const [classLoading, setClassLoading] = useState(true);
  const [classError, setClassError] = useState('');
  const [summaries, setSummaries] = useState<CreativeProjectSummary[]>([]);
  const [roster, setRoster] = useState<ProjectRosterMember[]>([]);
  const [portfolioQueue, setPortfolioQueue] = useState<PortfolioItem[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [workspace, setWorkspace] = useState<ProjectWorkspace | null>(null);
  const [boardLoading, setBoardLoading] = useState(false);
  const [workspaceLoading, setWorkspaceLoading] = useState(false);
  const [boardError, setBoardError] = useState('');
  const [workspaceError, setWorkspaceError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);
  const [creating, setCreating] = useState(false);
  const [savingProject, setSavingProject] = useState(false);
  const boardRequest = useRef(0);
  const workspaceRequest = useRef(0);

  useEffect(() => {
    let alive = true;
    setClassLoading(true); setClassError('');
    void listClasses().then((rows) => {
      if (!alive) return;
      setClasses(rows);
      setClassId((current) => rows.some((row) => row.id === current) ? current : rows[0]?.id ?? '');
    }).catch((cause) => { if (alive) setClassError(errorMessage(cause)); }).finally(() => alive && setClassLoading(false));
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!classId) { setSummaries([]); setRoster([]); setPortfolioQueue([]); setSelectedProjectId(''); setWorkspace(null); return; }
    const request = ++boardRequest.current;
    setBoardLoading(true); setBoardError('');
    void Promise.all([
      listCreativeProjectSummaries(classId),
      listProjectRoster(classId),
      canManage ? listClassProjectPortfolios(classId) : Promise.resolve([] as PortfolioItem[]),
    ]).then(([nextSummaries, nextRoster, nextQueue]) => {
      if (request !== boardRequest.current) return;
      setSummaries(nextSummaries); setRoster(nextRoster); setPortfolioQueue(nextQueue);
      setSelectedProjectId((current) => nextSummaries.some((item) => item.project.id === current) ? current : '');
    }).catch((cause) => { if (request === boardRequest.current) setBoardError(errorMessage(cause)); }).finally(() => {
      if (request === boardRequest.current) setBoardLoading(false);
    });
    return () => { boardRequest.current += 1; };
  }, [classId, canManage, refreshKey]);

  useEffect(() => {
    if (!selectedProjectId) { setWorkspace(null); setWorkspaceError(''); return; }
    const target = summaries.find((item) => item.project.id === selectedProjectId)?.project;
    if (!target) return;
    const request = ++workspaceRequest.current;
    setWorkspaceLoading(true); setWorkspaceError('');
    void loadProjectWorkspace(target).then((nextWorkspace) => {
      if (request === workspaceRequest.current) setWorkspace(nextWorkspace);
    }).catch((cause) => { if (request === workspaceRequest.current) setWorkspaceError(errorMessage(cause)); }).finally(() => {
      if (request === workspaceRequest.current) setWorkspaceLoading(false);
    });
    return () => { workspaceRequest.current += 1; };
  }, [selectedProjectId, summaries, refreshKey]);

  const currentClass = classes.find((item) => item.id === classId) ?? null;
  const selectedSummary = summaries.find((item) => item.project.id === selectedProjectId) ?? null;
  const pendingStageReviews = summaries.reduce((sum, item) => sum + item.submittedStages, 0);
  const pendingPortfolioReviews = portfolioQueue.filter((item) => item.status === 'pending').length;

  const refresh = useCallback(() => setRefreshKey((value) => value + 1), []);

  async function runWorkspaceAction(action: () => Promise<unknown>, success: string): Promise<boolean> {
    try {
      await action();
      notify(success);
      refresh();
      return true;
    } catch (cause) {
      notify(errorMessage(cause), 'error');
      return false;
    }
  }

  async function createProject(input: {
    projectType: CreativeProjectType;
    title: string;
    brief: string;
    dueAt: string;
    crew: Array<{ user_id: string; crew_role: string; responsibility: string }>;
  }) {
    setSavingProject(true);
    try {
      const id = await createCreativeProject({ classId, ...input });
      notify('Proyek kreatif berhasil dibuat dengan tahapan dan tenggat awal.');
      setCreating(false);
      setSelectedProjectId(id);
      refresh();
    } catch (cause) { notify(errorMessage(cause), 'error'); }
    finally { setSavingProject(false); }
  }

  if (classLoading) return <div className="animate-enter space-y-4"><PageHeading eyebrow="PHASE 5 · CREATIVE PROJECTS" title="Creative Projects & Portfolio" description="Memuat kelas dan ruang proyek." /><Skeleton className="h-20" /><Skeleton className="h-72" /></div>;
  if (classError) return <div className="animate-enter"><PageHeading eyebrow="PHASE 5 · CREATIVE PROJECTS" title="Creative Projects & Portfolio" description="Proyek memakai kelas, akun, dan kebijakan Supabase yang sama dengan LMS." /><FieldError>{classError}</FieldError><Button className="mt-4" variant="secondary" onClick={() => window.location.reload()} icon={<RefreshCw size={14} />}>Muat ulang</Button></div>;
  if (!classes.length) return <div className="animate-enter"><PageHeading eyebrow="PHASE 5 · CREATIVE PROJECTS" title="Creative Projects & Portfolio" description="Enam alur produksi kreatif dengan bukti proses, review Guru, asesmen, refleksi, dan showcase publik terkurasi." /><Card><EmptyState icon={<Camera size={21} />} title={profile.role === 'siswa' ? 'Belum terdaftar di kelas' : 'Belum ada kelas'} description={profile.role === 'siswa' ? 'Minta Guru menambahkan akun ini ke kelas sebelum memulai proyek.' : 'Buat kelas dan enrollment siswa terlebih dahulu agar proyek dapat dimulai.'} /></Card></div>;

  return <div className="animate-enter space-y-5">
    <PageHeading eyebrow="PHASE 5 · CREATIVE PROJECTS" title="Creative Projects & Portfolio" description={canManage ? 'Kelola review tahapan dan publikasi karya. Setiap proyek memuat tenggat, tanggung jawab, bukti proses, asesmen individu dan tim, refleksi, presentasi, serta portofolio.' : 'Bangun proyek kreatif dari brief sampai presentasi. Tahapan, tenggat, tanggung jawab kru, bukti proses, asesmen, refleksi, dan persetujuan publikasi tercatat dalam satu workspace.'} action={<div className="flex flex-wrap gap-2"><Button variant="secondary" onClick={() => onNavigate?.('showcase')} icon={<ArrowRight size={14} />}>Showcase publik</Button>{!canManage ? <Button variant="primary" onClick={() => setCreating((value) => !value)} icon={<Plus size={14} />}>{creating ? 'Tutup form' : 'Mulai proyek'}</Button> : null}</div>} />

    <Card className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
      <div className="flex min-w-0 items-center gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-accent/15 bg-accent/[.07] text-accent"><Film size={18} /></span><div className="min-w-0"><p className="text-xs font-bold text-white">{currentClass?.school_name || 'Ruang proyek kelas'}</p><p className="mt-1 truncate text-[10px] text-muted">{currentClass?.name} · {canManage ? 'Review sesuai penugasan kelas' : 'Hanya proyek yang melibatkan akun ini'}</p></div></div>
      <div className="flex items-end gap-2 sm:min-w-[280px]"><div className="min-w-0 flex-1"><label className="label" htmlFor="project-class-select">Kelas aktif</label><select id="project-class-select" className="field py-2.5 text-xs" value={classId} onChange={(event) => { setSelectedProjectId(''); setWorkspace(null); setClassId(event.target.value); }}>{classes.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></div><Button variant="secondary" className="shrink-0 px-3" onClick={refresh} disabled={boardLoading} aria-label="Muat ulang proyek" title="Muat ulang proyek" icon={<RefreshCw size={14} className={boardLoading ? 'animate-spin' : ''} />} /></div>
    </Card>

    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Ringkasan proyek kreatif">
      <ProjectMetric icon={<Film size={15} />} label="Proyek kelas" value={boardLoading ? '…' : String(summaries.length)} detail="Enam tipe proyek tersedia" />
      <ProjectMetric icon={<CheckCircle2 size={15} />} label="Tahap disetujui" value={boardLoading ? '…' : `${summaries.reduce((sum, item) => sum + item.approvedStages, 0)}`} detail={`Dari ${summaries.reduce((sum, item) => sum + item.stageCount, 0)} tahap proyek`} />
      <ProjectMetric icon={<ClipboardList size={15} />} label={canManage ? 'Review tahap' : 'Tahap perlu perhatian'} value={boardLoading ? '…' : String(pendingStageReviews)} detail={canManage ? 'Menunggu keputusan Guru' : 'Dikirim / revisi diminta'} />
      <ProjectMetric icon={<ShieldCheck size={15} />} label="Showcase review" value={boardLoading ? '…' : String(pendingPortfolioReviews)} detail="Menunggu persetujuan Guru" />
    </section>

    {boardError ? <FieldError>{boardError}</FieldError> : null}
    {boardLoading ? <div className="flex items-center gap-2 text-[10px] text-muted"><RefreshCw size={12} className="animate-spin" />Memuat proyek, kru, tahapan, dan antrean review…</div> : null}

    {canManage ? <TeacherReviewQueue items={portfolioQueue} summaries={summaries} onSelect={setSelectedProjectId} /> : null}

    <div className="grid items-start gap-5 xl:grid-cols-[330px_minmax(0,1fr)]">
      <aside className="space-y-4">
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-4 py-4"><div><p className="text-sm font-bold text-white">Proyek kelas</p><p className="mt-1 text-[10px] text-muted">{summaries.length} proyek dapat diakses</p></div><Users size={16} className="text-accent" /></div>
          {summaries.length ? <div className="max-h-[620px] divide-y divide-line overflow-y-auto">{summaries.map((item) => <ProjectListItem key={item.project.id} summary={item} active={selectedProjectId === item.project.id} onClick={() => setSelectedProjectId(item.project.id)} />)}</div> : <EmptyState icon={<Film size={20} />} title="Belum ada proyek" description={canManage ? 'Siswa dapat membuat proyek dari salah satu dari enam template.' : 'Mulai proyek pertama untuk membuat tahapan dan workspace produksi.'} action={!canManage ? <Button variant="primary" onClick={() => setCreating(true)} icon={<Plus size={14} />}>Buat proyek</Button> : undefined} />}
        </Card>
        {!canManage && creating ? <ProjectCreateForm roster={roster} profile={profile} busy={savingProject} onCancel={() => setCreating(false)} onCreate={(input) => void createProject(input)} /> : null}
        {!canManage ? <Card className="p-4"><p className="text-[11px] font-bold text-white">Alur publikasi aman</p><p className="mt-2 text-[10px] leading-5 text-muted">Karya tetap privat sampai seluruh persyaratan selesai, semua anggota memberi consent, dan Guru menyetujui lalu menerbitkannya. File proyek menggunakan bucket privat.</p></Card> : null}
      </aside>

      <section className="min-w-0">
        {workspaceError ? <Card className="mb-4 p-4"><FieldError>{workspaceError}</FieldError><Button className="mt-3" variant="secondary" onClick={refresh} icon={<RefreshCw size={13} />}>Muat ulang workspace</Button></Card> : null}
        {workspaceLoading ? (
          <div className="space-y-4"><Skeleton className="h-32" /><Skeleton className="h-72" /></div>
        ) : workspace && selectedSummary ? (
          <ProjectWorkspaceView key={workspace.project.id} workspace={workspace} summary={selectedSummary} profile={profile} canManage={canManage} roster={roster} onRun={runWorkspaceAction} />
        ) : (
          <Card>
            <EmptyState
              icon={<CalendarDays size={21} />}
              title={summaries.length ? 'Pilih proyek untuk membuka workspace' : 'Semua alur produksi dalam satu tempat'}
              description={summaries.length ? 'Lihat brief, tahapan dan tenggat, bukti proses, storyboard, shot list, jadwal kru, review Guru, asesmen, presentasi, dan portfolio.' : 'Workspace Phase 5 menyediakan enam template proyek, peran dan tanggung jawab, jadwal bertenggat, proses review, dan jalur showcase.'}
              action={summaries.length ? undefined : (
                <div className="flex flex-wrap justify-center gap-2">
                  <Button variant="secondary" onClick={() => onNavigate?.('showcase')} icon={<ArrowRight size={14} />}>Lihat showcase publik</Button>
                  {!canManage ? <Button variant="primary" onClick={() => setCreating(true)} icon={<Plus size={14} />}>Mulai proyek</Button> : null}
                </div>
              )}
            />
          </Card>
        )}
      </section>
    </div>
  </div>;
}

function ProjectMetric({ icon, label, value, detail }: { icon: React.ReactNode; label: string; value: string; detail: string }) {
  return <Card className="p-4"><div className="flex items-center justify-between"><span className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-[#0d0f12] text-accent">{icon}</span><span className="h-1.5 w-1.5 rounded-full bg-[#626872]" /></div><p className="mt-3 text-[9px] font-semibold text-muted">{label}</p><p className="mt-1 text-lg font-bold text-white">{value}</p><p className="mt-1 text-[8px] text-[#747a84]">{detail}</p></Card>;
}

function ProjectListItem({ summary, active, onClick }: { summary: CreativeProjectSummary; active: boolean; onClick: () => void }) {
  const template = PROJECT_TEMPLATES.find((item) => item.code === summary.project.project_type);
  const percent = summary.stageCount ? Math.round(summary.approvedStages / summary.stageCount * 100) : 0;
  return <button className={`w-full p-4 text-left transition ${active ? 'bg-accent/[.07]' : 'hover:bg-white/[.025]'}`} onClick={onClick} aria-current={active ? 'true' : undefined}>
    <div className="flex items-start justify-between gap-3"><div className="min-w-0"><span className="text-[8px] font-extrabold uppercase tracking-[.13em] text-accent">{template?.shortTitle ?? summary.project.project_type}</span><h3 className="mt-1 truncate text-xs font-bold text-white">{summary.project.title}</h3></div><StatusPill status={summary.project.status} /></div>
    <div className="mt-3 flex items-center justify-between text-[9px] text-muted"><span>{summary.memberCount} kru · tenggat {formatDate(summary.project.due_at)}</span><span>{summary.approvedStages}/{summary.stageCount} tahap</span></div>
    <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/[.06]"><div className="h-full rounded-full bg-accent" style={{ width: `${percent}%` }} /></div>
  </button>;
}

export function StatusPill({ status }: { status: CreativeProjectSummary['project']['status'] }) {
  const names: Record<CreativeProjectSummary['project']['status'], string> = { in_progress: 'Berjalan', in_review: 'Review', needs_revision: 'Revisi', completed: 'Selesai', archived: 'Arsip' };
  const color = status === 'completed' ? 'border-mint/20 bg-mint/[.06] text-[#a8e0ce]' : status === 'in_review' ? 'border-blue-400/20 bg-blue-400/[.06] text-blue-200' : status === 'needs_revision' ? 'border-amber-400/20 bg-amber-400/[.06] text-amber-100' : 'border-line bg-white/[.035] text-[#b9bec7]';
  return <span className={`shrink-0 rounded-full border px-2 py-1 text-[8px] font-bold ${color}`}>{names[status]}</span>;
}

function TeacherReviewQueue({ items, summaries, onSelect }: { items: PortfolioItem[]; summaries: CreativeProjectSummary[]; onSelect: (projectId: string) => void }) {
  const submittedStages = summaries.flatMap((summary) => summary.submittedStages ? [summary] : []);
  const reviewable = items.filter((item) => item.status === 'pending' || item.status === 'approved');
  if (!reviewable.length && !submittedStages.length) return null;
  return <Card className="overflow-hidden">
    <div className="flex items-center gap-3 border-b border-line px-4 py-4"><span className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-300/15 bg-amber-300/[.06] text-amber-200"><ShieldCheck size={16} /></span><div><p className="text-sm font-bold text-white">Antrean review Guru</p><p className="mt-1 text-[10px] text-muted">Tahapan proses dan permintaan showcase yang perlu ditangani.</p></div></div>
    <div className="grid gap-2 p-3 md:grid-cols-2">
      {submittedStages.map((summary) => <button key={`stage-${summary.project.id}`} onClick={() => onSelect(summary.project.id)} className="flex items-center justify-between gap-3 rounded-xl border border-line bg-[#111316] p-3 text-left hover:border-blue-400/30"><span className="min-w-0"><span className="block truncate text-[10px] font-bold text-white">{summary.project.title}</span><span className="mt-1 block text-[9px] text-muted">{summary.submittedStages} tahap menunggu review</span></span><span className="shrink-0 rounded-full bg-blue-400/[.08] px-2 py-1 text-[8px] font-bold text-blue-200">Tahap</span></button>)}
      {reviewable.map((item) => {
        const summary = summaries.find((entry) => entry.project.id === item.project_id);
        if (!summary) return null;
        return <button key={`portfolio-${item.id}`} onClick={() => onSelect(item.project_id!)} className="flex items-center justify-between gap-3 rounded-xl border border-line bg-[#111316] p-3 text-left hover:border-accent/30"><span className="min-w-0"><span className="block truncate text-[10px] font-bold text-white">{item.public_title || item.title}</span><span className="mt-1 block truncate text-[9px] text-muted">{summary.project.title} · {item.status === 'pending' ? 'menunggu keputusan' : 'disetujui · siap diterbitkan'}</span></span><span className={`shrink-0 rounded-full px-2 py-1 text-[8px] font-bold ${item.status === 'pending' ? 'bg-amber-400/[.08] text-amber-100' : 'bg-mint/[.08] text-[#a8e0ce]'}`}>{item.status === 'pending' ? 'Portofolio' : 'Terbitkan'}</span></button>;
      })}
    </div>
  </Card>;
}

interface ProjectCreateInput {
  projectType: CreativeProjectType;
  title: string;
  brief: string;
  dueAt: string;
  crew: Array<{ user_id: string; crew_role: string; responsibility: string }>;
}

function ProjectCreateForm({ roster, profile, busy, onCancel, onCreate }: { roster: ProjectRosterMember[]; profile: Profile; busy: boolean; onCancel: () => void; onCreate: (input: ProjectCreateInput) => void }) {
  const [type, setType] = useState<CreativeProjectType>('photography');
  const [title, setTitle] = useState('');
  const [brief, setBrief] = useState('');
  const [dueLocal, setDueLocal] = useState(() => localDateTime(21));
  const [selectedUsers, setSelectedUsers] = useState<string[]>([profile.id]);
  const [crewFields, setCrewFields] = useState<Record<string, { role: string; responsibility: string }>>(() => ({ [profile.id]: { role: 'Fotografer', responsibility: 'Riset, produksi, seleksi, dan presentasi karya.' } }));
  const [formError, setFormError] = useState('');
  const template = PROJECT_TEMPLATES.find((item) => item.code === type) ?? PROJECT_TEMPLATES[0]!;
  const students = roster.filter((member) => member.role === 'siswa');
  const selectedCrew = selectedUsers.map((id, index) => {
    const member = students.find((candidate) => candidate.user_id === id);
    const defaults = { role: index === 0 ? template.roles[0] ?? 'Anggota' : template.roles[index % template.roles.length] ?? 'Anggota', responsibility: index === 0 ? template.focus : 'Bertanggung jawab pada tugas dan bukti proses yang disepakati.' };
    return { id, name: member?.full_name ?? (id === profile.id ? profile.full_name : 'Siswa'), value: crewFields[id] ?? defaults };
  });

  function selectType(next: CreativeProjectType) {
    setType(next);
    const selected = next === 'short-film' || next === 'live-streaming' ? [profile.id] : [profile.id];
    setSelectedUsers(selected);
    const nextTemplate = PROJECT_TEMPLATES.find((item) => item.code === next)!;
    setCrewFields((current) => ({ ...current, [profile.id]: { role: nextTemplate.roles[0] ?? 'Anggota', responsibility: nextTemplate.focus } }));
  }

  function toggleCrew(userId: string, checked: boolean) {
    setSelectedUsers((current) => checked ? [...current, userId] : current.filter((id) => id !== userId));
    if (checked) {
      const index = selectedUsers.length;
      setCrewFields((current) => current[userId] ? current : ({ ...current, [userId]: { role: template.roles[index % template.roles.length] ?? 'Kru', responsibility: 'Bertanggung jawab pada tugas dan bukti proses yang disepakati.' } }));
    }
  }

  function updateCrewField(userId: string, key: 'role' | 'responsibility', value: string) {
    const fallback = { role: 'Anggota kru', responsibility: 'Menjalankan tanggung jawab produksi yang disepakati.' };
    setCrewFields((current) => ({ ...current, [userId]: { ...(current[userId] ?? fallback), [key]: value } }));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setFormError('');
    const dueAt = dueLocal ? new Date(dueLocal) : null;
    if (!dueAt || Number.isNaN(dueAt.getTime())) { setFormError('Tenggat proyek wajib dipilih.'); return; }
    if (dueAt.getTime() < Date.now() + 24 * 60 * 60 * 1000) { setFormError('Tenggat minimal dua hari dari sekarang.'); return; }
    if (template.collaboration === 'group' && (selectedUsers.length < 2 || selectedUsers.length > 8)) { setFormError('Pilih 2–8 siswa untuk proyek kelompok.'); return; }
    const crew = selectedCrew.map(({ id, value }) => ({ user_id: id, crew_role: value.role.trim(), responsibility: value.responsibility.trim() }));
    if (crew.some((member) => member.crew_role.length < 2 || member.responsibility.length < 2)) { setFormError('Isi peran kru dan tanggung jawab minimal dua karakter untuk semua anggota.'); return; }
    onCreate({ projectType: type, title, brief, dueAt: dueAt.toISOString(), crew });
  }

  return <Card className="overflow-hidden border border-accent/15">
    <div className="border-b border-line px-4 py-4"><div className="flex items-center justify-between gap-3"><div><p className="text-sm font-bold text-white">Mulai proyek kreatif</p><p className="mt-1 text-[10px] leading-5 text-muted">Template membuat lima tahap dan menghitung tenggat per tahap.</p></div><button className="rounded-lg p-2 text-muted hover:bg-white/[.05] hover:text-white" onClick={onCancel} aria-label="Tutup form proyek">×</button></div></div>
    <form className="space-y-4 p-4" onSubmit={submit}>
      <div><label className="label" htmlFor="project-type">Tipe proyek</label><select id="project-type" className="field text-xs" value={type} onChange={(event) => selectType(event.target.value as CreativeProjectType)}>{PROJECT_TEMPLATES.map((item) => <option key={item.code} value={item.code}>{item.title}</option>)}</select><p className="mt-2 text-[10px] leading-5 text-muted">{template.description} {template.collaboration === 'group' ? 'Proyek kelompok.' : 'Proyek individual.'}</p></div>
      <div><label className="label" htmlFor="project-title">Judul</label><input id="project-title" className="field" value={title} onChange={(event) => setTitle(event.target.value)} required minLength={3} maxLength={120} placeholder="Contoh: Cerita visual pasar pagi" /></div>
      <div><label className="label" htmlFor="project-brief">Brief & tujuan karya</label><textarea id="project-brief" className="field min-h-[96px] resize-y" value={brief} onChange={(event) => setBrief(event.target.value)} required minLength={10} maxLength={3000} placeholder="Jelaskan tujuan, audiens, gagasan, ruang lingkup, dan batasan produksi…" /></div>
      <div><label className="label" htmlFor="project-due">Tenggat akhir</label><input id="project-due" className="field" type="datetime-local" value={dueLocal} min={localDateTime(2)} max={localDateTime(180)} onChange={(event) => setDueLocal(event.target.value)} required /></div>
      {template.collaboration === 'group' ? <div><p className="label">Pilih kru · 2–8 siswa</p><div className="max-h-44 space-y-1 overflow-y-auto rounded-xl border border-line bg-[#0d0f12] p-2">{students.filter((item) => item.user_id !== profile.id).map((member) => <label key={member.user_id} className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-2 text-[10px] text-[#ccd0d6] hover:bg-white/[.04]"><input type="checkbox" checked={selectedUsers.includes(member.user_id)} disabled={!selectedUsers.includes(member.user_id) && selectedUsers.length >= 8} onChange={(event) => toggleCrew(member.user_id, event.target.checked)} className="accent-orange-500" />{member.full_name}</label>)}{students.length <= 1 ? <p className="px-2 py-3 text-[10px] text-muted">Belum ada siswa lain yang dapat dipilih. Proyek kelompok perlu enrollment anggota kru terlebih dahulu.</p> : null}</div></div> : null}
      <div className="space-y-2"><p className="label">Peran & tanggung jawab</p>{selectedCrew.map((member) => <div key={member.id} className="rounded-xl border border-line bg-[#0d0f12] p-3"><p className="mb-2 text-[10px] font-bold text-white">{member.name}{member.id === profile.id ? ' · Pemilik proyek' : ''}</p><input aria-label={`Peran ${member.name}`} className="field py-2 text-[10px]" value={member.value.role} onChange={(event) => updateCrewField(member.id, 'role', event.target.value)} maxLength={60} placeholder="Peran kru" /><textarea aria-label={`Tanggung jawab ${member.name}`} className="field mt-2 min-h-[60px] resize-y py-2 text-[10px]" value={member.value.responsibility} onChange={(event) => updateCrewField(member.id, 'responsibility', event.target.value)} maxLength={500} placeholder="Tanggung jawab dan hasil yang diharapkan" /></div>)}</div>
      {formError ? <FieldError>{formError}</FieldError> : null}
      <div className="flex flex-wrap gap-2"><Button variant="primary" type="submit" disabled={busy} icon={busy ? <RefreshCw size={13} className="animate-spin" /> : <Plus size={13} />}>{busy ? 'Membuat…' : 'Buat workspace'}</Button><Button type="button" variant="secondary" onClick={onCancel}>Batal</Button></div>
    </form>
  </Card>;
}

function localDateTime(daysFromNow: number) {
  const date = new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000);
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}
