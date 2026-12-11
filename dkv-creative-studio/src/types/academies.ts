export type DkvAcademyCode =
  | 'photography'
  | 'product-photography'
  | 'photojournalism'
  | 'videography'
  | 'cinematography'
  | 'short-film'
  | 'live-streaming'
  | 'audio-production'
  | 'photo-editing'
  | 'video-editing';

export interface AcademyReference {
  title: string;
  url: string;
  description: string;
}

export interface AcademyCompetency {
  code: string;
  title: string;
  statement: string;
  domain: string;
}

export interface AcademyLessonTemplate {
  title: string;
  summary: string;
  objective: string;
  materials: string[];
  tutorial: string[];
  demonstration: string;
  practiceSteps: string[];
  evidence: string;
  competencyCodes: string[];
  estimatedMinutes: number;
  references: AcademyReference[];
}

export interface AcademyQuizPrompt {
  prompt: string;
  points: number;
}

export interface AcademyQuizTemplate {
  title: string;
  instructions: string;
  questions: AcademyQuizPrompt[];
}

export interface AcademyWorkBrief {
  title: string;
  lessonIndex: number;
  instructions: string;
  rubric: string[];
}

export interface DkvAcademy {
  code: DkvAcademyCode;
  number: number;
  title: string;
  shortTitle: string;
  category: string;
  level: string;
  estimatedHours: number;
  tagline: string;
  description: string;
  prerequisites: string[];
  safety: string;
  outcomes: string[];
  competencies: AcademyCompetency[];
  lessons: AcademyLessonTemplate[];
  quiz: AcademyQuizTemplate;
  task: AcademyWorkBrief;
  project: AcademyWorkBrief;
}
