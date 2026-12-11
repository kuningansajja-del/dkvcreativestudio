-- DKV Creative Studio · Phase 5 Creative Project Management + Digital Portfolio
-- Prerequisite: apply the Phase 1 baseline in supabase-schema.sql.
-- Source migration only. Review/apply in a disposable Supabase staging project and run docs/PHASE5_PROJECTS_PORTFOLIO.md.
-- Existing portfolio_items are extended; public users never receive direct table access.

create table if not exists public.creative_project_templates (
  project_type text primary key,
  title text not null,
  description text not null,
  collaboration text not null,
  stage_blueprint jsonb not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint creative_project_template_code check (project_type in ('photography','photojournalism','product-photography','short-film','videography','live-streaming')),
  constraint creative_project_template_collaboration check (collaboration in ('individual','group')),
  constraint creative_project_template_title check (char_length(trim(title)) between 3 and 140),
  constraint creative_project_template_description check (char_length(trim(description)) between 10 and 3000),
  constraint creative_project_template_stages check (jsonb_typeof(stage_blueprint)='array' and jsonb_array_length(stage_blueprint) between 3 and 8)
);

insert into public.creative_project_templates(project_type,title,description,collaboration,stage_blueprint) values
('photography','Proyek Fotografi Individual','Rancang dan selesaikan satu seri foto individual dari brief hingga presentasi dan refleksi.','individual',$json$[
  {"code":"brief","title":"Riset & brief","instructions":"Tetapkan tujuan, audiens, subjek, moodboard, izin lokasi/subjek, dan rencana keselamatan.","due_ratio":0.18},
  {"code":"plan","title":"Shot plan & test","instructions":"Susun daftar foto yang dibutuhkan, referensi cahaya, waktu, lokasi, serta uji exposure/fokus.","due_ratio":0.38},
  {"code":"capture","title":"Pemotretan & bukti proses","instructions":"Buat seri foto; simpan contact sheet atau catatan setup sebagai bukti proses, bukan hanya hasil akhir.","due_ratio":0.62},
  {"code":"edit","title":"Seleksi, edit & QC","instructions":"Pilih seri yang koheren; koreksi non-destruktif dan periksa warna, crop, caption, serta file ekspor.","due_ratio":0.82},
  {"code":"present","title":"Presentasi & refleksi","instructions":"Presentasikan keputusan visual, lampirkan karya final, refleksi individu, dan catatan tindak lanjut.","due_ratio":1}
]$json$::jsonb),
('photojournalism','Proyek Fotojurnalistik','Laporkan sebuah isu/peristiwa dengan rangkaian gambar, verifikasi caption, konteks, dan perlindungan subjek.','individual',$json$[
  {"code":"pitch","title":"Pitch & riset","instructions":"Rumuskan angle, pertanyaan, sumber, fakta yang perlu diverifikasi, risiko, dan batas liputan.","due_ratio":0.18},
  {"code":"access","title":"Akses, izin & etika","instructions":"Rencanakan akses/lokasi, identifikasi pihak rentan, consent, keselamatan, dan cara meminimalkan gangguan.","due_ratio":0.38},
  {"code":"report","title":"Liputan & bukti proses","instructions":"Dokumentasikan sequence kontekstual; simpan field notes, waktu, lokasi secara aman, dan catatan verifikasi.","due_ratio":0.62},
  {"code":"verify","title":"Verifikasi & edit","instructions":"Periksa fakta/caption, urutan cerita, metadata, privasi, dan integritas edit; jangan mengubah makna peristiwa.","due_ratio":0.82},
  {"code":"present","title":"Presentasi & refleksi","instructions":"Presentasikan sequence, caption, sumber verifikasi, keputusan etika, refleksi, dan batas informasi yang belum pasti.","due_ratio":1}
]$json$::jsonb),
('product-photography','Proyek Fotografi Produk','Bangun seri foto produk yang terbaca dan konsisten melalui styling, kontrol pantulan, warna, dan QC.','individual',$json$[
  {"code":"brief","title":"Brief & style guide","instructions":"Tetapkan audiens, pesan, kebutuhan platform, klaim yang boleh dibuat, variasi produk, dan style guide.","due_ratio":0.18},
  {"code":"lighting","title":"Set lighting & test","instructions":"Rancang background, softbox/reflector/flag; uji highlight, bayangan, label, refleksi, dan kartu netral.","due_ratio":0.38},
  {"code":"capture","title":"Capture & bukti proses","instructions":"Foto variasi produk dengan setup yang dicatat; sertakan test frame/contact sheet dan catatan perubahan set.","due_ratio":0.62},
  {"code":"qc","title":"Seleksi, warna & QC","instructions":"Samakan exposure/warna antarvariasi, retouch proporsional, cek label/tepi, resolusi, nama file, dan ekspor.","due_ratio":0.82},
  {"code":"present","title":"Presentasi & refleksi","instructions":"Tampilkan hero/detail/variasi, jelaskan keputusan lighting, refleksi, akurasi produk, dan langkah perbaikan.","due_ratio":1}
]$json$::jsonb),
('short-film','Proyek Film Pendek Kelompok','Kerjakan film pendek secara kolaboratif dari premis dan pra-produksi hingga rough cut, revisi, dan screening.','group',$json$[
  {"code":"development","title":"Development & naskah","instructions":"Sepakati premis, sinopsis, naskah/beat, audiens, hak materi, dan pembagian tanggung jawab kru.","due_ratio":0.18},
  {"code":"preproduction","title":"Pra-produksi","instructions":"Lengkapi storyboard, shot list, lokasi/izin, jadwal, call sheet, kebutuhan alat, talent consent, dan safety plan.","due_ratio":0.38},
  {"code":"production","title":"Produksi & bukti set","instructions":"Rekam coverage dan audio; simpan slate/log, setup, continuity, call-sheet aktual, serta catatan backup media.","due_ratio":0.62},
  {"code":"postproduction","title":"Edit, review & revisi","instructions":"Susun rough cut, minta review, revisi picture/sound, periksa kredit/hak, continuity, dan QC ekspor.","due_ratio":0.82},
  {"code":"screening","title":"Screening & refleksi","instructions":"Presentasikan film, kredit kru, peran individu, catatan screening, refleksi kelompok dan individu.","due_ratio":1}
]$json$::jsonb),
('videography','Proyek Videografi','Produksi video individual dengan coverage yang dapat diedit, suara layak, kontinuitas, dan handoff rapi.','individual',$json$[
  {"code":"concept","title":"Konsep, brief & storyboard","instructions":"Tentukan tujuan, durasi, audiens, struktur cerita, storyboard sederhana, lokasi, izin, dan kebutuhan audio.","due_ratio":0.18},
  {"code":"plan","title":"Shot list & jadwal","instructions":"Rencanakan coverage, frame rate/shutter, pergerakan, mic, jadwal, battery/media, backup, dan safety.","due_ratio":0.38},
  {"code":"capture","title":"Produksi & bukti take","instructions":"Rekam variasi shot, room tone, wild tracks, dan bukti proses; catat take, white balance, fokus, dan continuity.","due_ratio":0.62},
  {"code":"edit","title":"Edit, audio & QC","instructions":"Susun rough cut, cek suara/continuity, caption, hak musik, color match, backup project, dan ekspor target.","due_ratio":0.82},
  {"code":"present","title":"Presentasi & refleksi","instructions":"Tayangkan video, serahkan shot list/aset pendukung, jelaskan keputusan coverage, refleksi, dan handoff.","due_ratio":1}
]$json$::jsonb),
('live-streaming','Proyek Live Streaming Kelompok','Rancang siaran kelompok dengan rundown, signal flow, rehearsal, moderasi, privasi, serta fallback yang diuji.','group',$json$[
  {"code":"rundown","title":"Rundown & peran kru","instructions":"Tetapkan tujuan siaran, rundown bertiming, host, produser, operator, moderator, guest consent, dan aksesibilitas.","due_ratio":0.18},
  {"code":"system","title":"System plan & assets","instructions":"Buat signal flow, scene/layout, graphics, audio routing, bandwidth check, recording plan, backup, dan moderation rules.","due_ratio":0.38},
  {"code":"rehearsal","title":"Rehearsal & bukti test","instructions":"Uji audio/video, lower thirds, cues, latency, koneksi, record backup, privacy sweep, serta skenario gangguan.","due_ratio":0.62},
  {"code":"operation","title":"Simulasi operasi & revisi","instructions":"Jalankan rehearsal penuh atau rekaman simulasi; catat rundown aktual, handoff kru, insiden, dan perbaikan.","due_ratio":0.82},
  {"code":"debrief","title":"Presentasi & debrief","instructions":"Presentasikan hasil simulasi, bukti test, evaluasi peran, risiko/fallback, refleksi individu dan kelompok.","due_ratio":1}
]$json$::jsonb)
on conflict(project_type) do update set title=excluded.title,description=excluded.description,collaboration=excluded.collaboration,stage_blueprint=excluded.stage_blueprint,active=true,updated_at=pg_catalog.now();

create table if not exists public.creative_projects (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete restrict,
  project_type text not null references public.creative_project_templates(project_type) on delete restrict,
  collaboration text not null,
  title text not null,
  brief text not null default '',
  owner_id uuid not null references public.profiles(id) on delete restrict,
  status text not null default 'in_progress',
  due_at timestamptz not null,
  created_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint creative_projects_collaboration check (collaboration in ('individual','group')),
  constraint creative_projects_status check (status in ('in_progress','in_review','needs_revision','completed','archived')),
  constraint creative_projects_title_length check (char_length(trim(title)) between 3 and 120),
  constraint creative_projects_brief_length check (char_length(trim(brief)) between 10 and 3000),
  unique (id,class_id)
);

create table if not exists public.creative_project_members (
  project_id uuid not null,
  class_id uuid not null,
  user_id uuid not null references public.profiles(id) on delete restrict,
  crew_role text not null,
  responsibility text not null,
  is_owner boolean not null default false,
  public_consent boolean not null default false,
  consent_at timestamptz,
  joined_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint creative_project_members_project_class_fk foreign key(project_id,class_id) references public.creative_projects(id,class_id) on delete restrict,
  constraint creative_project_member_role_length check (char_length(trim(crew_role)) between 2 and 60),
  constraint creative_project_member_responsibility_length check (char_length(trim(responsibility)) between 2 and 500),
  constraint creative_project_member_consent_timestamp check ((public_consent and consent_at is not null) or (not public_consent and consent_at is null)),
  primary key(project_id,user_id)
);

create table if not exists public.creative_project_stages (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null,
  class_id uuid not null,
  code text not null,
  title text not null,
  instructions text not null,
  position smallint not null,
  due_at timestamptz not null,
  status text not null default 'not_started',
  submission_note text not null default '',
  submitted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint creative_project_stages_project_class_fk foreign key(project_id,class_id) references public.creative_projects(id,class_id) on delete restrict,
  constraint creative_project_stage_status check (status in ('not_started','in_progress','submitted','changes_requested','approved')),
  constraint creative_project_stage_content check (char_length(trim(code)) between 2 and 40 and char_length(trim(title)) between 2 and 160 and char_length(trim(instructions)) between 10 and 3000),
  constraint creative_project_stage_position check (position between 1 and 20),
  constraint creative_project_stage_submission_note check (char_length(submission_note)<=3000),
  unique(project_id,code),
  unique(project_id,position),
  unique(id,project_id,class_id)
);

create table if not exists public.creative_project_reviews (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null,
  class_id uuid not null,
  stage_id uuid not null,
  reviewer_id uuid not null references public.profiles(id) on delete restrict,
  decision text not null,
  feedback text not null,
  created_at timestamptz not null default now(),
  constraint creative_project_reviews_stage_fk foreign key(stage_id,project_id,class_id) references public.creative_project_stages(id,project_id,class_id) on delete restrict,
  constraint creative_project_review_decision check (decision in ('approved','changes_requested')),
  constraint creative_project_review_feedback_length check (char_length(trim(feedback)) between 3 and 3000)
);

create table if not exists public.creative_project_assets (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null,
  class_id uuid not null,
  stage_id uuid,
  uploaded_by uuid not null references public.profiles(id) on delete restrict,
  asset_type text not null,
  storage_path text not null unique,
  file_name text not null,
  mime_type text not null,
  byte_size bigint not null,
  caption text not null default '',
  revision_of uuid references public.creative_project_assets(id) on delete restrict,
  created_at timestamptz not null default now(),
  constraint creative_project_assets_project_class_fk foreign key(project_id,class_id) references public.creative_projects(id,class_id) on delete restrict,
  constraint creative_project_assets_stage_fk foreign key(stage_id,project_id,class_id) references public.creative_project_stages(id,project_id,class_id) on delete restrict,
  constraint creative_project_asset_type check (asset_type in ('process','storyboard','shot_list','presentation','final','other')),
  constraint creative_project_asset_path check (storage_path !~ '(^/|//|\.\.)'),
  constraint creative_project_asset_filename check (char_length(trim(file_name)) between 1 and 180),
  constraint creative_project_asset_mime check (mime_type in ('application/pdf','text/plain','text/markdown','image/jpeg','image/png','image/webp','video/mp4','video/webm','video/quicktime','audio/mpeg','audio/wav','audio/mp4')),
  constraint creative_project_asset_size check (byte_size between 1 and 52428800),
  constraint creative_project_asset_caption check (char_length(caption)<=1500),
  unique(id,project_id)
);

create table if not exists public.creative_storyboard_frames (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null,
  class_id uuid not null,
  position smallint not null,
  scene_no text not null,
  shot_size text not null,
  camera_angle text not null,
  action text not null,
  dialogue_audio text not null default '',
  duration_seconds numeric(6,2) not null default 4,
  created_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint creative_storyboard_project_class_fk foreign key(project_id,class_id) references public.creative_projects(id,class_id) on delete restrict,
  constraint creative_storyboard_position check (position between 1 and 300),
  constraint creative_storyboard_scene_no check (char_length(trim(scene_no)) between 1 and 30),
  constraint creative_storyboard_shot_size check (char_length(trim(shot_size)) between 2 and 40),
  constraint creative_storyboard_angle check (char_length(trim(camera_angle)) between 2 and 60),
  constraint creative_storyboard_action check (char_length(trim(action)) between 2 and 2000),
  constraint creative_storyboard_dialogue check (char_length(dialogue_audio)<=2000),
  constraint creative_storyboard_duration check (duration_seconds between 0.1 and 900),
  unique(project_id,position)
);

create table if not exists public.creative_shot_list_items (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null,
  class_id uuid not null,
  scene_no text not null,
  shot_no text not null,
  position smallint not null,
  shot_size text not null,
  camera_angle text not null,
  focal_length_mm numeric(6,1),
  camera_movement text not null default 'Static',
  action text not null,
  assigned_to uuid references public.profiles(id) on delete restrict,
  status text not null default 'planned',
  notes text not null default '',
  created_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint creative_shotlist_project_class_fk foreign key(project_id,class_id) references public.creative_projects(id,class_id) on delete restrict,
  constraint creative_shotlist_position check (position between 1 and 500),
  constraint creative_shotlist_scene_shot check (char_length(trim(scene_no)) between 1 and 30 and char_length(trim(shot_no)) between 1 and 30),
  constraint creative_shotlist_shot_size check (char_length(trim(shot_size)) between 2 and 40),
  constraint creative_shotlist_angle check (char_length(trim(camera_angle)) between 2 and 60),
  constraint creative_shotlist_focal_length check (focal_length_mm is null or focal_length_mm between 4 and 2000),
  constraint creative_shotlist_movement check (char_length(trim(camera_movement)) between 2 and 80),
  constraint creative_shotlist_action check (char_length(trim(action)) between 2 and 2000),
  constraint creative_shotlist_status check (status in ('planned','ready','captured','redo')),
  constraint creative_shotlist_notes check (char_length(notes)<=1500),
  unique(project_id,scene_no,shot_no),
  unique(project_id,position)
);

create table if not exists public.creative_production_tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null,
  class_id uuid not null,
  stage_id uuid,
  title text not null,
  responsible_user_id uuid not null references public.profiles(id) on delete restrict,
  starts_at timestamptz not null,
  due_at timestamptz not null,
  status text not null default 'todo',
  notes text not null default '',
  created_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint creative_project_tasks_project_class_fk foreign key(project_id,class_id) references public.creative_projects(id,class_id) on delete restrict,
  constraint creative_project_tasks_stage_fk foreign key(stage_id,project_id,class_id) references public.creative_project_stages(id,project_id,class_id) on delete restrict,
  constraint creative_project_task_title check (char_length(trim(title)) between 2 and 160),
  constraint creative_project_task_dates check (due_at>=starts_at),
  constraint creative_project_task_status check (status in ('todo','doing','done','blocked')),
  constraint creative_project_task_notes check (char_length(notes)<=2000)
);

create table if not exists public.creative_project_assessments (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null,
  class_id uuid not null,
  scope text not null,
  student_id uuid references public.profiles(id) on delete restrict,
  rubric_scores jsonb not null,
  score numeric(5,2) not null,
  feedback text not null,
  reviewer_id uuid not null references public.profiles(id) on delete restrict,
  reviewed_at timestamptz not null default now(),
  constraint creative_project_assessments_project_class_fk foreign key(project_id,class_id) references public.creative_projects(id,class_id) on delete restrict,
  constraint creative_project_assessment_scope check ((scope='individual' and student_id is not null) or (scope='team' and student_id is null)),
  constraint creative_project_assessment_score check (score between 0 and 100),
  constraint creative_project_assessment_rubric check (jsonb_typeof(rubric_scores)='object' and jsonb_object_length(rubric_scores) between 1 and 20),
  constraint creative_project_assessment_feedback check (char_length(trim(feedback)) between 3 and 3000)
);

create table if not exists public.creative_project_reflections (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null,
  class_id uuid not null,
  scope text not null,
  student_id uuid references public.profiles(id) on delete restrict,
  contribution text not null,
  learning text not null,
  next_step text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint creative_project_reflections_project_class_fk foreign key(project_id,class_id) references public.creative_projects(id,class_id) on delete restrict,
  constraint creative_project_reflection_scope check ((scope='individual' and student_id is not null) or (scope='team' and student_id is null)),
  constraint creative_project_reflection_fields check (char_length(trim(contribution)) between 3 and 1500 and char_length(trim(learning)) between 3 and 2000 and char_length(trim(next_step)) between 3 and 1500)
);
create unique index if not exists creative_project_reflections_individual_idx on public.creative_project_reflections(project_id,student_id) where scope='individual';
create unique index if not exists creative_project_reflections_team_idx on public.creative_project_reflections(project_id) where scope='team';

create table if not exists public.creative_project_presentations (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null,
  class_id uuid not null,
  presenter_id uuid not null references public.profiles(id) on delete restrict,
  title text not null,
  presentation_text text not null,
  status text not null default 'draft',
  scheduled_at timestamptz,
  presented_at timestamptz,
  teacher_feedback text not null default '',
  reviewed_by uuid references public.profiles(id) on delete restrict,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint creative_project_presentations_project_class_fk foreign key(project_id,class_id) references public.creative_projects(id,class_id) on delete restrict,
  constraint creative_project_presentation_title check (char_length(trim(title)) between 3 and 160),
  constraint creative_project_presentation_text check (char_length(trim(presentation_text)) between 10 and 5000),
  constraint creative_project_presentation_status check (status in ('draft','scheduled','presented')),
  constraint creative_project_presentation_feedback check (char_length(teacher_feedback)<=3000),
  unique(project_id)
);

create index if not exists creative_projects_class_owner_idx on public.creative_projects(class_id,owner_id,created_at desc);
create index if not exists creative_projects_class_status_due_idx on public.creative_projects(class_id,status,due_at);
create index if not exists creative_project_members_user_idx on public.creative_project_members(user_id,project_id);
create index if not exists creative_project_stages_project_position_idx on public.creative_project_stages(project_id,position);
create index if not exists creative_project_reviews_stage_created_idx on public.creative_project_reviews(stage_id,created_at desc);
create index if not exists creative_project_assets_project_created_idx on public.creative_project_assets(project_id,created_at desc);
create index if not exists creative_storyboard_project_position_idx on public.creative_storyboard_frames(project_id,position);
create index if not exists creative_shotlist_project_position_idx on public.creative_shot_list_items(project_id,position);
create index if not exists creative_project_tasks_project_due_idx on public.creative_production_tasks(project_id,due_at,status);
create index if not exists creative_project_assessments_project_scope_idx on public.creative_project_assessments(project_id,scope,student_id,reviewed_at desc);
create index if not exists creative_project_reflections_project_idx on public.creative_project_reflections(project_id,scope,student_id);

-- Extend the existing digital portfolio table from Phase 1 rather than creating a second publication system.
alter table public.portfolio_items
  add column if not exists project_id uuid,
  add column if not exists public_title text not null default '',
  add column if not exists public_description text not null default '',
  add column if not exists credit_line text not null default '',
  add column if not exists cover_asset_id uuid,
  add column if not exists rights_confirmed boolean not null default false,
  add column if not exists review_feedback text not null default '';

do $$ begin
  alter table public.portfolio_items add constraint portfolio_items_project_class_fk foreign key(project_id,class_id) references public.creative_projects(id,class_id) on delete restrict;
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.portfolio_items add constraint portfolio_items_cover_asset_fk foreign key(cover_asset_id,project_id) references public.creative_project_assets(id,project_id) on delete restrict;
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.portfolio_items drop constraint if exists portfolio_items_status;
  alter table public.portfolio_items add constraint portfolio_items_phase5_status check (status in ('draft','pending','approved','rejected','published','withdrawn'));
exception when duplicate_object then null; end $$;
alter table public.portfolio_items drop constraint if exists portfolio_items_review_feedback_length;
alter table public.portfolio_items add constraint portfolio_items_review_feedback_length check (char_length(review_feedback)<=3000) not valid;
alter table public.portfolio_items drop constraint if exists portfolio_items_public_fields_length;
alter table public.portfolio_items add constraint portfolio_items_public_fields_length check (char_length(public_title)<=160 and char_length(public_description)<=3000 and char_length(credit_line)<=500) not valid;
create unique index if not exists portfolio_items_one_project_idx on public.portfolio_items(project_id) where project_id is not null;
create index if not exists portfolio_items_class_status_idx on public.portfolio_items(class_id,status,created_at desc);

-- SECURITY DEFINER helpers avoid recursive RLS between projects and project_members.
create or replace function public.dkv_is_project_member(p_project_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists(
    select 1 from public.creative_project_members m
    join public.creative_projects p on p.id=m.project_id and p.class_id=m.class_id
    join public.class_memberships cm on cm.class_id=p.class_id and cm.user_id=m.user_id
    where m.project_id=p_project_id and m.user_id=auth.uid()
  )
$$;
create or replace function public.dkv_is_project_owner(p_project_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists(
    select 1 from public.creative_projects p
    join public.class_memberships cm on cm.class_id=p.class_id and cm.user_id=p.owner_id
    where p.id=p_project_id and p.owner_id=auth.uid()
  )
$$;
create or replace function public.dkv_is_project_teacher(p_project_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $$ select exists(select 1 from public.creative_projects p where p.id=p_project_id and public.dkv_is_teacher(p.class_id)) $$;
revoke all on function public.dkv_is_project_member(uuid) from public,anon;
revoke all on function public.dkv_is_project_owner(uuid) from public,anon;
revoke all on function public.dkv_is_project_teacher(uuid) from public,anon;
grant execute on function public.dkv_is_project_member(uuid),public.dkv_is_project_owner(uuid),public.dkv_is_project_teacher(uuid) to authenticated,service_role;

create or replace function public.dkv_project_roster(p_class_id uuid)
returns table(user_id uuid,full_name text,role public.dkv_role)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if auth.role()<>'authenticated' or not (public.dkv_is_teacher(p_class_id) or public.dkv_is_class_member(p_class_id)) then raise exception 'Class roster access is not permitted'; end if;
  return query
    select p.id,p.full_name,p.role
    from public.class_memberships cm join public.profiles p on p.id=cm.user_id
    where cm.class_id=p_class_id and p.role='siswa'
    order by p.full_name,p.id;
end $$;
revoke all on function public.dkv_project_roster(uuid) from public,anon;
grant execute on function public.dkv_project_roster(uuid) to authenticated;

create or replace function public.dkv_create_creative_project(
  p_class_id uuid,
  p_project_type text,
  p_title text,
  p_brief text,
  p_due_at timestamptz,
  p_crew jsonb
) returns uuid language plpgsql security definer set search_path = ''
as $$
declare
  v_template public.creative_project_templates%rowtype;
  v_project_id uuid;
  v_crew_item jsonb;
  v_member_id uuid;
  v_duration_seconds double precision;
  v_stage jsonb;
  v_position integer:=0;
  v_stage_due_at timestamptz;
  v_member_count integer;
  v_owner_count integer;
  v_seen uuid[]:=array[]::uuid[];
begin
  if auth.role()<>'authenticated' or public.dkv_current_role()<>'siswa' then raise exception 'Only an enrolled student can start a creative project'; end if;
  if not public.dkv_is_class_member(p_class_id) then raise exception 'Project class must be one of the learner memberships'; end if;
  select t.* into v_template from public.creative_project_templates t where t.project_type=p_project_type and t.active;
  if not found then raise exception 'Project template is unavailable'; end if;
  if p_title is null or char_length(trim(p_title)) not between 3 and 120 then raise exception 'Project title must be 3 to 120 characters'; end if;
  if p_brief is null or char_length(trim(p_brief)) not between 10 and 3000 then raise exception 'Project brief must be 10 to 3000 characters'; end if;
  if p_due_at is null or p_due_at<=pg_catalog.now()+interval '1 day' or p_due_at>pg_catalog.now()+interval '180 days' then raise exception 'Project deadline must be 2 to 180 days from now'; end if;
  if jsonb_typeof(p_crew) is distinct from 'array' then raise exception 'Crew must be a JSON array'; end if;
  v_member_count:=jsonb_array_length(p_crew);
  if v_template.collaboration='individual' and v_member_count<>1 then raise exception 'This template requires one individual owner'; end if;
  if v_template.collaboration='group' and v_member_count not between 2 and 8 then raise exception 'A group project requires 2 to 8 enrolled students'; end if;

  for v_crew_item in select value from jsonb_array_elements(p_crew) loop
    if jsonb_typeof(v_crew_item) is distinct from 'object' or coalesce(v_crew_item->>'user_id','') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then raise exception 'Crew member entry is invalid'; end if;
    v_member_id:=(v_crew_item->>'user_id')::uuid;
    if v_member_id=any(v_seen) then raise exception 'Crew cannot contain duplicate members'; end if;
    v_seen:=array_append(v_seen,v_member_id);
    if not exists(select 1 from public.class_memberships cm join public.profiles p on p.id=cm.user_id where cm.class_id=p_class_id and cm.user_id=v_member_id and p.role='siswa') then raise exception 'Every crew member must be an enrolled student'; end if;
    if char_length(trim(coalesce(v_crew_item->>'crew_role',''))) not between 2 and 60 or char_length(trim(coalesce(v_crew_item->>'responsibility',''))) not between 2 and 500 then raise exception 'Crew role and responsibility are required'; end if;
  end loop;
  select count(*) into v_owner_count from jsonb_array_elements(p_crew) item where (item->>'user_id')::uuid=auth.uid();
  if v_owner_count<>1 then raise exception 'The project owner must be included exactly once in the crew'; end if;

  insert into public.creative_projects(class_id,project_type,collaboration,title,brief,owner_id,status,due_at,created_by)
  values(p_class_id,v_template.project_type,v_template.collaboration,trim(p_title),trim(p_brief),auth.uid(),'in_progress',p_due_at,auth.uid()) returning id into v_project_id;
  for v_crew_item in select value from jsonb_array_elements(p_crew) loop
    insert into public.creative_project_members(project_id,class_id,user_id,crew_role,responsibility,is_owner,public_consent,consent_at)
    values(v_project_id,p_class_id,(v_crew_item->>'user_id')::uuid,trim(v_crew_item->>'crew_role'),trim(v_crew_item->>'responsibility'),(v_crew_item->>'user_id')::uuid=auth.uid(),false,null);
  end loop;
  v_duration_seconds:=extract(epoch from (p_due_at-pg_catalog.now()));
  for v_stage in select value from jsonb_array_elements(v_template.stage_blueprint) order by (value->>'due_ratio')::numeric loop
    v_position:=v_position+1;
    if coalesce(v_stage->>'code','') !~ '^[a-z0-9-]{2,40}$' or char_length(trim(coalesce(v_stage->>'title',''))) not between 2 and 160
      or char_length(trim(coalesce(v_stage->>'instructions',''))) not between 10 and 3000
      or coalesce((v_stage->>'due_ratio')::numeric,-1) not between 0.05 and 1 then raise exception 'Project stage template is invalid'; end if;
    v_stage_due_at:=pg_catalog.now()+pg_catalog.make_interval(secs=>(v_duration_seconds*(v_stage->>'due_ratio')::double precision));
    insert into public.creative_project_stages(project_id,class_id,code,title,instructions,position,due_at,status)
    values(v_project_id,p_class_id,v_stage->>'code',trim(v_stage->>'title'),trim(v_stage->>'instructions'),v_position,v_stage_due_at,case when v_position=1 then 'in_progress' else 'not_started' end);
  end loop;
  return v_project_id;
end $$;
revoke all on function public.dkv_create_creative_project(uuid,text,text,text,timestamptz,jsonb) from public,anon;
grant execute on function public.dkv_create_creative_project(uuid,text,text,text,timestamptz,jsonb) to authenticated;

create or replace function public.dkv_project_add_member(p_project_id uuid,p_user_id uuid,p_crew_role text,p_responsibility text)
returns boolean language plpgsql security definer set search_path = ''
as $$
declare v_project public.creative_projects%rowtype; v_count integer;
begin
  if auth.role()<>'authenticated' or not public.dkv_is_project_owner(p_project_id) then raise exception 'Only the project owner can manage the crew'; end if;
  select p.* into v_project from public.creative_projects p where p.id=p_project_id for update;
  if not found or v_project.collaboration<>'group' or v_project.status not in ('in_progress','needs_revision') then raise exception 'This project is not accepting crew changes'; end if;
  if char_length(trim(coalesce(p_crew_role,''))) not between 2 and 60 or char_length(trim(coalesce(p_responsibility,''))) not between 2 and 500 then raise exception 'Crew role and responsibility are required'; end if;
  if not exists(select 1 from public.class_memberships cm join public.profiles p on p.id=cm.user_id where cm.class_id=v_project.class_id and cm.user_id=p_user_id and p.role='siswa') then raise exception 'Crew member must be an enrolled student in this class'; end if;
  select count(*) into v_count from public.creative_project_members m where m.project_id=p_project_id;
  if v_count>=8 then raise exception 'A project crew is limited to eight students'; end if;
  insert into public.creative_project_members(project_id,class_id,user_id,crew_role,responsibility,is_owner)
  values(p_project_id,v_project.class_id,p_user_id,trim(p_crew_role),trim(p_responsibility),false);
  return true;
end $$;
revoke all on function public.dkv_project_add_member(uuid,uuid,text,text) from public,anon;
grant execute on function public.dkv_project_add_member(uuid,uuid,text,text) to authenticated;

create or replace function public.dkv_project_update_member(p_project_id uuid,p_user_id uuid,p_crew_role text,p_responsibility text)
returns boolean language plpgsql security definer set search_path = ''
as $$
declare v_status text;
begin
  if auth.role()<>'authenticated' or not public.dkv_is_project_owner(p_project_id) then raise exception 'Only the project owner can update crew roles'; end if;
  select p.status into v_status from public.creative_projects p where p.id=p_project_id for update;
  if v_status not in ('in_progress','needs_revision') then raise exception 'Crew responsibilities are locked after final review'; end if;
  if char_length(trim(coalesce(p_crew_role,''))) not between 2 and 60 or char_length(trim(coalesce(p_responsibility,''))) not between 2 and 500 then raise exception 'Crew role and responsibility are required'; end if;
  update public.creative_project_members m set crew_role=trim(p_crew_role),responsibility=trim(p_responsibility),updated_at=pg_catalog.now()
  where m.project_id=p_project_id and m.user_id=p_user_id;
  if not found then raise exception 'Crew member does not belong to this project'; end if;
  return true;
end $$;
revoke all on function public.dkv_project_update_member(uuid,uuid,text,text) from public,anon;
grant execute on function public.dkv_project_update_member(uuid,uuid,text,text) to authenticated;

create or replace function public.dkv_is_project_object_name(object_name text)
returns boolean language sql immutable set search_path = ''
as $$
  select pg_catalog.array_length(pg_catalog.string_to_array(object_name,'/'),1)=5
    and pg_catalog.split_part(object_name,'/',1)='projects'
    and pg_catalog.split_part(object_name,'/',2) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    and pg_catalog.split_part(object_name,'/',3) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    and pg_catalog.split_part(object_name,'/',4) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    and pg_catalog.split_part(object_name,'/',5)<>'' and pg_catalog.split_part(object_name,'/',5) not like '%..%' and object_name !~ '//';
$$;
revoke all on function public.dkv_is_project_object_name(text) from public,anon;
grant execute on function public.dkv_is_project_object_name(text) to authenticated,service_role;

create or replace function public.dkv_can_read_project_object(object_name text)
returns boolean language plpgsql stable security definer set search_path = ''
as $$
declare class_uuid uuid; project_uuid uuid;
begin
  if not public.dkv_is_project_object_name(object_name) then return false; end if;
  class_uuid:=pg_catalog.split_part(object_name,'/',2)::uuid; project_uuid:=pg_catalog.split_part(object_name,'/',3)::uuid;
  return exists(select 1 from public.creative_project_assets a where a.storage_path=object_name and a.class_id=class_uuid and a.project_id=project_uuid
    and (public.dkv_is_project_teacher(project_uuid) or public.dkv_is_project_member(project_uuid)));
end $$;
create or replace function public.dkv_can_upload_project_object(object_name text)
returns boolean language plpgsql stable security definer set search_path = ''
as $$
declare class_uuid uuid; project_uuid uuid; uploader_uuid uuid;
begin
  if not public.dkv_is_project_object_name(object_name) then return false; end if;
  class_uuid:=pg_catalog.split_part(object_name,'/',2)::uuid; project_uuid:=pg_catalog.split_part(object_name,'/',3)::uuid; uploader_uuid:=pg_catalog.split_part(object_name,'/',4)::uuid;
  return uploader_uuid=auth.uid() and exists(select 1 from public.creative_projects p where p.id=project_uuid and p.class_id=class_uuid)
    and (public.dkv_is_project_teacher(project_uuid) or public.dkv_is_project_member(project_uuid));
end $$;
create or replace function public.dkv_can_delete_unlinked_project_object(object_name text)
returns boolean language plpgsql stable security definer set search_path = ''
as $$
declare project_uuid uuid;
begin
  if auth.role()<>'authenticated' or not public.dkv_is_project_object_name(object_name) or pg_catalog.split_part(object_name,'/',4)<>auth.uid()::text then return false; end if;
  project_uuid:=pg_catalog.split_part(object_name,'/',3)::uuid;
  return (public.dkv_is_project_teacher(project_uuid) or public.dkv_is_project_member(project_uuid))
    and not exists(select 1 from public.creative_project_assets a where a.storage_path=object_name);
end $$;
revoke all on function public.dkv_can_read_project_object(text),public.dkv_can_upload_project_object(text),public.dkv_can_delete_unlinked_project_object(text) from public,anon;
grant execute on function public.dkv_can_read_project_object(text),public.dkv_can_upload_project_object(text),public.dkv_can_delete_unlinked_project_object(text) to authenticated,service_role;

create or replace function public.dkv_guard_creative_project_asset()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare expected_prefix text; v_project_id uuid;
begin
  if auth.role()='authenticated' then
    if tg_op<>'INSERT' then raise exception 'Project evidence is append-only; upload a revision instead of replacing it'; end if;
    if new.uploaded_by is distinct from auth.uid() then raise exception 'Evidence must be attributed to the authenticated uploader'; end if;
    if not (public.dkv_is_project_member(new.project_id) or public.dkv_is_project_teacher(new.project_id)) then raise exception 'Only a project member or assigned teacher may attach evidence'; end if;
    expected_prefix:='projects/'||new.class_id::text||'/'||new.project_id::text||'/'||new.uploaded_by::text||'/';
    if left(new.storage_path,char_length(expected_prefix))<>expected_prefix or new.storage_path like '%..%' or not public.dkv_is_project_object_name(new.storage_path) then raise exception 'Project file path is invalid'; end if;
    if not exists(select 1 from storage.objects o where o.bucket_id='dkv-projects' and o.name=new.storage_path) then raise exception 'Upload the private evidence file before attaching its record'; end if;
    if new.revision_of is not null then
      select a.project_id into v_project_id from public.creative_project_assets a where a.id=new.revision_of;
      if v_project_id is distinct from new.project_id then raise exception 'A revision must belong to the same project'; end if;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists creative_project_assets_guard on public.creative_project_assets;
create trigger creative_project_assets_guard before insert or update or delete on public.creative_project_assets for each row execute function public.dkv_guard_creative_project_asset();

create or replace function public.dkv_submit_creative_project_stage(p_stage_id uuid,p_submission_note text)
returns boolean language plpgsql security definer set search_path = ''
as $$
declare v_stage public.creative_project_stages%rowtype; v_project_status text; v_has_evidence boolean;
begin
  if auth.role()<>'authenticated' or public.dkv_current_role()<>'siswa' then raise exception 'Only a project student may submit a stage'; end if;
  select s.* into v_stage from public.creative_project_stages s where s.id=p_stage_id for update;
  if not found or not public.dkv_is_project_member(v_stage.project_id) then raise exception 'Project stage was not found or access is denied'; end if;
  select p.status into v_project_status from public.creative_projects p where p.id=v_stage.project_id for update;
  if v_project_status not in ('in_progress','needs_revision') then raise exception 'Project is not accepting a stage submission'; end if;
  if v_stage.status not in ('in_progress','changes_requested') then raise exception 'Only the active or revision-requested stage can be submitted'; end if;
  if exists(select 1 from public.creative_project_stages earlier where earlier.project_id=v_stage.project_id and earlier.position<v_stage.position and earlier.status<>'approved') then raise exception 'Complete and receive approval for earlier stages first'; end if;
  if char_length(trim(coalesce(p_submission_note,''))) not between 5 and 3000 then raise exception 'Describe the evidence and completed work in 5 to 3000 characters'; end if;
  select exists(select 1 from public.creative_project_assets a where a.project_id=v_stage.project_id and a.stage_id=v_stage.id) into v_has_evidence;
  if not v_has_evidence then raise exception 'Upload at least one private process-evidence file for this stage before submission'; end if;
  update public.creative_project_stages set status='submitted',submission_note=trim(p_submission_note),submitted_at=pg_catalog.now(),updated_at=pg_catalog.now() where id=v_stage.id;
  update public.creative_projects set status='in_review',updated_at=pg_catalog.now() where id=v_stage.project_id;
  return true;
end $$;
revoke all on function public.dkv_submit_creative_project_stage(uuid,text) from public,anon;
grant execute on function public.dkv_submit_creative_project_stage(uuid,text) to authenticated;

create or replace function public.dkv_review_creative_project_stage(p_stage_id uuid,p_decision text,p_feedback text)
returns boolean language plpgsql security definer set search_path = ''
as $$
declare v_stage public.creative_project_stages%rowtype; v_all_approved boolean;
begin
  if auth.role()<>'authenticated' or p_decision not in ('approved','changes_requested') then raise exception 'A teacher decision is required'; end if;
  select s.* into v_stage from public.creative_project_stages s where s.id=p_stage_id for update;
  if not found or not public.dkv_is_project_teacher(v_stage.project_id) then raise exception 'Project stage was not found or the reviewer is not assigned to the class'; end if;
  if v_stage.status<>'submitted' then raise exception 'Only a submitted project stage can be reviewed'; end if;
  if char_length(trim(coalesce(p_feedback,''))) not between 3 and 3000 then raise exception 'Teacher feedback must be 3 to 3000 characters'; end if;
  insert into public.creative_project_reviews(project_id,class_id,stage_id,reviewer_id,decision,feedback)
  values(v_stage.project_id,v_stage.class_id,v_stage.id,auth.uid(),p_decision,trim(p_feedback));
  update public.creative_project_stages set status=p_decision,updated_at=pg_catalog.now() where id=v_stage.id;
  if p_decision='changes_requested' then
    update public.creative_projects set status='needs_revision',updated_at=pg_catalog.now() where id=v_stage.project_id;
  else
    select not exists(select 1 from public.creative_project_stages s where s.project_id=v_stage.project_id and s.status<>'approved') into v_all_approved;
    if v_all_approved then
      update public.creative_projects set status='completed',updated_at=pg_catalog.now() where id=v_stage.project_id;
    else
      update public.creative_project_stages set status='in_progress',updated_at=pg_catalog.now()
      where id=(select s.id from public.creative_project_stages s where s.project_id=v_stage.project_id and s.status='not_started' order by s.position limit 1);
      update public.creative_projects set status='in_progress',updated_at=pg_catalog.now() where id=v_stage.project_id;
    end if;
  end if;
  return true;
end $$;
revoke all on function public.dkv_review_creative_project_stage(uuid,text,text) from public,anon;
grant execute on function public.dkv_review_creative_project_stage(uuid,text,text) to authenticated;

create or replace function public.dkv_save_creative_project_assessment(
  p_project_id uuid,p_scope text,p_student_id uuid,p_rubric_scores jsonb,p_score numeric,p_feedback text
) returns uuid language plpgsql security definer set search_path = ''
as $$
declare v_project public.creative_projects%rowtype; v_id uuid;
begin
  if auth.role()<>'authenticated' or not public.dkv_is_project_teacher(p_project_id) then raise exception 'Only the assigned teacher or Super Admin may assess this project'; end if;
  select p.* into v_project from public.creative_projects p where p.id=p_project_id;
  if not found or v_project.status<>'completed' then raise exception 'All project stages must be approved before final assessment'; end if;
  if p_scope not in ('individual','team') or (p_scope='individual' and (p_student_id is null or not exists(select 1 from public.creative_project_members m where m.project_id=p_project_id and m.user_id=p_student_id))) or (p_scope='team' and p_student_id is not null) then raise exception 'Assessment target is invalid'; end if;
  if p_score is null or p_score not between 0 and 100 or jsonb_typeof(p_rubric_scores) is distinct from 'object' or jsonb_object_length(p_rubric_scores) not between 1 and 20 or char_length(trim(coalesce(p_feedback,''))) not between 3 and 3000 then raise exception 'Score, rubric, or feedback is invalid'; end if;
  insert into public.creative_project_assessments(project_id,class_id,scope,student_id,rubric_scores,score,feedback,reviewer_id)
  values(p_project_id,v_project.class_id,p_scope,p_student_id,p_rubric_scores,p_score,trim(p_feedback),auth.uid()) returning id into v_id;
  return v_id;
end $$;
revoke all on function public.dkv_save_creative_project_assessment(uuid,text,uuid,jsonb,numeric,text) from public,anon;
grant execute on function public.dkv_save_creative_project_assessment(uuid,text,uuid,jsonb,numeric,text) to authenticated;

create or replace function public.dkv_set_project_public_consent(p_project_id uuid,p_consented boolean)
returns boolean language plpgsql security definer set search_path = ''
as $$
begin
  if auth.role()<>'authenticated' or public.dkv_current_role()<>'siswa' or p_consented is null or not public.dkv_is_project_member(p_project_id) then raise exception 'Only an active project student may change their own showcase consent'; end if;
  update public.creative_project_members set public_consent=p_consented,consent_at=case when p_consented then pg_catalog.now() else null end,updated_at=pg_catalog.now()
  where project_id=p_project_id and user_id=auth.uid();
  if not found then raise exception 'Project membership not found'; end if;
  return p_consented;
end $$;
revoke all on function public.dkv_set_project_public_consent(uuid,boolean) from public,anon;
grant execute on function public.dkv_set_project_public_consent(uuid,boolean) to authenticated;

create or replace function public.dkv_guard_project_consent_revocation()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if old.public_consent=true and new.public_consent=false then
    update public.portfolio_items p set status='withdrawn',review_feedback='Publikasi ditarik karena salah satu anggota proyek mencabut persetujuan publikasi.'
    where p.project_id=new.project_id and p.status='published';
  end if;
  return new;
end $$;
drop trigger if exists creative_project_consent_revoked on public.creative_project_members;
create trigger creative_project_consent_revoked after update of public_consent on public.creative_project_members for each row execute function public.dkv_guard_project_consent_revocation();

-- If a student is unenrolled, revoke their public opt-in and withdraw any live project entry.
create or replace function public.dkv_revoke_project_consent_on_class_departure()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  update public.creative_project_members m
  set public_consent=false,consent_at=null,updated_at=pg_catalog.now()
  where m.class_id=old.class_id and m.user_id=old.user_id and m.public_consent=true;
  return old;
end $$;
drop trigger if exists creative_project_class_departure_consent on public.class_memberships;
create trigger creative_project_class_departure_consent after delete on public.class_memberships
for each row execute function public.dkv_revoke_project_consent_on_class_departure();
revoke all on function public.dkv_revoke_project_consent_on_class_departure() from public,anon;

create or replace function public.dkv_project_portfolio_ready(p_project_id uuid,p_cover_asset_id uuid,p_rights_confirmed boolean)
returns boolean language plpgsql stable security definer set search_path = ''
as $$
declare v_members integer; v_consenting integer;
begin
  if coalesce(auth.role(),'') not in ('authenticated','service_role') then return false; end if;
  if auth.role()='authenticated' and not (public.dkv_is_project_member(p_project_id) or public.dkv_is_project_teacher(p_project_id)) then return false; end if;
  if p_rights_confirmed is distinct from true then return false; end if;
  if not exists(select 1 from public.creative_projects p where p.id=p_project_id and p.status='completed') then return false; end if;
  if exists(select 1 from public.creative_project_stages s where s.project_id=p_project_id and s.status<>'approved') then return false; end if;
  if not exists(select 1 from public.creative_project_assets a where a.id=p_cover_asset_id and a.project_id=p_project_id and a.mime_type in ('image/jpeg','image/png','image/webp')) then return false; end if;
  select count(*),count(*) filter(where m.public_consent and m.consent_at is not null) into v_members,v_consenting from public.creative_project_members m where m.project_id=p_project_id;
  if v_members<1 or v_members<>v_consenting then return false; end if;
  if not exists(select 1 from public.creative_project_assessments a where a.project_id=p_project_id and a.scope='team' and a.student_id is null)
    or exists(select 1 from public.creative_project_members m where m.project_id=p_project_id and not exists(select 1 from public.creative_project_assessments a where a.project_id=p_project_id and a.scope='individual' and a.student_id=m.user_id)) then return false; end if;
  if not exists(select 1 from public.creative_project_reflections r where r.project_id=p_project_id and r.scope='team' and r.student_id is null)
    or exists(select 1 from public.creative_project_members m where m.project_id=p_project_id and not exists(select 1 from public.creative_project_reflections r where r.project_id=p_project_id and r.scope='individual' and r.student_id=m.user_id)) then return false; end if;
  if not exists(select 1 from public.creative_project_presentations p where p.project_id=p_project_id and p.status='presented' and p.presented_at is not null) then return false; end if;
  return true;
end $$;
revoke all on function public.dkv_project_portfolio_ready(uuid,uuid,boolean) from public,anon;
grant execute on function public.dkv_project_portfolio_ready(uuid,uuid,boolean) to authenticated,service_role;

create or replace function public.dkv_guard_portfolio_item()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare actor_role public.dkv_role;
begin
  if auth.role()<>'authenticated' then return new; end if;
  actor_role:=public.dkv_current_role();
  if tg_op='INSERT' then
    if actor_role<>'siswa' or new.student_id<>auth.uid() or new.reviewed_by is not null or new.reviewed_at is not null or new.published_at is not null then raise exception 'Students may create only their own unpublished portfolio entry'; end if;
    if new.class_id is not null and not public.dkv_is_class_member(new.class_id) then raise exception 'Portfolio class must be one of the student memberships'; end if;
    if new.project_id is not null then
      if not exists(select 1 from public.creative_projects p where p.id=new.project_id and p.class_id=new.class_id and p.owner_id=auth.uid()) then raise exception 'Portfolio entry must link to the student owner project in the same class'; end if;
      if new.storage_path is not null then raise exception 'Use the selected private project cover asset instead of copying a storage path'; end if;
      if new.status='pending' and not public.dkv_project_portfolio_ready(new.project_id,new.cover_asset_id,new.rights_confirmed) then raise exception 'Complete all reviews, assessments, reflections, presentation, consent, and rights checks before requesting publication'; end if;
    end if;
    if new.status not in ('draft','pending') then raise exception 'A new portfolio entry must be a draft or review request'; end if;
    return new;
  end if;
  if new.id is distinct from old.id or new.student_id is distinct from old.student_id or new.created_at is distinct from old.created_at or new.project_id is distinct from old.project_id then raise exception 'Portfolio owner, project, and identity cannot be changed'; end if;
  if old.project_id is not null and not exists(select 1 from public.creative_projects p where p.id=old.project_id and p.class_id=new.class_id and p.owner_id=old.student_id) then raise exception 'Portfolio class must remain linked to its project class'; end if;
  if pg_catalog.pg_trigger_depth()>1 and old.project_id is not null and old.status='published' and new.status='withdrawn'
    and new.title=old.title and new.description=old.description and new.public_title=old.public_title and new.public_description=old.public_description and new.credit_line=old.credit_line
    and exists(select 1 from public.creative_project_members m where m.project_id=old.project_id and not m.public_consent) then
    new.review_feedback:='Publikasi ditarik karena salah satu anggota proyek mencabut persetujuan publikasi.';
    return new;
  end if;
  if actor_role='siswa' and old.student_id=auth.uid() then
    if old.status='published' and new.status='withdrawn' and new.title=old.title and new.description=old.description and new.public_title=old.public_title and new.public_description=old.public_description and new.credit_line=old.credit_line and exists(select 1 from public.creative_project_members m where m.project_id=old.project_id and not m.public_consent) then
      new.review_feedback:=coalesce(new.review_feedback,'Persetujuan publikasi telah dicabut.'); return new;
    end if;
    if old.status='pending' and new.status='draft' then
      if new.reviewed_by is distinct from old.reviewed_by or new.reviewed_at is distinct from old.reviewed_at or new.published_at is distinct from old.published_at then raise exception 'Student cannot modify reviewer metadata'; end if;
      return new;
    end if;
    if old.status not in ('draft','rejected','withdrawn') or new.status not in ('draft','pending') then raise exception 'Student portfolio changes must follow draft/rejected/withdrawn → pending review'; end if;
    if new.class_id is null or not public.dkv_is_class_member(new.class_id) then raise exception 'A submitted portfolio must belong to an enrolled class'; end if;
    if new.reviewed_by is distinct from old.reviewed_by or new.reviewed_at is distinct from old.reviewed_at or new.published_at is distinct from old.published_at then raise exception 'Students cannot edit review or publication metadata'; end if;
    if old.status in ('rejected','withdrawn') then new.reviewed_by:=null; new.reviewed_at:=null; new.published_at:=null; end if;
    if new.status='pending' and new.project_id is not null and not public.dkv_project_portfolio_ready(new.project_id,new.cover_asset_id,new.rights_confirmed) then raise exception 'Portfolio request is missing completed work, team consent, review, presentation, or rights confirmation'; end if;
    return new;
  end if;
  if actor_role in ('admin','guru') and old.class_id is not null and public.dkv_is_teacher(old.class_id) then
    if old.status='pending' and new.status in ('approved','rejected') then
      new.reviewed_by:=auth.uid(); new.reviewed_at:=pg_catalog.now(); new.published_at:=null; return new;
    end if;
    if old.status='approved' and new.status='published' then
      if old.project_id is not null and not public.dkv_project_portfolio_ready(old.project_id,old.cover_asset_id,old.rights_confirmed) then raise exception 'Project consent or completion requirements are no longer satisfied'; end if;
      if old.reviewed_by is null then raise exception 'Teacher approval is required before publication'; end if;
      new.reviewed_by:=old.reviewed_by; new.reviewed_at:=old.reviewed_at; new.published_at:=pg_catalog.now(); return new;
    end if;
    if old.status='published' and new.status='withdrawn' then
      new.reviewed_by:=old.reviewed_by; new.reviewed_at:=old.reviewed_at; new.published_at:=old.published_at; return new;
    end if;
  end if;
  raise exception 'Portfolio update is not permitted';
end $$;
drop trigger if exists portfolio_items_guard on public.portfolio_items;
create trigger portfolio_items_guard before insert or update on public.portfolio_items for each row execute function public.dkv_guard_portfolio_item();

create or replace function public.dkv_guard_project_plan_write()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare v_project_id uuid; v_created_by uuid; v_new jsonb;
begin
  if auth.role()<>'authenticated' then return new; end if;
  v_new:=pg_catalog.to_jsonb(new);
  if tg_op='INSERT' then v_project_id:=new.project_id; v_created_by:=new.created_by;
  else
    v_project_id:=old.project_id; v_created_by:=old.created_by;
    if new.id is distinct from old.id or new.project_id is distinct from old.project_id or new.class_id is distinct from old.class_id or new.created_by is distinct from old.created_by or new.created_at is distinct from old.created_at then raise exception 'Project planning row identity cannot be reassigned'; end if;
  end if;
  if not (public.dkv_is_project_member(v_project_id) or public.dkv_is_project_teacher(v_project_id)) then raise exception 'Only project members or the assigned teacher may manage planning'; end if;
  if not exists(select 1 from public.creative_projects p where p.id=v_project_id and p.status in ('in_progress','needs_revision')) then raise exception 'Project planning is locked after final review'; end if;
  if tg_op='INSERT' and v_created_by is distinct from auth.uid() then raise exception 'Planning rows must be attributed to the authenticated creator'; end if;
  if tg_table_name='creative_shot_list_items' and v_new->>'assigned_to' is not null and not exists(
    select 1 from public.creative_project_members m join public.class_memberships cm on cm.class_id=m.class_id and cm.user_id=m.user_id
    where m.project_id=new.project_id and m.user_id=(v_new->>'assigned_to')::uuid
  ) then raise exception 'Shot assignment must be assigned to an actively enrolled project crew member'; end if;
  if tg_table_name='creative_production_tasks' then
    if not exists(
      select 1 from public.creative_project_members m join public.class_memberships cm on cm.class_id=m.class_id and cm.user_id=m.user_id
      where m.project_id=new.project_id and m.user_id=(v_new->>'responsible_user_id')::uuid
    ) then raise exception 'Schedule task must have an actively enrolled project crew owner'; end if;
    if not exists(select 1 from public.creative_projects p where p.id=new.project_id and (v_new->>'due_at')::timestamptz<=p.due_at) then raise exception 'Schedule task cannot extend past the project deadline'; end if;
  end if;
  return new;
end $$;
drop trigger if exists creative_storyboard_write_guard on public.creative_storyboard_frames;
create trigger creative_storyboard_write_guard before insert or update on public.creative_storyboard_frames for each row execute function public.dkv_guard_project_plan_write();
drop trigger if exists creative_shotlist_write_guard on public.creative_shot_list_items;
create trigger creative_shotlist_write_guard before insert or update on public.creative_shot_list_items for each row execute function public.dkv_guard_project_plan_write();
drop trigger if exists creative_project_tasks_write_guard on public.creative_production_tasks;
create trigger creative_project_tasks_write_guard before insert or update on public.creative_production_tasks for each row execute function public.dkv_guard_project_plan_write();

create or replace function public.dkv_guard_project_reflection()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare actor_id uuid;
begin
  if auth.role()<>'authenticated' then return new; end if;
  actor_id:=auth.uid();
  if tg_op='UPDATE' and (new.id is distinct from old.id or new.project_id is distinct from old.project_id or new.class_id is distinct from old.class_id or new.scope is distinct from old.scope or new.student_id is distinct from old.student_id or new.created_at is distinct from old.created_at) then raise exception 'Reflection identity cannot be reassigned'; end if;
  if new.scope='individual' then
    if new.student_id is distinct from actor_id or not public.dkv_is_project_member(new.project_id) then raise exception 'Individual reflection belongs only to its project member'; end if;
  elsif new.scope='team' then
    if new.student_id is not null or not public.dkv_is_project_owner(new.project_id) then raise exception 'Only the project owner may write the team reflection'; end if;
  else raise exception 'Reflection scope is invalid'; end if;
  return new;
end $$;
drop trigger if exists creative_project_reflections_guard on public.creative_project_reflections;
create trigger creative_project_reflections_guard before insert or update on public.creative_project_reflections for each row execute function public.dkv_guard_project_reflection();

create or replace function public.dkv_guard_project_presentation()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if auth.role()<>'authenticated' then return new; end if;
  if tg_op='INSERT' then
    if new.presenter_id is distinct from auth.uid() or not public.dkv_is_project_member(new.project_id) or new.reviewed_by is not null or new.reviewed_at is not null or new.teacher_feedback<>'' then raise exception 'Presentation must be created by a project member without teacher-review fields'; end if;
    return new;
  end if;
  if new.id is distinct from old.id or new.project_id is distinct from old.project_id or new.class_id is distinct from old.class_id or new.presenter_id is distinct from old.presenter_id or new.created_at is distinct from old.created_at then raise exception 'Presentation identity cannot be reassigned'; end if;
  if public.dkv_is_project_teacher(old.project_id) then
    if new.title is distinct from old.title or new.presentation_text is distinct from old.presentation_text or new.status is distinct from old.status or new.scheduled_at is distinct from old.scheduled_at or new.presented_at is distinct from old.presented_at then raise exception 'Teacher review cannot change student presentation content'; end if;
    if new.teacher_feedback is distinct from old.teacher_feedback or new.reviewed_by is distinct from old.reviewed_by or new.reviewed_at is distinct from old.reviewed_at then new.reviewed_by:=auth.uid(); new.reviewed_at:=pg_catalog.now(); end if;
    return new;
  end if;
  if public.dkv_is_project_member(old.project_id) then
    if new.teacher_feedback is distinct from old.teacher_feedback or new.reviewed_by is distinct from old.reviewed_by or new.reviewed_at is distinct from old.reviewed_at then raise exception 'Students cannot change teacher presentation feedback'; end if;
    return new;
  end if;
  raise exception 'Presentation update is not permitted';
end $$;
drop trigger if exists creative_project_presentations_guard on public.creative_project_presentations;
create trigger creative_project_presentations_guard before insert or update on public.creative_project_presentations for each row execute function public.dkv_guard_project_presentation();

-- RLS: private project data is visible only to enrolled project members and the class teacher.
alter table public.creative_project_templates enable row level security;
alter table public.creative_projects enable row level security;
alter table public.creative_project_members enable row level security;
alter table public.creative_project_stages enable row level security;
alter table public.creative_project_reviews enable row level security;
alter table public.creative_project_assets enable row level security;
alter table public.creative_storyboard_frames enable row level security;
alter table public.creative_shot_list_items enable row level security;
alter table public.creative_production_tasks enable row level security;
alter table public.creative_project_assessments enable row level security;
alter table public.creative_project_reflections enable row level security;
alter table public.creative_project_presentations enable row level security;

create policy creative_project_templates_authenticated_read on public.creative_project_templates for select to authenticated using (active);
create policy creative_projects_member_teacher_read on public.creative_projects for select to authenticated using (public.dkv_is_project_member(id) or public.dkv_is_project_teacher(id));
create policy creative_project_members_team_read on public.creative_project_members for select to authenticated using ((user_id=auth.uid() and public.dkv_is_class_member(class_id)) or public.dkv_is_project_member(project_id) or public.dkv_is_project_teacher(project_id));
create policy creative_project_stages_member_teacher_read on public.creative_project_stages for select to authenticated using (public.dkv_is_project_member(project_id) or public.dkv_is_project_teacher(project_id));
create policy creative_project_reviews_member_teacher_read on public.creative_project_reviews for select to authenticated using (public.dkv_is_project_member(project_id) or public.dkv_is_project_teacher(project_id));
create policy creative_project_assets_member_teacher_read on public.creative_project_assets for select to authenticated using (public.dkv_is_project_member(project_id) or public.dkv_is_project_teacher(project_id));
create policy creative_project_assets_member_teacher_insert on public.creative_project_assets for insert to authenticated with check (uploaded_by=auth.uid() and (public.dkv_is_project_member(project_id) or public.dkv_is_project_teacher(project_id)));
create policy creative_storyboard_member_teacher_read on public.creative_storyboard_frames for select to authenticated using (public.dkv_is_project_member(project_id) or public.dkv_is_project_teacher(project_id));
create policy creative_storyboard_member_insert on public.creative_storyboard_frames for insert to authenticated with check (created_by=auth.uid() and public.dkv_is_project_member(project_id));
create policy creative_storyboard_member_update on public.creative_storyboard_frames for update to authenticated using (public.dkv_is_project_member(project_id) or public.dkv_is_project_teacher(project_id)) with check (public.dkv_is_project_member(project_id) or public.dkv_is_project_teacher(project_id));
create policy creative_shotlist_member_teacher_read on public.creative_shot_list_items for select to authenticated using (public.dkv_is_project_member(project_id) or public.dkv_is_project_teacher(project_id));
create policy creative_shotlist_member_insert on public.creative_shot_list_items for insert to authenticated with check (created_by=auth.uid() and public.dkv_is_project_member(project_id));
create policy creative_shotlist_member_update on public.creative_shot_list_items for update to authenticated using (public.dkv_is_project_member(project_id) or public.dkv_is_project_teacher(project_id)) with check (public.dkv_is_project_member(project_id) or public.dkv_is_project_teacher(project_id));
create policy creative_project_tasks_member_teacher_read on public.creative_production_tasks for select to authenticated using (public.dkv_is_project_member(project_id) or public.dkv_is_project_teacher(project_id));
create policy creative_project_tasks_member_insert on public.creative_production_tasks for insert to authenticated with check (created_by=auth.uid() and public.dkv_is_project_member(project_id));
create policy creative_project_tasks_member_update on public.creative_production_tasks for update to authenticated using (public.dkv_is_project_member(project_id) or public.dkv_is_project_teacher(project_id)) with check (public.dkv_is_project_member(project_id) or public.dkv_is_project_teacher(project_id));
create policy creative_project_assessments_teacher_write_read_team on public.creative_project_assessments for select to authenticated using (public.dkv_is_project_teacher(project_id) or (scope='team' and public.dkv_is_project_member(project_id)) or (student_id=auth.uid() and public.dkv_is_project_member(project_id)));
create policy creative_project_reflections_scoped_read on public.creative_project_reflections for select to authenticated using (
  public.dkv_is_project_teacher(project_id) or (scope='team' and public.dkv_is_project_member(project_id)) or (scope='individual' and student_id=auth.uid() and public.dkv_is_project_member(project_id))
);
create policy creative_project_reflections_owner_insert on public.creative_project_reflections for insert to authenticated with check (
  (scope='individual' and student_id=auth.uid() and public.dkv_is_project_member(project_id)) or (scope='team' and student_id is null and public.dkv_is_project_owner(project_id))
);
create policy creative_project_reflections_owner_update on public.creative_project_reflections for update to authenticated
using ((scope='individual' and student_id=auth.uid() and public.dkv_is_project_member(project_id)) or (scope='team' and student_id is null and public.dkv_is_project_owner(project_id)))
with check ((scope='individual' and student_id=auth.uid() and public.dkv_is_project_member(project_id)) or (scope='team' and student_id is null and public.dkv_is_project_owner(project_id)));
create policy creative_project_presentations_member_teacher_read on public.creative_project_presentations for select to authenticated using (public.dkv_is_project_member(project_id) or public.dkv_is_project_teacher(project_id));
create policy creative_project_presentations_member_insert on public.creative_project_presentations for insert to authenticated with check (presenter_id=auth.uid() and public.dkv_is_project_member(project_id));
create policy creative_project_presentations_member_teacher_update on public.creative_project_presentations for update to authenticated using (public.dkv_is_project_member(project_id) or public.dkv_is_project_teacher(project_id)) with check (public.dkv_is_project_member(project_id) or public.dkv_is_project_teacher(project_id));

-- Existing Phase 1 portfolio records remain private. Team members may see only portfolios attached to their project.
drop policy if exists portfolio_items_access on public.portfolio_items;
drop policy if exists portfolio_items_select_owner_or_teacher on public.portfolio_items;
create policy portfolio_items_select_owner_or_teacher on public.portfolio_items for select to authenticated using (
  (student_id=auth.uid() and (project_id is null or public.dkv_is_project_member(project_id)))
  or (class_id is not null and public.dkv_is_teacher(class_id))
  or (project_id is not null and public.dkv_is_project_member(project_id))
);
drop policy if exists portfolio_items_insert_student on public.portfolio_items;
create policy portfolio_items_insert_student on public.portfolio_items for insert to authenticated with check (
  student_id=auth.uid() and status='draft' and class_id is not null and public.dkv_is_class_member(class_id)
  and (portfolio_items.project_id is null or exists(select 1 from public.creative_projects p where p.id=portfolio_items.project_id and p.class_id=portfolio_items.class_id and p.owner_id=auth.uid()))
);
drop policy if exists portfolio_items_update_owner_or_teacher on public.portfolio_items;
create policy portfolio_items_update_owner_or_teacher on public.portfolio_items for update to authenticated
using ((student_id=auth.uid() and status in ('draft','rejected','withdrawn','pending')) or (class_id is not null and public.dkv_is_teacher(class_id)))
with check ((student_id=auth.uid() and status in ('draft','rejected','withdrawn','pending') and class_id is not null and public.dkv_is_class_member(class_id)) or (class_id is not null and public.dkv_is_teacher(class_id)));
drop policy if exists portfolio_items_delete_owner_or_teacher on public.portfolio_items;
create policy portfolio_items_delete_owner_or_teacher on public.portfolio_items for delete to authenticated using (
  (student_id=auth.uid() and status in ('draft','rejected','withdrawn')) or (class_id is not null and public.dkv_is_teacher(class_id) and status<>'published')
);
drop policy if exists portfolio_items_published_read on public.portfolio_items;
revoke insert,update,delete on public.portfolio_items from authenticated;
grant select on public.portfolio_items to authenticated;

-- Private project files. Public presentation uses short-lived signed cover URLs returned by an Edge Function.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('dkv-projects','dkv-projects',false,52428800,array['application/pdf','text/plain','text/markdown','image/jpeg','image/png','image/webp','video/mp4','video/webm','video/quicktime','audio/mpeg','audio/wav','audio/mp4'])
on conflict(id) do update set name=excluded.name,public=false,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
drop policy if exists dkv_project_objects_read on storage.objects;
create policy dkv_project_objects_read on storage.objects for select to authenticated using (bucket_id='dkv-projects' and public.dkv_can_read_project_object(name));
drop policy if exists dkv_project_objects_insert on storage.objects;
create policy dkv_project_objects_insert on storage.objects for insert to authenticated with check (bucket_id='dkv-projects' and public.dkv_can_upload_project_object(name));
drop policy if exists dkv_project_objects_update on storage.objects;
drop policy if exists dkv_project_objects_delete on storage.objects;
create policy dkv_project_objects_delete on storage.objects for delete to authenticated using (bucket_id='dkv-projects' and public.dkv_can_delete_unlinked_project_object(name));

-- RLS is the data boundary; public access is only through a sanitized Edge Function response.
grant usage on schema public to authenticated,service_role;
grant select on public.creative_project_templates,public.creative_projects,public.creative_project_members,public.creative_project_stages,public.creative_project_reviews,public.creative_project_assets,public.creative_storyboard_frames,public.creative_shot_list_items,public.creative_production_tasks,public.creative_project_assessments,public.creative_project_reflections,public.creative_project_presentations to authenticated;
grant insert on public.creative_project_assets to authenticated;
grant insert,update on public.creative_storyboard_frames,public.creative_shot_list_items,public.creative_production_tasks,public.creative_project_reflections,public.creative_project_presentations to authenticated;
revoke insert,update,delete on public.creative_project_templates,public.creative_projects,public.creative_project_members,public.creative_project_stages,public.creative_project_reviews,public.creative_project_assets,public.creative_project_assessments from authenticated;
revoke delete on public.creative_storyboard_frames,public.creative_shot_list_items,public.creative_production_tasks,public.creative_project_reflections,public.creative_project_presentations from authenticated;
grant all privileges on public.creative_project_templates,public.creative_projects,public.creative_project_members,public.creative_project_stages,public.creative_project_reviews,public.creative_project_assets,public.creative_storyboard_frames,public.creative_shot_list_items,public.creative_production_tasks,public.creative_project_assessments,public.creative_project_reflections,public.creative_project_presentations,public.portfolio_items to service_role;
revoke all on public.creative_project_templates,public.creative_projects,public.creative_project_members,public.creative_project_stages,public.creative_project_reviews,public.creative_project_assets,public.creative_storyboard_frames,public.creative_shot_list_items,public.creative_production_tasks,public.creative_project_assessments,public.creative_project_reflections,public.creative_project_presentations,public.portfolio_items from public,anon;

-- Updated-at triggers for editable project artifacts.
drop trigger if exists creative_project_templates_updated_at on public.creative_project_templates;
create trigger creative_project_templates_updated_at before update on public.creative_project_templates for each row execute function public.dkv_touch_updated_at();
drop trigger if exists creative_projects_updated_at on public.creative_projects;
create trigger creative_projects_updated_at before update on public.creative_projects for each row execute function public.dkv_touch_updated_at();
drop trigger if exists creative_project_members_updated_at on public.creative_project_members;
create trigger creative_project_members_updated_at before update on public.creative_project_members for each row execute function public.dkv_touch_updated_at();
drop trigger if exists creative_project_stages_updated_at on public.creative_project_stages;
create trigger creative_project_stages_updated_at before update on public.creative_project_stages for each row execute function public.dkv_touch_updated_at();
drop trigger if exists creative_storyboard_frames_updated_at on public.creative_storyboard_frames;
create trigger creative_storyboard_frames_updated_at before update on public.creative_storyboard_frames for each row execute function public.dkv_touch_updated_at();
drop trigger if exists creative_shot_list_updated_at on public.creative_shot_list_items;
create trigger creative_shot_list_updated_at before update on public.creative_shot_list_items for each row execute function public.dkv_touch_updated_at();
drop trigger if exists creative_project_tasks_updated_at on public.creative_production_tasks;
create trigger creative_project_tasks_updated_at before update on public.creative_production_tasks for each row execute function public.dkv_touch_updated_at();
drop trigger if exists creative_project_reflections_updated_at on public.creative_project_reflections;
create trigger creative_project_reflections_updated_at before update on public.creative_project_reflections for each row execute function public.dkv_touch_updated_at();
drop trigger if exists creative_project_presentations_updated_at on public.creative_project_presentations;
create trigger creative_project_presentations_updated_at before update on public.creative_project_presentations for each row execute function public.dkv_touch_updated_at();
drop trigger if exists portfolio_items_phase5_updated_at on public.portfolio_items;
create trigger portfolio_items_phase5_updated_at before update on public.portfolio_items for each row execute function public.dkv_touch_updated_at();

-- Student saves a private portfolio draft; the separate request RPC performs all release gates.
create or replace function public.dkv_save_creative_portfolio_draft(
  p_item_id uuid,p_project_id uuid,p_title text,p_description text,p_public_title text,p_public_description text,p_credit_line text,p_cover_asset_id uuid,p_rights_confirmed boolean
) returns uuid language plpgsql security definer set search_path = ''
as $$
declare v_project public.creative_projects%rowtype; v_item uuid;
begin
  if auth.role()<>'authenticated' or public.dkv_current_role()<>'siswa' then raise exception 'Only the project owner may save a portfolio draft'; end if;
  select p.* into v_project from public.creative_projects p where p.id=p_project_id and p.owner_id=auth.uid();
  if not found or not public.dkv_is_project_member(p_project_id) then raise exception 'Project not found or not owned by this student'; end if;
  if char_length(trim(coalesce(p_title,''))) not between 3 and 160 or char_length(coalesce(p_description,''))>3000
    or char_length(trim(coalesce(p_public_title,''))) not between 3 and 160 or char_length(trim(coalesce(p_public_description,''))) not between 10 and 3000
    or char_length(coalesce(p_credit_line,''))>500 then raise exception 'Portfolio title, description, or credits are invalid'; end if;
  if p_cover_asset_id is not null and not exists(select 1 from public.creative_project_assets a where a.id=p_cover_asset_id and a.project_id=p_project_id and a.mime_type in ('image/jpeg','image/png','image/webp')) then raise exception 'Cover image must be a project image asset'; end if;
  if p_item_id is null then
    insert into public.portfolio_items(student_id,class_id,title,description,storage_path,status,project_id,public_title,public_description,credit_line,cover_asset_id,rights_confirmed)
    values(auth.uid(),v_project.class_id,trim(p_title),trim(coalesce(p_description,'')),null,'draft',p_project_id,trim(p_public_title),trim(p_public_description),trim(coalesce(p_credit_line,'')),p_cover_asset_id,coalesce(p_rights_confirmed,false)) returning id into v_item;
  else
    select i.id into v_item from public.portfolio_items i where i.id=p_item_id and i.student_id=auth.uid() and i.project_id=p_project_id and i.status in ('draft','rejected','withdrawn') for update;
    if v_item is null then raise exception 'Editable portfolio draft was not found'; end if;
    update public.portfolio_items set title=trim(p_title),description=trim(coalesce(p_description,'')),public_title=trim(p_public_title),public_description=trim(p_public_description),credit_line=trim(coalesce(p_credit_line,'')),cover_asset_id=p_cover_asset_id,rights_confirmed=coalesce(p_rights_confirmed,false),status='draft'
    where id=v_item;
  end if;
  return v_item;
end $$;
revoke all on function public.dkv_save_creative_portfolio_draft(uuid,uuid,text,text,text,text,text,uuid,boolean) from public,anon;
grant execute on function public.dkv_save_creative_portfolio_draft(uuid,uuid,text,text,text,text,text,uuid,boolean) to authenticated;

create or replace function public.dkv_request_creative_portfolio_review(p_item_id uuid)
returns boolean language plpgsql security definer set search_path = ''
as $$
declare v_item public.portfolio_items%rowtype;
begin
  if auth.role()<>'authenticated' or public.dkv_current_role()<>'siswa' then raise exception 'Only a student project owner may request showcase review'; end if;
  select i.* into v_item from public.portfolio_items i where i.id=p_item_id and i.student_id=auth.uid() for update;
  if not found or v_item.project_id is null then raise exception 'Project portfolio draft was not found'; end if;
  if v_item.status not in ('draft','rejected','withdrawn') then raise exception 'Only a draft or returned portfolio can be sent for review'; end if;
  if not public.dkv_project_portfolio_ready(v_item.project_id,v_item.cover_asset_id,v_item.rights_confirmed) then raise exception 'Finish stages, process evidence, individual/team assessments, reflections, presentation, every member consent, cover, and rights check before sending'; end if;
  update public.portfolio_items set status='pending',review_feedback='' where id=v_item.id;
  return true;
end $$;
revoke all on function public.dkv_request_creative_portfolio_review(uuid) from public,anon;
grant execute on function public.dkv_request_creative_portfolio_review(uuid) to authenticated;

create or replace function public.dkv_cancel_creative_portfolio_review(p_item_id uuid)
returns boolean language plpgsql security definer set search_path = ''
as $$
declare v_item public.portfolio_items%rowtype;
begin
  if auth.role()<>'authenticated' or public.dkv_current_role()<>'siswa' then raise exception 'Only the portfolio owner may cancel a pending review'; end if;
  select i.* into v_item from public.portfolio_items i where i.id=p_item_id and i.student_id=auth.uid() for update;
  if not found or v_item.project_id is null or v_item.status<>'pending' then raise exception 'Only a pending project portfolio review can be cancelled'; end if;
  update public.portfolio_items set status='draft',review_feedback='' where id=v_item.id;
  return true;
end $$;
revoke all on function public.dkv_cancel_creative_portfolio_review(uuid) from public,anon;
grant execute on function public.dkv_cancel_creative_portfolio_review(uuid) to authenticated;

create or replace function public.dkv_review_creative_portfolio(p_item_id uuid,p_decision text,p_feedback text)
returns boolean language plpgsql security definer set search_path = ''
as $$
declare v_item public.portfolio_items%rowtype;
begin
  if auth.role()<>'authenticated' or p_decision not in ('approved','rejected') then raise exception 'A teacher approval or rejection decision is required'; end if;
  select i.* into v_item from public.portfolio_items i where i.id=p_item_id for update;
  if not found or v_item.class_id is null or not public.dkv_is_teacher(v_item.class_id) then raise exception 'Portfolio item was not found or access is denied'; end if;
  if v_item.status<>'pending' then raise exception 'Only a pending portfolio item can be reviewed'; end if;
  if char_length(trim(coalesce(p_feedback,''))) not between 3 and 3000 then raise exception 'Review feedback must be 3 to 3000 characters'; end if;
  if v_item.project_id is not null and not public.dkv_project_portfolio_ready(v_item.project_id,v_item.cover_asset_id,v_item.rights_confirmed) then raise exception 'Project requirements or member consent changed; return the entry to the student'; end if;
  update public.portfolio_items set status=p_decision,review_feedback=trim(p_feedback),reviewed_by=auth.uid(),reviewed_at=pg_catalog.now(),published_at=null where id=p_item_id;
  return p_decision='approved';
end $$;
revoke all on function public.dkv_review_creative_portfolio(uuid,text,text) from public,anon;
grant execute on function public.dkv_review_creative_portfolio(uuid,text,text) to authenticated;

create or replace function public.dkv_publish_creative_portfolio(p_item_id uuid,p_publish boolean)
returns boolean language plpgsql security definer set search_path = ''
as $$
declare v_item public.portfolio_items%rowtype;
begin
  if auth.role()<>'authenticated' or p_publish is null then raise exception 'Teacher publication action is required'; end if;
  select i.* into v_item from public.portfolio_items i where i.id=p_item_id for update;
  if not found or v_item.class_id is null or not public.dkv_is_teacher(v_item.class_id) then raise exception 'Portfolio item was not found or access is denied'; end if;
  if p_publish then
    if v_item.status<>'approved' or v_item.reviewed_by is null then raise exception 'A teacher-approved item is required before publication'; end if;
    if v_item.project_id is not null and not public.dkv_project_portfolio_ready(v_item.project_id,v_item.cover_asset_id,v_item.rights_confirmed) then raise exception 'Project readiness or team consent is no longer valid'; end if;
    update public.portfolio_items set status='published' where id=p_item_id;
  else
    if v_item.status<>'published' then raise exception 'Only a currently published item can be withdrawn'; end if;
    update public.portfolio_items set status='withdrawn',review_feedback='Showcase ditarik oleh Guru.' where id=p_item_id;
  end if;
  return p_publish;
end $$;
revoke all on function public.dkv_publish_creative_portfolio(uuid,boolean) from public,anon;
grant execute on function public.dkv_publish_creative_portfolio(uuid,boolean) to authenticated;
