export type UserRole = 'admin' | 'guru' | 'siswa';
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];
type DbTable<Row, Insert = Partial<Row>, Update = Partial<Row>> = { Row: Row; Insert: Insert; Update: Update; Relationships: [] };
type InsertRow<Row, Required extends keyof Row> = Pick<Row, Required> & Partial<Omit<Row, Required>>;

type ProfileRow = { id: string; full_name: string; role: UserRole; avatar_path: string | null; school_name: string | null; bio: string; created_at: string; updated_at: string };
type ClassRow = { id: string; name: string; school_name: string; created_by: string; created_at: string; updated_at: string };
type MembershipRow = { class_id: string; user_id: string; joined_at: string };
type SubjectRow = { id: string; class_id: string; name: string; code: string; description: string; created_by: string; created_at: string; updated_at: string };
type CurriculumDocumentRow = { id: string; document_key: string; class_id: string; subject_id: string; content_type: 'cp' | 'tp' | 'atp' | 'modul_ajar' | 'asesmen' | 'proyek'; title: string; content_text: string; version: number; change_note: string; is_current: boolean; published: boolean; created_by: string; created_at: string };
type ModuleRow = { id: string; class_id: string; subject_id: string; title: string; summary: string; position: number; published: boolean; created_by: string; created_at: string; updated_at: string };
type LessonRow = { id: string; class_id: string; module_id: string; title: string; summary: string; content_text: string; estimated_minutes: number; position: number; published: boolean; created_by: string; created_at: string; updated_at: string };
type LessonResourceRow = { id: string; class_id: string; lesson_id: string; title: string; description: string; resource_type: 'link' | 'file'; url: string | null; storage_path: string | null; published: boolean; created_by: string; created_at: string };
type VideoTutorialRow = { id: string; class_id: string; lesson_id: string | null; provider: 'youtube'; provider_video_id: string; title: string; channel_title: string; thumbnail_url: string; video_url: string; duration_seconds: number | null; verified_at: string; published: boolean; added_by: string; created_at: string };
type AssignmentRow = { id: string; class_id: string; lesson_id: string | null; title: string; instructions: string; due_at: string | null; rubric: Json; max_score: number; created_by: string; published: boolean; created_at: string; updated_at: string };
type SubmissionRow = { id: string; assignment_id: string; student_id: string; storage_path: string | null; note: string; status: 'submitted' | 'reviewed'; submitted_at: string; score: number | null; feedback: string; reviewed_by: string | null; reviewed_at: string | null };
type LmsQuizRow = { id: string; class_id: string; lesson_id: string | null; title: string; instructions: string; time_limit_minutes: number | null; published: boolean; created_by: string; created_at: string; updated_at: string };
type LmsQuizQuestionRow = { id: string; quiz_id: string; class_id: string; position: number; prompt: string; question_type: 'single_choice' | 'short_answer'; options: Json; points: number; created_at: string };
type LmsQuizAnswerKeyRow = { question_id: string; class_id: string; answer_payload: Json; updated_by: string; updated_at: string };
type LmsQuizAttemptRow = { id: string; quiz_id: string; class_id: string; student_id: string; answers: Json; status: 'submitted' | 'reviewed'; score: number | null; feedback: string; reviewed_by: string | null; reviewed_at: string | null; submitted_at: string; created_at: string };
type LessonProgressRow = { id: string; class_id: string; lesson_id: string; student_id: string; status: 'in_progress' | 'completed'; progress_percent: number; started_at: string; completed_at: string | null; updated_at: string };
type AcademyCode = 'photography' | 'product-photography' | 'photojournalism' | 'videography' | 'cinematography' | 'short-film' | 'live-streaming' | 'audio-production' | 'photo-editing' | 'video-editing';
type AcademyCatalogRow = { code: AcademyCode; position: number; title: string; tagline: string; description: string; level: string; estimated_hours: number; active: boolean; created_at: string };
type CompetencyCatalogRow = { code: string; academy_code: AcademyCode; position: number; title: string; statement: string; domain: string; created_at: string };
type AcademyAssignmentRow = { id: string; class_id: string; academy_code: AcademyCode; subject_id: string; module_id: string; quiz_id: string; task_assignment_id: string; project_assignment_id: string; deployed_by: string | null; created_at: string };
type LessonCompetencyRow = { class_id: string; lesson_id: string; competency_code: string; created_at: string };
type CompetencyAssessmentRow = { id: string; class_id: string; academy_code: AcademyCode; student_id: string; competency_code: string; source_type: 'quiz' | 'task' | 'project'; source_id: string; mastery_level: number; score: number; feedback: string; reviewed_by: string; reviewed_at: string; updated_at: string };
type CreativeProjectType = 'photography' | 'photojournalism' | 'product-photography' | 'short-film' | 'videography' | 'live-streaming';
type CreativeProjectStatus = 'in_progress' | 'in_review' | 'needs_revision' | 'completed' | 'archived';
type CreativeProjectTemplateRow = { project_type: CreativeProjectType; title: string; description: string; collaboration: 'individual' | 'group'; stage_blueprint: Json; active: boolean; created_at: string; updated_at: string };
type CreativeProjectRow = { id: string; class_id: string; project_type: CreativeProjectType; collaboration: 'individual' | 'group'; title: string; brief: string; owner_id: string; status: CreativeProjectStatus; due_at: string; created_by: string; created_at: string; updated_at: string };
type CreativeProjectMemberRow = { project_id: string; class_id: string; user_id: string; crew_role: string; responsibility: string; is_owner: boolean; public_consent: boolean; consent_at: string | null; joined_at: string; updated_at: string };
type CreativeProjectStageRow = { id: string; project_id: string; class_id: string; code: string; title: string; instructions: string; position: number; due_at: string; status: 'not_started' | 'in_progress' | 'submitted' | 'changes_requested' | 'approved'; submission_note: string; submitted_at: string | null; created_at: string; updated_at: string };
type CreativeProjectReviewRow = { id: string; project_id: string; class_id: string; stage_id: string; reviewer_id: string; decision: 'approved' | 'changes_requested'; feedback: string; created_at: string };
type CreativeProjectAssetRow = { id: string; project_id: string; class_id: string; stage_id: string | null; uploaded_by: string; asset_type: 'process' | 'storyboard' | 'shot_list' | 'presentation' | 'final' | 'other'; storage_path: string; file_name: string; mime_type: string; byte_size: number; caption: string; revision_of: string | null; created_at: string };
type CreativeStoryboardFrameRow = { id: string; project_id: string; class_id: string; position: number; scene_no: string; shot_size: string; camera_angle: string; action: string; dialogue_audio: string; duration_seconds: number; created_by: string; created_at: string; updated_at: string };
type CreativeShotListItemRow = { id: string; project_id: string; class_id: string; scene_no: string; shot_no: string; position: number; shot_size: string; camera_angle: string; focal_length_mm: number | null; camera_movement: string; action: string; assigned_to: string | null; status: 'planned' | 'ready' | 'captured' | 'redo'; notes: string; created_by: string; created_at: string; updated_at: string };
type CreativeProductionTaskRow = { id: string; project_id: string; class_id: string; stage_id: string | null; title: string; responsible_user_id: string; starts_at: string; due_at: string; status: 'todo' | 'doing' | 'done' | 'blocked'; notes: string; created_by: string; created_at: string; updated_at: string };
type CreativeProjectAssessmentRow = { id: string; project_id: string; class_id: string; scope: 'individual' | 'team'; student_id: string | null; rubric_scores: Json; score: number; feedback: string; reviewer_id: string; reviewed_at: string };
type CreativeProjectReflectionRow = { id: string; project_id: string; class_id: string; scope: 'individual' | 'team'; student_id: string | null; contribution: string; learning: string; next_step: string; created_at: string; updated_at: string };
type CreativeProjectPresentationRow = { id: string; project_id: string; class_id: string; presenter_id: string; title: string; presentation_text: string; status: 'draft' | 'scheduled' | 'presented'; scheduled_at: string | null; presented_at: string | null; teacher_feedback: string; reviewed_by: string | null; reviewed_at: string | null; created_at: string; updated_at: string };
type PortfolioItemRow = { id: string; student_id: string; class_id: string | null; title: string; description: string; storage_path: string | null; status: 'draft' | 'pending' | 'approved' | 'rejected' | 'published' | 'withdrawn'; reviewed_by: string | null; reviewed_at: string | null; published_at: string | null; created_at: string; updated_at: string; project_id: string | null; public_title: string; public_description: string; credit_line: string; cover_asset_id: string | null; rights_confirmed: boolean; review_feedback: string };
type FactoryClientRow = { id: string; class_id: string; client_name: string; organization: string; client_type: 'simulation' | 'community' | 'business' | 'internal'; contact_name: string; contact_email: string; contact_phone: string; notes: string; is_active: boolean; created_by: string; created_at: string; updated_at: string };
type FactoryJobStatus = 'briefed' | 'ready_for_production' | 'in_production' | 'revision' | 'ready_for_delivery' | 'delivered' | 'evaluated' | 'closed' | 'cancelled';
type FactoryJobRow = { id: string; class_id: string; client_id: string; job_code: string; title: string; service_type: string; client_brief: string; target_audience: string; objective: string; deliverables: Json; constraints: string; due_at: string; status: FactoryJobStatus; created_by: string; created_at: string; updated_at: string };
type FactoryTeamRow = { job_id: string; class_id: string; user_id: string; production_role: string; responsibility: string; assigned_by: string; joined_at: string };
type FactoryDocumentKind = 'proposal' | 'budget' | 'quotation' | 'contract' | 'invoice' | 'portfolio';
type FactoryDocumentStatus = 'draft' | 'pending' | 'approved' | 'rejected' | 'accepted' | 'signed' | 'issued' | 'paid';
type FactoryDocumentRow = { id: string; job_id: string; class_id: string; kind: FactoryDocumentKind; title: string; payload: Json; total_amount: number; status: FactoryDocumentStatus; version: number; created_by: string; updated_by: string; reviewed_by: string | null; reviewed_at: string | null; review_feedback: string; decision_by: string | null; decision_at: string | null; created_at: string; updated_at: string };
type FactoryMilestoneRow = { id: string; job_id: string; class_id: string; code: 'kickoff' | 'preproduction' | 'production' | 'quality-review' | 'delivery'; title: string; instructions: string; position: number; due_at: string; status: 'not_started' | 'in_progress' | 'submitted' | 'changes_requested' | 'approved'; submission_note: string; submitted_at: string | null; teacher_feedback: string; reviewed_by: string | null; reviewed_at: string | null; created_at: string; updated_at: string };
type FactoryReviewRow = { id: string; job_id: string; class_id: string; milestone_id: string; reviewer_id: string; decision: 'approved' | 'changes_requested'; feedback: string; created_at: string };
type FactoryAssetRow = { id: string; job_id: string; class_id: string; milestone_id: string | null; uploaded_by: string; asset_type: 'evidence' | 'delivery' | 'portfolio'; storage_path: string; file_name: string; mime_type: string; byte_size: number; caption: string; created_at: string };
type FactoryWorklogRow = { id: string; job_id: string; class_id: string; milestone_id: string | null; user_id: string; activity: string; minutes: number; note: string; created_at: string };
type FactoryCostEntryRow = { id: string; job_id: string; class_id: string; entered_by: string; category: string; description: string; amount: number; occurred_on: string; created_at: string };
type FactoryEvaluationRow = { id: string; job_id: string; class_id: string; scope: 'team' | 'individual'; student_id: string | null; quality_score: number; contribution_score: number | null; rubric_scores: Json; feedback: string; reviewer_id: string; reviewed_at: string };
type Phase7AiTutorSessionRow = { id: string; user_id: string; class_id: string | null; project_id: string | null; title: string; created_at: string; updated_at: string };
type Phase7AiTutorTurnRow = { id: string; session_id: string; role: 'user' | 'assistant'; content: string; created_at: string };
type Phase7AiTutorUsageRow = { id: string; user_id: string; session_id: string | null; reserved_at: string };
type Phase7CareerAttemptRow = { id: string; class_id: string; user_id: string; career_track: string; scenario_code: string; selected_option: string; score: number; reflection: string; created_at: string };
type Phase7FreelanceRunRow = { id: string; class_id: string; user_id: string; service_code: string; estimated_hours: number; quote_amount: number; direct_cost: number; scope_decision: 'change-order' | 'decline' | 'absorb'; simulated_profit: number; score: number; reflection: string; created_at: string };
type Phase7CompetitionRow = { id: string; class_id: string; title: string; brief: string; rules: string; due_at: string; announce_at: string | null; status: 'draft' | 'open' | 'judging' | 'closed'; created_by: string; created_at: string; updated_at: string };
type Phase7CompetitionEntryRow = { id: string; competition_id: string; class_id: string; student_id: string; portfolio_item_id: string; project_id: string; title: string; statement: string; status: 'submitted' | 'shortlisted' | 'awarded' | 'not_selected' | 'withdrawn'; award_title: string; reviewer_feedback: string; reviewed_by: string | null; reviewed_at: string | null; submitted_at: string };
type Phase7CompetitionReviewRow = { id: string; entry_id: string; class_id: string; judge_id: string; decision: 'shortlist' | 'award' | 'not_selected' | 'comment'; score: number; feedback: string; created_at: string };
type Phase7CertificateRow = { id: string; class_id: string; student_id: string; recipient_name: string; title: string; description: string; source_kind: 'portfolio' | 'project' | 'competition' | 'competency'; source_id: string; competency_codes: string[]; credential_code: string; status: 'active' | 'revoked'; issued_by: string; issued_at: string; revoked_by: string | null; revoked_at: string | null; revoke_reason: string };
type Phase7EquipmentRow = { id: string; class_id: string; asset_tag: string; name: string; category: string; description: string; quantity: number; status: 'available' | 'maintenance' | 'retired'; created_by: string; created_at: string; updated_at: string };
type Phase7EquipmentLoanRow = { id: string; equipment_id: string; class_id: string; borrower_id: string; project_id: string | null; factory_job_id: string | null; units: number; starts_at: string; due_at: string; status: 'requested' | 'approved' | 'rejected' | 'checked_out' | 'returned' | 'cancelled'; note: string; condition_out: string; condition_in: string; approved_by: string | null; requested_at: string; updated_at: string; checked_out_at: string | null; returned_at: string | null };
type Phase7StudioRow = { id: string; class_id: string; name: string; room: string; capacity: number; amenities: Json; is_active: boolean; created_by: string; created_at: string; updated_at: string };
type Phase7StudioBookingRow = { id: string; studio_id: string; class_id: string; requested_by: string; project_id: string | null; factory_job_id: string | null; purpose: string; starts_at: string; ends_at: string; attendee_count: number; status: 'pending' | 'approved' | 'rejected' | 'cancelled' | 'completed'; note: string; reviewed_by: string | null; reviewed_at: string | null; created_at: string; updated_at: string };
type Phase7NotificationRow = { id: string; recipient_id: string; class_id: string | null; kind: string; title: string; body: string; href: string; created_at: string; read_at: string | null };
type Phase7SystemSettingRow = { setting_key: Phase7FeatureKey | 'maintenance_message'; setting_value: Json; updated_by: string | null; updated_at: string };
type Phase7AdminAuditRow = { id: string; actor_id: string; action: string; target: string; details: Json; created_at: string };

export type Phase7FeatureKey = 'ai_tutor_enabled' | 'career_simulator_enabled' | 'freelance_simulator_enabled' | 'competitions_enabled' | 'certificates_enabled' | 'competency_analytics_enabled' | 'teacher_reports_enabled' | 'achievement_dashboard_enabled' | 'equipment_enabled' | 'studio_booking_enabled' | 'notifications_enabled';

export interface Database {
  public: {
    Tables: {
      roles: DbTable<{ role: UserRole; label: string; description: string; created_at: string }, InsertRow<{ role: UserRole; label: string; description: string; created_at: string }, 'role' | 'label'>>;
      profiles: DbTable<ProfileRow, InsertRow<ProfileRow, 'id'>, Partial<ProfileRow>>;
      classes: DbTable<ClassRow, InsertRow<ClassRow, 'name' | 'created_by'>, Partial<ClassRow>>;
      class_memberships: DbTable<MembershipRow, InsertRow<MembershipRow, 'class_id' | 'user_id'>, Partial<MembershipRow>>;
      subjects: DbTable<SubjectRow, InsertRow<SubjectRow, 'class_id' | 'name' | 'created_by'>, Partial<SubjectRow>>;
      curriculum_documents: DbTable<CurriculumDocumentRow, InsertRow<CurriculumDocumentRow, 'document_key' | 'class_id' | 'subject_id' | 'content_type' | 'title' | 'content_text' | 'created_by'>, Partial<CurriculumDocumentRow>>;
      learning_modules: DbTable<ModuleRow, InsertRow<ModuleRow, 'class_id' | 'subject_id' | 'title' | 'created_by'>, Partial<ModuleRow>>;
      lessons: DbTable<LessonRow, InsertRow<LessonRow, 'class_id' | 'module_id' | 'title' | 'created_by'>, Partial<LessonRow>>;
      lesson_resources: DbTable<LessonResourceRow, InsertRow<LessonResourceRow, 'class_id' | 'lesson_id' | 'title' | 'resource_type' | 'created_by'>, Partial<LessonResourceRow>>;
      video_tutorials: DbTable<VideoTutorialRow, InsertRow<VideoTutorialRow, 'class_id' | 'provider_video_id' | 'title' | 'channel_title' | 'thumbnail_url' | 'video_url' | 'verified_at' | 'added_by'>, Partial<VideoTutorialRow>>;
      assignments: DbTable<AssignmentRow, InsertRow<AssignmentRow, 'class_id' | 'title' | 'created_by'>, Partial<AssignmentRow>>;
      submissions: DbTable<SubmissionRow, InsertRow<SubmissionRow, 'assignment_id' | 'student_id'>, Partial<SubmissionRow>>;
      lms_quizzes: DbTable<LmsQuizRow, InsertRow<LmsQuizRow, 'class_id' | 'title' | 'created_by'>, Partial<LmsQuizRow>>;
      lms_quiz_questions: DbTable<LmsQuizQuestionRow, InsertRow<LmsQuizQuestionRow, 'quiz_id' | 'class_id' | 'prompt' | 'question_type'>, Partial<LmsQuizQuestionRow>>;
      lms_quiz_answer_keys: DbTable<LmsQuizAnswerKeyRow, InsertRow<LmsQuizAnswerKeyRow, 'question_id' | 'class_id' | 'answer_payload' | 'updated_by'>, Partial<LmsQuizAnswerKeyRow>>;
      lms_quiz_attempts: DbTable<LmsQuizAttemptRow, InsertRow<LmsQuizAttemptRow, 'quiz_id' | 'class_id' | 'student_id'>, Partial<LmsQuizAttemptRow>>;
      lesson_progress: DbTable<LessonProgressRow, InsertRow<LessonProgressRow, 'class_id' | 'lesson_id' | 'student_id'>, Partial<LessonProgressRow>>;
      dkv_academy_catalog: DbTable<AcademyCatalogRow, InsertRow<AcademyCatalogRow, 'code' | 'position' | 'title' | 'tagline' | 'description' | 'estimated_hours'>, Partial<AcademyCatalogRow>>;
      dkv_competency_catalog: DbTable<CompetencyCatalogRow, InsertRow<CompetencyCatalogRow, 'code' | 'academy_code' | 'position' | 'title' | 'statement' | 'domain'>, Partial<CompetencyCatalogRow>>;
      lms_academy_assignments: DbTable<AcademyAssignmentRow, InsertRow<AcademyAssignmentRow, 'class_id' | 'academy_code' | 'subject_id' | 'module_id' | 'quiz_id' | 'task_assignment_id' | 'project_assignment_id'>, Partial<AcademyAssignmentRow>>;
      lms_lesson_competencies: DbTable<LessonCompetencyRow, InsertRow<LessonCompetencyRow, 'class_id' | 'lesson_id' | 'competency_code'>, Partial<LessonCompetencyRow>>;
      lms_competency_assessments: DbTable<CompetencyAssessmentRow, InsertRow<CompetencyAssessmentRow, 'class_id' | 'academy_code' | 'student_id' | 'competency_code' | 'source_type' | 'source_id' | 'mastery_level' | 'score' | 'reviewed_by'>, Partial<CompetencyAssessmentRow>>;
      creative_project_templates: DbTable<CreativeProjectTemplateRow, InsertRow<CreativeProjectTemplateRow, 'project_type' | 'title' | 'description' | 'collaboration' | 'stage_blueprint'>, Partial<CreativeProjectTemplateRow>>;
      creative_projects: DbTable<CreativeProjectRow, InsertRow<CreativeProjectRow, 'class_id' | 'project_type' | 'collaboration' | 'title' | 'brief' | 'owner_id' | 'due_at' | 'created_by'>, Partial<CreativeProjectRow>>;
      creative_project_members: DbTable<CreativeProjectMemberRow, InsertRow<CreativeProjectMemberRow, 'project_id' | 'class_id' | 'user_id' | 'crew_role' | 'responsibility'>, Partial<CreativeProjectMemberRow>>;
      creative_project_stages: DbTable<CreativeProjectStageRow, InsertRow<CreativeProjectStageRow, 'project_id' | 'class_id' | 'code' | 'title' | 'instructions' | 'position' | 'due_at'>, Partial<CreativeProjectStageRow>>;
      creative_project_reviews: DbTable<CreativeProjectReviewRow, InsertRow<CreativeProjectReviewRow, 'project_id' | 'class_id' | 'stage_id' | 'reviewer_id' | 'decision' | 'feedback'>, Partial<CreativeProjectReviewRow>>;
      creative_project_assets: DbTable<CreativeProjectAssetRow, InsertRow<CreativeProjectAssetRow, 'project_id' | 'class_id' | 'uploaded_by' | 'asset_type' | 'storage_path' | 'file_name' | 'mime_type' | 'byte_size'>, Partial<CreativeProjectAssetRow>>;
      creative_storyboard_frames: DbTable<CreativeStoryboardFrameRow, InsertRow<CreativeStoryboardFrameRow, 'project_id' | 'class_id' | 'position' | 'scene_no' | 'shot_size' | 'camera_angle' | 'action' | 'created_by'>, Partial<CreativeStoryboardFrameRow>>;
      creative_shot_list_items: DbTable<CreativeShotListItemRow, InsertRow<CreativeShotListItemRow, 'project_id' | 'class_id' | 'scene_no' | 'shot_no' | 'position' | 'shot_size' | 'camera_angle' | 'action' | 'created_by'>, Partial<CreativeShotListItemRow>>;
      creative_production_tasks: DbTable<CreativeProductionTaskRow, InsertRow<CreativeProductionTaskRow, 'project_id' | 'class_id' | 'title' | 'responsible_user_id' | 'starts_at' | 'due_at' | 'created_by'>, Partial<CreativeProductionTaskRow>>;
      creative_project_assessments: DbTable<CreativeProjectAssessmentRow, InsertRow<CreativeProjectAssessmentRow, 'project_id' | 'class_id' | 'scope' | 'rubric_scores' | 'score' | 'feedback' | 'reviewer_id'>, Partial<CreativeProjectAssessmentRow>>;
      creative_project_reflections: DbTable<CreativeProjectReflectionRow, InsertRow<CreativeProjectReflectionRow, 'project_id' | 'class_id' | 'scope' | 'contribution' | 'learning' | 'next_step'>, Partial<CreativeProjectReflectionRow>>;
      creative_project_presentations: DbTable<CreativeProjectPresentationRow, InsertRow<CreativeProjectPresentationRow, 'project_id' | 'class_id' | 'presenter_id' | 'title' | 'presentation_text'>, Partial<CreativeProjectPresentationRow>>;
      portfolio_items: DbTable<PortfolioItemRow, InsertRow<PortfolioItemRow, 'student_id' | 'title'>, Partial<PortfolioItemRow>>;
      creative_factory_clients: DbTable<FactoryClientRow, InsertRow<FactoryClientRow, 'class_id' | 'client_name' | 'created_by'>, Partial<FactoryClientRow>>;
      creative_factory_jobs: DbTable<FactoryJobRow, InsertRow<FactoryJobRow, 'class_id' | 'client_id' | 'job_code' | 'title' | 'service_type' | 'client_brief' | 'due_at' | 'created_by'>, Partial<FactoryJobRow>>;
      creative_factory_team: DbTable<FactoryTeamRow, InsertRow<FactoryTeamRow, 'job_id' | 'class_id' | 'user_id' | 'production_role' | 'responsibility' | 'assigned_by'>, Partial<FactoryTeamRow>>;
      creative_factory_documents: DbTable<FactoryDocumentRow, InsertRow<FactoryDocumentRow, 'job_id' | 'class_id' | 'kind' | 'title' | 'created_by' | 'updated_by'>, Partial<FactoryDocumentRow>>;
      creative_factory_milestones: DbTable<FactoryMilestoneRow, InsertRow<FactoryMilestoneRow, 'job_id' | 'class_id' | 'code' | 'title' | 'instructions' | 'position' | 'due_at'>, Partial<FactoryMilestoneRow>>;
      creative_factory_reviews: DbTable<FactoryReviewRow, InsertRow<FactoryReviewRow, 'job_id' | 'class_id' | 'milestone_id' | 'reviewer_id' | 'decision' | 'feedback'>, Partial<FactoryReviewRow>>;
      creative_factory_assets: DbTable<FactoryAssetRow, InsertRow<FactoryAssetRow, 'job_id' | 'class_id' | 'uploaded_by' | 'asset_type' | 'storage_path' | 'file_name' | 'mime_type' | 'byte_size'>, Partial<FactoryAssetRow>>;
      creative_factory_worklogs: DbTable<FactoryWorklogRow, InsertRow<FactoryWorklogRow, 'job_id' | 'class_id' | 'user_id' | 'activity' | 'minutes'>, Partial<FactoryWorklogRow>>;
      creative_factory_cost_entries: DbTable<FactoryCostEntryRow, InsertRow<FactoryCostEntryRow, 'job_id' | 'class_id' | 'entered_by' | 'category' | 'description' | 'amount'>, Partial<FactoryCostEntryRow>>;
      creative_factory_evaluations: DbTable<FactoryEvaluationRow, InsertRow<FactoryEvaluationRow, 'job_id' | 'class_id' | 'scope' | 'quality_score' | 'feedback' | 'reviewer_id'>, Partial<FactoryEvaluationRow>>;
      phase7_ai_tutor_sessions: DbTable<Phase7AiTutorSessionRow, InsertRow<Phase7AiTutorSessionRow, 'user_id'>, Partial<Phase7AiTutorSessionRow>>;
      phase7_ai_tutor_turns: DbTable<Phase7AiTutorTurnRow, InsertRow<Phase7AiTutorTurnRow, 'session_id' | 'role' | 'content'>, Partial<Phase7AiTutorTurnRow>>;
      phase7_ai_tutor_usage: DbTable<Phase7AiTutorUsageRow, InsertRow<Phase7AiTutorUsageRow, 'user_id'>, Partial<Phase7AiTutorUsageRow>>;
      phase7_career_attempts: DbTable<Phase7CareerAttemptRow, InsertRow<Phase7CareerAttemptRow, 'class_id' | 'user_id' | 'career_track' | 'scenario_code' | 'selected_option' | 'score'>, Partial<Phase7CareerAttemptRow>>;
      phase7_freelance_runs: DbTable<Phase7FreelanceRunRow, InsertRow<Phase7FreelanceRunRow, 'class_id' | 'user_id' | 'service_code' | 'estimated_hours' | 'quote_amount' | 'direct_cost' | 'scope_decision' | 'simulated_profit' | 'score'>, Partial<Phase7FreelanceRunRow>>;
      phase7_competitions: DbTable<Phase7CompetitionRow, InsertRow<Phase7CompetitionRow, 'class_id' | 'title' | 'brief' | 'due_at' | 'created_by'>, Partial<Phase7CompetitionRow>>;
      phase7_competition_entries: DbTable<Phase7CompetitionEntryRow, InsertRow<Phase7CompetitionEntryRow, 'competition_id' | 'class_id' | 'student_id' | 'portfolio_item_id' | 'project_id' | 'title' | 'statement'>, Partial<Phase7CompetitionEntryRow>>;
      phase7_competition_reviews: DbTable<Phase7CompetitionReviewRow, InsertRow<Phase7CompetitionReviewRow, 'entry_id' | 'class_id' | 'judge_id' | 'decision' | 'score' | 'feedback'>, Partial<Phase7CompetitionReviewRow>>;
      phase7_certificates: DbTable<Phase7CertificateRow, InsertRow<Phase7CertificateRow, 'class_id' | 'student_id' | 'recipient_name' | 'title' | 'source_kind' | 'source_id' | 'credential_code' | 'issued_by'>, Partial<Phase7CertificateRow>>;
      phase7_equipment: DbTable<Phase7EquipmentRow, InsertRow<Phase7EquipmentRow, 'class_id' | 'asset_tag' | 'name' | 'category' | 'created_by'>, Partial<Phase7EquipmentRow>>;
      phase7_equipment_loans: DbTable<Phase7EquipmentLoanRow, InsertRow<Phase7EquipmentLoanRow, 'equipment_id' | 'class_id' | 'borrower_id' | 'starts_at' | 'due_at'>, Partial<Phase7EquipmentLoanRow>>;
      phase7_studios: DbTable<Phase7StudioRow, InsertRow<Phase7StudioRow, 'class_id' | 'name' | 'created_by'>, Partial<Phase7StudioRow>>;
      phase7_studio_bookings: DbTable<Phase7StudioBookingRow, InsertRow<Phase7StudioBookingRow, 'studio_id' | 'class_id' | 'requested_by' | 'purpose' | 'starts_at' | 'ends_at'>, Partial<Phase7StudioBookingRow>>;
      phase7_notifications: DbTable<Phase7NotificationRow, InsertRow<Phase7NotificationRow, 'recipient_id' | 'kind' | 'title'>, Partial<Phase7NotificationRow>>;
      phase7_system_settings: DbTable<Phase7SystemSettingRow, InsertRow<Phase7SystemSettingRow, 'setting_key' | 'setting_value'>, Partial<Phase7SystemSettingRow>>;
      phase7_admin_audit: DbTable<Phase7AdminAuditRow, InsertRow<Phase7AdminAuditRow, 'actor_id' | 'action' | 'target'>, Partial<Phase7AdminAuditRow>>;
    };
    Views: Record<string, never>;
    Functions: {
      dkv_save_lms_quiz: {
        Args: { p_quiz_id: string | null; p_class_id: string; p_lesson_id: string | null; p_title: string; p_instructions: string; p_time_limit_minutes: number | null; p_published: boolean; p_questions: Json };
        Returns: string;
      };
      dkv_save_curriculum_document: {
        Args: { p_document_key: string | null; p_class_id: string; p_subject_id: string; p_content_type: 'cp' | 'tp' | 'atp' | 'modul_ajar' | 'asesmen' | 'proyek'; p_title: string; p_content_text: string; p_change_note: string; p_published: boolean };
        Returns: string;
      };
      dkv_delete_curriculum_document: {
        Args: { p_document_key: string; p_class_id: string };
        Returns: number;
      };
      dkv_assign_competency_academy: {
        Args: { p_class_id: string; p_academy_code: AcademyCode; p_lessons: Json; p_quiz: Json; p_task: Json; p_project: Json };
        Returns: string;
      };
      dkv_publish_competency_academy: {
        Args: { p_run_id: string; p_published: boolean };
        Returns: boolean;
      };
      dkv_save_competency_assessment: {
        Args: { p_class_id: string; p_academy_code: AcademyCode; p_student_id: string; p_competency_code: string; p_source_type: 'quiz' | 'task' | 'project'; p_source_id: string; p_mastery_level: number; p_score: number; p_feedback: string };
        Returns: string;
      };
      dkv_project_roster: {
        Args: { p_class_id: string };
        Returns: Array<{ user_id: string; full_name: string; role: UserRole }>;
      };
      dkv_create_creative_project: {
        Args: { p_class_id: string; p_project_type: CreativeProjectType; p_title: string; p_brief: string; p_due_at: string; p_crew: Json };
        Returns: string;
      };
      dkv_project_add_member: {
        Args: { p_project_id: string; p_user_id: string; p_crew_role: string; p_responsibility: string };
        Returns: boolean;
      };
      dkv_project_update_member: {
        Args: { p_project_id: string; p_user_id: string; p_crew_role: string; p_responsibility: string };
        Returns: boolean;
      };
      dkv_submit_creative_project_stage: {
        Args: { p_stage_id: string; p_submission_note: string };
        Returns: boolean;
      };
      dkv_review_creative_project_stage: {
        Args: { p_stage_id: string; p_decision: 'approved' | 'changes_requested'; p_feedback: string };
        Returns: boolean;
      };
      dkv_save_creative_project_assessment: {
        Args: { p_project_id: string; p_scope: 'individual' | 'team'; p_student_id: string | null; p_rubric_scores: Json; p_score: number; p_feedback: string };
        Returns: string;
      };
      dkv_set_project_public_consent: {
        Args: { p_project_id: string; p_consented: boolean };
        Returns: boolean;
      };
      dkv_save_creative_portfolio_draft: {
        Args: { p_item_id: string | null; p_project_id: string; p_title: string; p_description: string; p_public_title: string; p_public_description: string; p_credit_line: string; p_cover_asset_id: string | null; p_rights_confirmed: boolean };
        Returns: string;
      };
      dkv_request_creative_portfolio_review: {
        Args: { p_item_id: string };
        Returns: boolean;
      };
      dkv_cancel_creative_portfolio_review: {
        Args: { p_item_id: string };
        Returns: boolean;
      };
      dkv_review_creative_portfolio: {
        Args: { p_item_id: string; p_decision: 'approved' | 'rejected'; p_feedback: string };
        Returns: boolean;
      };
      dkv_publish_creative_portfolio: {
        Args: { p_item_id: string; p_publish: boolean };
        Returns: boolean;
      };
      dkv_factory_roster: { Args: { p_class_id: string; p_job_id: string | null }; Returns: Array<{ user_id: string; full_name: string; role: UserRole }> };
      dkv_factory_save_client: {
        Args: { p_client_id: string | null; p_class_id: string; p_client_name: string; p_organization: string; p_client_type: 'simulation' | 'community' | 'business' | 'internal'; p_contact_name: string; p_contact_email: string; p_contact_phone: string; p_notes: string; p_is_active: boolean };
        Returns: string;
      };
      dkv_factory_create_job: {
        Args: { p_class_id: string; p_client_id: string; p_title: string; p_service_type: string; p_client_brief: string; p_target_audience: string; p_objective: string; p_deliverables: Json; p_constraints: string; p_due_at: string; p_team: Json };
        Returns: string;
      };
      dkv_factory_save_document: { Args: { p_job_id: string; p_kind: string; p_title: string; p_payload: Json }; Returns: string };
      dkv_factory_submit_document: { Args: { p_job_id: string; p_kind: string }; Returns: boolean };
      dkv_factory_review_document: { Args: { p_document_id: string; p_decision: 'approved' | 'rejected'; p_feedback: string }; Returns: boolean };
      dkv_factory_accept_document: { Args: { p_document_id: string; p_action: 'accept_quote' | 'sign_contract' }; Returns: boolean };
      dkv_factory_authorize_production: { Args: { p_job_id: string }; Returns: boolean };
      dkv_factory_register_asset: { Args: { p_job_id: string; p_milestone_id: string | null; p_asset_type: 'evidence' | 'delivery' | 'portfolio'; p_storage_path: string; p_file_name: string; p_mime_type: string; p_byte_size: number; p_caption: string }; Returns: string };
      dkv_factory_submit_milestone: { Args: { p_milestone_id: string; p_submission_note: string }; Returns: boolean };
      dkv_factory_review_milestone: { Args: { p_milestone_id: string; p_decision: 'approved' | 'changes_requested'; p_feedback: string }; Returns: boolean };
      dkv_factory_issue_invoice: { Args: { p_job_id: string; p_due_at: string; p_notes: string }; Returns: string };
      dkv_factory_mark_invoice_paid: { Args: { p_job_id: string }; Returns: boolean };
      dkv_factory_save_evaluation: { Args: { p_job_id: string; p_scope: 'team' | 'individual'; p_student_id: string | null; p_quality_score: number; p_contribution_score: number | null; p_rubric_scores: Json; p_feedback: string }; Returns: string };
      dkv_phase7_feature_flags: { Args: Record<PropertyKey, never>; Returns: Json };
      dkv_phase7_can_tutor: { Args: { p_class_id: string | null; p_project_id: string | null }; Returns: boolean };
      dkv_phase7_reserve_tutor_turn: { Args: { p_session_id: string | null; p_class_id: string; p_project_id: string | null; p_question: string }; Returns: Json };
      dkv_phase7_save_tutor_exchange: { Args: { p_session_id: string | null; p_class_id: string | null; p_project_id: string | null; p_question: string; p_answer: string }; Returns: string };
      dkv_phase7_delete_tutor_session: { Args: { p_session_id: string }; Returns: boolean };
      dkv_phase7_save_career_attempt: { Args: { p_class_id: string; p_career_track: string; p_scenario_code: string; p_selected_option: string; p_score: number; p_reflection: string }; Returns: string };
      dkv_phase7_save_freelance_run: { Args: { p_class_id: string; p_service_code: string; p_estimated_hours: number; p_quote_amount: number; p_direct_cost: number; p_scope_decision: 'change-order' | 'decline' | 'absorb'; p_reflection: string }; Returns: string };
      dkv_phase7_create_competition: { Args: { p_class_id: string; p_title: string; p_brief: string; p_rules: string; p_due_at: string; p_announce_at: string | null }; Returns: string };
      dkv_phase7_set_competition_status: { Args: { p_competition_id: string; p_status: 'draft' | 'open' | 'judging' | 'closed' }; Returns: boolean };
      dkv_phase7_submit_competition_entry: { Args: { p_competition_id: string; p_portfolio_item_id: string; p_title: string; p_statement: string }; Returns: string };
      dkv_phase7_review_competition_entry: { Args: { p_entry_id: string; p_decision: 'shortlist' | 'award' | 'not_selected' | 'comment'; p_score: number; p_feedback: string; p_award_title: string }; Returns: string };
      dkv_phase7_issue_certificate: { Args: { p_class_id: string; p_student_id: string; p_source_kind: 'portfolio' | 'project' | 'competition' | 'competency'; p_source_id: string; p_title: string; p_description: string; p_competency_codes: string[] }; Returns: string };
      dkv_phase7_revoke_certificate: { Args: { p_certificate_id: string; p_reason: string }; Returns: boolean };
      dkv_phase7_save_equipment: { Args: { p_equipment_id: string | null; p_class_id: string; p_asset_tag: string; p_name: string; p_category: string; p_description: string; p_quantity: number; p_status: 'available' | 'maintenance' | 'retired' }; Returns: string };
      dkv_phase7_request_equipment: { Args: { p_equipment_id: string; p_units: number; p_starts_at: string; p_due_at: string; p_project_id: string | null; p_factory_job_id: string | null; p_note: string }; Returns: string };
      dkv_phase7_equipment_action: { Args: { p_loan_id: string; p_action: 'approve' | 'reject' | 'checkout' | 'return' | 'cancel'; p_note: string }; Returns: boolean };
      dkv_phase7_save_studio: { Args: { p_studio_id: string | null; p_class_id: string; p_name: string; p_room: string; p_capacity: number; p_amenities: Json; p_is_active: boolean }; Returns: string };
      dkv_phase7_book_studio: { Args: { p_studio_id: string; p_starts_at: string; p_ends_at: string; p_attendee_count: number; p_project_id: string | null; p_factory_job_id: string | null; p_purpose: string; p_note: string }; Returns: string };
      dkv_phase7_review_booking: { Args: { p_booking_id: string; p_decision: 'approve' | 'reject' | 'complete'; p_note: string }; Returns: boolean };
      dkv_phase7_cancel_booking: { Args: { p_booking_id: string }; Returns: boolean };
      dkv_phase7_studio_availability: { Args: { p_class_id: string; p_from: string; p_to: string }; Returns: Array<{ studio_id: string; starts_at: string; ends_at: string; status: string }> };
      dkv_phase7_mark_notifications_read: { Args: { p_notification_ids: string[] }; Returns: number };
      dkv_phase7_update_setting: { Args: { p_key: string; p_value: Json }; Returns: boolean };
      dkv_phase7_competency_analytics: { Args: { p_class_id: string; p_student_id: string | null }; Returns: Array<{ student_id: string; full_name: string; competency_code: string; competency_title: string; academy_code: string; source_type: string; score: number; mastery_level: number; reviewed_at: string }> };
      dkv_phase7_teacher_report: { Args: { p_class_id: string }; Returns: Json };
      dkv_phase7_admin_overview: { Args: Record<PropertyKey, never>; Returns: Json };
    };
    Enums: { dkv_role: UserRole };
    CompositeTypes: Record<string, never>;
  };
}

export interface Profile {
  id: string;
  full_name: string;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface DkvClass {
  id: string;
  name: string;
  school_name: string;
  created_by: string;
  created_at: string;
  memberCount?: number | null;
}

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Super Admin',
  guru: 'Guru',
  siswa: 'Siswa',
};
