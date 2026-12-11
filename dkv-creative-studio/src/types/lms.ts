import type { Database, Json } from './database';

export type Subject = Database['public']['Tables']['subjects']['Row'];
export type CurriculumDocument = Database['public']['Tables']['curriculum_documents']['Row'];
export type LearningModule = Database['public']['Tables']['learning_modules']['Row'];
export type Lesson = Database['public']['Tables']['lessons']['Row'];
export type LessonResource = Database['public']['Tables']['lesson_resources']['Row'];
export type VideoTutorial = Database['public']['Tables']['video_tutorials']['Row'];
export type Assignment = Database['public']['Tables']['assignments']['Row'];
export type Submission = Database['public']['Tables']['submissions']['Row'];
export type LmsQuiz = Database['public']['Tables']['lms_quizzes']['Row'];
export type LmsQuizQuestion = Database['public']['Tables']['lms_quiz_questions']['Row'];
export type LmsQuizAttempt = Database['public']['Tables']['lms_quiz_attempts']['Row'];
export type LessonProgress = Database['public']['Tables']['lesson_progress']['Row'];
export type AcademyCatalogEntry = Database['public']['Tables']['dkv_academy_catalog']['Row'];
export type CompetencyCatalogEntry = Database['public']['Tables']['dkv_competency_catalog']['Row'];
export type AcademyAssignment = Database['public']['Tables']['lms_academy_assignments']['Row'];
export type LessonCompetency = Database['public']['Tables']['lms_lesson_competencies']['Row'];
export type CompetencyAssessment = Database['public']['Tables']['lms_competency_assessments']['Row'];
export type CompetencyEvidenceType = CompetencyAssessment['source_type'];
export type CompetencyMasteryLevel = 1 | 2 | 3 | 4;

export interface VideoSearchResult {
  videoId: string;
  title: string;
  channelTitle: string;
  thumbnailUrl: string;
  videoUrl: string;
  durationSeconds: number | null;
  verifiedAt: string;
}

export type CurriculumKind = CurriculumDocument['content_type'];

export interface CurriculumDocumentDraft {
  title: string;
  content_text: string;
  change_note: string;
}

export interface QuizQuestionDraft {
  prompt: string;
  question_type: 'single_choice' | 'short_answer';
  options: string[];
  answer: number | null;
  reference_answer: string;
  points: number;
}

export interface QuizAnswerPayload {
  [questionId: string]: Json;
}

export interface TeacherSubmissionRecord {
  submission: Submission;
  assignmentTitle: string;
  maxScore: number;
  studentName: string;
}

export interface TeacherQuizAttemptRecord {
  attempt: LmsQuizAttempt;
  quizTitle: string;
  studentName: string;
}

export interface ClassProgressRecord {
  progress: LessonProgress;
  lessonTitle: string;
  studentName: string;
}

export interface StudentSubmissionRecord {
  submission: Submission;
  assignmentTitle: string;
}

export interface LmsWorkspaceData {
  subjects: Subject[];
  curriculum: CurriculumDocument[];
  modules: LearningModule[];
  lessons: Lesson[];
  resources: LessonResource[];
  videos: VideoTutorial[];
  quizzes: LmsQuiz[];
  assignments: Assignment[];
  teacherSubmissions: TeacherSubmissionRecord[];
  quizAttempts: TeacherQuizAttemptRecord[];
  classProgress: ClassProgressRecord[];
  studentSubmissions: StudentSubmissionRecord[];
  studentAttempts: LmsQuizAttempt[];
  studentProgress: LessonProgress[];
  academyAssignments: AcademyAssignment[];
  lessonCompetencies: LessonCompetency[];
  competencyAssessments: CompetencyAssessment[];
}

export interface TeacherReviewQueue {
  kind: 'submission' | 'quiz';
  id: string;
  class_id: string;
  student_id: string;
  title: string;
  submitted_at: string;
  note: string;
  storage_path: string | null;
  score: number | null;
  feedback: string;
}
