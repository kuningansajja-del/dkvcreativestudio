import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { AlertTriangle, ArrowDownToLine, BadgeCheck, BriefcaseBusiness, Building2, Check, CheckCircle2, CircleDollarSign, ClipboardList, Clock3, FileCheck2, FileText, Factory, FolderOpen, Plus, RefreshCw, Send, ShieldCheck, Users, Wallet, X } from 'lucide-react';
import { Button, Card, EmptyState, FieldError, PageHeading, Skeleton } from '../components/Ui';
import { useToast } from '../components/ToastProvider';
import { errorMessage, formatDate } from '../lib/format';
import { listClasses } from '../lib/classes';
import {
  acceptFactoryDocument, addFactoryCost, addFactoryWorklog, authorizeFactoryProduction, createFactoryJob,
  createSignedFactoryAssetUrl, issueFactoryInvoice, listFactoryClients, listFactoryJobs, listFactoryRoster, loadFactoryWorkspace,
  markFactoryInvoicePaid, reviewFactoryDocument, reviewFactoryMilestone, saveFactoryClient,
  saveFactoryDocument, saveFactoryEvaluation, submitFactoryDocument, submitFactoryMilestone, uploadFactoryAsset,
  type FactoryAsset, type FactoryClient, type FactoryDocument, type FactoryDocumentKind, type FactoryJob,
  type FactoryMilestone, type FactoryPayload, type FactoryRosterMember, type FactoryWorkspace,
} from '../lib/teachingFactory';
import type { DkvClass, Profile } from '../types/database';

const SERVICE_TYPES = [
  ['branding', 'Branding & identitas visual'], ['graphic-design', 'Desain grafis / kampanye'], ['photography', 'Fotografi'],
  ['product-photography', 'Fotografi produk'], ['videography', 'Videografi'], ['short-film', 'Film pendek'],
  ['live-streaming', 'Live streaming'], ['social-content', 'Konten media sosial'], ['other', 'Layanan kreatif lainnya'],
] as const;
const DOCUMENT_ORDER: FactoryDocumentKind[] = ['proposal', 'budget', 'quotation', 'contract', 'invoice', 'portfolio'];
const DOCUMENT_LABEL: Record<FactoryDocumentKind, string> = {
  proposal: 'Creative proposal', budget: 'Production budget', quotation: 'Quotation / penawaran',
  contract: 'Kontrak layanan simulasi', invoice: 'Invoice simulasi', portfolio: 'Portofolio proyek',
};
const DOC_STATUSES: Record<string, string> = {
  draft: 'Draft', pending: 'Menunggu supervisor', approved: 'Disetujui supervisor', rejected: 'Perlu revisi',
  accepted: 'Disetujui klien (simulasi)', signed: 'Ditandatangani (simulasi)', issued: 'Diterbitkan (simulasi)', paid: 'Lunas (simulasi)',
};
const JOB_STATUSES: Record<string, string> = {
  briefed: 'Brief diterima', ready_for_production: 'Siap produksi', in_production: 'Dalam produksi', revision: 'Revisi',
  ready_for_delivery: 'Siap delivery', delivered: 'Terkirim', evaluated: 'Dievaluasi', closed: 'Ditutup', cancelled: 'Dibatalkan',
};
type MainSection = 'pipeline' | 'clients' | 'reports';
type WorkspaceTab = 'brief' | 'documents' | 'production' | 'report';
type RunAction = (action: () => Promise<unknown>, success: string) => Promise<boolean>;
type ClientDraft = { id?: string; name: string; organization: string; clientType: FactoryClient['client_type']; contactName: string; contactEmail: string; contactPhone: string; notes: string; isActive: boolean };

function localDateAfter(days: number) {
  const date = new Date(); date.setDate(date.getDate() + days);
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}
function localDayAfter(days: number) { return localDateAfter(days).slice(0, 10); }
function idr(value: number) { return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number.isFinite(value) ? value : 0); }
function serviceLabel(code: string) { return SERVICE_TYPES.find(([key]) => key === code)?.[1] ?? code; }
function payloadRecord(value: unknown): FactoryPayload { return value && typeof value === 'object' && !Array.isArray(value) ? value as FactoryPayload : {}; }
function textField(payload: FactoryPayload, key: string) { return typeof payload[key] === 'string' ? payload[key] as string : ''; }
function lineArray(payload: FactoryPayload): Array<Record<string, unknown>> { return Array.isArray(payload.lines) ? payload.lines.filter((line) => line && typeof line === 'object') as Array<Record<string, unknown>> : []; }
function numberField(value: unknown) { const n = Number(value); return Number.isFinite(n) ? n : 0; }
function estimateLineTotal(lines: Array<Record<string, unknown>>, amountKey: 'unit_cost' | 'unit_price') { return lines.reduce((sum, line) => sum + numberField(line.quantity) * numberField(line[amountKey]), 0); }
function labelForStatus(status: string) { return JOB_STATUSES[status] ?? status.replaceAll('_', ' '); }

export function TeachingFactoryPage({ profile }: { profile: Profile }) {
  const { notify } = useToast();
  const canManage = profile.role === 'admin' || profile.role === 'guru';
  const [classes, setClasses] = useState<DkvClass[]>([]);
  const [classId, setClassId] = useState('');
  const [classLoading, setClassLoading] = useState(true);
  const [classError, setClassError] = useState('');
  const [clients, setClients] = useState<FactoryClient[]>([]);
  const [jobs, setJobs] = useState<FactoryJob[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState('');
  const [selectedJobId, setSelectedJobId] = useState('');
  const [workspace, setWorkspace] = useState<FactoryWorkspace | null>(null);
  const [workspaceLoading, setWorkspaceLoading] = useState(false);
  const [section, setSection] = useState<MainSection>('pipeline');
  const [workspaceTab, setWorkspaceTab] = useState<WorkspaceTab>('brief');
  const [clientEditor, setClientEditor] = useState<ClientDraft | null>(null);
  const [jobEditor, setJobEditor] = useState(false);
  const [savingClient, setSavingClient] = useState(false);
  const [savingJob, setSavingJob] = useState(false);
  const loadId = useRef(0);
  const workspaceLoadId = useRef(0);

  useEffect(() => {
    let active = true;
    setClassLoading(true); setClassError('');
    void listClasses().then((rows) => {
      if (!active) return;
      setClasses(rows);
      setClassId((current) => rows.some((row) => row.id === current) ? current : rows[0]?.id ?? '');
    }).catch((cause) => { if (active) setClassError(errorMessage(cause)); }).finally(() => { if (active) setClassLoading(false); });
    return () => { active = false; };
  }, []);

  const loadClassData = useCallback(async (targetClassId: string) => {
    if (!targetClassId) { setClients([]); setJobs([]); setWorkspace(null); setDataLoading(false); return; }
    const request = ++loadId.current;
    setDataLoading(true); setDataError('');
    try {
      const [clientRows, jobRows] = await Promise.all([listFactoryClients(targetClassId), listFactoryJobs(targetClassId)]);
      if (request !== loadId.current) return;
      setClients(clientRows); setJobs(jobRows);
      setSelectedJobId((current) => jobRows.some((job) => job.id === current) ? current : jobRows[0]?.id ?? '');
    } catch (cause) {
      if (request === loadId.current) { setDataError(errorMessage(cause)); setClients([]); setJobs([]); }
    } finally { if (request === loadId.current) setDataLoading(false); }
  }, []);

  useEffect(() => { void loadClassData(classId); }, [classId, loadClassData]);

  const selectedJob = jobs.find((job) => job.id === selectedJobId) ?? null;
  useEffect(() => {
    if (!selectedJob) { setWorkspace(null); setWorkspaceLoading(false); return; }
    let active = true;
    const request = ++workspaceLoadId.current;
    setWorkspaceLoading(true);
    void loadFactoryWorkspace(selectedJob).then((value) => { if (active && request === workspaceLoadId.current) setWorkspace(value); })
      .catch((cause) => { if (active && request === workspaceLoadId.current) { setWorkspace(null); setDataError(errorMessage(cause)); } })
      .finally(() => { if (active && request === workspaceLoadId.current) setWorkspaceLoading(false); });
    return () => { active = false; };
  }, [selectedJob]);

  const runAction: RunAction = async (action, success) => {
    try {
      await action();
      notify(success);
      await loadClassData(classId);
      return true;
    } catch (cause) { notify(errorMessage(cause), 'error'); return false; }
  };

  async function saveClient(draft: ClientDraft) {
    setSavingClient(true);
    try {
      const ok = await runAction(() => saveFactoryClient({
        id: draft.id, classId, name: draft.name, organization: draft.organization, clientType: draft.clientType,
        contactName: draft.contactName, contactEmail: draft.contactEmail, contactPhone: draft.contactPhone, notes: draft.notes, isActive: draft.isActive,
      }), draft.id ? 'Profil client diperbarui.' : 'Client baru ditambahkan.');
      if (ok) setClientEditor(null);
    } finally { setSavingClient(false); }
  }

  async function createJob(input: Parameters<typeof createFactoryJob>[0]) {
    setSavingJob(true);
    try {
      const id = await createFactoryJob(input);
      notify('Job order dibuat; proposal dan tim kini dapat mulai bekerja.');
      setJobEditor(false); setSection('pipeline'); setWorkspaceTab('brief'); setSelectedJobId(id);
      const [clientRows, jobRows] = await Promise.all([listFactoryClients(classId), listFactoryJobs(classId)]);
      setClients(clientRows); setJobs(jobRows);
      const created = jobRows.find((job) => job.id === id);
      if (created) setWorkspace(await loadFactoryWorkspace(created));
    } catch (cause) { notify(errorMessage(cause), 'error'); }
    finally { setSavingJob(false); }
  }

  const reload = () => { if (classId) void loadClassData(classId); };
  const activeClients = clients.filter((client) => client.is_active);
  const clientById = useMemo(() => new Map(clients.map((client) => [client.id, client])), [clients]);
  const counts = useMemo(() => ({
    active: jobs.filter((job) => !['closed', 'cancelled'].includes(job.status)).length,
    delivered: jobs.filter((job) => ['delivered', 'evaluated', 'closed'].includes(job.status)).length,
    awaiting: workspace ? workspace.documents.filter((doc) => doc.status === 'pending').length + workspace.milestones.filter((stage) => stage.status === 'submitted').length : 0,
    quoted: jobs.length,
  }), [jobs, workspace]);

  return <div className="animate-enter">
    <PageHeading eyebrow="PHASE 6 · TEACHING FACTORY" title="Creative Media Production" description="Simulasi studio layanan profesional: kelola client, kembangkan proposal dan biaya, produksi dalam tim, review bersama supervisor, lalu serahkan dan evaluasi hasil." action={<div className="flex items-center gap-2"><label className="sr-only" htmlFor="factory-class-select">Pilih kelas</label><select id="factory-class-select" className="field min-w-40 py-2.5 text-xs" value={classId} onChange={(event) => setClassId(event.target.value)} disabled={classLoading || !classes.length}>{classes.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select><Button variant="secondary" onClick={reload} disabled={dataLoading} icon={<RefreshCw size={14} className={dataLoading ? 'animate-spin' : ''} />}>Muat ulang</Button></div>} />

    <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <Metric icon={<BriefcaseBusiness size={16} />} label="Job aktif" value={dataLoading ? '…' : String(counts.active)} detail="Brief sampai evaluasi" />
      <Metric icon={<FileCheck2 size={16} />} label="Perlu persetujuan" value={dataLoading ? '…' : String(counts.awaiting)} detail="Dokumen / milestone terpilih" />
      <Metric icon={<FolderOpen size={16} />} label="Client terkelola" value={String(clients.length)} detail="Terbatas per kelas & tim" />
      <Metric icon={<BadgeCheck size={16} />} label="Terkirim / dievaluasi" value={String(counts.delivered)} detail="Hasil akhir terverifikasi" />
    </div>

    <Card className="mb-5 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-4 sm:px-5">
        <div className="flex flex-wrap gap-1" role="tablist" aria-label="Teaching Factory views">
          <SectionButton active={section === 'pipeline'} onClick={() => setSection('pipeline')} icon={<BriefcaseBusiness size={14} />}>Job orders</SectionButton>
          <SectionButton active={section === 'clients'} onClick={() => setSection('clients')} icon={<Building2 size={14} />}>Client registry</SectionButton>
          <SectionButton active={section === 'reports'} onClick={() => setSection('reports')} icon={<ClipboardList size={14} />}>Laporan proyek</SectionButton>
        </div>
        <div className="flex gap-2">
          {canManage && section === 'clients' ? <Button variant="primary" onClick={() => setClientEditor(emptyClientDraft())} icon={<Plus size={14} />}>Tambah client</Button> : null}
          {canManage && section === 'pipeline' ? <Button variant="primary" onClick={() => setJobEditor(true)} disabled={!activeClients.length || !classId} icon={<Plus size={14} />}>Buat job order</Button> : null}
        </div>
      </div>
      {classLoading ? <div className="space-y-3 p-5"><Skeleton className="h-10" /><Skeleton className="h-48" /></div>
        : classError ? <div className="p-5"><FieldError>{classError}</FieldError></div>
          : !classId ? <EmptyState icon={<Factory size={22} />} title="Belum ada kelas yang dapat diakses" description="Buat/ikuti kelas terlebih dahulu. Data Teaching Factory dibatasi berdasarkan kelas dan tim produksi." />
            : dataError ? <div className="p-5"><FieldError>{dataError}</FieldError><Button className="mt-3" variant="secondary" onClick={reload}>Coba lagi</Button></div>
              : section === 'clients' ? <ClientRegistry clients={clients} canManage={canManage} onEdit={(client) => setClientEditor(clientDraftFrom(client))} />
                : section === 'reports' ? <FactoryReports jobs={jobs} clients={clientById} selectedJobId={selectedJobId} onSelect={(jobId) => { setSelectedJobId(jobId); setSection('pipeline'); setWorkspaceTab('report'); }} />
                  : <PipelineView
                    jobs={jobs} clients={clientById} canManage={canManage} loading={dataLoading} selectedJobId={selectedJobId}
                    onSelect={(jobId) => { setSelectedJobId(jobId); setWorkspaceTab('brief'); }} onCreate={() => setJobEditor(true)}
                    workspace={workspace} workspaceLoading={workspaceLoading} workspaceTab={workspaceTab} onTab={setWorkspaceTab}
                    profile={profile} onRun={runAction} onRefresh={reload}
                  />}
    </Card>

    <div className="grid gap-3 md:grid-cols-3">
      <SafetyNote icon={<ShieldCheck size={15} />} title="Supervisor approval" text="Guru mengunci proposal, budget, quotation, kontrak simulasi, milestone, hasil akhir, dan evaluasi sebelum job bergerak ke tahap berikutnya." />
      <SafetyNote icon={<CircleDollarSign size={15} />} title="Keuangan pembelajaran" text="Nilai dalam Rupiah untuk latihan biaya/quotation/invoice. Jangan gunakan sebagai tagihan atau nasihat pajak nyata." />
      <SafetyNote icon={<AlertTriangle size={15} />} title="Client & privasi" text="Gunakan client sintetis. Simpan kontak client nyata hanya dengan izin; unggahan produksi tetap berada di Storage privat." />
    </div>

    {clientEditor ? <ClientEditor draft={clientEditor} busy={savingClient} onClose={() => setClientEditor(null)} onSubmit={(draft) => void saveClient(draft)} /> : null}
    {jobEditor && classId ? <JobEditor classId={classId} clients={activeClients} busy={savingJob} onClose={() => setJobEditor(false)} onSubmit={(input) => void createJob(input)} /> : null}
  </div>;
}

function emptyClientDraft(): ClientDraft { return { name: '', organization: '', clientType: 'simulation', contactName: '', contactEmail: '', contactPhone: '', notes: '', isActive: true }; }
function clientDraftFrom(client: FactoryClient): ClientDraft { return { id: client.id, name: client.client_name, organization: client.organization, clientType: client.client_type, contactName: client.contact_name, contactEmail: client.contact_email, contactPhone: client.contact_phone, notes: client.notes, isActive: client.is_active }; }

function Metric({ icon, label, value, detail }: { icon: ReactNode; label: string; value: string; detail: string }) {
  return <Card className="p-4"><div className="flex items-center justify-between"><span className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-[#0d0f12] text-accent">{icon}</span><span className="h-1.5 w-1.5 rounded-full bg-[#626872]" /></div><p className="mt-3 text-[9px] font-semibold text-muted">{label}</p><p className="mt-1 text-lg font-bold text-white">{value}</p><p className="mt-1 text-[8px] text-[#747a84]">{detail}</p></Card>;
}

function SectionButton({ active, onClick, icon, children }: { active: boolean; onClick: () => void; icon: ReactNode; children: ReactNode }) {
  return <button role="tab" aria-selected={active} className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-[10px] font-bold transition ${active ? 'bg-accent/[.10] text-white' : 'text-muted hover:bg-white/[.04] hover:text-white'}`} onClick={onClick}>{icon}{children}</button>;
}

function ClientRegistry({ clients, canManage, onEdit }: { clients: FactoryClient[]; canManage: boolean; onEdit: (client: FactoryClient) => void }) {
  return clients.length ? <div className="grid gap-3 p-4 md:grid-cols-2 xl:grid-cols-3">{clients.map((client) => <Card key={client.id} className="p-4"><div className="flex items-start justify-between gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-[#0d0f12] text-accent"><Building2 size={16} /></span><span className={`rounded-full px-2 py-1 text-[8px] font-bold ${client.is_active ? 'bg-mint/[.07] text-[#a8e0ce]' : 'bg-white/[.04] text-muted'}`}>{client.is_active ? 'Aktif' : 'Arsip'}</span></div><h3 className="mt-4 text-sm font-bold text-white">{client.client_name}</h3><p className="mt-1 text-[10px] text-muted">{client.organization || 'Client independen'} · {client.client_type}</p>{client.contact_name || client.contact_email || client.contact_phone ? <div className="mt-3 space-y-1 border-t border-line pt-3 text-[9px] text-[#aeb3bc]"><p>{client.contact_name || 'Narahubung'}</p>{client.contact_email ? <p>{client.contact_email}</p> : null}{client.contact_phone ? <p>{client.contact_phone}</p> : null}</div> : <p className="mt-3 border-t border-line pt-3 text-[9px] text-muted">Belum ada kontak client.</p>}{client.notes ? <p className="mt-3 line-clamp-3 text-[9px] leading-5 text-muted">{client.notes}</p> : null}{canManage ? <Button variant="secondary" className="mt-4 w-full" onClick={() => onEdit(client)}>Edit profil client</Button> : null}</Card>)}</div> : <EmptyState icon={<Building2 size={21} />} title="Client belum tercatat" description={canManage ? 'Tambahkan client simulasi terlebih dahulu, lalu buat job order dari brief client. Untuk latihan, gunakan identitas fiktif.' : 'Daftar client akan tampil setelah Anda ditugaskan ke job order oleh Guru.'} />;
}

function PipelineView({ jobs, clients, canManage, loading, selectedJobId, onSelect, onCreate, workspace, workspaceLoading, workspaceTab, onTab, profile, onRun, onRefresh }: {
  jobs: FactoryJob[]; clients: Map<string, FactoryClient>; canManage: boolean; loading: boolean; selectedJobId: string; onSelect: (id: string) => void;
  onCreate: () => void; workspace: FactoryWorkspace | null; workspaceLoading: boolean; workspaceTab: WorkspaceTab; onTab: (tab: WorkspaceTab) => void;
  profile: Profile; onRun: RunAction; onRefresh: () => void;
}) {
  const [search, setSearch] = useState('');
  const filtered = jobs.filter((job) => `${job.job_code} ${job.title} ${clients.get(job.client_id)?.client_name ?? ''}`.toLowerCase().includes(search.toLowerCase()));
  return <div className="grid min-h-[480px] xl:grid-cols-[300px_minmax(0,1fr)]">
    <aside className="border-b border-line xl:border-b-0 xl:border-r"><div className="flex items-center justify-between px-4 py-4"><div><p className="text-xs font-bold text-white">Production pipeline</p><p className="mt-1 text-[9px] text-muted">{jobs.length} job order · team-scoped</p></div><button className="rounded-lg p-2 text-muted hover:bg-white/[.05] hover:text-white" onClick={onRefresh} aria-label="Muat ulang job"><RefreshCw size={13} /></button></div><div className="px-3 pb-3"><input className="field py-2 text-[10px]" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari job / client…" aria-label="Cari job" /></div>{loading ? <div className="space-y-2 p-3"><Skeleton className="h-16" /><Skeleton className="h-16" /></div> : filtered.length ? <div className="max-h-[600px] divide-y divide-line overflow-y-auto">{filtered.map((job) => <button key={job.id} onClick={() => onSelect(job.id)} className={`w-full p-4 text-left transition ${selectedJobId === job.id ? 'bg-accent/[.07]' : 'hover:bg-white/[.025]'}`} aria-current={selectedJobId === job.id ? 'true' : undefined}><div className="flex items-start justify-between gap-3"><span className="min-w-0"><span className="font-mono text-[8px] font-bold text-accent">{job.job_code}</span><span className="mt-1 block truncate text-[11px] font-bold text-white">{job.title}</span></span><JobPill status={job.status} /></div><div className="mt-2 flex items-center justify-between gap-2 text-[9px] text-muted"><span className="truncate">{clients.get(job.client_id)?.client_name ?? 'Client terbatas'}</span><span className="shrink-0">Due {formatDate(job.due_at)}</span></div><p className="mt-1 text-[8px] text-[#777e88]">{serviceLabel(job.service_type)}</p></button>)}</div> : <div className="p-3"><EmptyState icon={<BriefcaseBusiness size={18} />} title={jobs.length ? 'Tidak ada hasil' : 'Belum ada job'} description={jobs.length ? 'Ubah pencarian untuk melihat job lain.' : canManage ? 'Buat client dan job order pertama untuk memulai simulasi studio.' : 'Guru akan menugaskan job kepada tim produksi.'} action={canManage && !jobs.length ? <Button variant="primary" onClick={onCreate} icon={<Plus size={13} />}>Buat job order</Button> : undefined} /></div>}</aside>
    <section className="min-w-0 p-4 sm:p-5">{workspaceLoading ? <div className="space-y-3"><Skeleton className="h-20" /><Skeleton className="h-12" /><Skeleton className="h-64" /></div> : workspace ? <JobWorkspace workspace={workspace} tab={workspaceTab} onTab={onTab} profile={profile} canManage={canManage} onRun={onRun} /> : <EmptyState icon={<BriefcaseBusiness size={21} />} title="Pilih job order" description="Client brief, dokumen, workflow produksi, approval, laporan biaya, kontribusi, evaluasi, dan portofolio berada di workspace job." />}</section>
  </div>;
}

function JobPill({ status }: { status: string }) {
  const tone = status === 'evaluated' || status === 'closed' ? 'bg-mint/[.08] text-[#a8e0ce]' : status === 'revision' ? 'bg-amber-400/[.08] text-amber-100' : status === 'ready_for_delivery' || status === 'delivered' ? 'bg-blue-400/[.08] text-blue-100' : 'bg-white/[.05] text-[#c5c9d0]';
  return <span className={`shrink-0 rounded-full px-2 py-1 text-[8px] font-bold ${tone}`}>{labelForStatus(status)}</span>;
}

function JobWorkspace({ workspace, tab, onTab, profile, canManage, onRun }: { workspace: FactoryWorkspace; tab: WorkspaceTab; onTab: (tab: WorkspaceTab) => void; profile: Profile; canManage: boolean; onRun: RunAction }) {
  const job = workspace.job;
  const client = workspace.client;
  const tabs: Array<[WorkspaceTab, string, ReactNode]> = [['brief', 'Brief & kru', <Users size={13} />], ['documents', 'Proposal & dokumen', <FileText size={13} />], ['production', 'Production workflow', <Factory size={13} />], ['report', 'Laporan & portofolio', <ClipboardList size={13} />]];
  const docs = new Map(workspace.documents.map((doc) => [doc.kind, doc]));
  const canAuthorize = canManage && job.status === 'ready_for_production';
  return <div>
    <div className="mb-4 flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><p className="font-mono text-[9px] font-bold tracking-wider text-accent">{job.job_code} · {serviceLabel(job.service_type)}</p><h2 className="mt-1 truncate text-lg font-bold text-white">{job.title}</h2><p className="mt-1 text-[10px] text-muted">{client?.client_name ?? 'Client'}{client?.organization ? ` · ${client.organization}` : ''} · Due {formatDate(job.due_at)}</p></div><JobPill status={job.status} /></div>
    <div className="mb-4 flex flex-wrap gap-1 border-b border-line pb-2">{tabs.map(([id, label, icon]) => <button key={id} onClick={() => onTab(id)} className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-[9px] font-bold ${tab === id ? 'bg-accent/[.10] text-white' : 'text-muted hover:bg-white/[.04] hover:text-white'}`}>{icon}{label}</button>)}</div>
    {tab === 'brief' ? <BriefWorkspace workspace={workspace} canManage={canManage} onRun={onRun} onOpenDocuments={() => onTab('documents')} /> : null}
    {tab === 'documents' ? <div className="space-y-3">{DOCUMENT_ORDER.filter((kind) => kind !== 'invoice').map((kind) => {
      const doc = docs.get(kind);
      if (!doc) return null;
      return <FactoryDocumentCard key={`${doc.id}-${doc.version}`} workspace={workspace} doc={doc} profile={profile} canManage={canManage} onRun={onRun} />;
    })}<InvoiceCard workspace={workspace} invoice={docs.get('invoice') ?? null} canManage={canManage} onRun={onRun} /></div> : null}
    {tab === 'production' ? <ProductionWorkspace workspace={workspace} profile={profile} canManage={canManage} onRun={onRun} /> : null}
    {tab === 'report' ? <ReportWorkspace workspace={workspace} profile={profile} canManage={canManage} onRun={onRun} onOpenDocuments={() => onTab('documents')} /> : null}
    {canAuthorize ? <Card className="mt-4 flex flex-wrap items-center justify-between gap-3 border-mint/20 bg-mint/[.035] p-4"><div><p className="text-xs font-bold text-white">Supervisor production gate</p><p className="mt-1 text-[9px] text-muted">Otorisasi hanya terbuka setelah proposal, budget, quotation diterima, dan kontrak simulasi disetujui.</p></div><Button variant="primary" onClick={() => void onRun(() => authorizeFactoryProduction(job.id), 'Supervisor mengotorisasi produksi.') } icon={<ShieldCheck size={14} />}>Otorisasi produksi</Button></Card> : null}
  </div>;
}

function BriefWorkspace({ workspace, canManage, onRun, onOpenDocuments }: { workspace: FactoryWorkspace; canManage: boolean; onRun: RunAction; onOpenDocuments: () => void }) {
  const { job, client, team, roster, documents, milestones } = workspace;
  const names = new Map(roster.map((row) => [row.user_id, row.full_name]));
  const docsByKind = new Map(documents.map((doc) => [doc.kind, doc]));
  const contractSigned = docsByKind.get('contract')?.status === 'signed';
  const proposalReady = docsByKind.get('proposal')?.status === 'approved';
  const budgetReady = docsByKind.get('budget')?.status === 'approved';
  const quoteAccepted = docsByKind.get('quotation')?.status === 'accepted';
  const currentStage = milestones.find((item) => item.status === 'in_progress' || item.status === 'changes_requested') ?? milestones.find((item) => item.status === 'submitted');
  return <div className="space-y-4">
    <div className="grid gap-3 lg:grid-cols-[1.4fr_.8fr]">
      <Card className="overflow-hidden"><div className="flex items-center gap-3 border-b border-line px-4 py-4"><span className="flex h-9 w-9 items-center justify-center rounded-xl border border-accent/15 bg-accent/[.07] text-accent"><FileText size={16} /></span><div><p className="text-xs font-bold text-white">Client brief · sumber pekerjaan</p><p className="mt-1 text-[9px] text-muted">{client?.client_name ?? 'Client'} · {client?.client_type ?? 'simulation'}</p></div></div><div className="space-y-3 p-4"><p className="whitespace-pre-wrap text-[10px] leading-5 text-[#d0d3d9]">{job.client_brief}</p><div className="grid gap-3 border-t border-line pt-3 sm:grid-cols-2"><Info label="Target audiens" value={job.target_audience || 'Belum ditetapkan'} /><Info label="Tujuan komunikasi" value={job.objective || 'Belum ditetapkan'} /><Info label="Kendala / batasan" value={job.constraints || 'Tidak ada catatan'} /><Info label="Deadline client" value={formatDate(job.due_at)} /><Info label="Narahubung" value={client?.contact_name || 'Belum dicatat'} /><Info label="Kontak client" value={[client?.contact_email,client?.contact_phone].filter(Boolean).join(' · ') || 'Tidak tersedia'} /></div><div><p className="label">Deliverables yang diminta</p><ul className="mt-2 space-y-1">{(Array.isArray(job.deliverables) ? job.deliverables : []).map((item, index) => <li key={index} className="flex items-start gap-2 text-[9px] leading-5 text-[#c8cbd2]"><Check size={11} className="mt-1 text-mint" />{String(item)}</li>)}</ul></div></div></Card>
      <div className="space-y-3"><Card className="p-4"><div className="flex items-center justify-between"><div><p className="text-xs font-bold text-white">Approval gate</p><p className="mt-1 text-[9px] text-muted">Izin produksi supervisor</p></div><ShieldCheck size={16} className="text-accent" /></div><div className="mt-4 space-y-2"><Gate label="Creative proposal" ready={proposalReady} status={docsByKind.get('proposal')?.status} /><Gate label="Production budget" ready={budgetReady} status={docsByKind.get('budget')?.status} /><Gate label="Quotation diterima client" ready={quoteAccepted} status={docsByKind.get('quotation')?.status} /><Gate label="Kontrak pembelajaran ditandatangani" ready={contractSigned} status={docsByKind.get('contract')?.status} /></div>{canManage && job.status === 'ready_for_production' ? <Button variant="primary" className="mt-4 w-full" onClick={() => void onRun(() => authorizeFactoryProduction(job.id), 'Produksi diotorisasi supervisor.')} icon={<Factory size={13} />}>Mulai produksi</Button> : null}<p className="mt-3 text-[8px] leading-4 text-muted">{canManage ? 'Guru/Admin kelas bertindak sebagai supervisor.' : 'Proposal, budget, quotation, dan kontrak harus disetujui sebelum produksi.'}</p></Card><Card className="p-4"><p className="text-xs font-bold text-white">Tahap berjalan</p>{currentStage ? <div className="mt-3"><p className="text-[10px] font-semibold text-accent">{currentStage.title}</p><p className="mt-1 text-[9px] text-muted">Due {formatDate(currentStage.due_at)} · {currentStage.status === 'submitted' ? 'menunggu review' : 'dikerjakan'}</p></div> : <p className="mt-3 text-[9px] text-muted">Otorisasi produksi akan membuka tahapan pertama.</p>}<Button variant="secondary" className="mt-4 w-full" onClick={onOpenDocuments}>Buka proposal & dokumen</Button></Card></div>
    </div>
    <Card className="overflow-hidden"><div className="flex items-center justify-between border-b border-line px-4 py-4"><div><p className="text-xs font-bold text-white">Production team</p><p className="mt-1 text-[9px] text-muted">Role profesional, akuntabilitas, dan ruang lingkup per orang.</p></div><Users size={15} className="text-accent" /></div><div className="grid gap-2 p-3 sm:grid-cols-2 xl:grid-cols-3">{team.map((member) => <div key={member.user_id} className="rounded-xl border border-line bg-[#0d0f12] p-3"><div className="flex items-center gap-2"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#25282e] text-[9px] font-bold text-white">{(names.get(member.user_id) ?? 'S').slice(0,1).toUpperCase()}</span><div className="min-w-0"><p className="truncate text-[10px] font-bold text-white">{names.get(member.user_id) ?? 'Anggota tim'}</p><p className="text-[8px] font-semibold text-accent">{member.production_role}</p></div></div><p className="mt-2 text-[9px] leading-5 text-muted">{member.responsibility}</p></div>)}</div></Card>
  </div>;
}

function Info({ label, value }: { label: string; value: string }) { return <div><p className="text-[8px] font-bold uppercase tracking-wider text-muted">{label}</p><p className="mt-1 whitespace-pre-wrap text-[9px] leading-5 text-[#c8cbd2]">{value}</p></div>; }
function Gate({ label, ready, status }: { label: string; ready: boolean; status?: string }) { return <div className="flex items-center justify-between gap-2"><span className="flex items-center gap-2 text-[9px] text-[#c3c7ce]"><span className={`flex h-4 w-4 items-center justify-center rounded-full ${ready ? 'bg-mint/[.10] text-mint' : 'bg-white/[.05] text-[#777d86]'}`}>{ready ? <Check size={10} /> : <Clock3 size={10} />}</span>{label}</span><span className="text-[8px] text-muted">{status ? DOC_STATUSES[status] ?? status : 'Belum dibuat'}</span></div>; }

function FactoryDocumentCard({ workspace, doc, profile, canManage, onRun }: { workspace: FactoryWorkspace; doc: FactoryDocument; profile: Profile; canManage: boolean; onRun: RunAction }) {
  const kind = doc.kind;
  const initial = payloadRecord(doc.payload);
  const [title, setTitle] = useState(doc.title);
  const [payload, setPayload] = useState<FactoryPayload>(() => ({ ...defaultPayload(kind), ...initial }));
  const [reviewFeedback, setReviewFeedback] = useState(doc.review_feedback ?? '');
  const [busy, setBusy] = useState(false);
  const isInvoice = kind === 'invoice';
  const editable = !isInvoice && ['draft', 'rejected'].includes(doc.status) && (profile.role === 'siswa' || canManage);
  const lines = lineArray(payload);
  const financialKey = kind === 'budget' ? 'unit_cost' : 'unit_price';
  const calculated = kind === 'budget' || kind === 'quotation' ? estimateLineTotal(lines, financialKey) : doc.total_amount;
  const dueBeforePortfolio = kind !== 'portfolio' || workspace.job.status === 'evaluated';
  const fileForPortfolio = kind === 'portfolio' ? workspace.assets.filter((asset) => asset.asset_type === 'delivery' || asset.asset_type === 'portfolio') : [];

  function update(key: string, value: unknown) { setPayload((current) => ({ ...current, [key]: value })); }
  function setLines(next: Array<Record<string, unknown>>) { setPayload((current) => ({ ...current, lines: next })); }
  async function save(submit: boolean) {
    setBusy(true);
    try {
      await onRun(async () => {
        await saveFactoryDocument({ jobId: workspace.job.id, kind, title, payload });
        if (submit) await submitFactoryDocument(workspace.job.id, kind);
      }, submit ? `${DOCUMENT_LABEL[kind]} dikirim ke supervisor.` : 'Draft dokumen tersimpan.');
    } finally { setBusy(false); }
  }
  async function decide(decision: 'approved' | 'rejected') {
    setBusy(true);
    try { await onRun(() => reviewFactoryDocument(doc.id, decision, reviewFeedback), decision === 'approved' ? 'Dokumen disetujui supervisor.' : 'Dokumen dikembalikan untuk revisi.'); }
    finally { setBusy(false); }
  }
  async function accept(action: 'accept_quote' | 'sign_contract') {
    setBusy(true);
    try { await onRun(() => acceptFactoryDocument(doc.id, action), action === 'accept_quote' ? 'Quotation diterima dalam simulasi client.' : 'Template kontrak ditandatangani untuk simulasi.'); }
    finally { setBusy(false); }
  }

  return <Card className="overflow-hidden">
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-4 py-4"><div className="flex items-start gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-[#0d0f12] text-accent">{kind === 'budget' || kind === 'quotation' || kind === 'invoice' ? <Wallet size={15} /> : kind === 'portfolio' ? <FolderOpen size={15} /> : <FileText size={15} />}</span><div><p className="text-xs font-bold text-white">{DOCUMENT_LABEL[kind]}</p><p className="mt-1 text-[9px] text-muted">v{doc.version} · diperbarui {formatDate(doc.updated_at)}</p></div></div><div className="flex items-center gap-2"><StatusTag status={doc.status} />{calculated > 0 ? <span className="rounded-full border border-line px-2 py-1 text-[8px] font-bold text-[#cfd2d7]">{idr(calculated)}</span> : null}</div></div>
    <div className="space-y-4 p-4">
      {doc.status === 'rejected' && doc.review_feedback ? <div className="rounded-xl border border-amber-400/20 bg-amber-400/[.05] p-3 text-[9px] leading-5 text-amber-100"><strong>Catatan supervisor:</strong> {doc.review_feedback}</div> : null}
      {isInvoice ? <InvoiceDetails doc={doc} /> : <>
        {editable ? <><div><label className="label">Judul dokumen</label><input className="field text-[10px]" value={title} onChange={(event) => setTitle(event.target.value)} minLength={2} maxLength={180} required /></div><DocumentFields kind={kind} payload={payload} update={update} lines={lines} setLines={setLines} lineAmountKey={financialKey} workspace={workspace} files={fileForPortfolio} /></> : <DocumentReadView kind={kind} payload={payload} doc={doc} assets={workspace.assets} />}
      </>}
      {editable ? <div className="flex flex-wrap justify-end gap-2 border-t border-line pt-3"><Button variant="secondary" disabled={busy} onClick={() => void save(false)} icon={busy ? <RefreshCw size={12} className="animate-spin" /> : <Check size={12} />}>Simpan draft</Button><Button variant="primary" disabled={busy || (kind === 'portfolio' && !dueBeforePortfolio)} onClick={() => void save(true)} icon={<Send size={12} />}>Ajukan ke supervisor</Button></div> : null}
      {canManage && doc.status === 'pending' ? <div className="space-y-2 border-t border-line pt-3"><label className="label">Catatan review supervisor · wajib</label><textarea className="field min-h-16 text-[10px]" value={reviewFeedback} onChange={(event) => setReviewFeedback(event.target.value)} required minLength={3} maxLength={3000} placeholder="Catatan kualitas, kesiapan, biaya, risiko, dan perbaikan…" /><div className="flex justify-end gap-2"><Button variant="secondary" disabled={busy || reviewFeedback.trim().length < 3} onClick={() => void decide('rejected')}>Minta revisi</Button><Button variant="primary" disabled={busy || reviewFeedback.trim().length < 3} onClick={() => void decide('approved')} icon={<BadgeCheck size={13} />}>Setujui</Button></div></div> : null}
      {canManage && kind === 'quotation' && doc.status === 'approved' ? <Button className="w-full" variant="primary" disabled={busy} onClick={() => void accept('accept_quote')} icon={<CheckCircle2 size={13} />}>Catat persetujuan client (simulasi)</Button> : null}
      {canManage && kind === 'contract' && doc.status === 'approved' ? <Button className="w-full" variant="primary" disabled={busy} onClick={() => void accept('sign_contract')} icon={<FileCheck2 size={13} />}>Tandatangani kontrak simulasi</Button> : null}
      {kind === 'contract' ? <p className="rounded-lg border border-amber-400/15 bg-amber-400/[.04] p-2.5 text-[8px] leading-4 text-amber-100">Template pendidikan, bukan nasihat hukum dan bukan kontrak yang siap digunakan untuk klien nyata. Periksa aspek hukum, hak cipta, privasi, dan kebijakan sekolah sebelum penggunaan eksternal.</p> : null}
    </div>
  </Card>;
}

function defaultPayload(kind: FactoryDocumentKind): FactoryPayload {
  if (kind === 'proposal') return { summary: '', concept: '', audience: '', deliverables: '', timeline: '', risk_notes: '' };
  if (kind === 'budget' || kind === 'quotation') return { lines: [], notes: '' };
  if (kind === 'contract') return { terms: '', template: 'service-simulation-v1' };
  if (kind === 'portfolio') return { portfolio_title: '', summary: '', credit_line: '', cover_asset_id: '' };
  return {};
}

function DocumentFields({ kind, payload, update, lines, setLines, lineAmountKey, workspace, files }: {
  kind: FactoryDocumentKind; payload: FactoryPayload; update: (key: string, value: unknown) => void; lines: Array<Record<string, unknown>>;
  setLines: (lines: Array<Record<string, unknown>>) => void; lineAmountKey: string; workspace: FactoryWorkspace; files: FactoryAsset[];
}) {
  if (kind === 'proposal') return <div className="grid gap-3 sm:grid-cols-2"><TextArea label="Ringkasan kebutuhan & solusi yang diusulkan" value={textField(payload,'summary')} onChange={(value) => update('summary',value)} max={2000} min={20} /><TextArea label="Konsep kreatif & alasan pemilihan pendekatan" value={textField(payload,'concept')} onChange={(value) => update('concept',value)} max={3000} min={20} /><TextArea label="Audiens, pesan utama, dan tone" value={textField(payload,'audience')} onChange={(value) => update('audience',value)} max={1500} /><TextArea label="Deliverables / spesifikasi teknis (satu per baris)" value={textField(payload,'deliverables')} onChange={(value) => update('deliverables',value)} max={1800} /><TextArea label="Timeline, checkpoint, dan jadwal approval" value={textField(payload,'timeline')} onChange={(value) => update('timeline',value)} max={1600} /><TextArea label="Asumsi, risiko, izin, aksesibilitas, dan mitigasi" value={textField(payload,'risk_notes')} onChange={(value) => update('risk_notes',value)} max={1600} /></div>;
  if (kind === 'budget' || kind === 'quotation') return <div className="space-y-3"><p className="text-[9px] leading-5 text-muted">{kind === 'budget' ? 'Rincian estimasi internal: tenaga kerja, alat, transportasi, lisensi, produksi, dan cadangan.' : 'Harga client untuk setiap deliverable. Angka adalah simulasi Rupiah; periksa biaya, pajak, dan kebijakan sebelum pekerjaan nyata.'}</p><LineItemsEditor kind={kind} lines={lines} amountKey={lineAmountKey} onChange={setLines} />{lines.length > 0 ? <div className="flex items-center justify-between rounded-xl border border-line bg-[#0d0f12] px-3 py-2.5"><span className="text-[9px] font-bold text-muted">{kind === 'budget' ? 'Total estimasi internal' : 'Total quotation simulasi'}</span><strong className="text-xs text-white">{idr(estimateLineTotal(lines,lineAmountKey as 'unit_cost'|'unit_price'))}</strong></div> : null}<TextArea label="Asumsi biaya / ruang lingkup / pengecualian" value={textField(payload,'notes')} onChange={(value) => update('notes',value)} max={1500} /></div>;
  if (kind === 'contract') return <div className="space-y-3"><div className="flex items-center justify-between gap-2"><p className="text-[9px] leading-5 text-muted">Lengkapi scope, jumlah revisi, lisensi/hak penggunaan, jadwal, penerimaan, kerahasiaan, dan pembatalan.</p><Button variant="secondary" type="button" className="shrink-0" onClick={() => update('terms',educationalContractTemplate(workspace))}>Muat template</Button></div><TextArea label="Isi kontrak pendidikan" value={textField(payload,'terms')} onChange={(value) => update('terms',value)} max={8000} min={30} rows={14} /><p className="text-[8px] leading-4 text-muted">Nilai pada quotation yang telah diterima: {idr(workspace.documents.find((doc) => doc.kind === 'quotation')?.total_amount ?? 0)}</p></div>;
  if (kind === 'portfolio') return <div className="space-y-3"><TextInput label="Judul portofolio" value={textField(payload,'portfolio_title')} onChange={(value) => update('portfolio_title',value)} max={160} /><TextArea label="Ringkasan proses, hasil, dan pembelajaran" value={textField(payload,'summary')} onChange={(value) => update('summary',value)} max={2500} min={20} /><TextInput label="Kredit / kontribusi kru" value={textField(payload,'credit_line')} onChange={(value) => update('credit_line',value)} max={500} /><div><label className="label">Pilih file final untuk sampul / referensi</label><select className="field text-[10px]" value={textField(payload,'cover_asset_id')} onChange={(event) => update('cover_asset_id',event.target.value)}><option value="">Pilih file delivery</option>{files.map((asset) => <option key={asset.id} value={asset.id}>{asset.file_name} · {asset.asset_type}</option>)}</select><p className="mt-1 text-[8px] text-muted">Asset tetap privat; portofolio hanya tampil pada ruang kelas setelah persetujuan Guru.</p></div></div>;
  return null;
}

function TextArea({ label, value, onChange, max, min = 0, rows = 4 }: { label: string; value: string; onChange: (value: string) => void; max: number; min?: number; rows?: number }) {
  return <div><label className="label">{label}</label><textarea className="field min-h-20 resize-y text-[10px]" rows={rows} value={value} onChange={(event) => onChange(event.target.value)} maxLength={max} minLength={min || undefined} /></div>;
}
function TextInput({ label, value, onChange, max }: { label: string; value: string; onChange: (value: string) => void; max: number }) {
  return <div><label className="label">{label}</label><input className="field text-[10px]" value={value} onChange={(event) => onChange(event.target.value)} maxLength={max} /></div>;
}

function LineItemsEditor({ kind, lines, amountKey, onChange }: { kind: 'budget' | 'quotation'; lines: Array<Record<string, unknown>>; amountKey: string; onChange: (lines: Array<Record<string, unknown>>) => void }) {
  function update(index: number, key: string, value: unknown) { onChange(lines.map((line, i) => i === index ? { ...line, [key]: value } : line)); }
  function add() { onChange([...lines, { label: '', quantity: 1, unit: 'unit', [amountKey]: 0 }]); }
  return <div className="space-y-2"><div className="flex items-center justify-between"><span className="label mb-0">Line items · {kind === 'budget' ? 'IDR biaya satuan' : 'IDR harga satuan'}</span><Button type="button" variant="secondary" className="px-2 py-1.5 text-[9px]" onClick={add} icon={<Plus size={11} />}>Tambah baris</Button></div>{lines.length ? <div className="space-y-2">{lines.map((line, index) => <div key={index} className="grid gap-2 rounded-xl border border-line bg-[#0d0f12] p-2 sm:grid-cols-[minmax(120px,1.4fr)_70px_80px_minmax(110px,1fr)_30px]"><input className="field py-2 text-[9px]" value={String(line.label ?? '')} onChange={(event) => update(index,'label',event.target.value)} placeholder="Item / deliverable" maxLength={160} aria-label="Nama item" /><input className="field py-2 text-[9px]" type="number" min="0.01" step="0.01" value={Number(line.quantity ?? 1)} onChange={(event) => update(index,'quantity',Number(event.target.value))} aria-label="Kuantitas" /><input className="field py-2 text-[9px]" value={String(line.unit ?? 'unit')} onChange={(event) => update(index,'unit',event.target.value)} maxLength={30} placeholder="unit" aria-label="Satuan" /><input className="field py-2 text-[9px]" type="number" min="0" step="1000" value={Number(line[amountKey] ?? 0)} onChange={(event) => update(index,amountKey,Number(event.target.value))} aria-label={kind === 'budget' ? 'Biaya satuan' : 'Harga satuan'} /><button type="button" className="rounded-lg text-muted hover:bg-red-500/10 hover:text-red-200" onClick={() => onChange(lines.filter((_, i) => i !== index))} aria-label="Hapus baris"><X size={14} /></button></div>)}</div> : <p className="rounded-lg border border-dashed border-line p-3 text-center text-[9px] text-muted">Tambahkan item biaya / deliverable.</p>}</div>;
}

function DocumentReadView({ kind, payload, doc, assets }: { kind: FactoryDocumentKind; payload: FactoryPayload; doc: FactoryDocument; assets: FactoryAsset[] }) {
  if (kind === 'budget' || kind === 'quotation') {
    const amountKey = kind === 'budget' ? 'unit_cost' : 'unit_price';
    const lines = lineArray(payload);
    return <div className="space-y-3"><p className="text-[9px] font-bold text-muted">{kind === 'budget' ? 'Estimasi biaya internal' : 'Quotation client (simulasi)'}</p>{lines.length ? <div className="space-y-2">{lines.map((line,index) => <div key={index} className="flex items-center justify-between gap-3 rounded-lg border border-line bg-[#0d0f12] p-2.5 text-[9px]"><span className="min-w-0"><strong className="block truncate text-white">{String(line.label ?? 'Item')}</strong><span className="text-muted">{numberField(line.quantity)} {String(line.unit ?? 'unit')} × {idr(numberField(line[amountKey]))}</span></span><span className="shrink-0 font-bold text-[#d2d5da]">{idr(numberField(line.quantity)*numberField(line[amountKey]))}</span></div>)}</div> : <p className="text-[9px] text-muted">Belum ada rincian item.</p>}{textField(payload,'notes') ? <Info label="Asumsi / catatan" value={textField(payload,'notes')} /> : null}<p className="flex justify-between border-t border-line pt-3 text-[10px] font-bold"><span>Total</span><span>{idr(doc.total_amount)}</span></p></div>;
  }
  if (kind === 'proposal') return <div className="space-y-3"><Info label="Ringkasan solusi" value={textField(payload,'summary') || 'Belum diisi'} /><Info label="Konsep kreatif" value={textField(payload,'concept') || 'Belum diisi'} /><Info label="Audiens & pesan" value={textField(payload,'audience') || 'Belum diisi'} /><Info label="Deliverables" value={textField(payload,'deliverables') || 'Belum diisi'} /><Info label="Timeline" value={textField(payload,'timeline') || 'Belum diisi'} /><Info label="Asumsi / risiko" value={textField(payload,'risk_notes') || 'Belum diisi'} /></div>;
  if (kind === 'contract') return <div className="space-y-3"><Info label="Template" value={textField(payload,'template') || 'Template pembelajaran'} /><Info label="Isi / persyaratan simulasi" value={textField(payload,'terms') || 'Belum disusun'} /><p className="text-[8px] text-muted">Bukan dokumen hukum untuk transaksi nyata.</p></div>;
  if (kind === 'portfolio') {
    const asset = assets.find((row) => row.id === textField(payload,'cover_asset_id'));
    return <div className="space-y-3"><Info label="Judul portofolio" value={textField(payload,'portfolio_title') || doc.title} /><Info label="Ringkasan" value={textField(payload,'summary') || 'Belum diisi'} /><Info label="Kredit kru" value={textField(payload,'credit_line') || 'Belum diisi'} /><Info label="File privat" value={asset?.file_name ?? 'Belum memilih file'} /></div>;
  }
  return <InvoiceDetails doc={doc} />;
}

function educationalContractTemplate(workspace: FactoryWorkspace) {
  const quote = workspace.documents.find((doc) => doc.kind === 'quotation');
  const clientName = workspace.client?.client_name ?? 'Nama client';
  const teamNames = workspace.team.map((person) => workspace.roster.find((row) => row.user_id === person.user_id)?.full_name ?? person.production_role).join(', ');
  return `TEMPLATE KONTRAK LAYANAN KREATIF — SIMULASI PEMBELAJARAN, BUKAN NASIHAT HUKUM\n\n1. Para pihak (simulasi): client ${clientName}; tim produksi ${teamNames || 'tim siswa'}; supervisor Guru kelas.\n2. Lingkup pekerjaan: ${workspace.job.title} — ${workspace.job.service_type}. Ruang lingkup final merujuk creative proposal yang telah disetujui.\n3. Deliverables: ${Array.isArray(workspace.job.deliverables) ? workspace.job.deliverables.map(String).join('; ') : 'sesuai brief'}.\n4. Jadwal dan milestone: selesai paling lambat ${formatDate(workspace.job.due_at)}; perubahan jadwal harus dicatat dan disetujui supervisor.\n5. Nilai simulasi: ${idr(quote?.total_amount ?? 0)} berdasarkan quotation yang disetujui. Tidak ada transaksi atau tagihan nyata.\n6. Revisi dan penerimaan: sepakati jumlah putaran revisi, kriteria penerimaan, dan format file secara tertulis sebelum produksi.\n7. Hak cipta, lisensi, model release, materi pihak ketiga, privasi, aksesibilitas, serta izin lokasi harus diperiksa dan disetujui pihak terkait.\n8. Kerahasiaan, penyimpanan file, penghapusan salinan, pembatalan, dan penyelesaian perbedaan mengikuti kebijakan sekolah yang berlaku.\n9. Dokumen ini untuk latihan kelas. Jangan tandatangani atau gunakan untuk client nyata tanpa tinjauan institusi dan penasihat hukum.`;
}

function StatusTag({ status }: { status: string }) {
  const palette = status === 'approved' || status === 'accepted' || status === 'signed' || status === 'paid' ? 'bg-mint/[.08] text-[#a8e0ce]' : status === 'pending' || status === 'issued' ? 'bg-amber-400/[.08] text-amber-100' : status === 'rejected' ? 'bg-red-400/[.08] text-red-100' : 'bg-white/[.05] text-[#c3c7ce]';
  return <span className={`rounded-full px-2 py-1 text-[8px] font-bold ${palette}`}>{DOC_STATUSES[status] ?? status}</span>;
}

function InvoiceDetails({ doc }: { doc: FactoryDocument }) {
  const payload = payloadRecord(doc.payload);
  return <div className="grid gap-3 sm:grid-cols-2"><Info label="Nomor invoice simulasi" value={textField(payload,'invoice_number') || 'Belum diterbitkan'} /><Info label="Jumlah" value={idr(doc.total_amount)} /><Info label="Jatuh tempo" value={textField(payload,'due_at') || '—'} /><Info label="Status" value={DOC_STATUSES[doc.status] ?? doc.status} /><Info label="Catatan" value={textField(payload,'notes') || '—'} /><p className="sm:col-span-2 rounded-lg border border-amber-400/15 bg-amber-400/[.04] p-2.5 text-[8px] leading-4 text-amber-100">{textField(payload,'disclaimer') || 'Simulasi pembelajaran; bukan tagihan nyata atau nasihat pajak.'}</p></div>;
}

function InvoiceCard({ workspace, invoice, canManage, onRun }: { workspace: FactoryWorkspace; invoice: FactoryDocument | null; canManage: boolean; onRun: RunAction }) {
  const [due, setDue] = useState(localDayAfter(14));
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const eligible = ['delivered','evaluated'].includes(workspace.job.status);
  if (invoice) return <Card className="p-4"><div className="flex items-center justify-between gap-3"><div><p className="text-xs font-bold text-white">Invoice simulasi</p><p className="mt-1 text-[9px] text-muted">{textField(payloadRecord(invoice.payload),'invoice_number')} · {idr(invoice.total_amount)}</p></div><StatusTag status={invoice.status} /></div><p className="mt-2 text-[9px] text-muted">Jatuh tempo {textField(payloadRecord(invoice.payload),'due_at') || '—'}</p>{canManage && invoice.status === 'issued' ? <Button className="mt-3 w-full" variant="secondary" disabled={busy} onClick={() => { setBusy(true); void onRun(() => markFactoryInvoicePaid(workspace.job.id), 'Pembayaran simulasi dicatat.').finally(() => setBusy(false)); }}>Catat pembayaran simulasi</Button> : null}</Card>;
  if (!canManage) return <Card className="p-4"><div className="flex items-center justify-between"><p className="text-xs font-bold text-white">Invoice simulasi</p><StatusTag status="draft" /></div><p className="mt-2 text-[9px] text-muted">Invoice diterbitkan oleh supervisor setelah delivery akhir diterima.</p></Card>;
  return <Card className="space-y-3 p-4"><div><p className="text-xs font-bold text-white">Invoice simulasi</p><p className="mt-1 text-[9px] text-muted">Nilai ditarik dari quotation yang diterima client; bukan tagihan nyata.</p></div>{eligible ? <><div><label className="label">Jatuh tempo latihan</label><input className="field text-[10px]" type="date" value={due} min={localDayAfter(1)} onChange={(event) => setDue(event.target.value)} /></div><TextArea label="Catatan invoice" value={notes} onChange={setNotes} max={1500} /><Button variant="primary" disabled={busy} onClick={() => { setBusy(true); void onRun(() => issueFactoryInvoice(workspace.job.id,due,notes), 'Invoice simulasi diterbitkan.').finally(() => setBusy(false)); }} icon={<ArrowDownToLine size={13} />}>Terbitkan invoice</Button></> : <p className="rounded-lg border border-line p-3 text-[9px] leading-5 text-muted">Supervisor dapat menerbitkan invoice setelah milestone delivery mendapat approval dan job berstatus Terkirim.</p>}</Card>;
}

function ProductionWorkspace({ workspace, profile, canManage, onRun }: { workspace: FactoryWorkspace; profile: Profile; canManage: boolean; onRun: RunAction }) {
  const nameById = new Map(workspace.roster.map((row) => [row.user_id,row.full_name]));
  const isMember = workspace.team.some((member) => member.user_id === profile.id);
  const jobDocs = new Map(workspace.documents.map((doc) => [doc.kind,doc]));
  return <div className="space-y-4">
    {workspace.job.status === 'briefed' || workspace.job.status === 'ready_for_production' ? <Card className="p-4"><p className="text-xs font-bold text-white">Workflow terkunci sebelum approval</p><p className="mt-1 text-[9px] leading-5 text-muted">Kru dapat menyiapkan proposal dan rencana biaya. Guru membuka tahapan produksi setelah proposal, budget, quotation diterima, dan kontrak simulasi ditandatangani.</p><div className="mt-3 grid gap-2 sm:grid-cols-2"><Gate label="Proposal" ready={jobDocs.get('proposal')?.status==='approved'} status={jobDocs.get('proposal')?.status} /><Gate label="Budget" ready={jobDocs.get('budget')?.status==='approved'} status={jobDocs.get('budget')?.status} /><Gate label="Quotation" ready={jobDocs.get('quotation')?.status==='accepted'} status={jobDocs.get('quotation')?.status} /><Gate label="Kontrak" ready={jobDocs.get('contract')?.status==='signed'} status={jobDocs.get('contract')?.status} /></div></Card> : null}
    <div className="space-y-3">{workspace.milestones.map((milestone) => <MilestoneCard key={milestone.id} workspace={workspace} milestone={milestone} profile={profile} canManage={canManage} isMember={isMember} onRun={onRun} />)}</div>
    {workspace.reviews.length ? <ReviewHistory workspace={workspace} /> : null}
    <WorklogAndCost workspace={workspace} profile={profile} isMember={isMember} nameById={nameById} onRun={onRun} />
  </div>;
}

function MilestoneCard({ workspace, milestone, profile, canManage, isMember, onRun }: { workspace: FactoryWorkspace; milestone: FactoryMilestone; profile: Profile; canManage: boolean; isMember: boolean; onRun: RunAction }) {
  const [note, setNote] = useState(milestone.submission_note ?? '');
  const [feedback, setFeedback] = useState(milestone.teacher_feedback ?? '');
  const [busy, setBusy] = useState(false);
  const stageAssets = workspace.assets.filter((asset) => asset.milestone_id === milestone.id);
  const needsDelivery = milestone.code === 'delivery';
  const isOpen = ['in_progress','changes_requested'].includes(milestone.status) && ['in_production','revision','ready_for_delivery'].includes(workspace.job.status);
  const canSubmit = isMember && profile.role === 'siswa' && isOpen;
  const canReview = canManage && milestone.status === 'submitted';
  const requiredType = needsDelivery ? 'delivery' : 'evidence';
  const hasEvidence = stageAssets.some((asset) => asset.asset_type === requiredType);
  async function submit() { setBusy(true); try { await onRun(() => submitFactoryMilestone(milestone.id,note), 'Milestone dikirim kepada supervisor.'); } finally { setBusy(false); } }
  async function review(decision: 'approved'|'changes_requested') { setBusy(true); try { await onRun(() => reviewFactoryMilestone(milestone.id,decision,feedback), decision==='approved' ? 'Milestone disetujui; workflow maju.' : 'Supervisor meminta revisi milestone.'); } finally { setBusy(false); } }
  return <Card className="overflow-hidden"><div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-4 py-4"><div className="flex items-start gap-3"><span className={`flex h-8 w-8 items-center justify-center rounded-lg ${milestone.status==='approved'?'bg-mint/[.08] text-mint':'bg-[#0d0f12] text-accent'}`}>{milestone.status==='approved'?<Check size={14}/>:<span className="text-[9px] font-bold">{String(milestone.position).padStart(2,'0')}</span>}</span><div><p className="text-xs font-bold text-white">{milestone.title}</p><p className="mt-1 text-[9px] text-muted">Due {formatDate(milestone.due_at)} · {milestone.instructions}</p></div></div><StageTag status={milestone.status} /></div><div className="space-y-3 p-4">
    {milestone.submission_note ? <Info label="Catatan produksi" value={milestone.submission_note} /> : null}
    {stageAssets.length ? <div><p className="label">Bukti & file terkait</p><div className="mt-2 space-y-1">{stageAssets.map((asset) => <FactoryAssetLink key={asset.id} asset={asset} />)}</div></div> : null}
    {milestone.teacher_feedback ? <div className="rounded-lg border border-amber-400/15 bg-amber-400/[.04] p-2.5 text-[9px] leading-5 text-amber-100"><strong>Feedback supervisor:</strong> {milestone.teacher_feedback}</div> : null}
    {canSubmit ? <div className="space-y-3 border-t border-line pt-3"><FactoryAssetUploader workspace={workspace} profile={profile} milestone={milestone} assetType={requiredType} onRun={onRun} /><TextArea label="Catatan submit milestone · wajib" value={note} onChange={setNote} min={5} max={3000} /><Button variant="primary" disabled={busy || note.trim().length < 5 || !hasEvidence} onClick={() => void submit()} icon={<Send size={12} />}>Kirim untuk review Guru</Button>{!hasEvidence ? <p className="text-[8px] text-amber-100">Unggah {needsDelivery ? 'file final delivery' : 'bukti proses privat'} sebelum submit.</p> : null}</div> : null}
    {canReview ? <div className="space-y-2 border-t border-line pt-3"><TextArea label="Feedback supervisor · wajib" value={feedback} onChange={setFeedback} min={3} max={3000} /><div className="flex flex-wrap justify-end gap-2"><Button variant="secondary" disabled={busy || feedback.trim().length<3} onClick={() => void review('changes_requested')}>Minta revisi</Button><Button variant="primary" disabled={busy || feedback.trim().length<3} onClick={() => void review('approved')} icon={<BadgeCheck size={12} />}>Setujui & buka tahap berikutnya</Button></div></div> : null}
    {!canSubmit && !canReview && milestone.status==='not_started' ? <p className="text-[9px] text-muted">Tahap ini terbuka setelah tahap sebelumnya disetujui supervisor.</p> : null}
  </div></Card>;
}

function ReviewHistory({workspace}:{workspace:FactoryWorkspace}) {
  const titleById=new Map(workspace.milestones.map((stage)=>[stage.id,stage.title]));
  return <Card className="overflow-hidden"><div className="border-b border-line px-4 py-3"><p className="text-[10px] font-bold text-white">Supervisor review history</p><p className="mt-1 text-[8px] text-muted">Approval dan permintaan revisi tercatat sebagai event yang tidak dapat diedit siswa.</p></div><div className="divide-y divide-line">{workspace.reviews.map((review)=><div key={review.id} className="flex items-start gap-3 p-3"><span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${review.decision==='approved'?'bg-mint/[.08] text-mint':'bg-amber-400/[.08] text-amber-100'}`}>{review.decision==='approved'?<Check size={12}/>:<RefreshCw size={12}/>}</span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-[9px] font-bold text-white">{titleById.get(review.milestone_id)??'Production milestone'} · {review.decision==='approved'?'Disetujui':'Revisi diminta'}</p><span className="text-[8px] text-muted">{formatDate(review.created_at)}</span></div><p className="mt-1 text-[9px] leading-5 text-[#c4c8cf]">{review.feedback}</p></div></div>)}</div></Card>;
}

function StageTag({ status }: { status: string }) {
  const label: Record<string,string> = {not_started:'Belum dimulai',in_progress:'Sedang dikerjakan',submitted:'Menunggu review',changes_requested:'Perlu revisi',approved:'Disetujui'};
  const tone = status==='approved'?'bg-mint/[.08] text-[#a8e0ce]':status==='submitted'?'bg-blue-400/[.08] text-blue-100':status==='changes_requested'?'bg-amber-400/[.08] text-amber-100':'bg-white/[.05] text-[#c3c7ce]';
  return <span className={`rounded-full px-2 py-1 text-[8px] font-bold ${tone}`}>{label[status]??status}</span>;
}

function FactoryAssetUploader({ workspace, profile, milestone, assetType, onRun }: { workspace: FactoryWorkspace; profile: Profile; milestone: FactoryMilestone; assetType: FactoryAsset['asset_type']; onRun: RunAction }) {
  const [file, setFile] = useState<File | null>(null);
  const [caption, setCaption] = useState('');
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!file) return;
    setBusy(true);
    try {
      const ok = await onRun(() => uploadFactoryAsset({ job: workspace.job,userId:profile.id,milestoneId:milestone.id,assetType,file,caption }), 'File privat berhasil diunggah ke workspace.');
      if (ok) { setFile(null); setCaption(''); if(inputRef.current) inputRef.current.value=''; }
    } finally { setBusy(false); }
  }
  return <form className="grid gap-2 rounded-xl border border-dashed border-line bg-[#0d0f12] p-3 sm:grid-cols-[1fr_1fr_auto]" onSubmit={(event) => void upload(event)}><div><label className="label">{assetType==='delivery'?'File final delivery':'Bukti proses / quality control'}</label><input className="block w-full text-[9px] text-muted file:mr-2 file:rounded-md file:border-0 file:bg-white/[.08] file:px-2 file:py-1.5 file:text-[9px] file:font-semibold file:text-white" name="factory-file" ref={inputRef} type="file" accept=".pdf,.txt,.md,.jpg,.jpeg,.png,.webp,.mp4,.webm,.mov,.mp3,.wav,.m4a" onChange={(event) => setFile(event.target.files?.[0] ?? null)} required /></div><div><label className="label">Caption / versi</label><input className="field py-2 text-[9px]" value={caption} onChange={(event) => setCaption(event.target.value)} maxLength={1500} placeholder="Mis. v02 · color-corrected" /></div><Button type="submit" variant="secondary" disabled={busy || !file} icon={busy?<RefreshCw size={12} className="animate-spin"/>:<Plus size={12}/>} className="self-end">Unggah privat</Button><p className="text-[8px] leading-4 text-muted sm:col-span-3">PDF, teks, gambar, audio, atau video; maksimum 50 MB. MIME/ukuran yang dideklarasikan bukan antivirus. Jangan unggah data personal atau materi tanpa izin.</p></form>;
}

function FactoryAssetLink({ asset }: { asset: FactoryAsset }) {
  const [url,setUrl]=useState(''); const [busy,setBusy]=useState(false); const {notify}=useToast();
  async function open() {
    setBusy(true);
    try { const signed=await createSignedFactoryAssetUrl(asset.storage_path); setUrl(signed); }
    catch(cause){notify(errorMessage(cause),'error');}
    finally{setBusy(false);}
  }
  return <div className="flex items-center justify-between gap-2 rounded-lg border border-line bg-[#0d0f12] px-2.5 py-2"><span className="min-w-0"><span className="block truncate text-[9px] font-semibold text-white">{asset.file_name}</span><span className="text-[8px] text-muted">{asset.asset_type} · {(asset.byte_size/1024/1024).toFixed(1)} MB{asset.caption?` · ${asset.caption}`:''}</span></span>{url ? <a className="shrink-0 text-[8px] font-bold text-accent-soft" href={url} target="_blank" rel="noreferrer">Buka</a> : <button className="shrink-0 text-[8px] font-bold text-accent-soft disabled:opacity-50" disabled={busy} onClick={() => void open()}>{busy?'Menyiapkan…':'URL privat'}</button>}</div>;
}

function WorklogAndCost({ workspace, profile, isMember, nameById, onRun }: { workspace: FactoryWorkspace; profile: Profile; isMember: boolean; nameById: Map<string,string>; onRun: RunAction }) {
  const [activity,setActivity]=useState(''); const [minutes,setMinutes]=useState(60); const [logNote,setLogNote]=useState('');
  const [category,setCategory]=useState('Produksi'); const [description,setDescription]=useState(''); const [amount,setAmount]=useState(0);
  const [busy,setBusy]=useState(false);
  const currentStage=workspace.milestones.find((milestone)=>['in_progress','changes_requested'].includes(milestone.status));
  async function addWorklog(event:FormEvent<HTMLFormElement>){event.preventDefault();setBusy(true);try{await onRun(()=>addFactoryWorklog({jobId:workspace.job.id,classId:workspace.job.class_id,milestoneId:currentStage?.id??null,userId:profile.id,activity,minutes,note:logNote}),'Jam kerja individu dicatat.');setActivity('');setLogNote('');}finally{setBusy(false);}}
  async function addCost(event:FormEvent<HTMLFormElement>){event.preventDefault();setBusy(true);try{await onRun(()=>addFactoryCost({jobId:workspace.job.id,classId:workspace.job.class_id,userId:profile.id,category,description,amount,occurredOn:new Date().toISOString().slice(0,10)}),'Biaya aktual simulasi dicatat.');setDescription('');setAmount(0);}finally{setBusy(false);}}
  return <div className="grid gap-3 lg:grid-cols-2"><Card className="overflow-hidden"><div className="border-b border-line px-4 py-4"><p className="text-xs font-bold text-white">Production worklog</p><p className="mt-1 text-[9px] text-muted">Catat kontribusi individu dan waktu kerja untuk laporan kru.</p></div>{isMember ? <form className="grid gap-2 p-4 sm:grid-cols-2" onSubmit={(event)=>void addWorklog(event)}><TextInput label="Aktivitas kerja" value={activity} onChange={setActivity} max={180} /><div><label className="label">Durasi · menit</label><input className="field text-[10px]" type="number" min={1} max={1440} value={minutes} onChange={(event)=>setMinutes(Number(event.target.value))} required /></div><div className="sm:col-span-2"><TextArea label="Catatan kontribusi / blocker" value={logNote} onChange={setLogNote} max={1500} /></div><Button type="submit" variant="secondary" disabled={busy||activity.trim().length<3} icon={<Clock3 size={12}/>}>Catat worklog</Button></form> : null}<div className="max-h-44 space-y-1 overflow-y-auto border-t border-line p-3">{workspace.worklogs.length?workspace.worklogs.slice(0,12).map((entry)=><div key={entry.id} className="flex justify-between gap-3 rounded-lg px-2 py-1.5 text-[8px] hover:bg-white/[.025]"><span className="min-w-0"><strong className="text-white">{nameById.get(entry.user_id)??'Anggota'}</strong><span className="text-muted"> · {entry.activity}</span></span><span className="shrink-0 text-muted">{Math.round(entry.minutes/60*10)/10} jam</span></div>):<p className="p-2 text-[9px] text-muted">Belum ada catatan waktu.</p>}</div></Card>
  <Card className="overflow-hidden"><div className="border-b border-line px-4 py-4"><p className="text-xs font-bold text-white">Actual production cost · simulasi</p><p className="mt-1 text-[9px] text-muted">Catat biaya aktual untuk membandingkan estimasi dan quotation.</p></div>{isMember ? <form className="grid gap-2 p-4 sm:grid-cols-2" onSubmit={(event)=>void addCost(event)}><TextInput label="Kategori" value={category} onChange={setCategory} max={100} /><div><label className="label">Jumlah · IDR</label><input className="field text-[10px]" type="number" min={1} max={1000000000000} step={1000} value={amount||''} onChange={(event)=>setAmount(Number(event.target.value))} required /></div><div className="sm:col-span-2"><TextInput label="Keterangan" value={description} onChange={setDescription} max={500} /></div><Button type="submit" variant="secondary" disabled={busy||amount<1||description.trim().length<3} icon={<Plus size={12}/>}>Catat biaya</Button></form> : null}<div className="max-h-44 space-y-1 overflow-y-auto border-t border-line p-3">{workspace.costs.length?workspace.costs.slice(0,12).map((entry)=><div key={entry.id} className="flex justify-between gap-3 rounded-lg px-2 py-1.5 text-[8px]"><span className="min-w-0 text-muted">{entry.category} · {entry.description}</span><strong className="shrink-0 text-white">{idr(entry.amount)}</strong></div>):<p className="p-2 text-[9px] text-muted">Belum ada biaya aktual tercatat.</p>}</div></Card></div>;
}

function ReportWorkspace({ workspace, profile, canManage, onRun, onOpenDocuments }: { workspace: FactoryWorkspace; profile: Profile; canManage: boolean; onRun: RunAction; onOpenDocuments: () => void }) {
  const budget=workspace.documents.find((doc)=>doc.kind==='budget'); const quote=workspace.documents.find((doc)=>doc.kind==='quotation'); const invoice=workspace.documents.find((doc)=>doc.kind==='invoice');
  const estimated=budget?.total_amount??0; const spent=workspace.costs.reduce((sum,item)=>sum+item.amount,0); const quoted=quote?.total_amount??0; const invoiced=invoice?.total_amount??0;
  const teamEval=workspace.evaluations.find((row)=>row.scope==='team'); const ownEval=workspace.evaluations.find((row)=>row.scope==='individual'&&row.student_id===profile.id);
  const names=new Map(workspace.roster.map((row)=>[row.user_id,row.full_name])); const visibleIndividuals=canManage?workspace.evaluations.filter((row)=>row.scope==='individual'):(ownEval?[ownEval]:[]);
  const totalMinutes=workspace.worklogs.reduce((sum,row)=>sum+row.minutes,0);
  return <div className="space-y-4">
    <Card className="overflow-hidden"><div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-4"><div><p className="text-xs font-bold text-white">Laporan produksi · {workspace.job.job_code}</p><p className="mt-1 text-[9px] text-muted">{workspace.job.title} · {workspace.client?.client_name??'Client'}</p></div><JobPill status={workspace.job.status}/></div><div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-4"><ReportMetric label="Budget disetujui" amount={estimated} detail={budget?DOC_STATUSES[budget.status]: 'Belum disusun'}/><ReportMetric label="Biaya aktual" amount={spent} detail={`${workspace.costs.length} catatan biaya`}/><ReportMetric label="Quotation" amount={quoted} detail={quote?DOC_STATUSES[quote.status]:'Belum disusun'}/><ReportMetric label="Invoice" amount={invoiced} detail={invoice?DOC_STATUSES[invoice.status]:'Belum diterbitkan'}/></div><div className="grid gap-3 border-t border-line px-4 py-4 sm:grid-cols-3"><Info label="Budget variance · aktual − estimasi" value={idr(spent-estimated)} /><Info label="Margin simulasi · quotation − biaya aktual" value={idr(quoted-spent)} /><Info label="Total kru tercatat" value={`${Math.round(totalMinutes/60*10)/10} jam · ${workspace.worklogs.length} worklog`} /></div><p className="px-4 pb-4 text-[8px] leading-4 text-muted">Ringkasan ini bersumber dari dokumen yang disetujui, catatan biaya, invoice simulasi, dan worklog pada job. Nilai tidak mewakili laporan keuangan resmi atau pajak.</p></Card>
    <Card className="overflow-hidden"><div className="border-b border-line px-4 py-4"><p className="text-xs font-bold text-white">Kualitas & kontribusi individu</p><p className="mt-1 text-[9px] text-muted">Supervisor menilai kesesuaian brief, mutu craft/QC, ketepatan waktu, komunikasi, dan kontribusi.</p></div>{teamEval?<div className="grid gap-3 p-4 sm:grid-cols-2"><Info label="Skor kualitas tim (1–5)" value={`${teamEval.quality_score.toFixed(1)} / 5`} /><Info label="Feedback supervisor" value={teamEval.feedback}/></div>:<p className="p-4 text-[9px] text-muted">Evaluasi kualitas tim belum disimpan.</p>}{visibleIndividuals.length?<div className="space-y-2 border-t border-line p-4">{visibleIndividuals.map((evaluation)=><div key={evaluation.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-[#0d0f12] p-3"><div><p className="text-[9px] font-bold text-white">{names.get(evaluation.student_id??'')??'Saya'} · kontribusi {evaluation.contribution_score?.toFixed(1)}/5</p><p className="mt-1 text-[8px] text-muted">Kualitas {evaluation.quality_score.toFixed(1)}/5 · {evaluation.feedback}</p></div><BadgeCheck size={14} className="text-mint"/></div>)}</div>:canManage?<p className="border-t border-line p-4 text-[9px] text-muted">Evaluasi individual akan muncul setelah supervisor menilai setiap anggota kru.</p>:null}</Card>
    {canManage ? <EvaluationEditor workspace={workspace} onRun={onRun}/> : null}
    <Card className="overflow-hidden"><div className="flex items-center justify-between gap-3 border-b border-line px-4 py-4"><div><p className="text-xs font-bold text-white">Portfolio handoff</p><p className="mt-1 text-[9px] text-muted">Portofolio internal kelas memerlukan delivery, evaluasi tim dan evaluasi kontribusi setiap anggota.</p></div><FolderOpen size={15} className="text-accent"/></div><div className="p-4">{workspace.documents.find((doc)=>doc.kind==='portfolio') ? <div className="flex items-center justify-between gap-3"><span className="text-[9px] text-muted">{textField(payloadRecord(workspace.documents.find((doc)=>doc.kind==='portfolio')?.payload),'portfolio_title')||'Portfolio project'}</span><StatusTag status={workspace.documents.find((doc)=>doc.kind==='portfolio')!.status}/></div>:<p className="text-[9px] text-muted">Portfolio belum dibuat.</p>}<Button variant="secondary" className="mt-3" onClick={onOpenDocuments} icon={<FileText size={12}/>}>Buka dokumen & portfolio</Button><p className="mt-2 text-[8px] leading-4 text-muted">File portfolio tetap privat, dan hanya tampil kepada tim serta Guru pada ruang kelas ini. Publikasi eksternal membutuhkan persetujuan hak/consent yang terpisah.</p></div></Card>
    {canManage ? <InvoiceCard workspace={workspace} invoice={invoice??null} canManage={canManage} onRun={onRun}/> : null}
  </div>;
}

function ReportMetric({label,amount,detail}:{label:string;amount:number;detail:string}){return <div className="rounded-xl border border-line bg-[#0d0f12] p-3"><p className="text-[8px] font-bold uppercase tracking-wider text-muted">{label}</p><p className="mt-2 text-sm font-bold text-white">{idr(amount)}</p><p className="mt-1 text-[8px] text-muted">{detail}</p></div>;}

function EvaluationEditor({ workspace, onRun }: { workspace: FactoryWorkspace; onRun: RunAction }) {
  const [scope,setScope]=useState<'team'|'individual'>('team'); const [studentId,setStudentId]=useState(workspace.team[0]?.user_id??'');
  const [briefFit,setBriefFit]=useState(3);const [craft,setCraft]=useState(3);const [timeliness,setTimeliness]=useState(3);const [communication,setCommunication]=useState(3);
  const [contribution,setContribution]=useState(3);const [feedback,setFeedback]=useState('');const [busy,setBusy]=useState(false);
  const quality=(briefFit+craft+timeliness+communication)/4;
  const criteria: Array<[string, number, (value:number)=>void]> = [['Kesesuaian brief',briefFit,setBriefFit],['Craft & quality control',craft,setCraft],['Ketepatan waktu',timeliness,setTimeliness],['Komunikasi & kolaborasi',communication,setCommunication]];
  async function save(event:FormEvent<HTMLFormElement>){event.preventDefault();setBusy(true);try{await onRun(()=>saveFactoryEvaluation({jobId:workspace.job.id,scope,studentId:scope==='individual'?studentId:null,qualityScore:quality,contributionScore:scope==='individual'?contribution:null,rubricScores:{brief_fit:briefFit,craft_quality:craft,timeliness,communication},feedback}),'Evaluasi supervisor tersimpan.');setFeedback('');}finally{setBusy(false);}}
  return <Card className="overflow-hidden"><div className="border-b border-line px-4 py-4"><p className="text-xs font-bold text-white">Form evaluasi Supervisor</p><p className="mt-1 text-[9px] text-muted">Nilai 1–5; lakukan evaluasi kualitas tim dan kontribusi tiap anggota.</p></div><form className="grid gap-3 p-4 sm:grid-cols-2" onSubmit={(event)=>void save(event)}><div><label className="label">Cakupan</label><select className="field text-[10px]" value={scope} onChange={(event)=>setScope(event.target.value as typeof scope)}><option value="team">Kualitas tim / hasil akhir</option><option value="individual">Kontribusi individu</option></select></div>{scope==='individual'?<div><label className="label">Anggota tim</label><select className="field text-[10px]" value={studentId} onChange={(event)=>setStudentId(event.target.value)}>{workspace.team.map((member)=><option key={member.user_id} value={member.user_id}>{workspace.roster.find((row)=>row.user_id===member.user_id)?.full_name??member.user_id}</option>)}</select></div>:null}{criteria.map(([label,value,setter])=><div key={label}><label className="label">{label} · {value}/5</label><input className="field accent-orange-500" type="range" min="1" max="5" step="1" value={value} onChange={(event)=>setter(Number(event.target.value))}/></div>)}{scope==='individual'?<div><label className="label">Kontribusi individu · {contribution}/5</label><input className="field accent-orange-500" type="range" min="1" max="5" step="1" value={contribution} onChange={(event)=>setContribution(Number(event.target.value))}/></div>:null}<div className="sm:col-span-2"><TextArea label="Feedback spesifik / next step" value={feedback} onChange={setFeedback} max={3000} min={3}/></div><div className="sm:col-span-2 flex items-center justify-between gap-3"><p className="text-[9px] text-muted">Skor kualitas rata-rata: {quality.toFixed(1)} / 5</p><Button variant="primary" type="submit" disabled={busy||feedback.trim().length<3||(scope==='individual'&&!studentId)} icon={busy?<RefreshCw size={12} className="animate-spin"/>:<BadgeCheck size={12}/>}>Simpan evaluasi</Button></div></form></Card>;
}

function FactoryReports({ jobs, clients, selectedJobId, onSelect }: { jobs: FactoryJob[]; clients: Map<string,FactoryClient>; selectedJobId: string; onSelect: (id:string)=>void }) {
  if (!jobs.length) return <EmptyState icon={<ClipboardList size={21}/>} title="Belum ada laporan proyek" description="Laporan biaya, kualitas, kontribusi, dan portofolio akan tersedia setelah job order dibuat."/>;
  return <div className="space-y-3 p-4"><div className="rounded-xl border border-line bg-[#0d0f12] p-3"><p className="text-[10px] font-bold text-white">Pilih job untuk membuka laporan terperinci</p><p className="mt-1 text-[9px] text-muted">Laporan dihitung dari production budget yang disetujui, catatan biaya aktual, quotation, invoice, worklog, dan evaluasi supervisor.</p></div>{jobs.map((job)=> <button key={job.id} onClick={()=>onSelect(job.id)} className={`flex w-full items-center justify-between gap-3 rounded-xl border p-3 text-left transition ${selectedJobId===job.id?'border-accent/25 bg-accent/[.05]':'border-line bg-[#0d0f12] hover:border-[#454a52]'}`}><span className="min-w-0"><span className="font-mono text-[8px] text-accent">{job.job_code}</span><span className="block truncate text-[10px] font-bold text-white">{job.title}</span><span className="mt-1 block text-[8px] text-muted">{clients.get(job.client_id)?.client_name??'Client'} · {serviceLabel(job.service_type)}</span></span><JobPill status={job.status}/></button>)}</div>;
}

function ClientEditor({ draft, busy, onClose, onSubmit }: { draft: ClientDraft; busy: boolean; onClose: () => void; onSubmit: (draft:ClientDraft) => void }) {
  const [value,setValue]=useState(draft); const [error,setError]=useState('');
  function submit(event:FormEvent<HTMLFormElement>){event.preventDefault();if(value.name.trim().length<2){setError('Nama client minimal 2 karakter.');return;}setError('');onSubmit(value);}
  return <Dialog title={value.id?'Edit client':'Tambah client'} eyebrow="CLIENT REGISTRY" onClose={onClose}><form className="space-y-3" onSubmit={submit}><div className="grid gap-3 sm:grid-cols-2"><div><label className="label">Nama client / brand *</label><input className="field text-[10px]" value={value.name} onChange={(event)=>setValue({...value,name:event.target.value})} required minLength={2} maxLength={140}/></div><div><label className="label">Organisasi</label><input className="field text-[10px]" value={value.organization} onChange={(event)=>setValue({...value,organization:event.target.value})} maxLength={160}/></div><div><label className="label">Jenis</label><select className="field text-[10px]" value={value.clientType} onChange={(event)=>setValue({...value,clientType:event.target.value as FactoryClient['client_type']})}><option value="simulation">Client simulasi</option><option value="internal">Internal sekolah</option><option value="community">Komunitas</option><option value="business">Bisnis / UMKM</option></select></div><div><label className="label">Narahubung</label><input className="field text-[10px]" value={value.contactName} onChange={(event)=>setValue({...value,contactName:event.target.value})} maxLength={120}/></div><div><label className="label">Email kontak · opsional</label><input className="field text-[10px]" type="email" value={value.contactEmail} onChange={(event)=>setValue({...value,contactEmail:event.target.value})} maxLength={254}/></div><div><label className="label">Telepon · opsional</label><input className="field text-[10px]" value={value.contactPhone} onChange={(event)=>setValue({...value,contactPhone:event.target.value})} maxLength={40}/></div></div><TextArea label="Catatan client" value={value.notes} onChange={(notes)=>setValue({...value,notes})} max={2000}/><label className="flex items-center gap-2 text-[9px] text-[#c1c5cc]"><input type="checkbox" checked={value.isActive} onChange={(event)=>setValue({...value,isActive:event.target.checked})}/>Client aktif untuk job order baru</label><p className="rounded-lg border border-amber-400/15 bg-amber-400/[.04] p-2.5 text-[8px] leading-4 text-amber-100">Prioritaskan data fiktif. Jangan simpan data kontak client nyata tanpa persetujuan yang sesuai; data kontak dapat dibaca kru yang ditugaskan pada job.</p>{error?<FieldError>{error}</FieldError>:null}<div className="flex justify-end gap-2 border-t border-line pt-3"><Button type="button" onClick={onClose}>Batal</Button><Button variant="primary" type="submit" disabled={busy}>{busy?'Menyimpan…':'Simpan client'}</Button></div></form></Dialog>;
}

function JobEditor({ classId, clients, busy, onClose, onSubmit }: { classId:string; clients:FactoryClient[]; busy:boolean; onClose:()=>void; onSubmit:(input:Parameters<typeof createFactoryJob>[0])=>void }) {
  const [clientId,setClientId]=useState(clients[0]?.id??'');const [title,setTitle]=useState('');const [serviceType,setServiceType]=useState('branding');
  const [brief,setBrief]=useState('');const [audience,setAudience]=useState('');const [objective,setObjective]=useState('');const [deliverableText,setDeliverableText]=useState('');const [constraints,setConstraints]=useState('');const [due,setDue]=useState(localDateAfter(30));
  const [roster,setRoster]=useState<FactoryRosterMember[]>([]);const [rosterError,setRosterError]=useState('');const [selected,setSelected]=useState<string[]>([]);const [crew,setCrew]=useState<Record<string,{role:string;responsibility:string}>>({});const [error,setError]=useState('');
  useEffect(()=>{let active=true;void listFactoryRoster(classId,null).then((rows)=>{if(!active)return;setRoster(rows.filter((row)=>row.role==='siswa'));setSelected([]);}).catch((cause)=>active&&setRosterError(errorMessage(cause)));return()=>{active=false};},[classId]);
  function toggle(id:string,checked:boolean){setSelected((current)=>checked?[...current,id]:current.filter((item)=>item!==id));if(checked)setCrew((current)=>current[id]?current:{...current,[id]:{role:current[Object.keys(current)[0]]?'Editor / kru':'Produser / account lead',responsibility:'Menjalankan scope produksi dan checkpoint yang disepakati bersama supervisor.'}});}
  function update(id:string,key:'role'|'responsibility',value:string){setCrew((current)=>({...current,[id]:{role:current[id]?.role??'Kru',responsibility:current[id]?.responsibility??'', [key]:value}}));}
  function submit(event:FormEvent<HTMLFormElement>){event.preventDefault();const team=selected.map((id)=>({user_id:id,production_role:crew[id]?.role??'',responsibility:crew[id]?.responsibility??''}));const deliverables=deliverableText.split(/\n|,/).map((item)=>item.trim()).filter(Boolean);if(selected.length<1||selected.length>8){setError('Pilih 1–8 siswa untuk production team.');return;}if(deliverables.length<1){setError('Tulis setidaknya satu deliverable.');return;}if(new Date(due).getTime()<Date.now()+24*60*60*1000){setError('Deadline minimal dua hari dari sekarang.');return;}setError('');onSubmit({classId,clientId,title,serviceType,clientBrief:brief,targetAudience:audience,objective,deliverables,constraints,dueAt:new Date(due).toISOString(),team});}
  return <Dialog title="Buat client job order" eyebrow="TEACHING FACTORY · INTAKE" onClose={onClose} wide><form className="space-y-4" onSubmit={submit}><div className="grid gap-3 sm:grid-cols-2"><div><label className="label">Client *</label><select className="field text-[10px]" value={clientId} onChange={(event)=>setClientId(event.target.value)} required>{clients.map((client)=><option key={client.id} value={client.id}>{client.client_name} · {client.client_type}</option>)}</select></div><div><label className="label">Jenis layanan *</label><select className="field text-[10px]" value={serviceType} onChange={(event)=>setServiceType(event.target.value)}>{SERVICE_TYPES.map(([code,label])=><option key={code} value={code}>{label}</option>)}</select></div><div className="sm:col-span-2"><label className="label">Judul job order *</label><input className="field text-[10px]" value={title} onChange={(event)=>setTitle(event.target.value)} required minLength={3} maxLength={160} placeholder="Contoh: Foto katalog produk edisi Ramadan"/></div><div className="sm:col-span-2"><TextArea label="Client brief · konteks, kebutuhan, dan batas pekerjaan *" value={brief} onChange={setBrief} max={5000} min={20}/></div><div><TextArea label="Target audiens" value={audience} onChange={setAudience} max={1000}/></div><div><TextArea label="Tujuan komunikasi" value={objective} onChange={setObjective} max={2000}/></div><div className="sm:col-span-2"><TextArea label="Deliverables · satu item per baris *" value={deliverableText} onChange={setDeliverableText} max={3000}/></div><div><TextArea label="Kendala, format, akses, dan risiko" value={constraints} onChange={setConstraints} max={2000}/></div><div><label className="label">Deadline client *</label><input className="field text-[10px]" type="datetime-local" value={due} onChange={(event)=>setDue(event.target.value)} required min={localDateAfter(2)}/></div></div>
    <div className="rounded-xl border border-line bg-[#0d0f12] p-3"><div className="flex items-center justify-between gap-2"><div><p className="text-[10px] font-bold text-white">Assign production team *</p><p className="mt-1 text-[8px] text-muted">Pilih 1–8 siswa enrolled. Setiap anggota mendapat role dan tanggung jawab tertulis.</p></div><Users size={14} className="text-accent"/></div>{rosterError?<FieldError>{rosterError}</FieldError>:null}{roster.length?<div className="mt-3 max-h-64 space-y-2 overflow-y-auto">{roster.map((member)=>{const chosen=selected.includes(member.user_id);const fields=crew[member.user_id]??{role:'Kru produksi',responsibility:'Melaksanakan tugas produksi yang disepakati.'};return <div key={member.user_id} className="rounded-lg border border-line p-2.5"><label className="flex items-center gap-2 text-[9px] font-semibold text-white"><input type="checkbox" checked={chosen} onChange={(event)=>toggle(member.user_id,event.target.checked)}/>{member.full_name}</label>{chosen?<div className="mt-2 grid gap-2 sm:grid-cols-2"><input className="field py-2 text-[9px]" value={fields.role} onChange={(event)=>update(member.user_id,'role',event.target.value)} maxLength={80} placeholder="Role produksi"/><input className="field py-2 text-[9px]" value={fields.responsibility} onChange={(event)=>update(member.user_id,'responsibility',event.target.value)} maxLength={600} placeholder="Scope / tanggung jawab"/></div>:null}</div>})}</div>:<p className="mt-3 text-[9px] text-muted">Tidak ada siswa terdaftar pada roster kelas ini.</p>}</div>
    {error?<FieldError>{error}</FieldError>:null}<p className="text-[8px] leading-4 text-muted">Job diawali status Brief diterima. Siswa menyiapkan proposal, budget, quotation, dan kontrak; Guru harus menyetujui semua dokumen sebelum memberi otorisasi produksi.</p><div className="flex justify-end gap-2 border-t border-line pt-3"><Button type="button" onClick={onClose}>Batal</Button><Button variant="primary" type="submit" disabled={busy||!clientId||!roster.length}>{busy?'Membuat job…':'Buat job order'}</Button></div></form></Dialog>;
}

function Dialog({ title, eyebrow, onClose, wide = false, children }: { title:string; eyebrow:string; onClose:()=>void; wide?:boolean; children:ReactNode }) {
  return <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-5" onMouseDown={(event)=>{if(event.currentTarget===event.target)onClose();}}><section role="dialog" aria-modal="true" className={`max-h-[92vh] w-full overflow-y-auto rounded-t-2xl border border-line bg-[#15171b] p-5 shadow-panel sm:rounded-2xl sm:p-6 ${wide?'max-w-4xl':'max-w-2xl'}`}><div className="mb-5 flex items-start justify-between gap-3"><div><p className="eyebrow">{eyebrow}</p><h2 className="mt-2 text-lg font-bold text-white">{title}</h2></div><button className="rounded-lg p-2 text-muted hover:bg-white/[.06] hover:text-white" onClick={onClose} aria-label="Tutup"><X size={16}/></button></div>{children}</section></div>;
}

function SafetyNote({ icon, title, text }: { icon:ReactNode; title:string; text:string }) { return <Card className="flex items-start gap-3 p-3"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-line bg-[#0d0f12] text-accent">{icon}</span><div><p className="text-[9px] font-bold text-white">{title}</p><p className="mt-1 text-[8px] leading-4 text-muted">{text}</p></div></Card>; }
