import { useState, type FormEvent } from 'react';
import { ClipboardCheck, Eye, EyeOff, Pencil, Plus, Send, Trash2 } from 'lucide-react';
import { useToast } from '../ToastProvider';
import { Button, Card, EmptyState, FieldError } from '../Ui';
import { errorMessage, formatDate } from '../../lib/format';
import { getQuizDraft, listQuizQuestions } from '../../lib/lms';
import { QuizAttemptDialog } from './LmsEditors';
import type { LmsQuiz, LmsQuizAttempt, LmsQuizQuestion, LmsWorkspaceData, QuizQuestionDraft, TeacherQuizAttemptRecord } from '../../types/lms';
import type { Json } from '../../types/database';

interface QuizPaneProps {
  classId: string;
  studentId: string;
  canManage: boolean;
  data: Pick<LmsWorkspaceData, 'quizzes' | 'quizAttempts' | 'studentAttempts'>;
  onAddQuiz: () => void;
  onEditQuiz: (quiz: LmsQuiz) => void;
  onToggleQuiz: (quizId: string, published: boolean) => void;
  onDeleteQuiz: (quiz: LmsQuiz) => void;
  onSubmitAttempt: (quizId: string, answers: Record<string, string | number>) => void;
  onReviewAttempt: (attemptId: string, score: number, feedback: string) => Promise<void>;
}

export function QuizPane(props: QuizPaneProps) {
  const [activeQuiz, setActiveQuiz] = useState<LmsQuiz | null>(null);
  const teacherAttemptsByQuiz = new Map<string, TeacherQuizAttemptRecord[]>();
  for (const item of props.data.quizAttempts) teacherAttemptsByQuiz.set(item.attempt.quiz_id, [...(teacherAttemptsByQuiz.get(item.attempt.quiz_id) ?? []), item]);
  const studentAttemptsByQuiz = new Map(props.data.studentAttempts.map((attempt) => [attempt.quiz_id, attempt]));
  return <div className="space-y-4"><Card className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"><div><p className="text-sm font-bold text-white">Quiz builder & review</p><p className="mt-1 text-[10px] leading-5 text-muted">Pilihan/kunci disimpan terpisah. Jawaban siswa tidak dinilai otomatis; Guru menetapkan nilai akhir setelah meninjau.</p></div>{props.canManage ? <Button variant="primary" onClick={props.onAddQuiz} icon={<Plus size={14} />}>Buat kuis</Button> : null}</Card>
    {props.data.quizzes.length ? <div className="grid gap-4 xl:grid-cols-2">{props.data.quizzes.map((quiz) => props.canManage ? <TeacherQuizCard key={quiz.id} quiz={quiz} attempts={teacherAttemptsByQuiz.get(quiz.id) ?? []} onEdit={() => props.onEditQuiz(quiz)} onToggle={() => props.onToggleQuiz(quiz.id, !quiz.published)} onDelete={() => props.onDeleteQuiz(quiz)} onReview={props.onReviewAttempt} /> : <StudentQuizCard key={quiz.id} quiz={quiz} attempt={studentAttemptsByQuiz.get(quiz.id) ?? null} onStart={() => setActiveQuiz(quiz)} />)}</div> : <Card><EmptyState icon={<ClipboardCheck size={21} />} title={props.canManage ? 'Belum ada kuis' : 'Belum ada kuis terbit'} description={props.canManage ? 'Buat pertanyaan pilihan ganda atau jawaban singkat. Kunci jawaban tidak dikirim ke akun siswa.' : 'Guru belum menerbitkan kuis untuk kelas ini.'} action={props.canManage ? <Button variant="primary" onClick={props.onAddQuiz} icon={<Plus size={14} />}>Buat kuis</Button> : undefined} /></Card>}
    {activeQuiz ? <QuizAttemptDialog quiz={activeQuiz} onClose={() => setActiveQuiz(null)} onSubmit={(answers) => { props.onSubmitAttempt(activeQuiz.id, answers); setActiveQuiz(null); }} /> : null}
  </div>;
}

function TeacherQuizCard({ quiz, attempts, onEdit, onToggle, onDelete, onReview }: { quiz: LmsQuiz; attempts: TeacherQuizAttemptRecord[]; onEdit: () => void; onToggle: () => void; onDelete: () => void; onReview: (attemptId: string, score: number, feedback: string) => Promise<void> }) {
  const [showReview, setShowReview] = useState(false);
  const pendingCount = attempts.filter((item) => item.attempt.status !== 'reviewed').length;
  return <Card className="overflow-hidden"><div className="flex items-start gap-3 border-b border-line p-4"><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-accent/15 bg-accent/[.07] text-accent"><ClipboardCheck size={17} /></div><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className="text-sm font-bold text-white">{quiz.title}</h3><span className={`rounded-md px-2 py-1 text-[8px] font-bold ${quiz.published ? 'bg-mint/[.08] text-[#a8e0ce]' : 'bg-amber-400/[.08] text-amber-200'}`}>{quiz.published ? 'TERBIT' : 'DRAFT'}</span></div><p className="mt-1 line-clamp-2 whitespace-pre-wrap text-[10px] leading-5 text-muted">{quiz.instructions || 'Tanpa instruksi tambahan.'}</p><p className="mt-2 text-[9px] text-[#7b818b]">{attempts.length} percobaan · {pendingCount} perlu ditinjau</p></div></div><div className="flex flex-wrap justify-end gap-1 border-b border-line px-4 py-2"><button className="rounded-lg p-2 text-muted hover:bg-white/[.06] hover:text-white" onClick={onEdit} disabled={attempts.length > 0} title={attempts.length ? 'Kuis terkunci setelah ada percobaan siswa' : 'Edit kuis'} aria-label="Edit kuis"><Pencil size={14} /></button><button className="rounded-lg p-2 text-muted hover:bg-white/[.06] hover:text-white" onClick={onToggle} aria-label={quiz.published ? 'Tarik kuis' : 'Terbitkan kuis'} title={quiz.published ? 'Tarik publikasi' : 'Terbitkan'}>{quiz.published ? <EyeOff size={14} /> : <Eye size={14} />}</button><button className="rounded-lg p-2 text-muted hover:bg-red-500/10 hover:text-red-200 disabled:opacity-40" onClick={onDelete} disabled={attempts.length > 0} title={attempts.length ? 'Tidak dapat dihapus setelah ada percobaan' : 'Hapus kuis'} aria-label="Hapus kuis"><Trash2 size={14} /></button></div><div className="p-4"><button onClick={() => setShowReview((open) => !open)} className="flex w-full items-center justify-between text-left"><span><span className="block text-xs font-bold text-white">Percobaan siswa</span><span className="mt-1 block text-[9px] text-muted">Tinjau jawaban dan tetapkan nilai/feedback</span></span><span className="rounded-lg border border-line px-2.5 py-1.5 text-[9px] font-semibold text-[#c7cbd1]">{showReview ? 'Tutup' : 'Buka'}</span></button>{showReview ? <div className="mt-3 space-y-3">{attempts.length ? attempts.map((item) => <QuizReviewCard key={item.attempt.id} record={item} onSave={onReview} />) : <p className="rounded-xl border border-dashed border-line p-4 text-center text-[10px] text-muted">Belum ada percobaan kuis.</p>}</div> : null}</div></Card>;
}

function QuizReviewCard({ record, onSave }: { record: TeacherQuizAttemptRecord; onSave: (attemptId: string, score: number, feedback: string) => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const [questions, setQuestions] = useState<LmsQuizQuestion[]>([]);
  const [keys, setKeys] = useState<QuizQuestionDraft[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [score, setScore] = useState(String(record.attempt.score ?? ''));
  const [feedback, setFeedback] = useState(record.attempt.feedback ?? '');
  const [saving, setSaving] = useState(false);
  const { notify } = useToast();

  async function toggle() {
    const next = !open; setOpen(next);
    if (!next || questions.length) return;
    setLoading(true); setError('');
    try {
      const [questionRows, answerKeys] = await Promise.all([listQuizQuestions(record.attempt.quiz_id), getQuizDraft(record.attempt.quiz_id)]);
      setQuestions(questionRows); setKeys(answerKeys);
    } catch (cause) { setError(errorMessage(cause)); }
    finally { setLoading(false); }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const parsed = Number(score);
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > 100) { notify('Nilai akhir harus 0–100.', 'error'); return; }
    setSaving(true);
    try { await onSave(record.attempt.id, parsed, feedback); }
    finally { setSaving(false); }
  }

  const answers = record.attempt.answers && typeof record.attempt.answers === 'object' && !Array.isArray(record.attempt.answers) ? record.attempt.answers as Record<string, Json> : {};
  return <article className="rounded-xl border border-line bg-[#101215] p-3"><button onClick={() => void toggle()} className="flex w-full items-center justify-between gap-3 text-left"><span className="min-w-0"><span className="block truncate text-[10px] font-bold text-white">{record.studentName}</span><span className="mt-1 block text-[8px] text-muted">Dikirim {formatDate(record.attempt.submitted_at)} · {record.attempt.status === 'reviewed' ? 'Ditinjau' : 'Menunggu review'}</span></span><span className={`rounded-md px-2 py-1 text-[8px] font-bold ${record.attempt.status === 'reviewed' ? 'bg-mint/[.08] text-[#a8e0ce]' : 'bg-amber-400/[.08] text-amber-200'}`}>{record.attempt.score === null ? 'NILAI —' : `${record.attempt.score}/100`}</span></button>{open ? <div className="mt-3 border-t border-line pt-3">{loading ? <p className="text-[10px] text-muted">Memuat jawaban…</p> : error ? <FieldError>{error}</FieldError> : <form onSubmit={submit} className="space-y-3">{questions.map((question, index) => { const value = answers[question.id]; const key = keys[index]; const options = Array.isArray(question.options) ? question.options.filter((item): item is string => typeof item === 'string') : []; const answerLabel = question.question_type === 'single_choice' && typeof value === 'number' ? options[value] ?? `Opsi ${value + 1}` : typeof value === 'string' ? value : 'Tidak dijawab'; const reference = key?.question_type === 'single_choice' && key.answer !== null ? options[key.answer] ?? `Opsi ${key.answer + 1}` : key?.reference_answer || ''; return <div key={question.id} className="rounded-lg border border-line bg-black/10 p-3"><p className="text-[10px] font-semibold leading-5 text-white">{index + 1}. {question.prompt}</p><p className="mt-2 text-[9px] leading-4 text-[#c8ccd2]"><span className="font-bold text-[#9096a0]">Jawaban siswa: </span>{answerLabel}</p>{reference ? <p className="mt-1 text-[9px] leading-4 text-[#a8e0ce]"><span className="font-bold">Referensi Guru: </span>{reference}</p> : null}</div>;})}<div><label className="label" htmlFor={`quiz-score-${record.attempt.id}`}>Nilai akhir · ditetapkan Guru (0–100)</label><input id={`quiz-score-${record.attempt.id}`} type="number" className="field py-2.5" value={score} onChange={(event) => setScore(event.target.value)} min={0} max={100} step={0.01} required /></div><div><label className="label" htmlFor={`quiz-feedback-${record.attempt.id}`}>Feedback Guru</label><textarea id={`quiz-feedback-${record.attempt.id}`} className="field min-h-20 resize-y" value={feedback} onChange={(event) => setFeedback(event.target.value)} maxLength={10000} /></div><div className="flex justify-end"><Button type="submit" variant="primary" disabled={saving} icon={<Send size={13} />}>{saving ? 'Menyimpan…' : record.attempt.status === 'reviewed' ? 'Perbarui feedback' : 'Simpan review'}</Button></div></form>}</div> : null}</article>;
}

function StudentQuizCard({ quiz, attempt, onStart }: { quiz: LmsQuiz; attempt: LmsQuizAttempt | null; onStart: () => void }) {
  return <Card className="overflow-hidden"><div className="flex items-start gap-3 p-4"><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-accent/15 bg-accent/[.07] text-accent"><ClipboardCheck size={17} /></div><div className="min-w-0 flex-1"><h3 className="text-sm font-bold text-white">{quiz.title}</h3><p className="mt-1 whitespace-pre-wrap text-[10px] leading-5 text-muted">{quiz.instructions || 'Tidak ada instruksi tambahan.'}</p></div></div>{attempt ? <div className="border-t border-line p-4"><div className="flex items-center justify-between gap-3"><div><p className="text-[10px] font-bold text-white">{attempt.status === 'reviewed' ? 'Review Guru tersedia' : 'Jawaban sudah dikirim'}</p><p className="mt-1 text-[9px] text-muted">Dikirim {formatDate(attempt.submitted_at)}</p></div><span className={`rounded-full px-2.5 py-1 text-[9px] font-bold ${attempt.score === null ? 'bg-amber-400/[.08] text-amber-200' : 'bg-mint/[.08] text-[#a8e0ce]'}`}>{attempt.score === null ? 'Menunggu nilai' : `Nilai ${attempt.score}/100`}</span></div>{attempt.feedback ? <p className="mt-3 whitespace-pre-wrap rounded-xl border border-line bg-[#0d0f12] p-3 text-[10px] leading-5 text-[#c5c9d0]"><span className="font-bold text-white">Feedback Guru: </span>{attempt.feedback}</p> : null}<p className="mt-3 text-[9px] text-[#737984]">Satu percobaan per kuis; nilai final ditetapkan Guru.</p></div> : <div className="flex items-center justify-between gap-3 border-t border-line p-4"><span className="text-[9px] leading-4 text-muted">Kunci jawaban tidak ditampilkan. Guru akan meninjau jawaban sebelum menetapkan nilai.</span><Button variant="primary" onClick={onStart} icon={<Send size={13} />}>Mulai kuis</Button></div>}</Card>;
}
