-- DKV Creative Studio · Phase 2 LMS migration
-- Prerequisite: apply ../supabase-schema.sql (Phase 1) to a Supabase STAGING project first.
-- This migration is not proof of live deployment. Review, apply in staging, then run docs/PHASE2_QA.md.

-- Extend existing assignment/submission records rather than replacing them.
alter table public.assignments
  add column if not exists lesson_id uuid,
  add column if not exists rubric jsonb not null default '[]'::jsonb,
  add column if not exists max_score numeric(5,2) not null default 100;

alter table public.submissions
  add column if not exists status text not null default 'submitted';

do $$ begin
  alter table public.assignments add constraint assignments_max_score_range check (max_score > 0 and max_score <= 1000);
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.assignments add constraint assignments_rubric_array check (jsonb_typeof(rubric)='array');
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.submissions add constraint submissions_lms_status check (status in ('submitted','reviewed')) not valid;
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.assignments add constraint assignments_lms_instructions_length check (char_length(instructions) <= 10000) not valid;
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.submissions add constraint submissions_lms_feedback_length check (char_length(feedback) <= 10000) not valid;
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.submissions add constraint submissions_lms_note_length check (char_length(note) <= 3000) not valid;
exception when duplicate_object then null; end $$;

create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  name text not null,
  code text not null default '',
  description text not null default '',
  created_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint subjects_name_length check (char_length(trim(name)) between 2 and 120),
  constraint subjects_code_length check (char_length(code) <= 24),
  constraint subjects_description_length check (char_length(description) <= 3000),
  unique (id,class_id)
);

-- Curriculum is versioned by document_key. Saving an edit creates an immutable next version.
create table if not exists public.curriculum_documents (
  id uuid primary key default gen_random_uuid(),
  document_key uuid not null,
  class_id uuid not null references public.classes(id) on delete cascade,
  subject_id uuid not null,
  content_type text not null,
  title text not null,
  content_text text not null,
  version integer not null default 1,
  change_note text not null default '',
  is_current boolean not null default true,
  published boolean not null default false,
  created_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  constraint curriculum_documents_subject_class_fk foreign key(subject_id,class_id) references public.subjects(id,class_id) on delete cascade,
  constraint curriculum_documents_type check (content_type in ('cp','tp','atp','modul_ajar','asesmen','proyek')),
  constraint curriculum_documents_title_length check (char_length(trim(title)) between 2 and 160),
  constraint curriculum_documents_content_length check (char_length(trim(content_text)) between 1 and 50000),
  constraint curriculum_documents_version_positive check (version between 1 and 10000),
  constraint curriculum_documents_change_note_length check (char_length(change_note) <= 1000),
  unique(document_key,version),
  unique(id,class_id)
);
create unique index if not exists curriculum_documents_one_current_idx on public.curriculum_documents(document_key) where is_current;

create table if not exists public.learning_modules (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  subject_id uuid not null,
  title text not null,
  summary text not null default '',
  position integer not null default 0,
  published boolean not null default false,
  created_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint learning_modules_subject_class_fk foreign key(subject_id,class_id) references public.subjects(id,class_id) on delete cascade,
  constraint learning_modules_title_length check (char_length(trim(title)) between 2 and 160),
  constraint learning_modules_summary_length check (char_length(summary) <= 4000),
  unique (id,class_id)
);

create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  module_id uuid not null,
  title text not null,
  summary text not null default '',
  content_text text not null default '',
  estimated_minutes integer not null default 10,
  position integer not null default 0,
  published boolean not null default false,
  created_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint lessons_module_class_fk foreign key(module_id,class_id) references public.learning_modules(id,class_id) on delete cascade,
  constraint lessons_title_length check (char_length(trim(title)) between 2 and 160),
  constraint lessons_summary_length check (char_length(summary) <= 4000),
  constraint lessons_content_length check (char_length(content_text) <= 100000),
  constraint lessons_duration_range check (estimated_minutes between 1 and 600),
  unique (id,class_id)
);

do $$ begin
  alter table public.assignments add constraint assignments_lesson_id_fkey foreign key(lesson_id) references public.lessons(id) on delete set null;
exception when duplicate_object then null; end $$;

create table if not exists public.lesson_resources (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  lesson_id uuid not null,
  title text not null,
  description text not null default '',
  resource_type text not null,
  url text,
  storage_path text,
  published boolean not null default false,
  created_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  constraint lesson_resources_lesson_class_fk foreign key(lesson_id,class_id) references public.lessons(id,class_id) on delete cascade,
  constraint lesson_resources_type check (resource_type in ('link','file')),
  constraint lesson_resources_location check (
    (resource_type='link' and url is not null and storage_path is null)
    or (resource_type='file' and storage_path is not null and url is null)
  ),
  constraint lesson_resources_url_https check (url is null or url ~* '^https://'),
  constraint lesson_resources_title_length check (char_length(trim(title)) between 1 and 160),
  constraint lesson_resources_description_length check (char_length(description) <= 3000)
);

create table if not exists public.video_tutorials (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  lesson_id uuid,
  provider text not null default 'youtube',
  provider_video_id text not null,
  title text not null,
  channel_title text not null,
  thumbnail_url text not null,
  video_url text not null,
  duration_seconds integer,
  verified_at timestamptz not null,
  published boolean not null default false,
  added_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  constraint video_tutorials_lesson_class_fk foreign key(lesson_id,class_id) references public.lessons(id,class_id) on delete cascade,
  constraint video_tutorials_provider check (provider='youtube'),
  constraint video_tutorials_provider_id check (provider_video_id ~ '^[A-Za-z0-9_-]{11}$'),
  constraint video_tutorials_watch_url check (video_url ~ '^https://www[.]youtube[.]com/watch[?]v=[A-Za-z0-9_-]{11}$'),
  constraint video_tutorials_thumbnail_url check (thumbnail_url ~ '^https://i[.]ytimg[.]com/vi/[A-Za-z0-9_-]{11}/'),
  constraint video_tutorials_metadata_length check (char_length(title) between 1 and 500 and char_length(channel_title) between 1 and 200),
  constraint video_tutorials_duration_range check (duration_seconds is null or duration_seconds between 1 and 86400),
  unique (class_id,provider,provider_video_id)
);

create table if not exists public.lms_quizzes (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  lesson_id uuid,
  title text not null,
  instructions text not null default '',
  time_limit_minutes integer,
  published boolean not null default false,
  created_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint lms_quizzes_lesson_class_fk foreign key(lesson_id,class_id) references public.lessons(id,class_id) on delete cascade,
  constraint lms_quizzes_title_length check (char_length(trim(title)) between 2 and 160),
  constraint lms_quizzes_instructions_length check (char_length(instructions) <= 5000),
  constraint lms_quizzes_time_limit check (time_limit_minutes is null or time_limit_minutes between 1 and 600),
  unique (id,class_id)
);

create table if not exists public.lms_quiz_questions (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null,
  class_id uuid not null references public.classes(id) on delete cascade,
  position integer not null default 0,
  prompt text not null,
  question_type text not null,
  options jsonb not null default '[]'::jsonb,
  points numeric(6,2) not null default 1,
  created_at timestamptz not null default now(),
  constraint lms_quiz_questions_quiz_class_fk foreign key(quiz_id,class_id) references public.lms_quizzes(id,class_id) on delete cascade,
  constraint lms_quiz_question_type check (question_type in ('single_choice','short_answer')),
  constraint lms_quiz_options_array check (jsonb_typeof(options)='array'),
  constraint lms_quiz_question_points check (points > 0 and points <= 1000),
  constraint lms_quiz_prompt_length check (char_length(trim(prompt)) between 2 and 4000),
  unique (id,class_id)
);

-- Answer keys are in a separate teacher-only table: a student query cannot select correct answers.
create table if not exists public.lms_quiz_answer_keys (
  question_id uuid primary key,
  class_id uuid not null references public.classes(id) on delete cascade,
  answer_payload jsonb not null,
  updated_by uuid not null references public.profiles(id) on delete restrict,
  updated_at timestamptz not null default now(),
  constraint lms_quiz_answer_keys_question_class_fk foreign key(question_id,class_id) references public.lms_quiz_questions(id,class_id) on delete cascade,
  constraint lms_quiz_answer_payload_object check (jsonb_typeof(answer_payload)='object')
);

create table if not exists public.lms_quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null,
  class_id uuid not null references public.classes(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  answers jsonb not null default '{}'::jsonb,
  status text not null default 'submitted',
  score numeric(5,2),
  feedback text not null default '',
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  submitted_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  constraint lms_quiz_attempts_quiz_class_fk foreign key(quiz_id,class_id) references public.lms_quizzes(id,class_id) on delete restrict,
  constraint lms_quiz_attempts_status check (status in ('submitted','reviewed')),
  constraint lms_quiz_attempts_answers_object check (jsonb_typeof(answers)='object'),
  constraint lms_quiz_attempts_answers_count check (case when jsonb_typeof(answers)='object' then jsonb_object_length(answers) between 1 and 50 else false end),
  constraint lms_quiz_attempts_score_range check (score is null or score between 0 and 100),
  constraint lms_quiz_attempts_feedback_length check (char_length(feedback) <= 10000),
  unique (quiz_id,student_id)
);

create table if not exists public.lesson_progress (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  lesson_id uuid not null,
  student_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'in_progress',
  progress_percent numeric(5,2) not null default 0,
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  constraint lesson_progress_lesson_class_fk foreign key(lesson_id,class_id) references public.lessons(id,class_id) on delete cascade,
  constraint lesson_progress_status check (status in ('in_progress','completed')),
  constraint lesson_progress_percent check (progress_percent between 0 and 100),
  unique (lesson_id,student_id)
);

create index if not exists subjects_class_idx on public.subjects(class_id,name);
create index if not exists curriculum_documents_current_class_idx on public.curriculum_documents(class_id,subject_id,content_type,created_at desc) where is_current;
create index if not exists curriculum_documents_history_idx on public.curriculum_documents(document_key,version desc);
create index if not exists learning_modules_class_position_idx on public.learning_modules(class_id,subject_id,position);
create index if not exists lessons_module_position_idx on public.lessons(module_id,position);
create index if not exists lesson_resources_lesson_idx on public.lesson_resources(lesson_id,created_at desc);
create index if not exists video_tutorials_class_idx on public.video_tutorials(class_id,lesson_id,created_at desc);
create index if not exists lms_quizzes_class_idx on public.lms_quizzes(class_id,published,created_at desc);
create index if not exists lms_quiz_questions_quiz_idx on public.lms_quiz_questions(quiz_id,position);
create index if not exists lms_quiz_attempts_student_idx on public.lms_quiz_attempts(student_id,submitted_at desc);
create index if not exists lesson_progress_class_student_idx on public.lesson_progress(class_id,student_id,updated_at desc);
create index if not exists assignments_lesson_idx on public.assignments(lesson_id);

-- A single atomic, permission-checked RPC saves a quiz and its private answer keys.
create or replace function public.dkv_save_lms_quiz(
  p_quiz_id uuid,
  p_class_id uuid,
  p_lesson_id uuid,
  p_title text,
  p_instructions text,
  p_time_limit_minutes integer,
  p_published boolean,
  p_questions jsonb
) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare quiz_id uuid; item jsonb; question_id uuid; qtype text; opts jsonb; answer_value jsonb; answer_index numeric; option_count integer; question_count integer;
begin
  if auth.role() <> 'authenticated' or not public.dkv_is_teacher(p_class_id) then raise exception 'Only an assigned teacher or Super Admin may manage quizzes'; end if;
  if p_title is null or char_length(trim(p_title)) not between 2 and 160 then raise exception 'Quiz title must be between 2 and 160 characters'; end if;
  if p_instructions is not null and char_length(p_instructions)>5000 then raise exception 'Quiz instructions are too long'; end if;
  if p_time_limit_minutes is not null and p_time_limit_minutes not between 1 and 600 then raise exception 'Quiz time limit is out of range'; end if;
  if p_lesson_id is not null and not exists(select 1 from public.lessons l where l.id=p_lesson_id and l.class_id=p_class_id) then raise exception 'Lesson does not belong to the selected class'; end if;
  if jsonb_typeof(p_questions)<>'array' then raise exception 'Questions must be a JSON array'; end if;
  question_count := jsonb_array_length(p_questions);
  if question_count<1 or question_count>50 then raise exception 'A quiz needs between 1 and 50 questions'; end if;

  if p_quiz_id is null then
    insert into public.lms_quizzes(class_id,lesson_id,title,instructions,time_limit_minutes,published,created_by)
    values(p_class_id,p_lesson_id,trim(p_title),coalesce(p_instructions,''),p_time_limit_minutes,coalesce(p_published,false),auth.uid())
    returning id into quiz_id;
  else
    select q.id into quiz_id from public.lms_quizzes q where q.id=p_quiz_id and q.class_id=p_class_id for update;
    if quiz_id is null then raise exception 'Quiz not found in the selected class'; end if;
    if exists(select 1 from public.lms_quiz_attempts a where a.quiz_id=quiz_id) then raise exception 'Quiz has student attempts; create a new quiz instead of changing its questions'; end if;
    update public.lms_quizzes q set lesson_id=p_lesson_id,title=trim(p_title),instructions=coalesce(p_instructions,''),time_limit_minutes=p_time_limit_minutes,published=coalesce(p_published,false),updated_at=pg_catalog.now() where q.id=quiz_id;
    delete from public.lms_quiz_questions q where q.quiz_id=quiz_id;
  end if;

  for item in select value from jsonb_array_elements(p_questions) loop
    qtype := item->>'question_type';
    opts := coalesce(item->'options','[]'::jsonb);
    if item->>'prompt' is null or char_length(trim(item->>'prompt')) not between 2 and 4000 then raise exception 'Question prompt is required'; end if;
    if qtype not in ('single_choice','short_answer') then raise exception 'Unsupported question type'; end if;
    if jsonb_typeof(opts)<>'array' then raise exception 'Question options must be an array'; end if;
    option_count := jsonb_array_length(opts);
    if qtype='single_choice' then
      if option_count<2 or option_count>6 then raise exception 'Single-choice questions need 2 to 6 options'; end if;
      answer_value := item->'answer';
      if answer_value is null or jsonb_typeof(answer_value)<>'number' then raise exception 'Single-choice answer key must be an option index'; end if;
      answer_index := (answer_value#>>'{}')::numeric;
      if answer_index<>pg_catalog.trunc(answer_index) or answer_index<0 or answer_index>=option_count then raise exception 'Single-choice answer index is out of range'; end if;
      if exists(select 1 from jsonb_array_elements(opts) o where jsonb_typeof(o)<>'string' or char_length(trim(o#>>'{}')) not between 1 and 1000) then raise exception 'Options must be non-empty text up to 1000 characters'; end if;
    else
      if option_count<>0 then raise exception 'Short-answer questions do not use visible options'; end if;
      if char_length(coalesce(item->>'reference_answer',''))>4000 then raise exception 'Reference answer is too long'; end if;
      answer_value := jsonb_build_object('reference_answer',coalesce(item->>'reference_answer','')); 
    end if;
    if not coalesce((item->>'points')::numeric between 0.01 and 1000,true) then raise exception 'Question points are out of range'; end if;
    insert into public.lms_quiz_questions(quiz_id,class_id,position,prompt,question_type,options,points)
    values(quiz_id,p_class_id,coalesce((item->>'position')::integer,0),trim(item->>'prompt'),qtype,opts,coalesce((item->>'points')::numeric,1))
    returning id into question_id;
    insert into public.lms_quiz_answer_keys(question_id,class_id,answer_payload,updated_by)
    values(question_id,p_class_id,case when qtype='single_choice' then jsonb_build_object('answer_index',answer_index) else answer_value end,auth.uid());
  end loop;
  return quiz_id;
end $$;
revoke all on function public.dkv_save_lms_quiz(uuid,uuid,uuid,text,text,integer,boolean,jsonb) from public,anon;
grant execute on function public.dkv_save_lms_quiz(uuid,uuid,uuid,text,text,integer,boolean,jsonb) to authenticated,service_role;

-- Curriculum changes are append-only versions, so editing a CP/TP/ATP/etc. never erases history.
create or replace function public.dkv_save_curriculum_document(
  p_document_key uuid,
  p_class_id uuid,
  p_subject_id uuid,
  p_content_type text,
  p_title text,
  p_content_text text,
  p_change_note text,
  p_published boolean
) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare document_key uuid; previous public.curriculum_documents%rowtype; next_version integer;
begin
  if auth.role()<>'authenticated' or not public.dkv_is_teacher(p_class_id) then raise exception 'Only an assigned teacher or Super Admin may manage curriculum documents'; end if;
  if p_title is null or char_length(trim(p_title)) not between 2 and 160 then raise exception 'Curriculum title must be between 2 and 160 characters'; end if;
  if p_content_text is null or char_length(trim(p_content_text)) not between 1 and 50000 then raise exception 'Curriculum content must be between 1 and 50000 characters'; end if;
  if coalesce(p_change_note,'')<>'' and char_length(p_change_note)>1000 then raise exception 'Change note is too long'; end if;
  if p_content_type not in ('cp','tp','atp','modul_ajar','asesmen','proyek') then raise exception 'Unsupported curriculum document type'; end if;
  if not exists(select 1 from public.subjects s where s.id=p_subject_id and s.class_id=p_class_id) then raise exception 'Subject does not belong to the selected class'; end if;

  if p_document_key is null then
    document_key:=pg_catalog.gen_random_uuid(); next_version:=1;
  else
    select d.* into previous from public.curriculum_documents d where d.document_key=p_document_key and d.class_id=p_class_id and d.is_current for update;
    if not found then raise exception 'Current curriculum document was not found'; end if;
    if previous.subject_id<>p_subject_id or previous.content_type<>p_content_type then raise exception 'A new curriculum item is required to change its subject or document type'; end if;
    document_key:=p_document_key; next_version:=previous.version+1;
    update public.curriculum_documents d set is_current=false where d.id=previous.id;
  end if;

  insert into public.curriculum_documents(document_key,class_id,subject_id,content_type,title,content_text,version,change_note,is_current,published,created_by)
  values(document_key,p_class_id,p_subject_id,p_content_type,trim(p_title),trim(p_content_text),next_version,coalesce(p_change_note,''),true,coalesce(p_published,false),auth.uid());
  return document_key;
end $$;
revoke all on function public.dkv_save_curriculum_document(uuid,uuid,uuid,text,text,text,text,boolean) from public,anon;
grant execute on function public.dkv_save_curriculum_document(uuid,uuid,uuid,text,text,text,text,boolean) to authenticated,service_role;

create or replace function public.dkv_delete_curriculum_document(p_document_key uuid,p_class_id uuid)
returns integer language plpgsql security definer set search_path = ''
as $$
declare deleted_count integer; current_document_id uuid;
begin
  if auth.role()<>'authenticated' or not public.dkv_is_teacher(p_class_id) then raise exception 'Only an assigned teacher or Super Admin may delete curriculum history'; end if;
  select d.id into current_document_id from public.curriculum_documents d where d.document_key=p_document_key and d.class_id=p_class_id and d.is_current for update;
  if not found then raise exception 'Curriculum document was not found in this class'; end if;
  delete from public.curriculum_documents d where d.document_key=p_document_key and d.class_id=p_class_id;
  get diagnostics deleted_count = row_count;
  if deleted_count=0 then raise exception 'Curriculum document was not found in this class'; end if;
  return deleted_count;
end $$;
revoke all on function public.dkv_delete_curriculum_document(uuid,uuid) from public,anon;
grant execute on function public.dkv_delete_curriculum_document(uuid,uuid) to authenticated,service_role;

create or replace function public.dkv_validate_lms_assignment_lesson()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if auth.role()='authenticated' and new.lesson_id is not null and not exists(
    select 1 from public.lessons l where l.id=new.lesson_id and l.class_id=new.class_id
  ) then raise exception 'Assignment lesson must belong to the assignment class'; end if;
  return new;
end $$;
drop trigger if exists assignments_lms_lesson_guard on public.assignments;
create trigger assignments_lms_lesson_guard before insert or update on public.assignments
for each row execute function public.dkv_validate_lms_assignment_lesson();

create or replace function public.dkv_guard_verified_video_metadata()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if auth.role()='authenticated' and (
    new.id is distinct from old.id or new.class_id is distinct from old.class_id or new.provider is distinct from old.provider
    or new.provider_video_id is distinct from old.provider_video_id or new.title is distinct from old.title
    or new.channel_title is distinct from old.channel_title or new.thumbnail_url is distinct from old.thumbnail_url
    or new.video_url is distinct from old.video_url or new.duration_seconds is distinct from old.duration_seconds
    or new.verified_at is distinct from old.verified_at or new.added_by is distinct from old.added_by
  ) then raise exception 'Verified YouTube metadata is immutable; only lesson assignment and publication status may change'; end if;
  return new;
end $$;
drop trigger if exists video_tutorials_metadata_guard on public.video_tutorials;
create trigger video_tutorials_metadata_guard before update on public.video_tutorials for each row execute function public.dkv_guard_verified_video_metadata();

create or replace function public.dkv_guard_lms_content_creator()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if auth.role()='authenticated' then
    if tg_op='INSERT' then
      if new.created_by is distinct from auth.uid() or not public.dkv_is_teacher(new.class_id) then raise exception 'LMS content must be created by the authenticated teacher assigned to this class'; end if;
    else
      if new.id is distinct from old.id or new.class_id is distinct from old.class_id or new.created_by is distinct from old.created_by then raise exception 'LMS content identity and creator cannot be reassigned'; end if;
      if not public.dkv_is_teacher(new.class_id) then raise exception 'Only an assigned teacher or Super Admin may update LMS content'; end if;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists subjects_lms_creator_guard on public.subjects;
create trigger subjects_lms_creator_guard before insert or update on public.subjects for each row execute function public.dkv_guard_lms_content_creator();
drop trigger if exists curriculum_documents_lms_creator_guard on public.curriculum_documents;
create trigger curriculum_documents_lms_creator_guard before insert or update on public.curriculum_documents for each row execute function public.dkv_guard_lms_content_creator();
drop trigger if exists learning_modules_lms_creator_guard on public.learning_modules;
create trigger learning_modules_lms_creator_guard before insert or update on public.learning_modules for each row execute function public.dkv_guard_lms_content_creator();
drop trigger if exists lessons_lms_creator_guard on public.lessons;
create trigger lessons_lms_creator_guard before insert or update on public.lessons for each row execute function public.dkv_guard_lms_content_creator();
drop trigger if exists lesson_resources_lms_creator_guard on public.lesson_resources;
create trigger lesson_resources_lms_creator_guard before insert or update on public.lesson_resources for each row execute function public.dkv_guard_lms_content_creator();
create or replace function public.dkv_guard_lms_resource_location()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if auth.role()='authenticated' and (new.resource_type is distinct from old.resource_type or new.storage_path is distinct from old.storage_path) then
    raise exception 'Resource type and private storage path are immutable; create a new resource for a replacement file';
  end if;
  return new;
end $$;
drop trigger if exists lesson_resources_location_guard on public.lesson_resources;
create trigger lesson_resources_location_guard before update on public.lesson_resources for each row execute function public.dkv_guard_lms_resource_location();
create or replace function public.dkv_validate_lms_resource_upload()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare expected_prefix text;
begin
  if auth.role()='authenticated' and new.resource_type='file' then
    if new.created_by is distinct from auth.uid() or not public.dkv_is_teacher(new.class_id) then raise exception 'Only the assigned teacher who uploaded the file may attach this resource'; end if;
    expected_prefix:='learning/'||new.class_id::text||'/'||new.lesson_id::text||'/'||new.created_by::text||'/';
    if left(new.storage_path,char_length(expected_prefix))<>expected_prefix or new.storage_path like '%..%' then raise exception 'Lesson resource file path is invalid'; end if;
    if not exists(select 1 from storage.objects o where o.bucket_id='dkv-lms' and o.name=new.storage_path) then raise exception 'Upload the private file before creating its lesson resource record'; end if;
  end if;
  return new;
end $$;
drop trigger if exists lesson_resources_upload_guard on public.lesson_resources;
create trigger lesson_resources_upload_guard before insert on public.lesson_resources for each row execute function public.dkv_validate_lms_resource_upload();
create or replace function public.dkv_guard_lms_resource_delete()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if auth.role()='authenticated' and old.storage_path is not null and exists(
    select 1 from storage.objects o where o.bucket_id='dkv-lms' and o.name=old.storage_path
  ) then raise exception 'Remove the private storage object through the authorized storage workflow before deleting its resource record'; end if;
  return old;
end $$;
drop trigger if exists lesson_resources_delete_guard on public.lesson_resources;
create trigger lesson_resources_delete_guard before delete on public.lesson_resources for each row execute function public.dkv_guard_lms_resource_delete();
drop trigger if exists lms_quizzes_lms_creator_guard on public.lms_quizzes;
create trigger lms_quizzes_lms_creator_guard before insert or update on public.lms_quizzes for each row execute function public.dkv_guard_lms_content_creator();
create or replace function public.dkv_guard_lms_quiz_after_attempts()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if auth.role()='authenticated' and exists(select 1 from public.lms_quiz_attempts a where a.quiz_id=old.id) and (
    new.lesson_id is distinct from old.lesson_id or new.title is distinct from old.title
    or new.instructions is distinct from old.instructions or new.time_limit_minutes is distinct from old.time_limit_minutes
  ) then raise exception 'Quiz content is immutable after the first student attempt; only publication status may change'; end if;
  return new;
end $$;
drop trigger if exists lms_quizzes_attempted_content_guard on public.lms_quizzes;
create trigger lms_quizzes_attempted_content_guard before update on public.lms_quizzes for each row execute function public.dkv_guard_lms_quiz_after_attempts();
-- Replace the Phase 1 assignment creator check: any teacher assigned to this class may manage the task.
drop trigger if exists assignments_creator_guard on public.assignments;
drop trigger if exists assignments_lms_creator_guard on public.assignments;
create trigger assignments_lms_creator_guard before insert or update on public.assignments for each row execute function public.dkv_guard_lms_content_creator();

create or replace function public.dkv_protect_lms_delete()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if auth.role()='authenticated' and pg_catalog.pg_trigger_depth()=1 then
    if tg_table_name='classes' and (
      exists(select 1 from public.lesson_resources r where r.class_id=old.id and r.storage_path is not null)
      or exists(select 1 from public.submissions s join public.assignments a on a.id=s.assignment_id where a.class_id=old.id and s.storage_path is not null)
    ) then raise exception 'Remove private LMS files through their storage-aware workflow before deleting this class'; end if;
    if tg_table_name='subjects' and (
      exists(select 1 from public.learning_modules m where m.subject_id=old.id)
      or exists(select 1 from public.curriculum_documents d where d.subject_id=old.id)
    ) then raise exception 'Delete child modules and curriculum version history before removing the subject'; end if;
    if tg_table_name='learning_modules' and exists(select 1 from public.lessons l where l.module_id=old.id) then
      raise exception 'Delete lessons and private resources before removing the learning module';
    end if;
    if tg_table_name='lessons' and exists(select 1 from public.lesson_resources r where r.lesson_id=old.id) then
      raise exception 'Delete lesson resources through the storage-aware workflow before removing the lesson';
    end if;
    if tg_table_name='assignments' and exists(select 1 from public.submissions s where s.assignment_id=old.id) then
      raise exception 'An assignment with student submissions must be retained; unpublish it instead';
    end if;
  end if;
  return old;
end $$;
drop trigger if exists classes_lms_delete_guard on public.classes;
create trigger classes_lms_delete_guard before delete on public.classes for each row execute function public.dkv_protect_lms_delete();
drop trigger if exists subjects_lms_delete_guard on public.subjects;
create trigger subjects_lms_delete_guard before delete on public.subjects for each row execute function public.dkv_protect_lms_delete();
drop trigger if exists modules_lms_delete_guard on public.learning_modules;
create trigger modules_lms_delete_guard before delete on public.learning_modules for each row execute function public.dkv_protect_lms_delete();
drop trigger if exists lessons_lms_delete_guard on public.lessons;
create trigger lessons_lms_delete_guard before delete on public.lessons for each row execute function public.dkv_protect_lms_delete();
drop trigger if exists assignments_lms_delete_guard on public.assignments;
create trigger assignments_lms_delete_guard before delete on public.assignments for each row execute function public.dkv_protect_lms_delete();

create or replace function public.dkv_validate_lms_submission()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare actor_role public.dkv_role; target_class uuid; expected_prefix text;
begin
  if auth.role()<>'authenticated' then return new; end if;
  actor_role:=public.dkv_current_role();
  select a.class_id into target_class from public.assignments a where a.id=new.assignment_id;
  if not found then raise exception 'Assignment does not exist'; end if;
  if new.storage_path is not null then
    expected_prefix := 'submissions/'||target_class::text||'/'||new.assignment_id::text||'/'||new.student_id::text||'/';
    if left(new.storage_path,char_length(expected_prefix))<>expected_prefix or new.storage_path like '%..%' then raise exception 'Submission file path is invalid'; end if;
  end if;
  if tg_op='INSERT' then
    if new.storage_path is null then raise exception 'Assignment submission requires a private file upload'; end if;
    if actor_role is distinct from 'siswa' or new.student_id<>auth.uid() or new.status<>'submitted' or new.score is not null or new.feedback<>'' or new.reviewed_by is not null or new.reviewed_at is not null then
      raise exception 'A student can submit only their own ungraded work';
    end if;
    if not exists(select 1 from storage.objects o where o.bucket_id='dkv-lms' and o.name=new.storage_path) then raise exception 'Upload the private file before creating its submission record'; end if;
    new.submitted_at:=pg_catalog.now();
    return new;
  end if;
  if new.id is distinct from old.id or new.assignment_id is distinct from old.assignment_id or new.student_id is distinct from old.student_id
    or new.storage_path is distinct from old.storage_path or new.note is distinct from old.note or new.submitted_at is distinct from old.submitted_at then
    raise exception 'Submission identity, file, note, and submitted time cannot be changed';
  end if;
  if actor_role in ('admin','guru') and public.dkv_is_teacher(target_class) then
    if old.status='reviewed' and new.status='submitted' then raise exception 'A reviewed submission cannot be reopened by direct update'; end if;
    if new.status not in ('submitted','reviewed') then raise exception 'Submission status is invalid'; end if;
    if new.score is distinct from old.score or new.feedback is distinct from old.feedback or new.status is distinct from old.status or new.reviewed_by is distinct from old.reviewed_by or new.reviewed_at is distinct from old.reviewed_at then
      new.status:='reviewed'; new.reviewed_by:=auth.uid(); new.reviewed_at:=pg_catalog.now();
    end if;
    return new;
  end if;
  if actor_role='siswa' and old.student_id=auth.uid() then
    if old.status<>'submitted' or new.status<>old.status or new.score is distinct from old.score or new.feedback is distinct from old.feedback or new.reviewed_by is distinct from old.reviewed_by or new.reviewed_at is distinct from old.reviewed_at then
      raise exception 'Students cannot change a submitted/reviewed result or its review fields';
    end if;
    return new;
  end if;
  raise exception 'Submission update is not permitted';
end $$;
drop trigger if exists submissions_lms_guard on public.submissions;
create trigger submissions_lms_guard before insert or update on public.submissions
for each row execute function public.dkv_validate_lms_submission();

create or replace function public.dkv_guard_lms_quiz_attempt()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare actor_role public.dkv_role; target_class uuid; is_published boolean; item record; question_id uuid; qtype text; opts jsonb; answer_index numeric;
begin
  if auth.role()<>'authenticated' then return new; end if;
  actor_role:=public.dkv_current_role();
  select q.class_id,q.published into target_class,is_published from public.lms_quizzes q where q.id=new.quiz_id for key share;
  if not found or target_class<>new.class_id then raise exception 'Quiz does not belong to this class'; end if;
  if tg_op='INSERT' then
    if actor_role is distinct from 'siswa' or new.student_id<>auth.uid() or is_published is distinct from true or not public.dkv_is_class_member(target_class) then raise exception 'Only an enrolled student can attempt a published quiz'; end if;
    if new.status<>'submitted' or new.score is not null or new.feedback<>'' or new.reviewed_by is not null or new.reviewed_at is not null then raise exception 'A new quiz attempt must be submitted without teacher results'; end if;
    if jsonb_typeof(new.answers)<>'object' then raise exception 'Quiz answers must be a JSON object'; end if;
    if jsonb_object_length(new.answers)<>(select count(*) from public.lms_quiz_questions q where q.quiz_id=new.quiz_id) then raise exception 'Answer payload must contain one answer per quiz question'; end if;
    for item in select key,value from jsonb_each(new.answers) loop
      if item.key !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then raise exception 'Answer keys must be question UUIDs'; end if;
      question_id:=item.key::uuid;
      select q.question_type,q.options into qtype,opts from public.lms_quiz_questions q where q.id=question_id and q.quiz_id=new.quiz_id and q.class_id=new.class_id;
      if not found then raise exception 'Answer contains a question outside this quiz'; end if;
      if qtype='single_choice' then
        if jsonb_typeof(item.value)<>'number' then raise exception 'Choice answers must contain an option index'; end if;
        answer_index:=(item.value#>>'{}')::numeric;
        if answer_index<>pg_catalog.trunc(answer_index) or answer_index<0 or answer_index>=jsonb_array_length(opts) then raise exception 'Choice answer index is out of range'; end if;
      else
        if jsonb_typeof(item.value)<>'string' or char_length(trim(item.value#>>'{}')) not between 1 and 4000 then raise exception 'Short answers must be non-empty text up to 4000 characters'; end if;
      end if;
    end loop;
    new.submitted_at:=pg_catalog.now();
    new.created_at:=pg_catalog.now();
    return new;
  end if;
  if new.id is distinct from old.id or new.quiz_id is distinct from old.quiz_id or new.class_id is distinct from old.class_id
    or new.student_id is distinct from old.student_id or new.submitted_at is distinct from old.submitted_at
    or new.answers is distinct from old.answers or new.created_at is distinct from old.created_at then raise exception 'Quiz attempt identity and answers cannot be changed'; end if;
  if actor_role in ('admin','guru') and public.dkv_is_teacher(target_class) then
    if new.status not in ('submitted','reviewed') then raise exception 'Quiz review status is invalid'; end if;
    if new.score is distinct from old.score or new.feedback is distinct from old.feedback or new.status is distinct from old.status or new.reviewed_by is distinct from old.reviewed_by or new.reviewed_at is distinct from old.reviewed_at then
      new.status:='reviewed'; new.reviewed_by:=auth.uid(); new.reviewed_at:=pg_catalog.now();
    end if;
    return new;
  end if;
  raise exception 'Students cannot alter a submitted quiz attempt';
end $$;
drop trigger if exists lms_quiz_attempts_guard on public.lms_quiz_attempts;
create trigger lms_quiz_attempts_guard before insert or update on public.lms_quiz_attempts
for each row execute function public.dkv_guard_lms_quiz_attempt();

-- RLS: all curriculum and learning content is scoped to class membership.
alter table public.subjects enable row level security;
alter table public.curriculum_documents enable row level security;
alter table public.learning_modules enable row level security;
alter table public.lessons enable row level security;
alter table public.lesson_resources enable row level security;
alter table public.video_tutorials enable row level security;
alter table public.lms_quizzes enable row level security;
alter table public.lms_quiz_questions enable row level security;
alter table public.lms_quiz_answer_keys enable row level security;
alter table public.lms_quiz_attempts enable row level security;
alter table public.lesson_progress enable row level security;

-- Subjects
 drop policy if exists subjects_select_class on public.subjects;
create policy subjects_select_class on public.subjects for select to authenticated using (public.dkv_is_teacher(class_id) or public.dkv_is_class_member(class_id));
drop policy if exists subjects_insert_teacher on public.subjects;
create policy subjects_insert_teacher on public.subjects for insert to authenticated with check (public.dkv_is_teacher(class_id));
drop policy if exists subjects_update_teacher on public.subjects;
create policy subjects_update_teacher on public.subjects for update to authenticated using (public.dkv_is_teacher(class_id)) with check (public.dkv_is_teacher(class_id));
drop policy if exists subjects_delete_teacher on public.subjects;
create policy subjects_delete_teacher on public.subjects for delete to authenticated using (public.dkv_is_teacher(class_id));

-- Curriculum documents: students see only the current published version; teachers can inspect history.
drop policy if exists curriculum_documents_select_class on public.curriculum_documents;
create policy curriculum_documents_select_class on public.curriculum_documents for select to authenticated using (
  public.dkv_is_teacher(class_id) or (is_current and published and public.dkv_is_class_member(class_id))
);
drop policy if exists curriculum_documents_insert_teacher on public.curriculum_documents;
create policy curriculum_documents_insert_teacher on public.curriculum_documents for insert to authenticated with check (public.dkv_is_teacher(class_id));
drop policy if exists curriculum_documents_update_teacher on public.curriculum_documents;
create policy curriculum_documents_update_teacher on public.curriculum_documents for update to authenticated using (public.dkv_is_teacher(class_id)) with check (public.dkv_is_teacher(class_id));
drop policy if exists curriculum_documents_delete_teacher on public.curriculum_documents;
create policy curriculum_documents_delete_teacher on public.curriculum_documents for delete to authenticated using (public.dkv_is_teacher(class_id));

-- Modules
 drop policy if exists learning_modules_select_class on public.learning_modules;
create policy learning_modules_select_class on public.learning_modules for select to authenticated using (public.dkv_is_teacher(class_id) or (published and public.dkv_is_class_member(class_id)));
drop policy if exists learning_modules_insert_teacher on public.learning_modules;
create policy learning_modules_insert_teacher on public.learning_modules for insert to authenticated with check (public.dkv_is_teacher(class_id));
drop policy if exists learning_modules_update_teacher on public.learning_modules;
create policy learning_modules_update_teacher on public.learning_modules for update to authenticated using (public.dkv_is_teacher(class_id)) with check (public.dkv_is_teacher(class_id));
drop policy if exists learning_modules_delete_teacher on public.learning_modules;
create policy learning_modules_delete_teacher on public.learning_modules for delete to authenticated using (public.dkv_is_teacher(class_id));

-- Lessons
 drop policy if exists lessons_select_class on public.lessons;
create policy lessons_select_class on public.lessons for select to authenticated using (
  public.dkv_is_teacher(class_id) or (published and public.dkv_is_class_member(class_id) and exists(
    select 1 from public.learning_modules m where m.id=lessons.module_id and m.published
  ))
);
drop policy if exists lessons_insert_teacher on public.lessons;
create policy lessons_insert_teacher on public.lessons for insert to authenticated with check (public.dkv_is_teacher(class_id));
drop policy if exists lessons_update_teacher on public.lessons;
create policy lessons_update_teacher on public.lessons for update to authenticated using (public.dkv_is_teacher(class_id)) with check (public.dkv_is_teacher(class_id));
drop policy if exists lessons_delete_teacher on public.lessons;
create policy lessons_delete_teacher on public.lessons for delete to authenticated using (public.dkv_is_teacher(class_id));

-- Lesson resources and verified video records: student read requires published parent content.
drop policy if exists lesson_resources_select_class on public.lesson_resources;
create policy lesson_resources_select_class on public.lesson_resources for select to authenticated using (
  public.dkv_is_teacher(class_id) or (published and public.dkv_is_class_member(class_id) and exists(
    select 1 from public.lessons l join public.learning_modules m on m.id=l.module_id and m.class_id=l.class_id
    where l.id=lesson_resources.lesson_id and l.published and m.published
  ))
);
drop policy if exists lesson_resources_insert_teacher on public.lesson_resources;
create policy lesson_resources_insert_teacher on public.lesson_resources for insert to authenticated with check (public.dkv_is_teacher(class_id));
drop policy if exists lesson_resources_update_teacher on public.lesson_resources;
create policy lesson_resources_update_teacher on public.lesson_resources for update to authenticated using (public.dkv_is_teacher(class_id)) with check (public.dkv_is_teacher(class_id));
drop policy if exists lesson_resources_delete_teacher on public.lesson_resources;
create policy lesson_resources_delete_teacher on public.lesson_resources for delete to authenticated using (public.dkv_is_teacher(class_id));

drop policy if exists video_tutorials_select_class on public.video_tutorials;
create policy video_tutorials_select_class on public.video_tutorials for select to authenticated using (
  public.dkv_is_teacher(class_id) or (published and public.dkv_is_class_member(class_id) and (lesson_id is null or exists(
    select 1 from public.lessons l join public.learning_modules m on m.id=l.module_id and m.class_id=l.class_id
    where l.id=video_tutorials.lesson_id and l.class_id=video_tutorials.class_id and l.published and m.published
  )))
);
drop policy if exists video_tutorials_insert_teacher on public.video_tutorials;
-- Verified video rows are created only by the server-side library after YouTube API verification.
create policy video_tutorials_insert_teacher on public.video_tutorials for insert to authenticated with check (false);
drop policy if exists video_tutorials_update_teacher on public.video_tutorials;
create policy video_tutorials_update_teacher on public.video_tutorials for update to authenticated using (public.dkv_is_teacher(class_id)) with check (public.dkv_is_teacher(class_id));
drop policy if exists video_tutorials_delete_teacher on public.video_tutorials;
create policy video_tutorials_delete_teacher on public.video_tutorials for delete to authenticated using (public.dkv_is_teacher(class_id));

-- Quizzes and question text/options are readable to an enrolled student when published.
drop policy if exists lms_quizzes_select_class on public.lms_quizzes;
create policy lms_quizzes_select_class on public.lms_quizzes for select to authenticated using (public.dkv_is_teacher(class_id) or (published and public.dkv_is_class_member(class_id)));
drop policy if exists lms_quizzes_insert_teacher on public.lms_quizzes;
create policy lms_quizzes_insert_teacher on public.lms_quizzes for insert to authenticated with check (public.dkv_is_teacher(class_id));
drop policy if exists lms_quizzes_update_teacher on public.lms_quizzes;
create policy lms_quizzes_update_teacher on public.lms_quizzes for update to authenticated using (public.dkv_is_teacher(class_id)) with check (public.dkv_is_teacher(class_id));
drop policy if exists lms_quizzes_delete_teacher on public.lms_quizzes;
create policy lms_quizzes_delete_teacher on public.lms_quizzes for delete to authenticated using (public.dkv_is_teacher(class_id));

drop policy if exists lms_quiz_questions_select_class on public.lms_quiz_questions;
create policy lms_quiz_questions_select_class on public.lms_quiz_questions for select to authenticated using (public.dkv_is_teacher(class_id) or (public.dkv_is_class_member(class_id) and exists(
  select 1 from public.lms_quizzes q where q.id=lms_quiz_questions.quiz_id and q.published
)));
drop policy if exists lms_quiz_questions_manage_teacher on public.lms_quiz_questions;
create policy lms_quiz_questions_manage_teacher on public.lms_quiz_questions for all to authenticated using (public.dkv_is_teacher(class_id)) with check (public.dkv_is_teacher(class_id));

-- Answer keys: strictly teacher/admin only; never included in student SELECT policies.
drop policy if exists lms_quiz_answer_keys_teacher_manage on public.lms_quiz_answer_keys;
create policy lms_quiz_answer_keys_teacher_manage on public.lms_quiz_answer_keys for all to authenticated using (public.dkv_is_teacher(class_id)) with check (public.dkv_is_teacher(class_id));

-- Quiz attempts are student-owned; only an assigned teacher can set final score/feedback.
drop policy if exists lms_quiz_attempts_select_owner_or_teacher on public.lms_quiz_attempts;
create policy lms_quiz_attempts_select_owner_or_teacher on public.lms_quiz_attempts for select to authenticated using (student_id=auth.uid() or public.dkv_is_teacher(class_id));
drop policy if exists lms_quiz_attempts_insert_student on public.lms_quiz_attempts;
create policy lms_quiz_attempts_insert_student on public.lms_quiz_attempts for insert to authenticated with check (
  student_id=auth.uid() and public.dkv_is_class_member(class_id) and exists(select 1 from public.lms_quizzes q where q.id=quiz_id and q.class_id=lms_quiz_attempts.class_id and q.published)
);
drop policy if exists lms_quiz_attempts_update_teacher on public.lms_quiz_attempts;
create policy lms_quiz_attempts_update_teacher on public.lms_quiz_attempts for update to authenticated using (public.dkv_is_teacher(class_id)) with check (public.dkv_is_teacher(class_id));
drop policy if exists lms_quiz_attempts_delete_teacher on public.lms_quiz_attempts;
-- Remove the Phase 1 teacher-delete policy: attempts are retained as assessment records.
drop policy if exists submissions_delete_teacher on public.submissions;

-- Progress is learner-marked (not a grade); teachers can view/manage progress in their classes.
drop policy if exists lesson_progress_select_owner_or_teacher on public.lesson_progress;
create policy lesson_progress_select_owner_or_teacher on public.lesson_progress for select to authenticated using ((student_id=auth.uid() and public.dkv_is_class_member(class_id)) or public.dkv_is_teacher(class_id));
drop policy if exists lesson_progress_insert_owner on public.lesson_progress;
create policy lesson_progress_insert_owner on public.lesson_progress for insert to authenticated with check ((student_id=auth.uid() and public.dkv_is_class_member(class_id)) or public.dkv_is_teacher(class_id));
drop policy if exists lesson_progress_update_owner_or_teacher on public.lesson_progress;
create policy lesson_progress_update_owner_or_teacher on public.lesson_progress for update to authenticated using ((student_id=auth.uid() and public.dkv_is_class_member(class_id)) or public.dkv_is_teacher(class_id)) with check ((student_id=auth.uid() and public.dkv_is_class_member(class_id)) or public.dkv_is_teacher(class_id));
drop policy if exists lesson_progress_delete_teacher on public.lesson_progress;
create policy lesson_progress_delete_teacher on public.lesson_progress for delete to authenticated using (public.dkv_is_teacher(class_id));

-- A progress marker is tied to the authenticated learner and a published lesson in their class.
create or replace function public.dkv_guard_lesson_progress()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if auth.role()='authenticated' then
    if tg_op='UPDATE' and (new.id is distinct from old.id or new.student_id is distinct from old.student_id or new.lesson_id is distinct from old.lesson_id or new.class_id is distinct from old.class_id) then raise exception 'Progress identity cannot be reassigned'; end if;
    if new.student_id=auth.uid() and public.dkv_current_role()='siswa' then
      if not public.dkv_is_class_member(new.class_id) or not exists(select 1 from public.lessons l where l.id=new.lesson_id and l.class_id=new.class_id and l.published) then raise exception 'Students may track progress only for an enrolled, published lesson'; end if;
      if new.status='completed' then new.progress_percent:=100; new.completed_at:=coalesce(new.completed_at,pg_catalog.now()); end if;
      return new;
    end if;
    if public.dkv_is_teacher(new.class_id) then return new; end if;
    raise exception 'Progress update is not permitted';
  end if;
  return new;
end $$;
drop trigger if exists lesson_progress_guard on public.lesson_progress;
create trigger lesson_progress_guard before insert or update on public.lesson_progress for each row execute function public.dkv_guard_lesson_progress();

-- Create a private bucket idempotently. Object-level access remains enforced by RLS below.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('dkv-lms','dkv-lms',false,52428800,array[
  'application/pdf','text/plain','text/markdown','image/jpeg','image/png','image/webp','video/mp4','audio/mpeg','audio/wav','audio/mp4',
  'application/msword','application/vnd.ms-excel','application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation'
])
on conflict(id) do update set name=excluded.name,public=false,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
-- Object path formats: learning/<class UUID>/<lesson UUID>/<teacher UUID>/<unique-name>
--                     submissions/<class UUID>/<assignment UUID>/<student UUID>/<unique-name>
create or replace function public.dkv_can_read_lms_object(object_name text)
returns boolean language plpgsql stable security definer set search_path = ''
as $$
declare parts text[]; class_uuid uuid; record_uuid uuid; owner_uuid uuid;
begin
  parts:=pg_catalog.string_to_array(object_name,'/');
  if pg_catalog.array_length(parts,1)<>5 or parts[5]='' or parts[5] like '%..%' then return false; end if;
  if parts[1] not in ('learning','submissions') then return false; end if;
  if parts[2] !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    or parts[3] !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    or parts[4] !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then return false; end if;
  class_uuid:=parts[2]::uuid; record_uuid:=parts[3]::uuid; owner_uuid:=parts[4]::uuid;
  if parts[1]='learning' then
    return exists(select 1 from public.lesson_resources r join public.lessons l on l.id=r.lesson_id and l.class_id=r.class_id join public.learning_modules m on m.id=l.module_id and m.class_id=l.class_id where r.storage_path=object_name and r.class_id=class_uuid and r.lesson_id=record_uuid and r.created_by=owner_uuid and (public.dkv_is_teacher(class_uuid) or (r.published and l.published and m.published and public.dkv_is_class_member(class_uuid))));
  end if;
  return exists(select 1 from public.submissions s join public.assignments a on a.id=s.assignment_id where s.storage_path=object_name and a.class_id=class_uuid and s.assignment_id=record_uuid and s.student_id=owner_uuid and (owner_uuid=auth.uid() or public.dkv_is_teacher(class_uuid)));
end $$;
revoke all on function public.dkv_can_read_lms_object(text) from public,anon;
grant execute on function public.dkv_can_read_lms_object(text) to authenticated,service_role;

create or replace function public.dkv_submission_object_delete_blocked(object_name text)
returns boolean language plpgsql stable security definer set search_path = ''
as $$
begin
  if auth.role()<>'authenticated' or pg_catalog.split_part(object_name,'/',4)<>auth.uid()::text then return true; end if;
  return exists(select 1 from public.submissions s where s.storage_path=object_name);
end $$;
revoke all on function public.dkv_submission_object_delete_blocked(text) from public,anon;
grant execute on function public.dkv_submission_object_delete_blocked(text) to authenticated,service_role;

drop policy if exists dkv_lms_objects_select on storage.objects;
create policy dkv_lms_objects_select on storage.objects for select to authenticated using (bucket_id='dkv-lms' and public.dkv_can_read_lms_object(name));
drop policy if exists dkv_lms_objects_insert on storage.objects;
create policy dkv_lms_objects_insert on storage.objects for insert to authenticated with check (
  bucket_id='dkv-lms' and case
    when name ~* '^learning/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[^/]+$'
      then split_part(name,'/',5) not like '%..%' and split_part(name,'/',4)=auth.uid()::text and public.dkv_is_teacher(split_part(name,'/',2)::uuid)
        and exists(select 1 from public.lessons l where l.id=split_part(name,'/',3)::uuid and l.class_id=split_part(name,'/',2)::uuid)
    when name ~* '^submissions/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[^/]+$'
      then split_part(name,'/',5) not like '%..%' and split_part(name,'/',4)=auth.uid()::text and public.dkv_current_role()='siswa'
        and public.dkv_is_class_member(split_part(name,'/',2)::uuid)
        and exists(select 1 from public.assignments a where a.id=split_part(name,'/',3)::uuid and a.class_id=split_part(name,'/',2)::uuid and a.published)
    else false
  end
);
-- No object updates, and no deletion after a student submission is linked. A student may clean up only an unlinked failed upload.
drop policy if exists dkv_lms_objects_update_teacher on storage.objects;
drop policy if exists dkv_lms_objects_delete on storage.objects;
create policy dkv_lms_objects_delete on storage.objects for delete to authenticated using (
  bucket_id='dkv-lms' and case
    when name ~* '^learning/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[^/]+$'
      then split_part(name,'/',5) not like '%..%' and public.dkv_is_teacher(split_part(name,'/',2)::uuid)
    when name ~* '^submissions/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[^/]+$'
      then split_part(name,'/',5) not like '%..%' and split_part(name,'/',4)=auth.uid()::text
        and public.dkv_current_role()='siswa' and public.dkv_is_class_member(split_part(name,'/',2)::uuid)
        and not public.dkv_submission_object_delete_blocked(name)
    else false
  end
);

-- API grants: RLS remains the actual boundary; no anonymous access to LMS data/files.
grant usage on schema public to authenticated,service_role;
grant select,insert,update,delete on table
  public.subjects,public.learning_modules,public.lessons,public.lesson_resources,
  public.video_tutorials,public.lms_quizzes,public.lms_quiz_questions,public.lms_quiz_answer_keys,
  public.lms_quiz_attempts,public.lesson_progress,public.assignments,public.submissions to authenticated;
grant select on public.curriculum_documents to authenticated;
-- Curriculum/quizzes use permission-checked RPCs; retain read-only authenticated access to history, questions, and keys.
revoke insert,update,delete on public.curriculum_documents from authenticated;
revoke insert,update,delete on public.lms_quiz_questions,public.lms_quiz_answer_keys from authenticated;
-- Preserve assessment and submission records; remove direct delete capability even for teachers.
revoke delete on public.lms_quiz_attempts,public.submissions from authenticated;
grant all privileges on table
  public.subjects,public.curriculum_documents,public.learning_modules,public.lessons,public.lesson_resources,
  public.video_tutorials,public.lms_quizzes,public.lms_quiz_questions,public.lms_quiz_answer_keys,
  public.lms_quiz_attempts,public.lesson_progress,public.assignments,public.submissions to service_role;
revoke all on table
  public.subjects,public.curriculum_documents,public.learning_modules,public.lessons,public.lesson_resources,
  public.video_tutorials,public.lms_quizzes,public.lms_quiz_questions,public.lms_quiz_answer_keys,
  public.lms_quiz_attempts,public.lesson_progress,public.assignments,public.submissions from public,anon;

drop trigger if exists subjects_updated_at on public.subjects;
create trigger subjects_updated_at before update on public.subjects for each row execute function public.dkv_touch_updated_at();
drop trigger if exists learning_modules_updated_at on public.learning_modules;
create trigger learning_modules_updated_at before update on public.learning_modules for each row execute function public.dkv_touch_updated_at();
drop trigger if exists lessons_updated_at on public.lessons;
create trigger lessons_updated_at before update on public.lessons for each row execute function public.dkv_touch_updated_at();
drop trigger if exists lms_quizzes_updated_at on public.lms_quizzes;
create trigger lms_quizzes_updated_at before update on public.lms_quizzes for each row execute function public.dkv_touch_updated_at();
drop trigger if exists lesson_progress_updated_at on public.lesson_progress;
create trigger lesson_progress_updated_at before update on public.lesson_progress for each row execute function public.dkv_touch_updated_at();
