-- DKV Creative Studio · Phase 3 Creative Competency Academies
-- Prerequisites: apply supabase-schema.sql, then Phase 2 LMS migration.
-- This migration is source only until applied and validated in a real Supabase staging project.

create table if not exists public.dkv_academy_catalog (
  code text primary key,
  position smallint not null unique,
  title text not null,
  tagline text not null,
  description text not null,
  level text not null default 'Fondasi → menengah',
  estimated_hours smallint not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint dkv_academy_code_format check (code ~ '^[a-z][a-z0-9-]{1,40}$'),
  constraint dkv_academy_title_length check (char_length(trim(title)) between 3 and 120),
  constraint dkv_academy_description_length check (char_length(description) between 10 and 3000),
  constraint dkv_academy_hours_range check (estimated_hours between 1 and 300)
);

insert into public.dkv_academy_catalog(code,position,title,tagline,description,level,estimated_hours) values
  ('photography',1,'Photography Academy','Dari paparan yang terukur ke cerita visual yang bermakna.','Jalur praktik fotografi still-image untuk memahami kamera, cahaya, komposisi, konsistensi kerja, dan penyampaian cerita.','Fondasi → menengah',18),
  ('product-photography',2,'Product Photography Academy','Membuat produk terbaca, menarik, dan tetap akurat.','Workflow pemotretan produk: brief, styling, kontrol pantulan, seri konsisten, retouch proporsional, dan file siap pakai.','Fondasi → menengah',20),
  ('photojournalism',3,'Photojournalism Academy','Melaporkan dengan gambar yang akurat, kontekstual, dan berempati.','Paket dokumenter untuk observasi, visual sequence, verifikasi caption, akses, keselamatan, dan integritas pascaproduksi.','Fondasi → menengah',18),
  ('videography',4,'Videography Academy','Merekam gambar dan suara yang bisa dirangkai menjadi cerita.','Dasar pengambilan video: exposure/frame rate, framing/coverage, gerak, audio lokasi, continuity, backup, dan handoff.','Fondasi → menengah',20),
  ('cinematography',5,'Cinematography Academy','Menerjemahkan emosi ke pilihan kamera, lensa, cahaya, dan warna.','Pendalaman visual storytelling: shot design, exposure, motivated lighting, contrast, color continuity, dan komunikasi tim.','Menengah',24),
  ('short-film',6,'Short Film Production Academy','Mengubah ide menjadi film pendek yang direncanakan dan selesai.','Pipeline film pendek dari premis, naskah, breakdown, pra-produksi, set, editing, sound, credit, dan screening.','Menengah',28),
  ('live-streaming',7,'Live Streaming Academy','Siarkan acara terencana dengan audio, gambar, dan fallback yang siap.','Rancang produksi live: rundown, scene/source, audio, output, rehearsal, peran kru, privasi, dan moderasi.','Fondasi → menengah',16),
  ('audio-production',8,'Audio Production Academy','Tangkap suara bersih, edit dengan teliti, dan bangun ruang lewat audio.','Praktik produksi audio: mic, placement, level, room tone, dialog, ambience/Foley, mixing, dan ekspor.','Fondasi → menengah',18),
  ('photo-editing',9,'Photo Editing Academy','Edit non-destruktif untuk memperjelas niat, bukan menyembunyikan kenyataan.','Workflow foto digital: ingest, RAW, tonal correction, retouch proporsional, warna, metadata, dan output.','Fondasi → menengah',18),
  ('video-editing',10,'Video Editing Academy','Ubah media mentah menjadi cerita yang ritmis, jelas, dan siap tayang.','Workflow editing: ingest/backup, assembly, continuity, pacing, audio, color, captions, dan export QC.','Fondasi → menengah',22)
on conflict(code) do update set position=excluded.position,title=excluded.title,tagline=excluded.tagline,description=excluded.description,level=excluded.level,estimated_hours=excluded.estimated_hours,active=true;

create table if not exists public.dkv_competency_catalog (
  code text primary key,
  academy_code text not null references public.dkv_academy_catalog(code) on delete restrict,
  position smallint not null,
  title text not null,
  statement text not null,
  domain text not null,
  created_at timestamptz not null default now(),
  constraint dkv_competency_code_format check (code ~ '^[A-Z]{3}-[0-9]{2}$'),
  constraint dkv_competency_position_positive check (position between 1 and 30),
  constraint dkv_competency_title_length check (char_length(trim(title)) between 3 and 120),
  constraint dkv_competency_statement_length check (char_length(statement) between 10 and 1000),
  constraint dkv_competency_domain_length check (char_length(trim(domain)) between 2 and 80),
  unique(academy_code,position),
  unique(code,academy_code)
);

insert into public.dkv_competency_catalog(code,academy_code,position,title,statement,domain) values
  ('PHO-01','photography',1,'Kendali kamera & paparan','Memilih fokus dan kombinasi aperture, shutter speed, ISO, serta white balance sesuai cahaya dan gerak.','Capture'),
  ('PHO-02','photography',2,'Komposisi & cahaya','Menggunakan bidang, sudut pandang, garis, ruang, dan arah cahaya untuk memandu perhatian.','Visual language'),
  ('PHO-03','photography',3,'Alur kerja & cerita foto','Menyusun pilihan foto, caption, metadata, dan ekspor yang mendukung cerita tanpa menyesatkan.','Workflow & ethics'),
  ('PPR-01','product-photography',1,'Brief & styling produk','Menentukan audiens, pesan, angle, skala, properti, dan style guide yang konsisten.','Art direction'),
  ('PPR-02','product-photography',2,'Lighting & permukaan','Membentuk highlight, pantulan, tekstur, dan bayangan sesuai material produk.','Lighting'),
  ('PPR-03','product-photography',3,'Seri katalog & delivery','Menjaga warna, komposisi, retouch, penamaan, dan ekspor lintas produk.','Commercial workflow'),
  ('PJO-01','photojournalism',1,'Observasi & sequence','Merekam peristiwa secara non-intervensi dan menyusun gambar pembuka, konteks, detail, momen, serta penutup.','Reporting'),
  ('PJO-02','photojournalism',2,'Verifikasi & caption','Memisahkan yang terlihat, yang diketahui, dan yang perlu konfirmasi; menulis caption yang dapat ditelusuri.','Accuracy'),
  ('PJO-03','photojournalism',3,'Etika & keselamatan','Menerapkan persetujuan, martabat, privasi, akses, dan integritas gambar pada proses liputan.','Ethics & safety'),
  ('VID-01','videography',1,'Capture video','Mengatur frame rate, shutter, exposure, fokus, dan white balance sesuai kebutuhan gerak/scene.','Camera'),
  ('VID-02','videography',2,'Framing & coverage','Merancang variasi shot, gerak kamera, screen direction, dan continuity untuk edit yang terbaca.','Coverage'),
  ('VID-03','videography',3,'Suara & handoff','Merekam dialog/ambience yang layak dan menata file, metadata, serta catatan produksi.','Production workflow'),
  ('CIN-01','cinematography',1,'Visual design & camera language','Memilih shot size, lensa, sudut, gerak, dan komposisi sesuai POV serta emosi adegan.','Visual storytelling'),
  ('CIN-02','cinematography',2,'Exposure, color & continuity','Menjaga exposure, white balance, contrast, dan matching antartake dengan alat pantau yang tersedia.','Image control'),
  ('CIN-03','cinematography',3,'Lighting & collaboration','Membentuk cahaya termotivasi, mood, rasio kontras, dan rencana kerja aman bersama tim.','Lighting & crew'),
  ('SFP-01','short-film',1,'Cerita & naskah','Membangun premis, tujuan tokoh, konflik, beat, dan naskah yang dapat diproduksi.','Development'),
  ('SFP-02','short-film',2,'Pra-produksi & set','Membuat breakdown, shot list, call sheet, pembagian peran, izin, dan mitigasi risiko.','Production'),
  ('SFP-03','short-film',3,'Edit, suara & rilis','Menyusun cut, suara, kredit, hak, dan file akhir yang sesuai tujuan pemutaran.','Post-production'),
  ('LIV-01','live-streaming',1,'Rundown & system plan','Merancang tujuan acara, segmen, role, resource, dan fallback koneksi/perangkat.','Planning'),
  ('LIV-02','live-streaming',2,'Scene, source & audio','Membangun layout scene dan routing audio yang terbaca, termonitor, dan aman.','Technical'),
  ('LIV-03','live-streaming',3,'Rehearsal & live operation','Melakukan test, komunikasi kru, moderation, privacy check, dan penanganan gangguan.','Operations & safety'),
  ('AUD-01','audio-production',1,'Recording & microphone','Memilih pola/jarak mic, mengontrol input, dan menangkap take serta room tone yang usable.','Capture'),
  ('AUD-02','audio-production',2,'Editing & mixing dasar','Membersihkan edit, mengatur level, panning/EQ secukupnya, dan mencegah clipping.','Post'),
  ('AUD-03','audio-production',3,'Sound design & delivery','Membangun lapisan ambience/Foley/musik berizin dan menyerahkan mix/file sesuai brief.','Sound storytelling'),
  ('PED-01','photo-editing',1,'Ingest & seleksi','Menata original, metadata, rating/selects, dan versi kerja tanpa kehilangan file sumber.','Workflow'),
  ('PED-02','photo-editing',2,'Koreksi & retouch','Mengoreksi tone, warna, detail, dan retouch secara non-destruktif sesuai konteks.','Image development'),
  ('PED-03','photo-editing',3,'Warna & output','Menjaga konsistensi warna, memeriksa output, metadata, resolusi, dan kanal tujuan.','Delivery & ethics'),
  ('VED-01','video-editing',1,'Media & project setup','Mengimpor, menamai, membackup, mensinkronisasi, dan menyiapkan sequence/proxy secara tertib.','Workflow'),
  ('VED-02','video-editing',2,'Story edit & audio','Menyusun pilihan shot, ritme, continuity, dialog, ambience, dan musik berizin.','Editing'),
  ('VED-03','video-editing',3,'Color, caption & delivery','Mencocokkan gambar, membuat caption/title, mengekspor, dan memeriksa file pada target.','Finishing')
on conflict(code) do update set academy_code=excluded.academy_code,position=excluded.position,title=excluded.title,statement=excluded.statement,domain=excluded.domain;

create table if not exists public.lms_academy_assignments (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  academy_code text not null references public.dkv_academy_catalog(code) on delete restrict,
  subject_id uuid not null,
  module_id uuid not null,
  quiz_id uuid not null,
  task_assignment_id uuid not null,
  project_assignment_id uuid not null,
  deployed_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint lms_academy_subject_class_fk foreign key(subject_id,class_id) references public.subjects(id,class_id) on delete cascade,
  constraint lms_academy_module_class_fk foreign key(module_id,class_id) references public.learning_modules(id,class_id) on delete cascade,
  constraint lms_academy_quiz_fk foreign key(quiz_id) references public.lms_quizzes(id) on delete cascade,
  constraint lms_academy_task_fk foreign key(task_assignment_id) references public.assignments(id) on delete cascade,
  constraint lms_academy_project_fk foreign key(project_assignment_id) references public.assignments(id) on delete cascade,
  constraint lms_academy_distinct_assignments check (task_assignment_id<>project_assignment_id),
  unique(class_id,academy_code),
  unique(module_id)
);

create table if not exists public.lms_lesson_competencies (
  class_id uuid not null,
  lesson_id uuid not null,
  competency_code text not null references public.dkv_competency_catalog(code) on delete restrict,
  created_at timestamptz not null default now(),
  constraint lms_lesson_competency_lesson_class_fk foreign key(lesson_id,class_id) references public.lessons(id,class_id) on delete cascade,
  primary key(lesson_id,competency_code)
);

-- Teacher-reviewed competency evidence is tied to a real quiz attempt or assignment submission.
-- Lesson completion remains self-reported and is displayed separately from demonstrated competency.
create table if not exists public.lms_competency_assessments (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  academy_code text not null references public.dkv_academy_catalog(code) on delete restrict,
  student_id uuid not null references public.profiles(id) on delete cascade,
  competency_code text not null,
  source_type text not null,
  source_id uuid not null,
  mastery_level smallint not null,
  score numeric(5,2) not null,
  feedback text not null default '',
  reviewed_by uuid not null references public.profiles(id) on delete restrict,
  reviewed_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint lms_competency_assessment_competency_fk foreign key(competency_code,academy_code) references public.dkv_competency_catalog(code,academy_code) on delete restrict,
  constraint lms_competency_assessment_level check (mastery_level between 1 and 4),
  constraint lms_competency_assessment_score check (score between 0 and 100),
  constraint lms_competency_assessment_source check (source_type in ('quiz','task','project')),
  constraint lms_competency_assessment_feedback check (char_length(feedback)<=3000),
  unique(class_id,student_id,competency_code,source_type,source_id)
);
create index if not exists lms_academy_class_idx on public.lms_academy_assignments(class_id,created_at desc);
create index if not exists lms_lesson_competencies_class_idx on public.lms_lesson_competencies(class_id,competency_code);
create index if not exists lms_competency_assessments_student_idx on public.lms_competency_assessments(class_id,academy_code,student_id,competency_code,reviewed_at desc);

alter table public.dkv_academy_catalog enable row level security;
alter table public.dkv_competency_catalog enable row level security;
alter table public.lms_academy_assignments enable row level security;
alter table public.lms_lesson_competencies enable row level security;
alter table public.lms_competency_assessments enable row level security;

drop policy if exists dkv_academy_catalog_authenticated_read on public.dkv_academy_catalog;
create policy dkv_academy_catalog_authenticated_read on public.dkv_academy_catalog for select to authenticated using (active);
drop policy if exists dkv_competency_catalog_authenticated_read on public.dkv_competency_catalog;
create policy dkv_competency_catalog_authenticated_read on public.dkv_competency_catalog for select to authenticated using (true);
drop policy if exists lms_academy_assignments_class_read on public.lms_academy_assignments;
create policy lms_academy_assignments_class_read on public.lms_academy_assignments for select to authenticated using (
  public.dkv_is_teacher(class_id) or (public.dkv_is_class_member(class_id) and exists(
    select 1 from public.learning_modules m where m.id=lms_academy_assignments.module_id and m.class_id=lms_academy_assignments.class_id and m.published
  ))
);
drop policy if exists lms_lesson_competencies_class_read on public.lms_lesson_competencies;
create policy lms_lesson_competencies_class_read on public.lms_lesson_competencies for select to authenticated using (
  public.dkv_is_teacher(class_id) or (public.dkv_is_class_member(class_id) and exists(
    select 1 from public.lessons l join public.learning_modules m on m.id=l.module_id and m.class_id=l.class_id
    where l.id=lms_lesson_competencies.lesson_id and l.class_id=lms_lesson_competencies.class_id and l.published and m.published
  ))
);
drop policy if exists lms_competency_assessments_owner_or_teacher_read on public.lms_competency_assessments;
create policy lms_competency_assessments_owner_or_teacher_read on public.lms_competency_assessments for select to authenticated using (
  (student_id=auth.uid() and public.dkv_is_class_member(class_id)) or public.dkv_is_teacher(class_id)
);

-- Direct academy and competency-map writes are revoked; use the checked RPCs below.
grant usage on schema public to authenticated,service_role;
grant select on public.dkv_academy_catalog,public.dkv_competency_catalog,public.lms_academy_assignments,public.lms_lesson_competencies,public.lms_competency_assessments to authenticated;
revoke insert,update,delete on public.dkv_academy_catalog,public.dkv_competency_catalog,public.lms_academy_assignments,public.lms_lesson_competencies,public.lms_competency_assessments from authenticated;
grant all privileges on public.dkv_academy_catalog,public.dkv_competency_catalog,public.lms_academy_assignments,public.lms_lesson_competencies,public.lms_competency_assessments to service_role;
revoke all on public.dkv_academy_catalog,public.dkv_competency_catalog,public.lms_academy_assignments,public.lms_lesson_competencies,public.lms_competency_assessments from public,anon;

create or replace function public.dkv_assign_competency_academy(
  p_class_id uuid,
  p_academy_code text,
  p_lessons jsonb,
  p_quiz jsonb,
  p_task jsonb,
  p_project jsonb
) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_academy public.dkv_academy_catalog%rowtype;
  v_subject_id uuid;
  v_module_id uuid;
  v_quiz_id uuid;
  v_task_id uuid;
  v_project_id uuid;
  v_run_id uuid;
  v_lesson_ids uuid[]:=array[]::uuid[];
  v_lesson jsonb;
  v_ref jsonb;
  v_code text;
  v_position integer;
  v_lesson_position integer:=0;
  v_lesson_id uuid;
  v_lesson_index integer;
  v_reference_url text;
  v_questions jsonb;
  v_question_count integer;
  v_points_total numeric;
begin
  if auth.role()<>'authenticated' or not public.dkv_is_teacher(p_class_id) then raise exception 'Only an assigned teacher or Super Admin may assign a competency academy'; end if;
  select a.* into v_academy from public.dkv_academy_catalog a where a.code=p_academy_code and a.active;
  if not found then raise exception 'Academy code is not active or does not exist'; end if;
  if jsonb_typeof(p_lessons) is distinct from 'array' or jsonb_array_length(p_lessons) not between 2 and 8 then raise exception 'An academy package must contain 2 to 8 lessons'; end if;
  if jsonb_typeof(p_quiz) is distinct from 'object' or jsonb_typeof(p_task) is distinct from 'object' or jsonb_typeof(p_project) is distinct from 'object' then raise exception 'Quiz, task, and project packages are required'; end if;

  -- Serialize installations within a class so the shared subject and unique academy run cannot race.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_class_id::text,0));
  if exists(select 1 from public.lms_academy_assignments r where r.class_id=p_class_id and r.academy_code=p_academy_code) then raise exception 'This academy is already assigned to the selected class'; end if;

  select s.id into v_subject_id from public.subjects s where s.class_id=p_class_id and s.code='P3-COMP' limit 1 for update;
  if v_subject_id is null then
    insert into public.subjects(class_id,name,code,description,created_by)
    values(p_class_id,'Akademi Kompetensi DKV','P3-COMP','Peta kompetensi kreatif DKV Phase 3; paket akademi ditugaskan per kelas.',auth.uid()) returning id into v_subject_id;
  end if;
  select coalesce(max(m.position),0)+1 into v_position from public.learning_modules m where m.class_id=p_class_id and m.subject_id=v_subject_id;
  insert into public.learning_modules(class_id,subject_id,title,summary,position,published,created_by)
  values(p_class_id,v_subject_id,v_academy.title,v_academy.description,v_position,false,auth.uid()) returning id into v_module_id;

  for v_lesson in select value from jsonb_array_elements(p_lessons) loop
    v_lesson_position:=v_lesson_position+1;
    if jsonb_typeof(v_lesson) is distinct from 'object'
      or char_length(trim(coalesce(v_lesson->>'title',''))) not between 2 and 160
      or char_length(coalesce(v_lesson->>'summary',''))>4000
      or char_length(coalesce(v_lesson->>'content_text','')) not between 1 and 100000 then raise exception 'Lesson title, summary, or content is invalid'; end if;
    if jsonb_typeof(v_lesson->'competency_codes') is distinct from 'array' or jsonb_array_length(v_lesson->'competency_codes')=0 then raise exception 'Every lesson must map to at least one competency'; end if;
    if exists(select 1 from jsonb_array_elements(v_lesson->'competency_codes') c(value) where jsonb_typeof(c.value)<>'string') then raise exception 'Competency codes must be text values'; end if;
    v_position:=coalesce((v_lesson->>'estimated_minutes')::integer,60);
    if v_position not between 1 and 600 then raise exception 'Lesson duration must be between 1 and 600 minutes'; end if;
    insert into public.lessons(class_id,module_id,title,summary,content_text,estimated_minutes,position,published,created_by)
    values(p_class_id,v_module_id,trim(v_lesson->>'title'),coalesce(v_lesson->>'summary',''),v_lesson->>'content_text',v_position,v_lesson_position,false,auth.uid()) returning id into v_lesson_id;
    v_lesson_ids:=array_append(v_lesson_ids,v_lesson_id);

    for v_code in select jsonb_array_elements_text(v_lesson->'competency_codes') loop
      if not exists(select 1 from public.dkv_competency_catalog c where c.code=v_code and c.academy_code=p_academy_code) then raise exception 'Competency % is not part of academy %',v_code,p_academy_code; end if;
      insert into public.lms_lesson_competencies(class_id,lesson_id,competency_code) values(p_class_id,v_lesson_id,v_code) on conflict do nothing;
    end loop;

    if jsonb_typeof(v_lesson->'references') is distinct from 'array' then raise exception 'Lesson references must be an array'; end if;
    for v_ref in select value from jsonb_array_elements(v_lesson->'references') loop
      v_reference_url:=trim(coalesce(v_ref->>'url',''));
      if char_length(trim(coalesce(v_ref->>'title',''))) not between 2 and 160 or v_reference_url !~* '^https://' or char_length(v_reference_url)>2000 then raise exception 'Reference title or HTTPS URL is invalid'; end if;
      insert into public.lesson_resources(class_id,lesson_id,title,description,resource_type,url,storage_path,published,created_by)
      values(p_class_id,v_lesson_id,trim(v_ref->>'title'),left(coalesce(v_ref->>'description',''),3000),'link',v_reference_url,null,false,auth.uid());
    end loop;
  end loop;

  if exists(select 1 from public.dkv_competency_catalog c where c.academy_code=p_academy_code and not exists(
    select 1 from public.lms_lesson_competencies m where m.class_id=p_class_id and m.lesson_id=any(v_lesson_ids) and m.competency_code=c.code
  )) then raise exception 'The lesson plan does not cover every competency in this academy'; end if;

  v_questions:=p_quiz->'questions';
  if jsonb_typeof(v_questions) is distinct from 'array' or jsonb_array_length(v_questions) not between 3 and 10 then raise exception 'Quiz must contain 3 to 10 manual-review questions'; end if;
  if exists(select 1 from jsonb_array_elements(v_questions) q(value) where q.value->>'question_type' is distinct from 'short_answer' or coalesce(q.value->>'reference_answer','')<>'' or (q.value ? 'answer' and q.value->'answer'<>'null'::jsonb)) then
    raise exception 'Academy quizzes use short-answer prompts and teacher review; do not embed answer keys in the browser package';
  end if;
  select coalesce(sum((q.value->>'points')::numeric),0) into v_points_total from jsonb_array_elements(v_questions) q(value);
  if v_points_total<>100 then raise exception 'Academy quiz points must total 100'; end if;
  v_quiz_id:=public.dkv_save_lms_quiz(null::uuid,p_class_id,v_lesson_ids[1],trim(p_quiz->>'title'),coalesce(p_quiz->>'instructions',''),null::integer,false,v_questions);

  if char_length(trim(coalesce(p_task->>'title',''))) not between 2 and 160 or char_length(coalesce(p_task->>'instructions','')) not between 10 and 10000
    or jsonb_typeof(p_task->'rubric') is distinct from 'array' or jsonb_array_length(p_task->'rubric') not between 2 and 8 then raise exception 'Task brief or rubric is invalid'; end if;
  if char_length(trim(coalesce(p_project->>'title',''))) not between 2 and 160 or char_length(coalesce(p_project->>'instructions','')) not between 10 and 10000
    or jsonb_typeof(p_project->'rubric') is distinct from 'array' or jsonb_array_length(p_project->'rubric') not between 2 and 8 then raise exception 'Project brief or rubric is invalid'; end if;
  if exists(select 1 from jsonb_array_elements(p_task->'rubric') r(value) where jsonb_typeof(r.value)<>'string' or char_length(trim(r.value#>>'{}')) not between 10 and 1000)
    or exists(select 1 from jsonb_array_elements(p_project->'rubric') r(value) where jsonb_typeof(r.value)<>'string' or char_length(trim(r.value#>>'{}')) not between 10 and 1000) then raise exception 'Rubric criteria must be 10 to 1000 character text'; end if;

  v_lesson_index:=coalesce((p_task->>'lesson_index')::integer,1);
  if v_lesson_index not between 1 and array_length(v_lesson_ids,1) then raise exception 'Task lesson index is invalid'; end if;
  insert into public.assignments(class_id,lesson_id,title,instructions,due_at,rubric,max_score,created_by,published)
  values(p_class_id,v_lesson_ids[v_lesson_index],trim(p_task->>'title'),p_task->>'instructions',null,p_task->'rubric',100,auth.uid(),false) returning id into v_task_id;

  v_lesson_index:=coalesce((p_project->>'lesson_index')::integer,array_length(v_lesson_ids,1));
  if v_lesson_index not between 1 and array_length(v_lesson_ids,1) then raise exception 'Project lesson index is invalid'; end if;
  insert into public.assignments(class_id,lesson_id,title,instructions,due_at,rubric,max_score,created_by,published)
  values(p_class_id,v_lesson_ids[v_lesson_index],trim(p_project->>'title'),p_project->>'instructions',null,p_project->'rubric',100,auth.uid(),false) returning id into v_project_id;

  insert into public.lms_academy_assignments(class_id,academy_code,subject_id,module_id,quiz_id,task_assignment_id,project_assignment_id,deployed_by)
  values(p_class_id,p_academy_code,v_subject_id,v_module_id,v_quiz_id,v_task_id,v_project_id,auth.uid()) returning id into v_run_id;
  return v_run_id;
end $$;
revoke all on function public.dkv_assign_competency_academy(uuid,text,jsonb,jsonb,jsonb,jsonb) from public,anon;
grant execute on function public.dkv_assign_competency_academy(uuid,text,jsonb,jsonb,jsonb,jsonb) to authenticated;

create or replace function public.dkv_publish_competency_academy(p_run_id uuid,p_published boolean)
returns boolean language plpgsql security definer set search_path = ''
as $$
declare v_run public.lms_academy_assignments%rowtype; lesson_count integer;
begin
  if auth.role()<>'authenticated' or p_published is null then raise exception 'Authenticated teacher action is required'; end if;
  select r.* into v_run from public.lms_academy_assignments r where r.id=p_run_id for update;
  if not found or not public.dkv_is_teacher(v_run.class_id) then raise exception 'Academy assignment not found or access denied'; end if;
  select count(*) into lesson_count from public.lessons l where l.module_id=v_run.module_id and l.class_id=v_run.class_id;
  if lesson_count<2 then raise exception 'Academy needs its lesson plan before publication'; end if;
  update public.learning_modules set published=p_published where id=v_run.module_id and class_id=v_run.class_id;
  update public.lessons set published=p_published where module_id=v_run.module_id and class_id=v_run.class_id;
  update public.lesson_resources set published=p_published where class_id=v_run.class_id and lesson_id in (select l.id from public.lessons l where l.module_id=v_run.module_id);
  update public.lms_quizzes set published=p_published where id=v_run.quiz_id and class_id=v_run.class_id;
  update public.assignments set published=p_published where id in (v_run.task_assignment_id,v_run.project_assignment_id) and class_id=v_run.class_id;
  return p_published;
end $$;
revoke all on function public.dkv_publish_competency_academy(uuid,boolean) from public,anon;
grant execute on function public.dkv_publish_competency_academy(uuid,boolean) to authenticated;

create or replace function public.dkv_save_competency_assessment(
  p_class_id uuid,
  p_academy_code text,
  p_student_id uuid,
  p_competency_code text,
  p_source_type text,
  p_source_id uuid,
  p_mastery_level smallint,
  p_score numeric,
  p_feedback text
) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare v_run public.lms_academy_assignments%rowtype; v_assessment_id uuid;
begin
  if auth.role()<>'authenticated' or not public.dkv_is_teacher(p_class_id) then raise exception 'Only an assigned teacher or Super Admin may assess competency evidence'; end if;
  if p_mastery_level not between 1 and 4 or p_score is null or p_score not between 0 and 100 or char_length(coalesce(p_feedback,''))>3000 then raise exception 'Competency assessment level, score, or feedback is invalid'; end if;
  if not exists(select 1 from public.class_memberships cm join public.profiles p on p.id=cm.user_id where cm.class_id=p_class_id and cm.user_id=p_student_id and p.role='siswa') then raise exception 'Competency evidence must belong to a student enrolled in this class'; end if;
  select r.* into v_run from public.lms_academy_assignments r where r.class_id=p_class_id and r.academy_code=p_academy_code for key share;
  if not found then raise exception 'Academy is not assigned to this class'; end if;
  if not exists(select 1 from public.dkv_competency_catalog c where c.code=p_competency_code and c.academy_code=p_academy_code) then raise exception 'Competency does not belong to this academy'; end if;
  if p_source_type='quiz' then
    if p_source_id<>v_run.quiz_id or not exists(select 1 from public.lms_quiz_attempts a where a.quiz_id=v_run.quiz_id and a.class_id=p_class_id and a.student_id=p_student_id and a.status='reviewed') then raise exception 'A reviewed academy quiz attempt is required as evidence'; end if;
  elsif p_source_type='task' then
    if p_source_id<>v_run.task_assignment_id or not exists(select 1 from public.submissions s where s.assignment_id=v_run.task_assignment_id and s.student_id=p_student_id and s.status='reviewed') then raise exception 'A reviewed academy task submission is required as evidence'; end if;
  elsif p_source_type='project' then
    if p_source_id<>v_run.project_assignment_id or not exists(select 1 from public.submissions s where s.assignment_id=v_run.project_assignment_id and s.student_id=p_student_id and s.status='reviewed') then raise exception 'A reviewed academy project submission is required as evidence'; end if;
  else raise exception 'Unsupported competency evidence source'; end if;

  insert into public.lms_competency_assessments(class_id,academy_code,student_id,competency_code,source_type,source_id,mastery_level,score,feedback,reviewed_by)
  values(p_class_id,p_academy_code,p_student_id,p_competency_code,p_source_type,p_source_id,p_mastery_level,p_score,coalesce(p_feedback,''),auth.uid())
  on conflict(class_id,student_id,competency_code,source_type,source_id)
  do update set mastery_level=excluded.mastery_level,score=excluded.score,feedback=excluded.feedback,reviewed_by=excluded.reviewed_by,reviewed_at=pg_catalog.now()
  returning id into v_assessment_id;
  return v_assessment_id;
end $$;
revoke all on function public.dkv_save_competency_assessment(uuid,text,uuid,text,text,uuid,smallint,numeric,text) from public,anon;
grant execute on function public.dkv_save_competency_assessment(uuid,text,uuid,text,text,uuid,smallint,numeric,text) to authenticated;

create or replace function public.dkv_guard_assigned_academy_delete()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare old_row jsonb;
begin
  old_row:=pg_catalog.to_jsonb(old);
  if auth.role()='authenticated' and pg_catalog.pg_trigger_depth()=1 then
    if tg_table_name='lessons' and exists(select 1 from public.lms_academy_assignments r where r.module_id=(old_row->>'module_id')::uuid) then raise exception 'An assigned academy lesson is retained; withdraw the academy instead of deleting its curriculum'; end if;
    if tg_table_name='lms_quizzes' and exists(select 1 from public.lms_academy_assignments r where r.quiz_id=(old_row->>'id')::uuid) then raise exception 'An assigned academy quiz is retained; withdraw the academy instead of deleting its assessment'; end if;
    if tg_table_name='assignments' and exists(select 1 from public.lms_academy_assignments r where r.task_assignment_id=(old_row->>'id')::uuid or r.project_assignment_id=(old_row->>'id')::uuid) then raise exception 'An assigned academy task/project is retained; withdraw the academy instead of deleting its assessment'; end if;
  end if;
  return old;
end $$;
drop trigger if exists lms_academy_lesson_delete_guard on public.lessons;
create trigger lms_academy_lesson_delete_guard before delete on public.lessons for each row execute function public.dkv_guard_assigned_academy_delete();
drop trigger if exists lms_academy_quiz_delete_guard on public.lms_quizzes;
create trigger lms_academy_quiz_delete_guard before delete on public.lms_quizzes for each row execute function public.dkv_guard_assigned_academy_delete();
drop trigger if exists lms_academy_assignment_delete_guard on public.assignments;
create trigger lms_academy_assignment_delete_guard before delete on public.assignments for each row execute function public.dkv_guard_assigned_academy_delete();
drop trigger if exists lms_competency_assessments_updated_at on public.lms_competency_assessments;
create trigger lms_competency_assessments_updated_at before update on public.lms_competency_assessments for each row execute function public.dkv_touch_updated_at();
