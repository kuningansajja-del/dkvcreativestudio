import { supabase } from './supabase';
import type { Json, UserRole } from '../types/database';
import type { Assignment, CurriculumDocument, CurriculumDocumentDraft, CurriculumKind, Lesson, LessonProgress, LessonResource, LearningModule, LmsQuiz, LmsQuizAttempt, LmsQuizQuestion, QuizQuestionDraft, Submission, Subject, TeacherReviewQueue, VideoSearchResult, VideoTutorial } from '../types/lms';

export const LMS_BUCKET = 'dkv-lms';
export const MAX_UPLOAD_BYTES = 50 * 1024 * 1024;

const allowedMimeTypes = new Set([
  'application/pdf', 'text/plain', 'text/markdown',
  'image/jpeg', 'image/png', 'image/webp',
  'video/mp4', 'audio/mpeg', 'audio/wav', 'audio/mp4',
  'application/msword', 'application/vnd.ms-excel', 'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
]);

function client() {
  if (!supabase) throw new Error('Supabase belum dikonfigurasi. Isi .env.local lalu restart aplikasi.');
  return supabase;
}

async function edgeFunctionErrorMessage(error: unknown, fallback: string): Promise<string> {
  if (typeof error === 'object' && error !== null) {
    const context = 'context' in error ? error.context : null;
    if (context instanceof Response) {
      const body = await context.clone().json().catch(() => null) as { error?: unknown } | null;
      if (typeof body?.error === 'string') return body.error;
    }
    if ('message' in error && typeof error.message === 'string' && error.message) return error.message;
  }
  return fallback;
}

function cleanFileName(name: string) {
  return name.normalize('NFKC').replace(/[^\p{L}\p{N}._-]+/gu, '_').replace(/^\.+/, '').slice(-110) || 'file';
}

function validateUpload(file: File) {
  if (file.size < 1 || file.size > MAX_UPLOAD_BYTES) throw new Error('Ukuran file harus antara 1 byte dan 50 MB.');
  if (!allowedMimeTypes.has(file.type)) throw new Error(`Tipe file ${file.type || '(tidak terdeteksi)'} tidak diizinkan.`);
}

async function uploadPrivate(path: string, file: File) {
  validateUpload(file);
  const { error } = await client().storage.from(LMS_BUCKET).upload(path, file, { cacheControl: '3600', contentType: file.type, upsert: false });
  if (error) throw error;
}

export async function createSignedLmsUrl(path: string, expiresIn = 90): Promise<string> {
  const { data, error } = await client().storage.from(LMS_BUCKET).createSignedUrl(path, expiresIn);
  if (error) throw error;
  return data.signedUrl;
}

export async function listSubjects(classId: string): Promise<Subject[]> {
  const { data, error } = await client().from('subjects').select('*').eq('class_id', classId).order('name');
  if (error) throw error;
  return data ?? [];
}

export async function saveSubject(input: { id?: string; classId: string; name: string; code: string; description: string; createdBy: string }): Promise<Subject> {
  const db = client();
  const payload = { name: input.name.trim(), code: input.code.trim(), description: input.description.trim() };
  const result = input.id
    ? await db.from('subjects').update(payload).eq('id', input.id).select('*').single()
    : await db.from('subjects').insert({ ...payload, class_id: input.classId, created_by: input.createdBy }).select('*').single();
  if (result.error) throw result.error;
  return result.data;
}

export async function deleteSubject(subjectId: string) {
  const db = client();
  const [{ count: moduleCount, error: moduleError }, { count: documentCount, error: documentError }] = await Promise.all([
    db.from('learning_modules').select('id', { count: 'exact', head: true }).eq('subject_id', subjectId),
    db.from('curriculum_documents').select('id', { count: 'exact', head: true }).eq('subject_id', subjectId),
  ]);
  if (moduleError) throw moduleError;
  if (documentError) throw documentError;
  if ((moduleCount ?? 0) > 0 || (documentCount ?? 0) > 0) throw new Error('Hapus modul dan riwayat dokumen kurikulum terlebih dahulu agar data turunan tidak ikut terhapus.');
  const { data, error } = await db.from('subjects').delete().eq('id', subjectId).select('id').maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('Mapel tidak ditemukan atau akses ditolak.');
}

export async function listCurriculumDocuments(classId: string): Promise<CurriculumDocument[]> {
  const { data, error } = await client().from('curriculum_documents').select('*').eq('class_id', classId).order('document_key').order('version', { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function saveCurriculumDocument(input: { documentKey: string | null; classId: string; subjectId: string; kind: CurriculumKind; draft: CurriculumDocumentDraft; published: boolean }): Promise<string> {
  const { data, error } = await client().rpc('dkv_save_curriculum_document', {
    p_document_key: input.documentKey,
    p_class_id: input.classId,
    p_subject_id: input.subjectId,
    p_content_type: input.kind,
    p_title: input.draft.title.trim(),
    p_content_text: input.draft.content_text.trim(),
    p_change_note: input.draft.change_note.trim(),
    p_published: input.published,
  });
  if (error) throw error;
  return data;
}

export async function deleteCurriculumDocument(documentKey: string, classId: string) {
  const { data, error } = await client().rpc('dkv_delete_curriculum_document', { p_document_key: documentKey, p_class_id: classId });
  if (error) throw error;
  if (!data) throw new Error('Dokumen kurikulum tidak ditemukan atau akses ditolak.');
}

export async function listModules(classId: string): Promise<LearningModule[]> {
  const { data, error } = await client().from('learning_modules').select('*').eq('class_id', classId).order('position').order('created_at');
  if (error) throw error;
  return data ?? [];
}

export async function saveModule(input: { id?: string; classId: string; subjectId: string; title: string; summary: string; position: number; published: boolean; createdBy: string }): Promise<LearningModule> {
  const db = client();
  const payload = { subject_id: input.subjectId, title: input.title.trim(), summary: input.summary.trim(), position: input.position, published: input.published };
  const result = input.id
    ? await db.from('learning_modules').update(payload).eq('id', input.id).select('*').single()
    : await db.from('learning_modules').insert({ ...payload, class_id: input.classId, created_by: input.createdBy }).select('*').single();
  if (result.error) throw result.error;
  return result.data;
}

export async function deleteModule(moduleId: string) {
  const db = client();
  const { count, error: countError } = await db.from('lessons').select('id', { count: 'exact', head: true }).eq('module_id', moduleId);
  if (countError) throw countError;
  if ((count ?? 0) > 0) throw new Error('Hapus materi di dalam modul terlebih dahulu untuk mencegah sumber belajar/file terkait ikut terhapus.');
  const { data, error } = await db.from('learning_modules').delete().eq('id', moduleId).select('id').maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('Modul tidak ditemukan atau akses ditolak.');
}

export async function listLessons(classId: string, moduleId?: string): Promise<Lesson[]> {
  let query = client().from('lessons').select('*').eq('class_id', classId).order('position').order('created_at');
  if (moduleId) query = query.eq('module_id', moduleId);
  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}

export async function saveLesson(input: { id?: string; classId: string; moduleId: string; title: string; summary: string; contentText: string; estimatedMinutes: number; position: number; published: boolean; createdBy: string }): Promise<Lesson> {
  const db = client();
  const payload = { module_id: input.moduleId, title: input.title.trim(), summary: input.summary.trim(), content_text: input.contentText.trim(), estimated_minutes: input.estimatedMinutes, position: input.position, published: input.published };
  const result = input.id
    ? await db.from('lessons').update(payload).eq('id', input.id).select('*').single()
    : await db.from('lessons').insert({ ...payload, class_id: input.classId, created_by: input.createdBy }).select('*').single();
  if (result.error) throw result.error;
  return result.data;
}

export async function deleteLesson(lessonId: string) {
  const db = client();
  const { count, error: resourceError } = await db.from('lesson_resources').select('id', { count: 'exact', head: true }).eq('lesson_id', lessonId);
  if (resourceError) throw resourceError;
  if ((count ?? 0) > 0) throw new Error('Hapus sumber belajar terkait terlebih dahulu agar file privat tidak tertinggal.');
  const { data, error } = await db.from('lessons').delete().eq('id', lessonId).select('id').maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('Materi tidak ditemukan atau akses ditolak. Kuis dengan percobaan siswa mungkin perlu dipertahankan.');
}

export async function listClassResources(classId: string): Promise<LessonResource[]> {
  const { data, error } = await client().from('lesson_resources').select('*').eq('class_id', classId).order('created_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function listLessonResources(lessonId: string): Promise<LessonResource[]> {
  const { data, error } = await client().from('lesson_resources').select('*').eq('lesson_id', lessonId).order('created_at');
  if (error) throw error;
  return data ?? [];
}

export async function createResourceLink(input: { classId: string; lessonId: string; title: string; description: string; url: string; createdBy: string }): Promise<LessonResource> {
  const url = new URL(input.url);
  if (url.protocol !== 'https:') throw new Error('Tautan materi harus menggunakan HTTPS.');
  const { data, error } = await client().from('lesson_resources').insert({ class_id: input.classId, lesson_id: input.lessonId, title: input.title.trim(), description: input.description.trim(), resource_type: 'link', url: url.toString(), storage_path: null, created_by: input.createdBy, published: false }).select('*').single();
  if (error) throw error;
  return data;
}

export async function updateLessonResource(input: { resource: LessonResource; title: string; description: string; url?: string }): Promise<LessonResource> {
  const payload: { title: string; description: string; url?: string } = { title: input.title.trim(), description: input.description.trim() };
  if (input.resource.resource_type === 'link') {
    if (!input.url) throw new Error('URL materi wajib diisi.');
    const url = new URL(input.url);
    if (url.protocol !== 'https:') throw new Error('Tautan materi harus menggunakan HTTPS.');
    payload.url = url.toString();
  }
  const { data, error } = await client().from('lesson_resources').update(payload).eq('id', input.resource.id).select('*').single();
  if (error) throw error;
  return data;
}

export async function uploadLessonResource(input: { classId: string; lessonId: string; title: string; description: string; file: File; createdBy: string }): Promise<LessonResource> {
  const fileName = cleanFileName(input.file.name);
  const path = `learning/${input.classId}/${input.lessonId}/${input.createdBy}/${crypto.randomUUID()}_${fileName}`;
  await uploadPrivate(path, input.file);
  const { data, error } = await client().from('lesson_resources').insert({ class_id: input.classId, lesson_id: input.lessonId, title: input.title.trim(), description: input.description.trim(), resource_type: 'file', url: null, storage_path: path, created_by: input.createdBy, published: false }).select('*').single();
  if (error) {
    await client().storage.from(LMS_BUCKET).remove([path]).catch(() => undefined);
    throw error;
  }
  return data;
}

export async function setResourcePublished(resourceId: string, published: boolean) {
  const { data, error } = await client().from('lesson_resources').update({ published }).eq('id', resourceId).select('*').single();
  if (error) throw error;
  return data;
}

export async function deleteLessonResource(resource: LessonResource) {
  const db = client();
  const { data: current, error: readError } = await db.from('lesson_resources').select('id,storage_path').eq('id', resource.id).maybeSingle();
  if (readError) throw readError;
  if (!current) throw new Error('Resource tidak ditemukan atau akses ditolak.');
  if (current.storage_path && current.storage_path !== resource.storage_path) throw new Error('Path file berubah. Muat ulang daftar sebelum menghapus.');
  if (current.storage_path) {
    const { error: storageError } = await db.storage.from(LMS_BUCKET).remove([current.storage_path]);
    if (storageError) throw storageError;
  }
  const { data, error } = await db.from('lesson_resources').delete().eq('id', resource.id).select('id').maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('File telah dihapus, tetapi resource tidak dapat dihapus. Muat ulang lalu periksa data kelas.');
}

export async function searchVerifiedVideos(classId: string, query: string): Promise<VideoSearchResult[]> {
  if (query.trim().length < 2 || query.trim().length > 100) throw new Error('Kata pencarian harus 2–100 karakter.');
  const { data, error } = await client().functions.invoke<{ results?: VideoSearchResult[]; error?: string }>('youtube-video-library', { body: { action: 'search', classId, query: query.trim() } });
  if (error) throw new Error(await edgeFunctionErrorMessage(error, 'Pencarian video belum tersedia.'));
  if (data?.error) throw new Error(data.error);
  return data?.results ?? [];
}

export async function listVideos(classId: string): Promise<VideoTutorial[]> {
  const { data, error } = await client().from('video_tutorials').select('*').eq('class_id', classId).order('created_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function addVerifiedVideo(input: { classId: string; lessonId: string | null; video: VideoSearchResult }): Promise<VideoTutorial> {
  if (!/^[A-Za-z0-9_-]{11}$/.test(input.video.videoId)) throw new Error('ID video tidak valid. Cari kembali melalui library resmi.');
  const { data, error } = await client().functions.invoke<{ video?: VideoTutorial; error?: string }>('youtube-video-library', {
    body: { action: 'add', classId: input.classId, lessonId: input.lessonId, videoId: input.video.videoId },
  });
  if (error) throw new Error(await edgeFunctionErrorMessage(error, 'Video belum dapat ditambahkan.'));
  if (data?.error) throw new Error(data.error);
  if (!data?.video) throw new Error('Video belum tersimpan. Periksa konfigurasi Edge Function.');
  return data.video;
}

export async function setVideoLesson(videoId: string, lessonId: string | null) {
  const { data, error } = await client().from('video_tutorials').update({ lesson_id: lessonId }).eq('id', videoId).select('*').single();
  if (error) throw error;
  return data;
}

export async function setVideoPublished(videoId: string, published: boolean) {
  const { data, error } = await client().from('video_tutorials').update({ published }).eq('id', videoId).select('*').single();
  if (error) throw error;
  return data;
}

export async function deleteVideo(videoId: string) {
  const { data, error } = await client().from('video_tutorials').delete().eq('id', videoId).select('id').maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('Video tidak ditemukan atau akses ditolak.');
}

export async function listQuizzes(classId: string): Promise<LmsQuiz[]> {
  const { data, error } = await client().from('lms_quizzes').select('*').eq('class_id', classId).order('created_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function updateQuizPublished(quizId: string, published: boolean) {
  const { data, error } = await client().from('lms_quizzes').update({ published }).eq('id', quizId).select('*').single();
  if (error) throw error;
  return data;
}

export async function listQuizQuestions(quizId: string): Promise<LmsQuizQuestion[]> {
  const { data, error } = await client().from('lms_quiz_questions').select('*').eq('quiz_id', quizId).order('position');
  if (error) throw error;
  return data ?? [];
}

export async function getQuizDraft(quizId: string): Promise<QuizQuestionDraft[]> {
  const questions = await listQuizQuestions(quizId);
  if (!questions.length) return [];
  const { data: keys, error } = await client().from('lms_quiz_answer_keys').select('question_id,answer_payload').in('question_id', questions.map((question) => question.id));
  if (error) throw error;
  const keyMap = new Map((keys ?? []).map((item) => [item.question_id, item.answer_payload]));
  return questions.map((question) => {
    const payload = keyMap.get(question.id);
    const key = payload && typeof payload === 'object' && !Array.isArray(payload) ? payload as Record<string, Json> : {};
    const options = Array.isArray(question.options) ? question.options.filter((option): option is string => typeof option === 'string') : [];
    return {
      prompt: question.prompt,
      question_type: question.question_type,
      options,
      answer: typeof key.answer_index === 'number' ? key.answer_index : null,
      reference_answer: typeof key.reference_answer === 'string' ? key.reference_answer : '',
      points: question.points,
    };
  });
}

export async function saveQuiz(input: { quizId: string | null; classId: string; lessonId: string | null; title: string; instructions: string; timeLimitMinutes: number | null; published: boolean; questions: QuizQuestionDraft[] }): Promise<string> {
  const questions = input.questions.map((question, position) => ({
    prompt: question.prompt.trim(), question_type: question.question_type, options: question.question_type === 'single_choice' ? question.options.map((option) => option.trim()) : [],
    answer: question.question_type === 'single_choice' ? question.answer : null, reference_answer: question.reference_answer.trim(), points: question.points, position,
  }));
  const { data, error } = await client().rpc('dkv_save_lms_quiz', {
    p_quiz_id: input.quizId, p_class_id: input.classId, p_lesson_id: input.lessonId, p_title: input.title.trim(), p_instructions: input.instructions.trim(),
    p_time_limit_minutes: input.timeLimitMinutes, p_published: input.published, p_questions: questions,
  });
  if (error) throw error;
  return data;
}

export async function deleteQuiz(quizId: string) {
  const db = client();
  const { count, error: countError } = await db.from('lms_quiz_attempts').select('id', { count: 'exact', head: true }).eq('quiz_id', quizId);
  if (countError) throw countError;
  if ((count ?? 0) > 0) throw new Error('Kuis dengan percobaan siswa harus dipertahankan agar riwayat/feedback tidak hilang. Tarik publikasi sebagai gantinya.');
  const { data, error } = await db.from('lms_quizzes').delete().eq('id', quizId).select('id').maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('Kuis tidak ditemukan atau akses ditolak.');
}

export async function getStudentQuizAttempt(quizId: string, studentId: string): Promise<LmsQuizAttempt | null> {
  const { data, error } = await client().from('lms_quiz_attempts').select('*').eq('quiz_id', quizId).eq('student_id', studentId).maybeSingle();
  if (error) throw error;
  return data;
}

export async function listStudentQuizAttempts(classId: string, studentId: string): Promise<LmsQuizAttempt[]> {
  const { data, error } = await client().from('lms_quiz_attempts').select('*').eq('class_id', classId).eq('student_id', studentId).order('submitted_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function submitQuizAttempt(input: { quizId: string; classId: string; studentId: string; answers: Record<string, string | number> }): Promise<LmsQuizAttempt> {
  const { data, error } = await client().from('lms_quiz_attempts').insert({ quiz_id: input.quizId, class_id: input.classId, student_id: input.studentId, answers: input.answers, status: 'submitted' }).select('*').single();
  if (error) throw error;
  return data;
}

export async function listQuizAttempts(classId: string): Promise<Array<{ attempt: LmsQuizAttempt; quizTitle: string; studentName: string }>> {
  const db = client();
  const { data: attempts, error } = await db.from('lms_quiz_attempts').select('*').eq('class_id', classId).order('submitted_at', { ascending: false });
  if (error) throw error;
  if (!attempts?.length) return [];
  const quizIds = [...new Set(attempts.map((attempt) => attempt.quiz_id))];
  const studentIds = [...new Set(attempts.map((attempt) => attempt.student_id))];
  const [{ data: quizzes, error: quizError }, { data: profiles, error: profileError }] = await Promise.all([
    db.from('lms_quizzes').select('id,title').in('id', quizIds),
    db.from('profiles').select('id,full_name').in('id', studentIds),
  ]);
  if (quizError) throw quizError;
  if (profileError) throw profileError;
  const quizMap = new Map((quizzes ?? []).map((quiz) => [quiz.id, quiz.title]));
  const profileMap = new Map((profiles ?? []).map((profile) => [profile.id, profile.full_name]));
  return attempts.map((attempt) => ({ attempt, quizTitle: quizMap.get(attempt.quiz_id) ?? 'Kuis', studentName: profileMap.get(attempt.student_id) ?? 'Siswa' }));
}

export async function reviewQuizAttempt(input: { attemptId: string; score: number; feedback: string; reviewerId: string }) {
  if (input.score < 0 || input.score > 100) throw new Error('Nilai akhir harus 0–100.');
  const { data, error } = await client().from('lms_quiz_attempts').update({ score: input.score, feedback: input.feedback.trim(), status: 'reviewed', reviewed_by: input.reviewerId, reviewed_at: new Date().toISOString() }).eq('id', input.attemptId).select('*').single();
  if (error) throw error;
  return data;
}

export async function listAssignments(classId: string): Promise<Assignment[]> {
  const { data, error } = await client().from('assignments').select('*').eq('class_id', classId).order('created_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function saveAssignment(input: { id?: string; classId: string; lessonId: string | null; title: string; instructions: string; dueAt: string | null; rubric: string[]; createdBy: string; published: boolean }): Promise<Assignment> {
  const payload = { lesson_id: input.lessonId, title: input.title.trim(), instructions: input.instructions.trim(), due_at: input.dueAt, rubric: input.rubric.map((item) => item.trim()).filter(Boolean), published: input.published, max_score: 100 };
  const result = input.id
    ? await client().from('assignments').update(payload).eq('id', input.id).select('*').single()
    : await client().from('assignments').insert({ ...payload, class_id: input.classId, created_by: input.createdBy }).select('*').single();
  if (result.error) throw result.error;
  return result.data;
}

export async function updateAssignmentPublished(assignmentId: string, published: boolean) {
  const { data, error } = await client().from('assignments').update({ published }).eq('id', assignmentId).select('*').single();
  if (error) throw error;
  return data;
}

export async function deleteAssignment(assignmentId: string) {
  const db = client();
  const { count, error: countError } = await db.from('submissions').select('id', { count: 'exact', head: true }).eq('assignment_id', assignmentId);
  if (countError) throw countError;
  if ((count ?? 0) > 0) throw new Error('Tugas dengan submission siswa harus dipertahankan agar file, nilai, dan feedback tidak hilang. Tarik publikasi sebagai gantinya.');
  const { data, error } = await db.from('assignments').delete().eq('id', assignmentId).select('id').maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('Tugas tidak ditemukan atau akses ditolak.');
}

export async function getStudentSubmission(assignmentId: string, studentId: string): Promise<Submission | null> {
  const { data, error } = await client().from('submissions').select('*').eq('assignment_id', assignmentId).eq('student_id', studentId).maybeSingle();
  if (error) throw error;
  return data;
}

export async function listStudentSubmissions(classId: string, studentId: string): Promise<Array<{ submission: Submission; assignmentTitle: string }>> {
  const db = client();
  const { data: assignments, error: assignmentError } = await db.from('assignments').select('id,title').eq('class_id', classId);
  if (assignmentError) throw assignmentError;
  if (!assignments?.length) return [];
  const { data: submissions, error } = await db.from('submissions').select('*').eq('student_id', studentId).in('assignment_id', assignments.map((assignment) => assignment.id)).order('submitted_at', { ascending: false });
  if (error) throw error;
  const titleMap = new Map(assignments.map((assignment) => [assignment.id, assignment.title]));
  return (submissions ?? []).map((submission) => ({ submission, assignmentTitle: titleMap.get(submission.assignment_id) ?? 'Tugas' }));
}

export async function submitAssignment(input: { assignmentId: string; classId: string; studentId: string; file: File; note: string }): Promise<Submission> {
  const existing = await getStudentSubmission(input.assignmentId, input.studentId);
  if (existing) throw new Error('Satu submission sudah tercatat untuk tugas ini. Buka feedback Guru jika memerlukan tindak lanjut.');
  const fileName = cleanFileName(input.file.name);
  const path = `submissions/${input.classId}/${input.assignmentId}/${input.studentId}/${crypto.randomUUID()}_${fileName}`;
  await uploadPrivate(path, input.file);
  const { data, error } = await client().from('submissions').insert({ assignment_id: input.assignmentId, student_id: input.studentId, storage_path: path, note: input.note.trim(), status: 'submitted' }).select('*').single();
  if (error) {
    await client().storage.from(LMS_BUCKET).remove([path]).catch(() => undefined);
    throw error;
  }
  return data;
}

export async function listTeacherSubmissions(classId: string): Promise<Array<{ submission: Submission; assignmentTitle: string; maxScore: number; studentName: string }>> {
  const db = client();
  const { data: assignments, error: assignmentError } = await db.from('assignments').select('id,title,max_score').eq('class_id', classId);
  if (assignmentError) throw assignmentError;
  if (!assignments?.length) return [];
  const assignmentIds = assignments.map((assignment) => assignment.id);
  const { data: submissions, error } = await db.from('submissions').select('*').in('assignment_id', assignmentIds).order('submitted_at', { ascending: false });
  if (error) throw error;
  if (!submissions?.length) return [];
  const studentIds = [...new Set(submissions.map((item) => item.student_id))];
  const { data: profiles, error: profileError } = await db.from('profiles').select('id,full_name').in('id', studentIds);
  if (profileError) throw profileError;
  const assignmentsById = new Map(assignments.map((assignment) => [assignment.id, assignment]));
  const profilesById = new Map((profiles ?? []).map((profile) => [profile.id, profile.full_name]));
  return submissions.map((submission) => {
    const assignment = assignmentsById.get(submission.assignment_id);
    return { submission, assignmentTitle: assignment?.title ?? 'Tugas', maxScore: assignment?.max_score ?? 100, studentName: profilesById.get(submission.student_id) ?? 'Siswa' };
  });
}

export async function reviewSubmission(input: { submissionId: string; score: number; feedback: string; reviewerId: string }) {
  if (input.score < 0 || input.score > 100) throw new Error('Nilai akhir harus 0–100.');
  const { data, error } = await client().from('submissions').update({ score: input.score, feedback: input.feedback.trim(), status: 'reviewed', reviewed_by: input.reviewerId, reviewed_at: new Date().toISOString() }).eq('id', input.submissionId).select('*').single();
  if (error) throw error;
  return data;
}

export async function listStudentProgress(classId: string, studentId: string): Promise<LessonProgress[]> {
  const { data, error } = await client().from('lesson_progress').select('*').eq('class_id', classId).eq('student_id', studentId).order('updated_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function listClassProgress(classId: string): Promise<Array<{ progress: LessonProgress; lessonTitle: string; studentName: string }>> {
  const db = client();
  const { data: progress, error } = await db.from('lesson_progress').select('*').eq('class_id', classId).order('updated_at', { ascending: false });
  if (error) throw error;
  if (!progress?.length) return [];
  const lessonIds = [...new Set(progress.map((item) => item.lesson_id))];
  const studentIds = [...new Set(progress.map((item) => item.student_id))];
  const [{ data: lessons, error: lessonError }, { data: profiles, error: profileError }] = await Promise.all([
    db.from('lessons').select('id,title').in('id', lessonIds),
    db.from('profiles').select('id,full_name').in('id', studentIds),
  ]);
  if (lessonError) throw lessonError;
  if (profileError) throw profileError;
  const lessonMap = new Map((lessons ?? []).map((lesson) => [lesson.id, lesson.title]));
  const profileMap = new Map((profiles ?? []).map((profile) => [profile.id, profile.full_name]));
  return progress.map((item) => ({ progress: item, lessonTitle: lessonMap.get(item.lesson_id) ?? 'Materi', studentName: profileMap.get(item.student_id) ?? 'Siswa' }));
}

export async function markLessonComplete(input: { classId: string; lessonId: string; studentId: string }): Promise<LessonProgress> {
  const { data, error } = await client().from('lesson_progress').upsert({ class_id: input.classId, lesson_id: input.lessonId, student_id: input.studentId, status: 'completed', progress_percent: 100, completed_at: new Date().toISOString() }, { onConflict: 'lesson_id,student_id' }).select('*').single();
  if (error) throw error;
  return data;
}

export function roleCanManageLms(role: UserRole) {
  return role === 'admin' || role === 'guru';
}

export type ReviewQueue = TeacherReviewQueue;
