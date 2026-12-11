import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { FieldError, Button } from '../Ui';
import { listQuizQuestions } from '../../lib/lms';
import type { Assignment, CurriculumDocument, CurriculumKind, LearningModule, Lesson, LessonResource, LmsQuiz, LmsQuizQuestion, QuizQuestionDraft, Subject } from '../../types/lms';

const CURRICULUM_LABELS: Record<CurriculumKind, string> = {
  cp: 'Capaian Pembelajaran (CP)',
  tp: 'Tujuan Pembelajaran (TP)',
  atp: 'Alur Tujuan Pembelajaran (ATP)',
  modul_ajar: 'Modul Ajar',
  asesmen: 'Asesmen',
  proyek: 'Proyek',
};

const FILE_ACCEPT = '.pdf,.txt,.md,.jpg,.jpeg,.png,.webp,.mp4,.mp3,.wav,.m4a,.doc,.docx,.xls,.xlsx,.ppt,.pptx';

export function Modal({ eyebrow, title, description, onClose, children, wide = false }: { eyebrow: string; title: string; description: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  return <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-5" onMouseDown={(event) => { if (event.currentTarget === event.target) onClose(); }}><section role="dialog" aria-modal="true" aria-labelledby="lms-dialog-title" className={`flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-2xl border border-line bg-[#15171b] shadow-panel sm:rounded-2xl ${wide ? 'max-w-3xl' : 'max-w-xl'}`}><div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4 sm:px-6"><div className="min-w-0"><p className="eyebrow">{eyebrow}</p><h2 id="lms-dialog-title" className="mt-2 text-lg font-bold text-white">{title}</h2><p className="mt-1 text-[11px] leading-5 text-muted">{description}</p></div><button type="button" className="shrink-0 rounded-lg p-2 text-muted hover:bg-white/[.06] hover:text-white" onClick={onClose} aria-label="Tutup dialog"><X size={17} /></button></div><div className="scrollbar-dark overflow-y-auto px-5 py-5 sm:px-6">{children}</div></section></div>;
}

function FormFooter({ busy, onClose, submitLabel = 'Simpan' }: { busy: boolean; onClose: () => void; submitLabel?: string }) {
  return <div className="flex justify-end gap-2 border-t border-line pt-4"><Button type="button" onClick={onClose} disabled={busy}>Batal</Button><Button type="submit" variant="primary" disabled={busy}>{busy ? 'Menyimpan…' : submitLabel}</Button></div>;
}

export function SubjectEditor({ value, busy, onClose, onSave }: { value: Subject | null; busy: boolean; onClose: () => void; onSave: (draft: { name: string; code: string; description: string }) => void }) {
  const [name, setName] = useState(value?.name ?? '');
  const [code, setCode] = useState(value?.code ?? '');
  const [description, setDescription] = useState(value?.description ?? '');
  const [error, setError] = useState('');
  function submit(event: FormEvent) {
    event.preventDefault();
    if (name.trim().length < 2) return setError('Nama mata pelajaran minimal 2 karakter.');
    setError(''); onSave({ name, code, description });
  }
  return <Modal eyebrow="KURIKULUM · MAPEL" title={value ? 'Perbarui mata pelajaran' : 'Tambah mata pelajaran'} description="Mata pelajaran terikat pada kelas ini. Struktur berikutnya dapat ditambah atau diubah kapan saja." onClose={onClose}><form className="space-y-4" onSubmit={submit}><div><label className="label" htmlFor="subject-name">Nama mata pelajaran *</label><input id="subject-name" className="field" value={name} onChange={(event) => setName(event.target.value)} required minLength={2} maxLength={120} placeholder="Contoh: Dasar-Dasar Desain Komunikasi Visual" /></div><div><label className="label" htmlFor="subject-code">Kode</label><input id="subject-code" className="field" value={code} onChange={(event) => setCode(event.target.value)} maxLength={24} placeholder="Contoh: DDKV" /></div><div><label className="label" htmlFor="subject-description">Deskripsi</label><textarea id="subject-description" className="field min-h-24 resize-y" value={description} onChange={(event) => setDescription(event.target.value)} maxLength={3000} placeholder="Ruang lingkup dan konteks mata pelajaran" /></div>{error ? <FieldError>{error}</FieldError> : null}<FormFooter busy={busy} onClose={onClose} /></form></Modal>;
}

export function CurriculumEditor({ value, subjectId, kind, busy, onClose, onSave }: { value: CurriculumDocument | null; subjectId: string; kind: CurriculumKind; busy: boolean; onClose: () => void; onSave: (draft: { subjectId: string; kind: CurriculumKind; title: string; content_text: string; change_note: string; published: boolean }) => void }) {
  const [title, setTitle] = useState(value?.title ?? '');
  const [content, setContent] = useState(value?.content_text ?? '');
  const [changeNote, setChangeNote] = useState('');
  const [published, setPublished] = useState(value?.published ?? false);
  const [error, setError] = useState('');
  function submit(event: FormEvent) {
    event.preventDefault();
    if (title.trim().length < 2) return setError('Judul minimal 2 karakter.');
    if (!content.trim()) return setError('Isi dokumen wajib diisi.');
    if (value && !changeNote.trim()) return setError('Tuliskan catatan perubahan untuk versi baru.');
    setError(''); onSave({ subjectId, kind, title, content_text: content, change_note: changeNote, published });
  }
  const kindLabel = CURRICULUM_LABELS[kind];
  return <Modal eyebrow="KURIKULUM · VERSI" title={value ? `Versi baru · ${kindLabel}` : `Tambah · ${kindLabel}`} description={value ? `Versi ${value.version} tetap tersimpan sebagai riwayat. Simpanan ini membuat versi berikutnya, bukan menimpa dokumen lama.` : 'Buat dokumen kurikulum yang dapat diperbarui dengan versi baru.'} onClose={onClose} wide><form className="space-y-4" onSubmit={submit}><div><label className="label" htmlFor="curriculum-title">Judul *</label><input id="curriculum-title" className="field" value={title} onChange={(event) => setTitle(event.target.value)} required maxLength={160} placeholder={`Contoh: ${kindLabel} · Semester 1`} /></div><div><label className="label" htmlFor="curriculum-content">Isi dokumen *</label><textarea id="curriculum-content" className="field min-h-52 resize-y leading-6" value={content} onChange={(event) => setContent(event.target.value)} required maxLength={50000} placeholder="Tulis kompetensi, tujuan, alur, langkah ajar, kriteria asesmen, atau rincian proyek…" /></div>{value ? <div><label className="label" htmlFor="curriculum-change-note">Catatan perubahan *</label><input id="curriculum-change-note" className="field" value={changeNote} onChange={(event) => setChangeNote(event.target.value)} maxLength={1000} placeholder="Contoh: menyesuaikan urutan TP dengan kalender praktik" required /></div> : null}<label className="flex items-start gap-3 rounded-xl border border-line bg-[#0d0f12] p-3"><input type="checkbox" className="mt-0.5 accent-orange-500" checked={published} onChange={(event) => setPublished(event.target.checked)} /><span><span className="block text-xs font-semibold text-white">Tampilkan ke siswa</span><span className="mt-1 block text-[10px] leading-4 text-muted">Hanya versi terkini yang dipublikasikan terlihat oleh siswa kelas ini.</span></span></label>{error ? <FieldError>{error}</FieldError> : null}<FormFooter busy={busy} onClose={onClose} submitLabel={value ? 'Simpan versi baru' : 'Simpan dokumen'} /></form></Modal>;
}

export function ModuleEditor({ value, subjects, defaultSubjectId, busy, onClose, onSave }: { value: LearningModule | null; subjects: Subject[]; defaultSubjectId: string; busy: boolean; onClose: () => void; onSave: (draft: { subjectId: string; title: string; summary: string; position: number; published: boolean }) => void }) {
  const [subjectId, setSubjectId] = useState(value?.subject_id ?? defaultSubjectId);
  const [title, setTitle] = useState(value?.title ?? '');
  const [summary, setSummary] = useState(value?.summary ?? '');
  const [position, setPosition] = useState(value?.position ?? 0);
  const [published, setPublished] = useState(value?.published ?? false);
  const [error, setError] = useState('');
  function submit(event: FormEvent) {
    event.preventDefault();
    if (!subjectId) return setError('Pilih mata pelajaran.');
    if (title.trim().length < 2) return setError('Judul modul minimal 2 karakter.');
    setError(''); onSave({ subjectId, title, summary, position, published });
  }
  return <Modal eyebrow="MATERI · MODUL" title={value ? 'Perbarui modul ajar' : 'Tambah modul ajar'} description="Atur urutan, ringkasan, dan visibilitas modul per kelas." onClose={onClose}><form className="space-y-4" onSubmit={submit}><div><label className="label" htmlFor="module-subject">Mata pelajaran *</label><select id="module-subject" className="field" value={subjectId} onChange={(event) => setSubjectId(event.target.value)} required>{subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.name}</option>)}</select></div><div><label className="label" htmlFor="module-title">Nama modul *</label><input id="module-title" className="field" value={title} onChange={(event) => setTitle(event.target.value)} required minLength={2} maxLength={160} /></div><div><label className="label" htmlFor="module-summary">Ringkasan</label><textarea id="module-summary" className="field min-h-24 resize-y" value={summary} onChange={(event) => setSummary(event.target.value)} maxLength={4000} /></div><div><label className="label" htmlFor="module-position">Urutan</label><input id="module-position" type="number" className="field" value={position} onChange={(event) => setPosition(Number(event.target.value))} min={0} max={10000} /></div><PublishToggle checked={published} onChange={setPublished} label="Terbitkan modul untuk siswa" /><>{error ? <FieldError>{error}</FieldError> : null}</><FormFooter busy={busy} onClose={onClose} /></form></Modal>;
}

export function LessonEditor({ value, modules, defaultModuleId, busy, onClose, onSave }: { value: Lesson | null; modules: LearningModule[]; defaultModuleId: string; busy: boolean; onClose: () => void; onSave: (draft: { moduleId: string; title: string; summary: string; contentText: string; estimatedMinutes: number; position: number; published: boolean }) => void }) {
  const [moduleId, setModuleId] = useState(value?.module_id ?? defaultModuleId);
  const [title, setTitle] = useState(value?.title ?? '');
  const [summary, setSummary] = useState(value?.summary ?? '');
  const [contentText, setContentText] = useState(value?.content_text ?? '');
  const [estimatedMinutes, setEstimatedMinutes] = useState(value?.estimated_minutes ?? 10);
  const [position, setPosition] = useState(value?.position ?? 0);
  const [published, setPublished] = useState(value?.published ?? false);
  const [error, setError] = useState('');
  function submit(event: FormEvent) {
    event.preventDefault();
    if (!moduleId) return setError('Pilih modul.');
    if (title.trim().length < 2) return setError('Judul materi minimal 2 karakter.');
    if (estimatedMinutes < 1 || estimatedMinutes > 600) return setError('Durasi belajar harus 1–600 menit.');
    setError(''); onSave({ moduleId, title, summary, contentText, estimatedMinutes, position, published });
  }
  return <Modal eyebrow="MATERI · LESSON" title={value ? 'Perbarui materi' : 'Tambah materi'} description="Materi ditampilkan hanya setelah lesson dan modul diterbitkan." onClose={onClose} wide><form className="space-y-4" onSubmit={submit}><div><label className="label" htmlFor="lesson-module">Modul *</label><select id="lesson-module" className="field" value={moduleId} onChange={(event) => setModuleId(event.target.value)} required>{modules.map((module) => <option key={module.id} value={module.id}>{module.title}</option>)}</select></div><div><label className="label" htmlFor="lesson-title">Judul materi *</label><input id="lesson-title" className="field" value={title} onChange={(event) => setTitle(event.target.value)} required maxLength={160} /></div><div><label className="label" htmlFor="lesson-summary">Ringkasan</label><textarea id="lesson-summary" className="field min-h-20 resize-y" value={summary} onChange={(event) => setSummary(event.target.value)} maxLength={4000} /></div><div><label className="label" htmlFor="lesson-content">Konten materi</label><textarea id="lesson-content" className="field min-h-44 resize-y leading-6" value={contentText} onChange={(event) => setContentText(event.target.value)} maxLength={100000} placeholder="Tulis penjelasan, langkah praktik, instruksi, atau catatan untuk siswa." /></div><div className="grid gap-4 sm:grid-cols-2"><div><label className="label" htmlFor="lesson-duration">Estimasi menit</label><input id="lesson-duration" type="number" className="field" value={estimatedMinutes} onChange={(event) => setEstimatedMinutes(Number(event.target.value))} min={1} max={600} /></div><div><label className="label" htmlFor="lesson-position">Urutan</label><input id="lesson-position" type="number" className="field" value={position} onChange={(event) => setPosition(Number(event.target.value))} min={0} max={10000} /></div></div><PublishToggle checked={published} onChange={setPublished} label="Terbitkan materi untuk siswa" />{error ? <FieldError>{error}</FieldError> : null}<FormFooter busy={busy} onClose={onClose} /></form></Modal>;
}

export interface ResourceDraft {
  lessonId: string;
  title: string;
  description: string;
  resourceType: 'link' | 'file';
  url: string;
  file: File | null;
}

export function ResourceEditor({ value, lessons, defaultLessonId, busy, onClose, onSave }: { value: LessonResource | null; lessons: Lesson[]; defaultLessonId: string; busy: boolean; onClose: () => void; onSave: (draft: ResourceDraft) => void }) {
  const [lessonId, setLessonId] = useState(value?.lesson_id ?? defaultLessonId);
  const [title, setTitle] = useState(value?.title ?? '');
  const [description, setDescription] = useState(value?.description ?? '');
  const [resourceType, setResourceType] = useState<'link' | 'file'>(value?.resource_type ?? 'link');
  const [url, setUrl] = useState(value?.url ?? '');
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState('');
  function submit(event: FormEvent) {
    event.preventDefault();
    if (!lessonId) return setError('Pilih materi.');
    if (title.trim().length < 1) return setError('Judul sumber belajar wajib diisi.');
    if (resourceType === 'link') {
      try { if (new URL(url).protocol !== 'https:') return setError('Tautan harus menggunakan HTTPS.'); }
      catch { return setError('Tautan tidak valid.'); }
    } else if (!value && !file) return setError('Pilih file yang akan diunggah.');
    setError(''); onSave({ lessonId, title, description, resourceType, url, file });
  }
  return <Modal eyebrow="MATERI · SUMBER" title={value ? 'Perbarui sumber belajar' : 'Tambah sumber belajar'} description={value ? 'Metadata file tersimpan secara privat. File yang ada tidak diganti dari dialog ini.' : 'Sumber dibuat unpublished; Guru memilih kapan siswa dapat mengaksesnya.'} onClose={onClose}><form className="space-y-4" onSubmit={submit}><div><label className="label" htmlFor="resource-lesson">Materi *</label><select id="resource-lesson" className="field" value={lessonId} onChange={(event) => setLessonId(event.target.value)} required disabled={Boolean(value)}>{lessons.map((lesson) => <option key={lesson.id} value={lesson.id}>{lesson.title}</option>)}</select></div><div><label className="label" htmlFor="resource-title">Judul sumber *</label><input id="resource-title" className="field" value={title} onChange={(event) => setTitle(event.target.value)} required maxLength={160} /></div><div><label className="label" htmlFor="resource-description">Keterangan</label><textarea id="resource-description" className="field min-h-20 resize-y" value={description} onChange={(event) => setDescription(event.target.value)} maxLength={3000} /></div>{!value ? <fieldset><legend className="label">Jenis sumber *</legend><div className="grid grid-cols-2 gap-2">{(['link','file'] as const).map((kind) => <button type="button" key={kind} onClick={() => setResourceType(kind)} className={`rounded-xl border px-3 py-2.5 text-left text-xs font-semibold ${resourceType === kind ? 'border-accent/50 bg-accent/[.08] text-white' : 'border-line bg-[#0d0f12] text-muted'}`}>{kind === 'link' ? 'Tautan HTTPS' : 'File privat'}</button>)}</div></fieldset> : null}{resourceType === 'link' ? <div><label className="label" htmlFor="resource-url">URL HTTPS *</label><input id="resource-url" type="url" className="field" value={url} onChange={(event) => setUrl(event.target.value)} required placeholder="https://…" /></div> : <div><label className="label" htmlFor="resource-file">File · maks. 50 MB {!value ? '*' : ''}</label><input id="resource-file" type="file" accept={FILE_ACCEPT} className="field file:mr-3 file:rounded-lg file:border-0 file:bg-white/[.08] file:px-3 file:py-2 file:text-xs file:font-semibold file:text-white" onChange={(event) => setFile(event.target.files?.[0] ?? null)} required={!value} />{value?.storage_path ? <p className="mt-2 text-[10px] text-muted">File saat ini tersimpan privat. Perubahan hanya mengubah judul/keterangan.</p> : null}</div>}{error ? <FieldError>{error}</FieldError> : null}<FormFooter busy={busy} onClose={onClose} /></form></Modal>;
}

export function AssignmentEditor({ value, lessons, busy, onClose, onSave }: { value: Assignment | null; lessons: Lesson[]; busy: boolean; onClose: () => void; onSave: (draft: { lessonId: string | null; title: string; instructions: string; dueAt: string | null; rubric: string[]; published: boolean }) => void }) {
  const [lessonId, setLessonId] = useState(value?.lesson_id ?? '');
  const [title, setTitle] = useState(value?.title ?? '');
  const [instructions, setInstructions] = useState(value?.instructions ?? '');
  const [dueAt, setDueAt] = useState(toLocalDateTime(value?.due_at ?? null));
  const [rubric, setRubric] = useState(jsonStringList(value?.rubric));
  const [published, setPublished] = useState(value?.published ?? false);
  const [error, setError] = useState('');
  function submit(event: FormEvent) {
    event.preventDefault();
    if (title.trim().length < 2) return setError('Judul tugas minimal 2 karakter.');
    setError(''); onSave({ lessonId: lessonId || null, title, instructions, dueAt: dueAt ? new Date(dueAt).toISOString() : null, rubric: rubric.split('\n').map((item) => item.trim()).filter(Boolean), published });
  }
  return <Modal eyebrow="ASESMEN · TUGAS" title={value ? 'Perbarui tugas' : 'Buat tugas'} description="Feedback dan nilai akhir ditetapkan Guru. Rubrik disimpan sebagai kriteria penilaian yang dapat disesuaikan." onClose={onClose} wide><form className="space-y-4" onSubmit={submit}><div><label className="label" htmlFor="assignment-title">Judul tugas *</label><input id="assignment-title" className="field" value={title} onChange={(event) => setTitle(event.target.value)} required maxLength={160} /></div><div><label className="label" htmlFor="assignment-instructions">Instruksi *</label><textarea id="assignment-instructions" className="field min-h-32 resize-y leading-6" value={instructions} onChange={(event) => setInstructions(event.target.value)} maxLength={10000} placeholder="Brief, spesifikasi file, alur kerja, dan cara pengumpulan" required /></div><div className="grid gap-4 sm:grid-cols-2"><div><label className="label" htmlFor="assignment-lesson">Terkait materi</label><select id="assignment-lesson" className="field" value={lessonId} onChange={(event) => setLessonId(event.target.value)}><option value="">Tidak dikaitkan ke materi</option>{lessons.map((lesson) => <option key={lesson.id} value={lesson.id}>{lesson.title}</option>)}</select></div><div><label className="label" htmlFor="assignment-due">Tenggat waktu</label><input id="assignment-due" type="datetime-local" className="field" value={dueAt} onChange={(event) => setDueAt(event.target.value)} /></div></div><div><label className="label" htmlFor="assignment-rubric">Rubrik · satu kriteria per baris</label><textarea id="assignment-rubric" className="field min-h-24 resize-y" value={rubric} onChange={(event) => setRubric(event.target.value)} maxLength={5000} placeholder={'Contoh:\nKesesuaian brief\nKualitas eksekusi visual\nKelengkapan file sumber'} /></div><PublishToggle checked={published} onChange={setPublished} label="Terbitkan tugas untuk siswa" />{error ? <FieldError>{error}</FieldError> : null}<FormFooter busy={busy} onClose={onClose} /></form></Modal>;
}

export interface QuizDraftInput {
  lessonId: string | null;
  title: string;
  instructions: string;
  published: boolean;
  questions: QuizQuestionDraft[];
}

export function QuizEditor({ value, initialQuestions, lessons, busy, onClose, onSave }: { value: LmsQuiz | null; initialQuestions: QuizQuestionDraft[]; lessons: Lesson[]; busy: boolean; onClose: () => void; onSave: (draft: QuizDraftInput) => void }) {
  const [title, setTitle] = useState(value?.title ?? '');
  const [instructions, setInstructions] = useState(value?.instructions ?? '');
  const [lessonId, setLessonId] = useState(value?.lesson_id ?? '');
  const [published, setPublished] = useState(value?.published ?? false);
  const [questions, setQuestions] = useState<QuizQuestionDraft[]>(initialQuestions.length ? initialQuestions : [newQuestion()]);
  const [error, setError] = useState('');
  function updateQuestion(index: number, next: QuizQuestionDraft) { setQuestions((current) => current.map((question, itemIndex) => itemIndex === index ? next : question)); }
  function removeQuestion(index: number) { setQuestions((current) => current.filter((_, itemIndex) => itemIndex !== index)); }
  function submit(event: FormEvent) {
    event.preventDefault();
    if (title.trim().length < 2) return setError('Judul kuis minimal 2 karakter.');
    if (questions.length < 1 || questions.length > 50) return setError('Kuis harus memiliki 1–50 pertanyaan.');
    if (questions.some((question) => question.prompt.trim().length < 2)) return setError('Setiap pertanyaan wajib memiliki prompt.');
    if (questions.some((question) => !Number.isFinite(question.points) || question.points <= 0)) return setError('Poin tiap pertanyaan harus lebih besar dari 0.');
    if (questions.some((question) => question.question_type === 'single_choice' && (question.options.filter((option) => option.trim()).length < 2 || question.answer === null || question.answer >= question.options.length))) return setError('Pilihan ganda memerlukan 2–6 opsi dan satu kunci jawaban.');
    setError(''); onSave({ lessonId: lessonId || null, title, instructions, published, questions });
  }
  return <Modal eyebrow="ASESMEN · QUIZ BUILDER" title={value ? 'Perbarui kuis' : 'Buat kuis'} description="Kunci jawaban disimpan terpisah dan hanya Guru yang berwenang dapat membacanya. Percobaan siswa mengirim jawaban tanpa nilai otomatis." onClose={onClose} wide><form className="space-y-5" onSubmit={submit}><div className="grid gap-4 sm:grid-cols-2"><div><label className="label" htmlFor="quiz-title">Judul kuis *</label><input id="quiz-title" className="field" value={title} onChange={(event) => setTitle(event.target.value)} required maxLength={160} /></div><div><label className="label" htmlFor="quiz-lesson">Terkait materi</label><select id="quiz-lesson" className="field" value={lessonId} onChange={(event) => setLessonId(event.target.value)}><option value="">Tidak dikaitkan ke materi</option>{lessons.map((lesson) => <option key={lesson.id} value={lesson.id}>{lesson.title}</option>)}</select></div></div><div><label className="label" htmlFor="quiz-instructions">Instruksi</label><textarea id="quiz-instructions" className="field min-h-20 resize-y" value={instructions} onChange={(event) => setInstructions(event.target.value)} maxLength={5000} /></div><div className="space-y-3">{questions.map((question, index) => <QuestionDraftCard key={index} question={question} index={index} onChange={(next) => updateQuestion(index, next)} onRemove={() => removeQuestion(index)} canRemove={questions.length > 1} />)}</div><Button type="button" variant="secondary" disabled={questions.length >= 50} onClick={() => setQuestions((current) => [...current, newQuestion()])} icon={<Plus size={14} />}>Tambah pertanyaan</Button><PublishToggle checked={published} onChange={setPublished} label="Terbitkan kuis untuk siswa" />{error ? <FieldError>{error}</FieldError> : null}<FormFooter busy={busy} onClose={onClose} submitLabel={value ? 'Simpan perubahan' : 'Simpan kuis'} /></form></Modal>;
}

function QuestionDraftCard({ question, index, onChange, onRemove, canRemove }: { question: QuizQuestionDraft; index: number; onChange: (question: QuizQuestionDraft) => void; onRemove: () => void; canRemove: boolean }) {
  function switchType(type: QuizQuestionDraft['question_type']) {
    onChange({ ...question, question_type: type, options: type === 'single_choice' ? (question.options.length >= 2 ? question.options : ['', '']) : [], answer: type === 'single_choice' ? (question.answer ?? 0) : null });
  }
  return <section className="rounded-2xl border border-line bg-[#101215] p-4 sm:p-5"><div className="mb-4 flex items-center justify-between gap-3"><div><p className="text-xs font-bold text-white">Pertanyaan {index + 1}</p><p className="mt-1 text-[10px] text-muted">Kunci jawaban hanya dapat dibaca oleh pengajar.</p></div><button type="button" disabled={!canRemove} onClick={onRemove} className="rounded-lg p-2 text-muted hover:bg-red-500/10 hover:text-red-200 disabled:opacity-40" aria-label={`Hapus pertanyaan ${index + 1}`}><Trash2 size={15} /></button></div><div className="space-y-4"><div><label className="label" htmlFor={`question-type-${index}`}>Jenis pertanyaan</label><select id={`question-type-${index}`} className="field" value={question.question_type} onChange={(event) => switchType(event.target.value as QuizQuestionDraft['question_type'])}><option value="single_choice">Pilihan ganda</option><option value="short_answer">Jawaban singkat · ditinjau Guru</option></select></div><div><label className="label" htmlFor={`question-prompt-${index}`}>Prompt *</label><textarea id={`question-prompt-${index}`} className="field min-h-20 resize-y" value={question.prompt} onChange={(event) => onChange({ ...question, prompt: event.target.value })} required maxLength={4000} /></div>{question.question_type === 'single_choice' ? <div className="space-y-2"><p className="label mb-0">Opsi · pilih satu kunci</p>{question.options.map((option, optionIndex) => <div key={optionIndex} className="flex items-center gap-2"><input type="radio" name={`answer-${index}`} checked={question.answer === optionIndex} onChange={() => onChange({ ...question, answer: optionIndex })} aria-label={`Set opsi ${optionIndex + 1} sebagai jawaban benar`} className="accent-orange-500" /><input className="field py-2.5 text-xs" value={option} onChange={(event) => { const options = [...question.options]; options[optionIndex] = event.target.value; onChange({ ...question, options }); }} placeholder={`Opsi ${optionIndex + 1}`} maxLength={500} /><button type="button" className="rounded-md p-1.5 text-muted hover:text-red-200 disabled:opacity-30" onClick={() => { const options = question.options.filter((_, itemIndex) => itemIndex !== optionIndex); let answer = question.answer; if (answer !== null) answer = answer === optionIndex ? null : answer > optionIndex ? answer - 1 : answer; onChange({ ...question, options, answer }); }} disabled={question.options.length <= 2} aria-label={`Hapus opsi ${optionIndex + 1}`}><X size={14} /></button></div>)}<Button type="button" variant="quiet" disabled={question.options.length >= 6} onClick={() => onChange({ ...question, options: [...question.options, ''] })} icon={<Plus size={13} />}>Tambah opsi</Button>{question.answer === null ? <p className="text-[10px] text-amber-200">Pilih radio untuk menetapkan kunci jawaban.</p> : null}</div> : <div><label className="label" htmlFor={`reference-answer-${index}`}>Referensi jawaban untuk peninjau</label><textarea id={`reference-answer-${index}`} className="field min-h-20 resize-y" value={question.reference_answer} onChange={(event) => onChange({ ...question, reference_answer: event.target.value })} maxLength={4000} placeholder="Acuan/kata kunci; nilai tetap diberikan Guru setelah meninjau." /></div>}<div className="max-w-xs"><label className="label" htmlFor={`question-points-${index}`}>Bobot poin (metadata)</label><input id={`question-points-${index}`} type="number" className="field" value={question.points} onChange={(event) => onChange({ ...question, points: Number(event.target.value) })} min={0.01} max={1000} step={0.01} /></div></div></section>;
}

export function QuizAttemptDialog({ quiz, onClose, onSubmit }: { quiz: LmsQuiz; onClose: () => void; onSubmit: (answers: Record<string, string | number>) => void }) {
  const [questions, setQuestions] = useState<LmsQuizQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, string | number>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    let alive = true;
    void listQuizQuestions(quiz.id).then((rows) => { if (alive) setQuestions(rows); }).catch((cause) => { if (alive) setError(cause instanceof Error ? cause.message : 'Pertanyaan belum dapat dimuat.'); }).finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [quiz.id]);
  function submit(event: FormEvent) {
    event.preventDefault();
    if (!questions.length) return setError('Kuis tidak memiliki pertanyaan yang dapat dijawab.');
    const missing = questions.some((question) => answers[question.id] === undefined || (typeof answers[question.id] === 'string' && !String(answers[question.id]).trim()));
    if (missing) return setError('Jawab semua pertanyaan sebelum mengirim.');
    if (!window.confirm('Kirim jawaban kuis? Setelah dikirim, jawaban tidak dapat diubah. Nilai akhir ditetapkan Guru setelah peninjauan.')) return;
    setError(''); onSubmit(answers);
  }
  return <Modal eyebrow="ASESMEN · PERCOBAAN SISWA" title={quiz.title} description="Jawaban dikirim ke kelas Anda. Kunci tidak ditampilkan; jawaban singkat dan nilai akhir ditinjau Guru." onClose={onClose} wide>{loading ? <p className="text-sm text-muted">Memuat pertanyaan…</p> : error && !questions.length ? <FieldError>{error}</FieldError> : <form className="space-y-5" onSubmit={submit}><p className="whitespace-pre-wrap rounded-xl border border-line bg-[#101215] p-4 text-xs leading-6 text-[#b7bbc3]">{quiz.instructions || 'Tidak ada instruksi tambahan.'}</p>{questions.map((question, index) => { const options = Array.isArray(question.options) ? question.options.filter((item): item is string => typeof item === 'string') : []; return <fieldset key={question.id} className="rounded-2xl border border-line bg-[#101215] p-4 sm:p-5"><legend className="px-2 text-xs font-bold text-white">{index + 1}. {question.prompt}</legend>{question.question_type === 'single_choice' ? <div className="mt-2 space-y-2">{options.map((option, optionIndex) => <label key={optionIndex} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-xs leading-5 ${answers[question.id] === optionIndex ? 'border-accent/40 bg-accent/[.07] text-white' : 'border-line text-[#c6cad0]'}`}><input type="radio" name={`attempt-${question.id}`} checked={answers[question.id] === optionIndex} onChange={() => setAnswers((current) => ({ ...current, [question.id]: optionIndex }))} className="mt-0.5 accent-orange-500" />{option}</label>)}</div> : <div className="mt-2"><label className="sr-only" htmlFor={`attempt-answer-${question.id}`}>Jawaban {index + 1}</label><textarea id={`attempt-answer-${question.id}`} className="field min-h-24 resize-y" value={String(answers[question.id] ?? '')} onChange={(event) => setAnswers((current) => ({ ...current, [question.id]: event.target.value }))} maxLength={4000} placeholder="Tulis jawaban singkat…" /></div>}</fieldset>})}{error ? <FieldError>{error}</FieldError> : null}<div className="flex justify-end gap-2 border-t border-line pt-4"><Button type="button" onClick={onClose}>Batal</Button><Button type="submit" variant="primary">Kirim jawaban</Button></div></form>}</Modal>;
}

function PublishToggle({ checked, onChange, label }: { checked: boolean; onChange: (value: boolean) => void; label: string }) {
  return <label className="flex items-start gap-3 rounded-xl border border-line bg-[#0d0f12] p-3"><input type="checkbox" className="mt-0.5 accent-orange-500" checked={checked} onChange={(event) => onChange(event.target.checked)} /><span className="text-xs font-semibold text-white">{label}<span className="mt-1 block text-[10px] font-normal leading-4 text-muted">Data tetap dibatasi oleh enrollment dan policy akses kelas.</span></span></label>;
}

function newQuestion(): QuizQuestionDraft { return { prompt: '', question_type: 'single_choice', options: ['', ''], answer: 0, reference_answer: '', points: 1 }; }
function jsonStringList(value: unknown): string { return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string').join('\n') : ''; }
function toLocalDateTime(value: string | null): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}
