import { useState, type FormEvent } from 'react';
import { AlertTriangle, ClipboardList, Clock3, Download, Eye, EyeOff, FileUp, Pencil, Plus, Send, Trash2 } from 'lucide-react';
import { useToast } from '../ToastProvider';
import { Button, Card, EmptyState, FieldError } from '../Ui';
import { createSignedLmsUrl } from '../../lib/lms';
import { errorMessage } from '../../lib/format';
import type { Assignment, LmsWorkspaceData, TeacherSubmissionRecord } from '../../types/lms';
import type { Json } from '../../types/database';

const FILE_ACCEPT = '.pdf,.txt,.md,.jpg,.jpeg,.png,.webp,.mp4,.mp3,.wav,.m4a,.doc,.docx,.xls,.xlsx,.ppt,.pptx';

interface AssignmentPaneProps {
  canManage: boolean;
  data: Pick<LmsWorkspaceData, 'assignments' | 'teacherSubmissions' | 'studentSubmissions' | 'lessons'>;
  onAdd: () => void;
  onEdit: (assignment: Assignment) => void;
  onToggle: (assignmentId: string, published: boolean) => void;
  onDelete: (assignment: Assignment) => void;
  onSubmit: (assignmentId: string, file: File, note: string) => Promise<void>;
  onReview: (submissionId: string, score: number, feedback: string) => Promise<void>;
}

export function AssignmentPane(props: AssignmentPaneProps) {
  const submissionsByAssignment = new Map<string, TeacherSubmissionRecord[]>();
  for (const item of props.data.teacherSubmissions) submissionsByAssignment.set(item.submission.assignment_id, [...(submissionsByAssignment.get(item.submission.assignment_id) ?? []), item]);
  const ownSubmissions = new Map(props.data.studentSubmissions.map((item) => [item.submission.assignment_id, item.submission]));
  return <div className="space-y-4"><Card className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"><div><p className="text-sm font-bold text-white">Tugas, pengumpulan & feedback</p><p className="mt-1 text-[10px] leading-5 text-muted">File tersimpan di Storage privat. Nilai final dan feedback hanya dapat ditulis Guru kelas/admin.</p></div>{props.canManage ? <Button variant="primary" onClick={props.onAdd} icon={<Plus size={14} />}>Buat tugas</Button> : null}</Card>
    {props.data.assignments.length ? <div className="space-y-3">{props.data.assignments.map((assignment) => props.canManage ? <TeacherAssignmentCard key={assignment.id} assignment={assignment} lessonTitle={props.data.lessons.find((lesson) => lesson.id === assignment.lesson_id)?.title} submissions={submissionsByAssignment.get(assignment.id) ?? []} onEdit={() => props.onEdit(assignment)} onToggle={() => props.onToggle(assignment.id, !assignment.published)} onDelete={() => props.onDelete(assignment)} onReview={props.onReview} /> : <StudentAssignmentCard key={assignment.id} assignment={assignment} lessonTitle={props.data.lessons.find((lesson) => lesson.id === assignment.lesson_id)?.title} submission={ownSubmissions.get(assignment.id) ?? null} onSubmit={(file, note) => props.onSubmit(assignment.id, file, note)} />)}</div> : <Card><EmptyState icon={<ClipboardList size={21} />} title={props.canManage ? 'Belum ada tugas' : 'Belum ada tugas terbit'} description={props.canManage ? 'Buat tugas, tetapkan rubrik dan tenggat, lalu terbitkan untuk kelas.' : 'Guru belum menerbitkan tugas untuk kelas ini.'} action={props.canManage ? <Button variant="primary" onClick={props.onAdd} icon={<Plus size={14} />}>Buat tugas</Button> : undefined} /></Card>}
  </div>;
}

function TeacherAssignmentCard({ assignment, lessonTitle, submissions, onEdit, onToggle, onDelete, onReview }: { assignment: Assignment; lessonTitle?: string; submissions: TeacherSubmissionRecord[]; onEdit: () => void; onToggle: () => void; onDelete: () => void; onReview: (submissionId: string, score: number, feedback: string) => Promise<void> }) {
  const [showSubmissions, setShowSubmissions] = useState(false);
  const rubric = jsonStrings(assignment.rubric);
  const pending = submissions.filter((item) => item.submission.status !== 'reviewed').length;
  return <Card className="overflow-hidden"><div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:p-5"><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-accent/15 bg-accent/[.07] text-accent"><ClipboardList size={17} /></div><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h2 className="text-sm font-bold text-white">{assignment.title}</h2><span className={`rounded-md px-2 py-1 text-[8px] font-bold ${assignment.published ? 'bg-mint/[.08] text-[#a8e0ce]' : 'bg-amber-400/[.08] text-amber-200'}`}>{assignment.published ? 'TERBIT' : 'DRAFT'}</span></div><p className="mt-2 whitespace-pre-wrap text-[10px] leading-5 text-[#b6bbc3]">{assignment.instructions || 'Tidak ada instruksi.'}</p><p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[9px] text-muted"><span>{lessonTitle ? `Materi · ${lessonTitle}` : 'Tugas umum kelas'}</span>{assignment.due_at ? <span className="inline-flex items-center gap-1"><Clock3 size={10} />Tenggat {formatDateTime(assignment.due_at)}</span> : <span>Tidak ada tenggat</span>}</p>{rubric.length ? <div className="mt-3 rounded-xl border border-line bg-[#101215] p-3"><p className="text-[9px] font-bold uppercase tracking-wide text-[#a6abb4]">Rubrik</p><ul className="mt-2 list-disc space-y-1 pl-4 text-[9px] leading-4 text-[#b7bcc4]">{rubric.map((criterion, index) => <li key={index}>{criterion}</li>)}</ul></div> : null}</div><div className="flex shrink-0 gap-1 sm:flex-col"><button className="rounded-lg p-2 text-muted hover:bg-white/[.06] hover:text-white" onClick={onEdit} aria-label="Edit tugas"><Pencil size={14} /></button><button className="rounded-lg p-2 text-muted hover:bg-white/[.06] hover:text-white" onClick={onToggle} aria-label={assignment.published ? 'Tarik tugas' : 'Terbitkan tugas'} title={assignment.published ? 'Tarik publikasi' : 'Terbitkan'}>{assignment.published ? <EyeOff size={14} /> : <Eye size={14} />}</button><button className="rounded-lg p-2 text-muted hover:bg-red-500/10 hover:text-red-200 disabled:cursor-not-allowed disabled:opacity-35" onClick={onDelete} disabled={submissions.length > 0} aria-label="Hapus tugas" title={submissions.length ? 'Tugas dengan pengumpulan dipertahankan; tarik publikasi jika perlu' : 'Hapus tugas'}><Trash2 size={14} /></button></div></div><div className="border-t border-line"><button className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left sm:px-5" onClick={() => setShowSubmissions((open) => !open)}><span><span className="block text-[11px] font-bold text-white">Pengumpulan siswa</span><span className="mt-1 block text-[9px] text-muted">{submissions.length} terkirim · {pending} perlu feedback</span></span><span className="rounded-lg border border-line px-2.5 py-1.5 text-[9px] font-semibold text-[#c7cbd1]">{showSubmissions ? 'Tutup' : 'Buka'}</span></button>{showSubmissions ? <div className="space-y-2 px-4 pb-4 sm:px-5">{submissions.length ? submissions.map((item) => <SubmissionReviewCard key={item.submission.id} record={item} onSave={onReview} />) : <p className="rounded-xl border border-dashed border-line p-4 text-center text-[10px] text-muted">Belum ada siswa mengumpulkan tugas.</p>}</div> : null}</div></Card>;
}

function SubmissionReviewCard({ record, onSave }: { record: TeacherSubmissionRecord; onSave: (submissionId: string, score: number, feedback: string) => Promise<void> }) {
  const [score, setScore] = useState(String(record.submission.score ?? ''));
  const [feedback, setFeedback] = useState(record.submission.feedback ?? '');
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const { notify } = useToast();
  async function submit(event: FormEvent) {
    event.preventDefault(); const parsed = Number(score);
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > 100) { notify('Nilai akhir harus 0–100.', 'error'); return; }
    setBusy(true);
    try { await onSave(record.submission.id, parsed, feedback); }
    finally { setBusy(false); }
  }
  return <article className="rounded-xl border border-line bg-[#101215] p-3"><button className="flex w-full items-center justify-between gap-3 text-left" onClick={() => setOpen((value) => !value)}><span className="min-w-0"><span className="block truncate text-[10px] font-bold text-white">{record.studentName}</span><span className="mt-1 block text-[8px] text-muted">Dikirim {formatDateTime(record.submission.submitted_at)}</span></span><span className={`rounded-md px-2 py-1 text-[8px] font-bold ${record.submission.status === 'reviewed' ? 'bg-mint/[.08] text-[#a8e0ce]' : 'bg-amber-400/[.08] text-amber-200'}`}>{record.submission.score === null ? 'MENUNGGU' : `${record.submission.score}/${record.maxScore}`}</span></button>{open ? <div className="mt-3 border-t border-line pt-3"><p className="whitespace-pre-wrap text-[9px] leading-5 text-[#aeb3bb]">Catatan siswa: {record.submission.note || 'Tidak ada catatan.'}</p>{record.submission.storage_path ? <PrivateFileLink path={record.submission.storage_path} /> : <p className="mt-2 text-[9px] text-amber-200">Submission ini tidak menyertakan file.</p>}<form className="mt-3 space-y-3" onSubmit={submit}><div><label className="label" htmlFor={`submission-score-${record.submission.id}`}>Nilai akhir (0–100)</label><input id={`submission-score-${record.submission.id}`} className="field py-2.5" type="number" min={0} max={100} step={0.01} required value={score} onChange={(event) => setScore(event.target.value)} /></div><div><label className="label" htmlFor={`submission-feedback-${record.submission.id}`}>Feedback Guru</label><textarea id={`submission-feedback-${record.submission.id}`} className="field min-h-20 resize-y" maxLength={10000} value={feedback} onChange={(event) => setFeedback(event.target.value)} /></div><div className="flex justify-end"><Button type="submit" variant="primary" disabled={busy} icon={<Send size={13} />}>{record.submission.status === 'reviewed' ? 'Perbarui feedback' : 'Simpan review'}</Button></div></form></div> : null}</article>;
}

function StudentAssignmentCard({ assignment, lessonTitle, submission, onSubmit }: { assignment: Assignment; lessonTitle?: string; submission: LmsWorkspaceData['studentSubmissions'][number]['submission'] | null; onSubmit: (file: File, note: string) => Promise<void> }) {
  const [file, setFile] = useState<File | null>(null);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const rubric = jsonStrings(assignment.rubric);
  const overdue = assignment.due_at ? new Date(assignment.due_at).getTime() < Date.now() : false;
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!file) return setError('Pilih file tugas terlebih dahulu.');
    if (file.size > 50 * 1024 * 1024) return setError('Ukuran file maksimal 50 MB.');
    if (!window.confirm('Kirim tugas ini? Satu pengumpulan per tugas; pastikan file sudah benar.')) return;
    setBusy(true); setError('');
    try { await onSubmit(file, note); }
    catch (cause) { setError(errorMessage(cause)); }
    finally { setBusy(false); }
  }
  return <Card className="overflow-hidden"><div className="p-4 sm:p-5"><div className="flex items-start justify-between gap-3"><div><div className="flex flex-wrap items-center gap-2"><h2 className="text-sm font-bold text-white">{assignment.title}</h2>{overdue && !submission ? <span className="inline-flex items-center gap-1 rounded-md bg-red-500/[.08] px-2 py-1 text-[8px] font-bold text-red-200"><AlertTriangle size={10} />Tenggat lewat</span> : null}</div><p className="mt-1 text-[9px] text-muted">{lessonTitle ? `Materi · ${lessonTitle}` : 'Tugas umum kelas'}{assignment.due_at ? ` · Tenggat ${formatDateTime(assignment.due_at)}` : ''}</p></div><span className="shrink-0 rounded-full border border-accent/15 bg-accent/[.06] px-2.5 py-1 text-[9px] font-bold text-accent-soft">Maks. {assignment.max_score}</span></div><p className="mt-3 whitespace-pre-wrap text-[10px] leading-5 text-[#c2c6cd]">{assignment.instructions || 'Tidak ada instruksi tambahan.'}</p>{rubric.length ? <div className="mt-3 rounded-xl border border-line bg-[#101215] p-3"><p className="text-[9px] font-bold uppercase tracking-wide text-[#a6abb4]">Kriteria penilaian</p><ul className="mt-2 list-disc space-y-1 pl-4 text-[9px] leading-4 text-[#b7bcc4]">{rubric.map((criterion, index) => <li key={index}>{criterion}</li>)}</ul></div> : null}</div>{submission ? <div className="border-t border-line bg-[#101215] p-4 sm:p-5"><div className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-[11px] font-bold text-white">{submission.status === 'reviewed' ? 'Feedback Guru tersedia' : 'Tugas sudah dikirim'}</p><p className="mt-1 text-[9px] text-muted">{formatDateTime(submission.submitted_at)}</p></div><span className={`rounded-full px-2.5 py-1 text-[9px] font-bold ${submission.score === null ? 'bg-amber-400/[.08] text-amber-200' : 'bg-mint/[.08] text-[#a8e0ce]'}`}>{submission.score === null ? 'Menunggu review' : `Nilai ${submission.score}/${assignment.max_score}`}</span></div>{submission.note ? <p className="mt-3 whitespace-pre-wrap text-[9px] leading-5 text-[#aeb3bb]">Catatan: {submission.note}</p> : null}{submission.storage_path ? <PrivateFileLink path={submission.storage_path} /> : null}{submission.feedback ? <p className="mt-3 whitespace-pre-wrap rounded-xl border border-line bg-black/15 p-3 text-[10px] leading-5 text-[#c6cbd2]"><span className="font-bold text-white">Feedback Guru: </span>{submission.feedback}</p> : null}<p className="mt-3 text-[8px] text-[#737984]">Pengumpulan satu kali; hubungi Guru jika perlu revisi atau ada kendala unggah.</p></div> : <form className="border-t border-line bg-[#101215] p-4 sm:p-5" onSubmit={submit}><div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end"><div><label className="label" htmlFor={`assignment-file-${assignment.id}`}>File tugas · maks. 50 MB</label><input id={`assignment-file-${assignment.id}`} type="file" className="field py-2 text-[10px] file:mr-2 file:rounded-lg file:border-0 file:bg-white/[.08] file:px-2 file:py-1.5 file:text-[10px] file:font-semibold file:text-white" accept={FILE_ACCEPT} required onChange={(event) => setFile(event.target.files?.[0] ?? null)} /></div><div><label className="label" htmlFor={`assignment-note-${assignment.id}`}>Catatan (opsional)</label><input id={`assignment-note-${assignment.id}`} className="field py-2.5 text-[10px]" value={note} onChange={(event) => setNote(event.target.value)} maxLength={3000} placeholder="Nama file/versi atau keterangan" /></div><Button type="submit" variant="primary" disabled={busy || !file} icon={<FileUp size={14} />}>{busy ? 'Mengirim…' : 'Kirim tugas'}</Button></div>{error ? <FieldError>{error}</FieldError> : null}<p className="mt-2 text-[8px] leading-4 text-[#737984]">Jenis file dan ukuran akan divalidasi kembali oleh aplikasi/Storage. Setelah dikirim, berkas tidak dapat diganti dari halaman ini.</p></form>}</Card>;
}

function PrivateFileLink({ path }: { path: string }) {
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { notify } = useToast();
  async function prepare() {
    setBusy(true); setError('');
    try { setUrl(await createSignedLmsUrl(path, 90)); }
    catch (cause) { const message = errorMessage(cause); setError(message); notify(message, 'error'); }
    finally { setBusy(false); }
  }
  return <div className="mt-3">{url ? <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-2 text-[9px] font-semibold text-white hover:border-[#555b65]"><Download size={12} />Buka file privat</a> : <button onClick={() => void prepare()} disabled={busy} className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-2 text-[9px] font-semibold text-white hover:border-[#555b65] disabled:opacity-50"><Download size={12} />{busy ? 'Membuat tautan aman…' : 'Buka file privat'}</button>}{error ? <p className="mt-1 text-[9px] text-red-200">{error}</p> : null}</div>;
}

function jsonStrings(value: Json): string[] { return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : []; }
function formatDateTime(value: string) { return new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value)); }
