import { supabase } from './supabase';
import { ACADEMY_CATALOG, academyByCode, academyLessonContent } from './academyCatalog';
import type { CompetencyAssessment, CompetencyEvidenceType, CompetencyMasteryLevel, AcademyAssignment, LessonCompetency } from '../types/lms';
import type { DkvAcademyCode } from '../types/academies';

function client() {
  if (!supabase) throw new Error('Supabase belum dikonfigurasi. Isi .env.local lalu restart aplikasi.');
  return supabase;
}

export async function listAcademyAssignments(classId: string): Promise<AcademyAssignment[]> {
  const { data, error } = await client().from('lms_academy_assignments').select('*').eq('class_id', classId).order('created_at');
  if (error) throw error;
  return data ?? [];
}

export async function listLessonCompetencies(classId: string): Promise<LessonCompetency[]> {
  const { data, error } = await client().from('lms_lesson_competencies').select('*').eq('class_id', classId);
  if (error) throw error;
  return data ?? [];
}

export async function listCompetencyAssessments(classId: string, studentId?: string): Promise<CompetencyAssessment[]> {
  let query = client().from('lms_competency_assessments').select('*').eq('class_id', classId).order('reviewed_at', { ascending: false });
  if (studentId) query = query.eq('student_id', studentId);
  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}

export async function assignAcademyToClass(classId: string, academyCode: DkvAcademyCode): Promise<string> {
  const academy = academyByCode(academyCode);
  if (!academy) throw new Error('Akademi tidak ditemukan. Muat ulang halaman.');
  const lessons = academy.lessons.map((item) => ({
    title: item.title,
    summary: item.summary,
    content_text: academyLessonContent(item),
    estimated_minutes: item.estimatedMinutes,
    competency_codes: item.competencyCodes,
    references: item.references.map((reference) => ({ title: reference.title, url: reference.url, description: reference.description })),
  }));
  const quiz = {
    title: academy.quiz.title,
    instructions: academy.quiz.instructions,
    questions: academy.quiz.questions.map((question, position) => ({
      prompt: question.prompt,
      question_type: 'short_answer',
      options: [],
      points: question.points,
      position,
      reference_answer: '',
    })),
  };
  const toAssignment = (brief: typeof academy.task) => ({
    title: brief.title,
    lesson_index: brief.lessonIndex + 1,
    instructions: brief.instructions,
    rubric: brief.rubric,
  });
  const { data, error } = await client().rpc('dkv_assign_competency_academy', {
    p_class_id: classId,
    p_academy_code: academyCode,
    p_lessons: lessons,
    p_quiz: quiz,
    p_task: toAssignment(academy.task),
    p_project: toAssignment(academy.project),
  });
  if (error) throw error;
  return data;
}

export async function setAcademyPublished(runId: string, published: boolean): Promise<boolean> {
  const { data, error } = await client().rpc('dkv_publish_competency_academy', { p_run_id: runId, p_published: published });
  if (error) throw error;
  return data;
}

export async function saveCompetencyAssessment(input: {
  classId: string;
  academyCode: DkvAcademyCode;
  studentId: string;
  competencyCode: string;
  sourceType: CompetencyEvidenceType;
  sourceId: string;
  masteryLevel: CompetencyMasteryLevel;
  score: number;
  feedback: string;
}): Promise<string> {
  if (!Number.isFinite(input.score) || input.score < 0 || input.score > 100) throw new Error('Nilai kompetensi harus 0–100.');
  const { data, error } = await client().rpc('dkv_save_competency_assessment', {
    p_class_id: input.classId,
    p_academy_code: input.academyCode,
    p_student_id: input.studentId,
    p_competency_code: input.competencyCode,
    p_source_type: input.sourceType,
    p_source_id: input.sourceId,
    p_mastery_level: input.masteryLevel,
    p_score: input.score,
    p_feedback: input.feedback.trim(),
  });
  if (error) throw error;
  return data;
}

export function academyRunByCode(rows: AcademyAssignment[], code: DkvAcademyCode): AcademyAssignment | undefined {
  return rows.find((row) => row.academy_code === code);
}

export function academyCatalog() {
  return ACADEMY_CATALOG;
}
