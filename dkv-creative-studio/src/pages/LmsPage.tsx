import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Activity, Award, BookOpen, BookOpenCheck, Camera, ClipboardCheck, ClipboardList, Film, GraduationCap, RefreshCw, Users } from 'lucide-react';
import { useToast } from '../components/ToastProvider';
import { AssignmentPane } from '../components/lms/AssignmentPane';
import { AcademyPane } from '../components/lms/AcademyPane';
import { CompetencyMapPane } from '../components/lms/CompetencyMapPane';
import { ContentPane } from '../components/lms/ContentPane';
import { CurriculumPane } from '../components/lms/CurriculumPane';
import { ProgressPane } from '../components/lms/ProgressPane';
import { QuizPane } from '../components/lms/QuizPane';
import { AssignmentEditor, CurriculumEditor, LessonEditor, ModuleEditor, QuizEditor, ResourceEditor, SubjectEditor, type QuizDraftInput, type ResourceDraft } from '../components/lms/LmsEditors';
import { Button, Card, EmptyState, FieldError, PageHeading, Skeleton } from '../components/Ui';
import { errorMessage } from '../lib/format';
import { listClasses } from '../lib/classes';
import { assignAcademyToClass, listAcademyAssignments, listCompetencyAssessments, listLessonCompetencies, saveCompetencyAssessment, setAcademyPublished } from '../lib/academies';
import {
  createResourceLink, deleteAssignment, deleteCurriculumDocument, deleteLesson, deleteLessonResource, deleteModule, deleteQuiz, deleteSubject, deleteVideo,
  getQuizDraft, listAssignments, listClassProgress, listClassResources, listCurriculumDocuments, listLessons, listModules, listQuizAttempts,
  listQuizzes, listStudentProgress, listStudentQuizAttempts, listStudentSubmissions, listSubjects, listTeacherSubmissions, listVideos,
  markLessonComplete, reviewQuizAttempt, reviewSubmission, saveAssignment, saveCurriculumDocument, saveLesson, saveModule, saveQuiz, saveSubject,
  setResourcePublished, setVideoLesson, setVideoPublished, submitAssignment, submitQuizAttempt, updateAssignmentPublished, updateLessonResource, updateQuizPublished, uploadLessonResource,
} from '../lib/lms';
import type { Assignment, CurriculumDocument, CurriculumKind, LmsWorkspaceData, LearningModule, Lesson, LessonResource, LmsQuiz, QuizQuestionDraft, Subject } from '../types/lms';
import type { DkvClass, Profile } from '../types/database';
import type { DkvAcademyCode } from '../types/academies';
import type { CompetencyEvidenceType, CompetencyMasteryLevel } from '../types/lms';

const EMPTY_DATA: LmsWorkspaceData = {
  subjects: [], curriculum: [], modules: [], lessons: [], resources: [], videos: [], quizzes: [], assignments: [],
  teacherSubmissions: [], quizAttempts: [], classProgress: [], studentSubmissions: [], studentAttempts: [], studentProgress: [],
  academyAssignments: [], lessonCompetencies: [], competencyAssessments: [],
};

type TabId = 'curriculum' | 'academies' | 'competencies' | 'content' | 'quizzes' | 'assignments' | 'progress';
type EditorState =
  | { kind: 'subject'; value: Subject | null }
  | { kind: 'curriculum'; value: CurriculumDocument | null; subjectId: string; documentKind: CurriculumKind }
  | { kind: 'module'; value: LearningModule | null; subjectId: string }
  | { kind: 'lesson'; value: Lesson | null; moduleId: string }
  | { kind: 'resource'; value: LessonResource | null; lessonId: string }
  | { kind: 'assignment'; value: Assignment | null }
  | { kind: 'quiz'; value: LmsQuiz | null; questions: QuizQuestionDraft[] };

interface QueryResult<T> { label: string; value: T; error: string | null }
async function queryResult<T>(label: string, query: () => Promise<T>, fallback: T): Promise<QueryResult<T>> {
  try { return { label, value: await query(), error: null }; }
  catch (cause) { return { label, value: fallback, error: errorMessage(cause) }; }
}

const TABS: Array<{ id: TabId; label: string; icon: typeof BookOpen }> = [
  { id: 'curriculum', label: 'Kurikulum & Materi', icon: BookOpen },
  { id: 'academies', label: 'Akademi DKV', icon: Camera },
  { id: 'competencies', label: 'Peta kompetensi', icon: Award },
  { id: 'content', label: 'Video & Sumber', icon: Film },
  { id: 'quizzes', label: 'Kuis', icon: ClipboardCheck },
  { id: 'assignments', label: 'Tugas', icon: ClipboardList },
  { id: 'progress', label: 'Progres', icon: Activity },
];

export function LmsPage({ profile, onNavigate }: { profile: Profile; onNavigate: (view: 'classes') => void }) {
  const { notify } = useToast();
  const canManage = profile.role === 'admin' || profile.role === 'guru';
  const [classes, setClasses] = useState<DkvClass[]>([]);
  const [classId, setClassId] = useState('');
  const [classesLoading, setClassesLoading] = useState(true);
  const [classesError, setClassesError] = useState('');
  const [data, setData] = useState<LmsWorkspaceData>(EMPTY_DATA);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState('');
  const [tab, setTab] = useState<TabId>('curriculum');
  const [editor, setEditor] = useState<EditorState | null>(null);
  const [saving, setSaving] = useState(false);
  const loadCounter = useRef(0);

  useEffect(() => {
    let alive = true; setClassesLoading(true); setClassesError('');
    void listClasses().then((rows) => {
      if (!alive) return;
      setClasses(rows);
      setClassId((current) => rows.some((row) => row.id === current) ? current : rows[0]?.id ?? '');
    }).catch((cause) => { if (alive) setClassesError(errorMessage(cause)); }).finally(() => alive && setClassesLoading(false));
    return () => { alive = false; };
  }, []);

  const loadData = useCallback(async (targetClassId: string) => {
    if (!targetClassId) return;
    const requestId = ++loadCounter.current;
    setDataLoading(true); setDataError('');
    const base = await Promise.all([
      queryResult('Mapel', () => listSubjects(targetClassId), [] as Subject[]),
      queryResult('Kurikulum', () => listCurriculumDocuments(targetClassId), [] as CurriculumDocument[]),
      queryResult('Modul', () => listModules(targetClassId), [] as LearningModule[]),
      queryResult('Materi', () => listLessons(targetClassId), [] as Lesson[]),
      queryResult('Sumber belajar', () => listClassResources(targetClassId), [] as LessonResource[]),
      queryResult('Video', () => listVideos(targetClassId), [] as LmsWorkspaceData['videos']),
      queryResult('Kuis', () => listQuizzes(targetClassId), [] as LmsQuiz[]),
      queryResult('Tugas', () => listAssignments(targetClassId), [] as Assignment[]),
      queryResult('Paket akademi', () => listAcademyAssignments(targetClassId), [] as LmsWorkspaceData['academyAssignments']),
      queryResult('Pemetaan lesson-kompetensi', () => listLessonCompetencies(targetClassId), [] as LmsWorkspaceData['lessonCompetencies']),
      queryResult('Bukti kompetensi', () => listCompetencyAssessments(targetClassId, canManage ? undefined : profile.id), [] as LmsWorkspaceData['competencyAssessments']),
    ]);
    let teacherSubmissions: LmsWorkspaceData['teacherSubmissions'] = [];
    let quizAttempts: LmsWorkspaceData['quizAttempts'] = [];
    let classProgress: LmsWorkspaceData['classProgress'] = [];
    let studentSubmissions: LmsWorkspaceData['studentSubmissions'] = [];
    let studentAttempts: LmsWorkspaceData['studentAttempts'] = [];
    let studentProgress: LmsWorkspaceData['studentProgress'] = [];
    let extra: QueryResult<unknown>[] = [];
    if (canManage) {
      const [submissions, attempts, progress] = await Promise.all([
        queryResult('Submission siswa', () => listTeacherSubmissions(targetClassId), [] as LmsWorkspaceData['teacherSubmissions']),
        queryResult('Percobaan kuis', () => listQuizAttempts(targetClassId), [] as LmsWorkspaceData['quizAttempts']),
        queryResult('Progres kelas', () => listClassProgress(targetClassId), [] as LmsWorkspaceData['classProgress']),
      ]);
      teacherSubmissions = submissions.value; quizAttempts = attempts.value; classProgress = progress.value; extra = [submissions, attempts, progress];
    } else {
      const [submissions, attempts, progress] = await Promise.all([
        queryResult('Pengumpulan saya', () => listStudentSubmissions(targetClassId, profile.id), [] as LmsWorkspaceData['studentSubmissions']),
        queryResult('Percobaan saya', () => listStudentQuizAttempts(targetClassId, profile.id), [] as LmsWorkspaceData['studentAttempts']),
        queryResult('Progres saya', () => listStudentProgress(targetClassId, profile.id), [] as LmsWorkspaceData['studentProgress']),
      ]);
      studentSubmissions = submissions.value; studentAttempts = attempts.value; studentProgress = progress.value; extra = [submissions, attempts, progress];
    }
    if (requestId !== loadCounter.current) return;
    setData({
      subjects: base[0].value, curriculum: base[1].value, modules: base[2].value, lessons: base[3].value, resources: base[4].value,
      videos: base[5].value, quizzes: base[6].value, assignments: base[7].value, teacherSubmissions, quizAttempts, classProgress,
      studentSubmissions, studentAttempts, studentProgress, academyAssignments: base[8].value,
      lessonCompetencies: base[9].value, competencyAssessments: base[10].value,
    });
    const failures = [...base, ...extra].filter((item) => item.error);
    if (failures.length) setDataError(`${failures.length} bagian belum termuat. ${failures[0]?.label}: ${failures[0]?.error}`);
    setDataLoading(false);
  }, [canManage, profile.id]);

  useEffect(() => {
    if (!classId) { setData(EMPTY_DATA); setDataError(''); return; }
    void loadData(classId);
  }, [classId, loadData]);

  const currentClass = classes.find((item) => item.id === classId) ?? null;
  const liveLessons = useMemo(() => data.lessons.filter((lesson) => lesson.published && data.modules.some((module) => module.id === lesson.module_id && module.published)).length, [data.lessons, data.modules]);
  const pendingReviews = canManage
    ? data.teacherSubmissions.filter((item) => item.submission.status !== 'reviewed').length + data.quizAttempts.filter((item) => item.attempt.status !== 'reviewed').length
    : data.studentSubmissions.filter((item) => item.submission.status !== 'reviewed').length + data.studentAttempts.filter((item) => item.status !== 'reviewed').length;

  async function runAction(action: () => Promise<unknown>, success: string, refresh = true) {
    try { await action(); notify(success); if (refresh && classId) await loadData(classId); }
    catch (cause) { notify(errorMessage(cause), 'error'); }
  }

  async function deployAcademy(code: DkvAcademyCode) {
    if (!window.confirm('Tambahkan paket lengkap sebagai draft pada kelas aktif? Lesson, kuis jawaban singkat, tugas, proyek, rubrik, referensi, dan peta kompetensi akan dibuat di LMS. Siswa belum dapat melihatnya sebelum diterbitkan.')) return;
    await runAction(() => assignAcademyToClass(classId, code), 'Akademi ditambahkan ke kelas sebagai draft.');
  }
  async function publishAcademy(runId: string, published: boolean) {
    await runAction(() => setAcademyPublished(runId, published), published ? 'Paket akademi dan materi terkait diterbitkan.' : 'Paket akademi ditarik dari tampilan siswa.');
  }
  async function submitCompetencyAssessment(input: { academyCode: DkvAcademyCode; studentId: string; competencyCode: string; sourceType: CompetencyEvidenceType; sourceId: string; masteryLevel: CompetencyMasteryLevel; score: number; feedback: string }): Promise<boolean> {
    try { await saveCompetencyAssessment({ classId, ...input }); notify('Penilaian bukti kompetensi tersimpan.'); if (classId) await loadData(classId); return true; }
    catch (cause) { notify(errorMessage(cause), 'error'); return false; }
  }

  async function saveAndClose(action: () => Promise<unknown>, success: string) {
    setSaving(true);
    try { await action(); notify(success); setEditor(null); if (classId) await loadData(classId); }
    catch (cause) { notify(errorMessage(cause), 'error'); }
    finally { setSaving(false); }
  }

  function openNewQuiz() { setEditor({ kind: 'quiz', value: null, questions: [] }); }
  async function openEditQuiz(quiz: LmsQuiz) {
    setSaving(true);
    try { setEditor({ kind: 'quiz', value: quiz, questions: await getQuizDraft(quiz.id) }); }
    catch (cause) { notify(errorMessage(cause), 'error'); }
    finally { setSaving(false); }
  }

  async function deleteSubjectAction(subject: Subject) {
    if (!window.confirm(`Hapus mata pelajaran “${subject.name}”? Dokumen kurikulum dan modul harus dihapus terlebih dahulu agar konten turunan tidak ikut hilang.`)) return;
    await runAction(() => deleteSubject(subject.id), 'Mata pelajaran dihapus.');
  }
  async function deleteDocumentAction(document: CurriculumDocument) {
    if (!window.confirm(`Hapus seluruh riwayat versi “${document.title}” (CP/TP/ATP/dokumen kurikulum ini)? Tindakan tidak dapat dibatalkan.`)) return;
    await runAction(() => deleteCurriculumDocument(document.document_key, classId), 'Riwayat dokumen kurikulum dihapus.');
  }
  async function deleteModuleAction(module: LearningModule) {
    if (!window.confirm(`Hapus modul “${module.title}”? Hapus semua materi di dalamnya terlebih dahulu.`)) return;
    await runAction(() => deleteModule(module.id), 'Modul dihapus.');
  }
  async function deleteLessonAction(lesson: Lesson) {
    if (!window.confirm(`Hapus materi “${lesson.title}”? Sumber belajar terkait harus dihapus dahulu. Kuis dengan percobaan siswa tidak akan dihapus.`)) return;
    await runAction(() => deleteLesson(lesson.id), 'Materi dihapus.');
  }
  async function deleteResourceAction(resource: LessonResource) {
    if (!window.confirm(`Hapus sumber “${resource.title}” beserta referensi file privatnya?`)) return;
    await runAction(() => deleteLessonResource(resource), 'Sumber belajar dihapus.');
  }
  async function deleteVideoAction(videoId: string) {
    if (!window.confirm('Hapus referensi video dari library kelas? Video asli tetap berada di YouTube.')) return;
    await runAction(() => deleteVideo(videoId), 'Video dihapus dari library kelas.');
  }
  async function deleteQuizAction(quiz: LmsQuiz) {
    if (!window.confirm(`Hapus kuis “${quiz.title}”? Kuis yang sudah memiliki percobaan siswa dipertahankan agar rekam penilaian tidak hilang.`)) return;
    await runAction(() => deleteQuiz(quiz.id), 'Kuis dihapus.');
  }
  async function deleteAssignmentAction(assignment: Assignment) {
    if (!window.confirm(`Hapus tugas “${assignment.title}”? Tugas yang memiliki submission akan dipertahankan untuk menjaga file, nilai, dan feedback.`)) return;
    await runAction(() => deleteAssignment(assignment.id), 'Tugas dihapus.');
  }

  async function submitSubject(draft: { name: string; code: string; description: string }) {
    if (editor?.kind !== 'subject') return;
    await saveAndClose(() => saveSubject({ id: editor.value?.id, classId, createdBy: profile.id, ...draft }), 'Mata pelajaran tersimpan.');
  }
  async function submitCurriculum(draft: { subjectId: string; kind: CurriculumKind; title: string; content_text: string; change_note: string; published: boolean }) {
    if (editor?.kind !== 'curriculum') return;
    await saveAndClose(() => saveCurriculumDocument({ documentKey: editor.value?.document_key ?? null, classId, subjectId: draft.subjectId, kind: draft.kind, draft: { title: draft.title, content_text: draft.content_text, change_note: draft.change_note }, published: draft.published }), 'Versi dokumen kurikulum tersimpan.');
  }
  async function submitModule(draft: { subjectId: string; title: string; summary: string; position: number; published: boolean }) {
    if (editor?.kind !== 'module') return;
    await saveAndClose(() => saveModule({ id: editor.value?.id, classId, subjectId: draft.subjectId, title: draft.title, summary: draft.summary, position: draft.position, published: draft.published, createdBy: profile.id }), 'Modul tersimpan.');
  }
  async function submitLesson(draft: { moduleId: string; title: string; summary: string; contentText: string; estimatedMinutes: number; position: number; published: boolean }) {
    if (editor?.kind !== 'lesson') return;
    if (draft.published && !data.modules.find((item) => item.id === draft.moduleId)?.published) { notify('Terbitkan modul induk terlebih dahulu agar materi dapat diakses siswa.'); return; }
    await saveAndClose(() => saveLesson({ id: editor.value?.id, classId, moduleId: draft.moduleId, title: draft.title, summary: draft.summary, contentText: draft.contentText, estimatedMinutes: draft.estimatedMinutes, position: draft.position, published: draft.published, createdBy: profile.id }), 'Materi tersimpan.');
  }
  async function submitResource(draft: ResourceDraft) {
    if (editor?.kind !== 'resource') return;
    await saveAndClose(async () => {
      if (editor.value) await updateLessonResource({ resource: editor.value, title: draft.title, description: draft.description, url: draft.url });
      else if (draft.resourceType === 'link') await createResourceLink({ classId, lessonId: draft.lessonId, title: draft.title, description: draft.description, url: draft.url, createdBy: profile.id });
      else if (draft.file) await uploadLessonResource({ classId, lessonId: draft.lessonId, title: draft.title, description: draft.description, file: draft.file, createdBy: profile.id });
      else throw new Error('Pilih file sumber belajar.');
    }, 'Sumber belajar tersimpan sebagai draft.');
  }
  async function submitAssignmentDraft(draft: { lessonId: string | null; title: string; instructions: string; dueAt: string | null; rubric: string[]; published: boolean }) {
    if (editor?.kind !== 'assignment') return;
    await saveAndClose(() => saveAssignment({ id: editor.value?.id, classId, lessonId: draft.lessonId, title: draft.title, instructions: draft.instructions, dueAt: draft.dueAt, rubric: draft.rubric, createdBy: profile.id, published: draft.published }), 'Tugas tersimpan.');
  }
  async function submitQuizDraft(draft: QuizDraftInput) {
    if (editor?.kind !== 'quiz') return;
    await saveAndClose(() => saveQuiz({ quizId: editor.value?.id ?? null, classId, lessonId: draft.lessonId, title: draft.title, instructions: draft.instructions, timeLimitMinutes: null, published: draft.published, questions: draft.questions }), 'Kuis dan kunci jawaban tersimpan.');
  }
  async function setResourcePublication(resourceId: string, published: boolean) {
    await runAction(() => setResourcePublished(resourceId, published), published ? 'Sumber belajar diterbitkan.' : 'Sumber belajar ditarik dari siswa.');
  }
  async function setVideoPublication(videoId: string, published: boolean) {
    await runAction(() => setVideoPublished(videoId, published), published ? 'Video diterbitkan.' : 'Video ditarik dari siswa.');
  }
  async function setQuizPublication(quizId: string, published: boolean) {
    await runAction(() => updateQuizPublished(quizId, published), published ? 'Kuis diterbitkan.' : 'Kuis ditarik dari siswa.');
  }
  async function setAssignmentPublication(assignmentId: string, published: boolean) {
    await runAction(() => updateAssignmentPublished(assignmentId, published), published ? 'Tugas diterbitkan.' : 'Tugas ditarik dari siswa.');
  }
  async function setModulePublication(module: LearningModule, published: boolean) {
    await runAction(() => saveModule({ id: module.id, classId, subjectId: module.subject_id, title: module.title, summary: module.summary, position: module.position, published, createdBy: profile.id }), published ? 'Modul diterbitkan.' : 'Modul ditarik dari siswa.');
  }
  async function setLessonPublication(lesson: Lesson, published: boolean) {
    const module = data.modules.find((item) => item.id === lesson.module_id);
    if (!module) { notify('Modul induk tidak ditemukan.', 'error'); return; }
    if (published && !module.published) { notify('Terbitkan modul induk terlebih dahulu agar materi dapat diakses siswa.', 'error'); return; }
    await runAction(() => saveLesson({ id: lesson.id, classId, moduleId: lesson.module_id, title: lesson.title, summary: lesson.summary, contentText: lesson.content_text, estimatedMinutes: lesson.estimated_minutes, position: lesson.position, published, createdBy: profile.id }), published ? 'Materi diterbitkan.' : 'Materi ditarik dari siswa.');
  }
  async function submitStudentAssignment(assignmentId: string, file: File, note: string) {
    await runAction(() => submitAssignment({ assignmentId, classId, studentId: profile.id, file, note }), 'Tugas berhasil dikirim. Feedback Guru akan muncul setelah ditinjau.');
  }
  async function submitStudentQuiz(quizId: string, answers: Record<string, string | number>) {
    await runAction(() => submitQuizAttempt({ quizId, classId, studentId: profile.id, answers }), 'Jawaban kuis terkirim. Nilai akhir akan ditetapkan Guru.');
  }
  async function saveSubmissionReview(submissionId: string, score: number, feedback: string) {
    await runAction(() => reviewSubmission({ submissionId, score, feedback, reviewerId: profile.id }), 'Feedback tugas tersimpan.');
  }
  async function saveQuizReview(attemptId: string, score: number, feedback: string) {
    await runAction(() => reviewQuizAttempt({ attemptId, score, feedback, reviewerId: profile.id }), 'Review kuis tersimpan.');
  }
  async function completeLesson(lesson: Lesson) {
    await runAction(() => markLessonComplete({ classId, lessonId: lesson.id, studentId: profile.id }), 'Progress lesson ditandai selesai.');
  }
  async function relinkVideo(videoId: string, lessonId: string | null) {
    await runAction(() => setVideoLesson(videoId, lessonId), 'Kaitan materi video diperbarui.');
  }
  async function openVideoEditorResource(lessonId: string) {
    if (!lessonId) { notify('Buat lesson terlebih dahulu sebelum menambahkan sumber.', 'error'); return; }
    setEditor({ kind: 'resource', value: null, lessonId });
  }

  if (classesLoading) return <div className="space-y-4 animate-enter"><PageHeading eyebrow="PHASE 2 · LEARNING MANAGEMENT" title="Learning Studio" description="Memuat daftar kelas dari sesi akun aktif." /><Skeleton className="h-20" /><div className="grid gap-3 md:grid-cols-3"><Skeleton className="h-24" /><Skeleton className="h-24" /><Skeleton className="h-24" /></div><Skeleton className="h-72" /></div>;
  if (classesError) return <div className="animate-enter"><PageHeading eyebrow="PHASE 2 · LEARNING MANAGEMENT" title="Learning Studio" description="LMS mengikuti sesi Supabase dan cakupan kelas akun aktif." /><FieldError>{classesError}</FieldError><Button variant="secondary" className="mt-4" onClick={() => window.location.reload()} icon={<RefreshCw size={14} />}>Muat ulang</Button></div>;
  if (!classes.length) return <div className="animate-enter"><PageHeading eyebrow="PHASE 2 · LEARNING MANAGEMENT" title="Learning Studio" description="Pengelolaan materi, asesmen, tugas, dan progres berdasarkan kelas." /><Card><EmptyState icon={<GraduationCap size={22} />} title={profile.role === 'siswa' ? 'Akun belum terdaftar di kelas' : 'Belum ada kelas'} description={profile.role === 'siswa' ? 'Minta Guru sekolah menambahkan akun ini ke kelas. LMS tidak menampilkan materi dari kelas lain.' : 'Buat kelas dan enrollment terlebih dahulu. Data belajar akan mengikuti kelas yang dapat diakses.'} action={<Button variant="secondary" onClick={() => onNavigate('classes')} icon={<Users size={14} />}>{profile.role === 'siswa' ? 'Lihat kelas' : 'Kelola kelas'}</Button>} /></Card></div>;

  const tabContent = (() => {
    if (tab === 'academies') return <AcademyPane canManage={canManage} data={data} onAssign={(code) => void deployAcademy(code)} onTogglePublication={(runId, published) => void publishAcademy(runId, published)} onOpenCurriculum={() => setTab('curriculum')} />;
    if (tab === 'competencies') return <CompetencyMapPane classId={classId} studentId={profile.id} canManage={canManage} data={data} onSaveAssessment={submitCompetencyAssessment} />;
    if (tab === 'curriculum') return <CurriculumPane canManage={canManage} data={data} progress={canManage ? [] : data.studentProgress} onAddSubject={() => setEditor({ kind: 'subject', value: null })} onEditSubject={(value) => setEditor({ kind: 'subject', value })} onDeleteSubject={(value) => void deleteSubjectAction(value)} onAddDocument={(subjectId, documentKind) => setEditor({ kind: 'curriculum', value: null, subjectId, documentKind })} onEditDocument={(value) => setEditor({ kind: 'curriculum', value, subjectId: value.subject_id, documentKind: value.content_type })} onDeleteDocument={(value) => void deleteDocumentAction(value)} onAddModule={(subjectId) => setEditor({ kind: 'module', value: null, subjectId })} onEditModule={(value) => setEditor({ kind: 'module', value, subjectId: value.subject_id })} onToggleModule={(value, published) => void setModulePublication(value, published)} onDeleteModule={(value) => void deleteModuleAction(value)} onAddLesson={(moduleId) => setEditor({ kind: 'lesson', value: null, moduleId })} onEditLesson={(value) => setEditor({ kind: 'lesson', value, moduleId: value.module_id })} onToggleLesson={(value, published) => void setLessonPublication(value, published)} onDeleteLesson={(value) => void deleteLessonAction(value)} onMarkComplete={(value) => void completeLesson(value)} />;
    if (tab === 'content') return <ContentPane classId={classId} canManage={canManage} data={data} onCreateResource={(lessonId) => void openVideoEditorResource(lessonId)} onEditResource={(value) => setEditor({ kind: 'resource', value, lessonId: value.lesson_id })} onToggleResource={(resourceId, published) => void setResourcePublication(resourceId, published)} onDeleteResource={(value) => void deleteResourceAction(value)} onToggleVideo={(videoId, published) => void setVideoPublication(videoId, published)} onSetVideoLesson={relinkVideo} onDeleteVideo={(videoId) => void deleteVideoAction(videoId)} onReload={() => void loadData(classId)} />;
    if (tab === 'quizzes') return <QuizPane classId={classId} studentId={profile.id} canManage={canManage} data={data} onAddQuiz={openNewQuiz} onEditQuiz={(quiz) => void openEditQuiz(quiz)} onToggleQuiz={(quizId, published) => void setQuizPublication(quizId, published)} onDeleteQuiz={(quiz) => void deleteQuizAction(quiz)} onSubmitAttempt={submitStudentQuiz} onReviewAttempt={saveQuizReview} />;
    if (tab === 'assignments') return <AssignmentPane canManage={canManage} data={data} onAdd={() => setEditor({ kind: 'assignment', value: null })} onEdit={(value) => setEditor({ kind: 'assignment', value })} onToggle={(assignmentId, published) => void setAssignmentPublication(assignmentId, published)} onDelete={(value) => void deleteAssignmentAction(value)} onSubmit={submitStudentAssignment} onReview={saveSubmissionReview} />;
    return <ProgressPane classId={classId} canManage={canManage} data={data} />;
  })();

  return <div className="animate-enter space-y-5">
    <PageHeading eyebrow="PHASE 2 + 3 · LMS & CREATIVE ACADEMIES" title="Learning Studio" description={canManage ? 'Kelola kurikulum kelas, sepuluh akademi kompetensi kreatif, asesmen, feedback, dan progres.' : 'Akses akademi, materi, asesmen, dan progres yang diterbitkan untuk kelas akun ini.'} />
    <Card className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"><div className="flex min-w-0 items-center gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-accent/15 bg-accent/[.07] text-accent"><GraduationCap size={18} /></span><div className="min-w-0"><p className="text-xs font-bold text-white">Ruang belajar berbasis kelas</p><p className="mt-1 truncate text-[10px] text-muted">{currentClass?.school_name || 'Sekolah belum ditentukan'}{currentClass ? ` · ${currentClass.name}` : ''}</p></div></div><div className="flex items-end gap-2 sm:min-w-[260px]"><div className="min-w-0 flex-1"><label className="label" htmlFor="lms-class-select">Kelas aktif</label><select id="lms-class-select" className="field py-2.5 text-xs" value={classId} onChange={(event) => { setData(EMPTY_DATA); setClassId(event.target.value); }}>{classes.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></div><Button variant="secondary" className="shrink-0 px-3" onClick={() => void loadData(classId)} disabled={dataLoading} aria-label="Muat ulang LMS" title="Muat ulang LMS" icon={<RefreshCw size={14} className={dataLoading ? 'animate-spin' : ''} />} /></div></Card>

    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Ringkasan LMS kelas"><SummaryCard icon={<BookOpenCheck size={16} />} label="Materi terbit" value={dataLoading ? '…' : String(liveLessons)} detail="Lesson pada modul terbit" /><SummaryCard icon={<Film size={16} />} label="Video tutorial" value={dataLoading ? '…' : String(data.videos.filter((item) => item.published).length)} detail="Record terbit yang dapat diakses" /><SummaryCard icon={<ClipboardCheck size={16} />} label={canManage ? 'Percobaan kuis' : 'Percobaan saya'} value={dataLoading ? '…' : String(canManage ? data.quizAttempts.length : data.studentAttempts.length)} detail={canManage ? 'Siswa kelas ini' : 'Kuis kelas ini'} /><SummaryCard icon={<Activity size={16} />} label={canManage ? 'Perlu ditinjau' : 'Menunggu feedback'} value={dataLoading ? '…' : String(pendingReviews)} detail={canManage ? 'Submission + kuis' : 'Tugas + kuis'} /></section>

    {dataError ? <div className="rounded-xl border border-amber-400/20 bg-amber-400/[.04] p-3 text-[10px] leading-5 text-amber-100" role="status">Sebagian data belum termuat. {dataError} <button className="ml-1 font-bold underline underline-offset-2" onClick={() => void loadData(classId)}>Coba lagi</button></div> : null}
    {dataLoading ? <div className="flex items-center gap-2 text-[10px] text-muted"><RefreshCw size={12} className="animate-spin" />Memuat data kelas…</div> : null}
    <div className="flex gap-1 overflow-x-auto rounded-xl border border-line bg-[#101215] p-1 scrollbar-dark" role="tablist" aria-label="Bagian Learning Studio">{TABS.map((item) => { const Icon = item.icon; const active = tab === item.id; return <button key={item.id} id={`lms-tab-${item.id}`} role="tab" aria-selected={active} aria-controls="lms-panel" onClick={() => setTab(item.id)} className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2.5 text-[10px] font-semibold transition sm:px-4 ${active ? 'bg-accent/[.1] text-white' : 'text-[#9ca2ac] hover:bg-white/[.04] hover:text-white'}`}><Icon size={14} className={active ? 'text-accent' : ''} />{item.label}</button>;})}</div>
    <section id="lms-panel" role="tabpanel" aria-labelledby={`lms-tab-${tab}`} className="min-h-[220px]">{tabContent}</section>

    {editor?.kind === 'subject' ? <SubjectEditor key={`subject-${editor.value?.id ?? 'new'}`} value={editor.value} busy={saving} onClose={() => setEditor(null)} onSave={(draft) => void submitSubject(draft)} /> : null}
    {editor?.kind === 'curriculum' ? <CurriculumEditor key={`curriculum-${editor.value?.id ?? 'new'}-${editor.documentKind}`} value={editor.value} subjectId={editor.subjectId} kind={editor.documentKind} busy={saving} onClose={() => setEditor(null)} onSave={(draft) => void submitCurriculum(draft)} /> : null}
    {editor?.kind === 'module' ? <ModuleEditor key={`module-${editor.value?.id ?? 'new'}-${editor.subjectId}`} value={editor.value} subjects={data.subjects} defaultSubjectId={editor.subjectId} busy={saving} onClose={() => setEditor(null)} onSave={(draft) => void submitModule(draft)} /> : null}
    {editor?.kind === 'lesson' ? <LessonEditor key={`lesson-${editor.value?.id ?? 'new'}-${editor.moduleId}`} value={editor.value} modules={data.modules} defaultModuleId={editor.moduleId} busy={saving} onClose={() => setEditor(null)} onSave={(draft) => void submitLesson(draft)} /> : null}
    {editor?.kind === 'resource' ? <ResourceEditor key={`resource-${editor.value?.id ?? 'new'}-${editor.lessonId}`} value={editor.value} lessons={data.lessons} defaultLessonId={editor.lessonId} busy={saving} onClose={() => setEditor(null)} onSave={(draft) => void submitResource(draft)} /> : null}
    {editor?.kind === 'assignment' ? <AssignmentEditor key={`assignment-${editor.value?.id ?? 'new'}`} value={editor.value} lessons={data.lessons} busy={saving} onClose={() => setEditor(null)} onSave={(draft) => void submitAssignmentDraft(draft)} /> : null}
    {editor?.kind === 'quiz' ? <QuizEditor key={`quiz-${editor.value?.id ?? 'new'}`} value={editor.value} initialQuestions={editor.questions} lessons={data.lessons} busy={saving} onClose={() => setEditor(null)} onSave={(draft) => void submitQuizDraft(draft)} /> : null}
  </div>;
}

function SummaryCard({ icon, label, value, detail }: { icon: ReactNode; label: string; value: string; detail: string }) {
  return <Card className="p-4"><div className="flex items-center justify-between"><span className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-[#0d0f12] text-accent">{icon}</span><span className="h-1.5 w-1.5 rounded-full bg-[#626872]" /></div><p className="mt-3 text-[9px] font-semibold text-muted">{label}</p><p className="mt-1 text-lg font-bold text-white">{value}</p><p className="mt-1 text-[8px] text-[#747a84]">{detail}</p></Card>;
}
