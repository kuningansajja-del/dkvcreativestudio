-- DKV Creative Studio · Phase 7 Future Skills Hub
-- Apply only after the Phase 1–6 migrations have been reviewed and tested in disposable staging.
-- Class-scoped services, student simulations, private AI tutoring history, equipment/studio workflows,
-- certificates, analytics, notifications and admin controls. No client-side secrets or direct writes.

create table if not exists public.phase7_ai_tutor_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  class_id uuid references public.classes(id) on delete set null,
  project_id uuid references public.creative_projects(id) on delete set null,
  title text not null default 'Sesi AI Tutor',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint phase7_ai_tutor_title_length check (char_length(trim(title)) between 1 and 100)
);
create table if not exists public.phase7_ai_tutor_turns (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.phase7_ai_tutor_sessions(id) on delete cascade,
  role text not null,
  content text not null,
  created_at timestamptz not null default now(),
  constraint phase7_ai_tutor_role check (role in ('user','assistant')),
  constraint phase7_ai_tutor_content_length check (char_length(trim(content)) between 1 and 6000)
);
create index if not exists phase7_ai_tutor_sessions_user_idx on public.phase7_ai_tutor_sessions(user_id,updated_at desc);
create index if not exists phase7_ai_tutor_turns_session_idx on public.phase7_ai_tutor_turns(session_id,created_at);

-- Quota reservations are deliberately separate from deletable chat history, so deleting a
-- conversation cannot reset the user's rolling AI-provider request cap.
create table if not exists public.phase7_ai_tutor_usage (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  session_id uuid references public.phase7_ai_tutor_sessions(id) on delete set null,
  reserved_at timestamptz not null default now()
);
create index if not exists phase7_ai_tutor_usage_user_idx on public.phase7_ai_tutor_usage(user_id,reserved_at desc);

create table if not exists public.phase7_career_attempts (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  career_track text not null,
  scenario_code text not null,
  selected_option text not null,
  score numeric(5,2) not null,
  reflection text not null default '',
  created_at timestamptz not null default now(),
  constraint phase7_career_codes check (char_length(trim(career_track)) between 2 and 60 and char_length(trim(scenario_code)) between 2 and 80 and char_length(trim(selected_option)) between 1 and 80),
  constraint phase7_career_score check (score between 0 and 100),
  constraint phase7_career_reflection check (char_length(reflection)<=1200)
);
create index if not exists phase7_career_attempts_user_idx on public.phase7_career_attempts(class_id,user_id,created_at desc);

create table if not exists public.phase7_freelance_runs (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  service_code text not null,
  estimated_hours integer not null,
  quote_amount numeric(14,0) not null,
  direct_cost numeric(14,0) not null,
  scope_decision text not null,
  simulated_profit numeric(14,0) not null,
  score numeric(5,2) not null,
  reflection text not null default '',
  created_at timestamptz not null default now(),
  constraint phase7_freelance_service check (char_length(trim(service_code)) between 2 and 80),
  constraint phase7_freelance_hours check (estimated_hours between 1 and 500),
  constraint phase7_freelance_amounts check (quote_amount between 1 and 1000000000 and direct_cost between 0 and 500000000),
  constraint phase7_freelance_scope check (scope_decision in ('change-order','decline','absorb')),
  constraint phase7_freelance_score check (score between 0 and 100),
  constraint phase7_freelance_reflection check (char_length(reflection)<=1200)
);
create index if not exists phase7_freelance_runs_user_idx on public.phase7_freelance_runs(class_id,user_id,created_at desc);

create table if not exists public.phase7_competitions (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  title text not null,
  brief text not null,
  rules text not null default '',
  due_at timestamptz not null,
  announce_at timestamptz,
  status text not null default 'draft',
  created_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint phase7_competition_status check (status in ('draft','open','judging','closed')),
  constraint phase7_competition_title check (char_length(trim(title)) between 3 and 140),
  constraint phase7_competition_brief check (char_length(trim(brief)) between 10 and 3000 and char_length(rules)<=4000),
  constraint phase7_competition_dates check (due_at>created_at and (announce_at is null or announce_at>=due_at))
);
create table if not exists public.phase7_competition_entries (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null,
  class_id uuid not null references public.classes(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete restrict,
  portfolio_item_id uuid not null references public.portfolio_items(id) on delete restrict,
  project_id uuid not null references public.creative_projects(id) on delete restrict,
  title text not null,
  statement text not null,
  status text not null default 'submitted',
  award_title text not null default '',
  reviewer_feedback text not null default '',
  reviewed_by uuid references public.profiles(id) on delete restrict,
  reviewed_at timestamptz,
  submitted_at timestamptz not null default now(),
  constraint phase7_competition_entry_competition_fk foreign key(competition_id) references public.phase7_competitions(id) on delete restrict,
  constraint phase7_competition_entry_status check (status in ('submitted','shortlisted','awarded','not_selected','withdrawn')),
  constraint phase7_competition_entry_text check (char_length(trim(title)) between 3 and 140 and char_length(trim(statement)) between 10 and 2500 and char_length(award_title)<=120 and char_length(reviewer_feedback)<=2500),
  unique(competition_id,student_id)
);
create table if not exists public.phase7_competition_reviews (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null references public.phase7_competition_entries(id) on delete restrict,
  class_id uuid not null references public.classes(id) on delete cascade,
  judge_id uuid not null references public.profiles(id) on delete restrict,
  decision text not null,
  score numeric(5,2) not null,
  feedback text not null,
  created_at timestamptz not null default now(),
  constraint phase7_competition_review_decision check (decision in ('shortlist','award','not_selected','comment')),
  constraint phase7_competition_review_score check (score between 0 and 100),
  constraint phase7_competition_review_feedback check (char_length(trim(feedback)) between 3 and 2500)
);
create index if not exists phase7_competitions_class_idx on public.phase7_competitions(class_id,status,due_at);
create index if not exists phase7_competition_entries_class_idx on public.phase7_competition_entries(class_id,competition_id,status,submitted_at desc);
create index if not exists phase7_competition_reviews_entry_idx on public.phase7_competition_reviews(entry_id,created_at desc);

create table if not exists public.phase7_certificates (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete restrict,
  student_id uuid not null references public.profiles(id) on delete restrict,
  recipient_name text not null,
  title text not null,
  description text not null default '',
  source_kind text not null,
  source_id uuid not null,
  competency_codes text[] not null default array[]::text[],
  credential_code text not null unique,
  status text not null default 'active',
  issued_by uuid not null references public.profiles(id) on delete restrict,
  issued_at timestamptz not null default now(),
  revoked_by uuid references public.profiles(id) on delete restrict,
  revoked_at timestamptz,
  revoke_reason text not null default '',
  constraint phase7_certificate_source check (source_kind in ('portfolio','project','competition','competency')),
  constraint phase7_certificate_status check (status in ('active','revoked')),
  constraint phase7_certificate_text check (char_length(trim(recipient_name)) between 2 and 100 and char_length(trim(title)) between 3 and 160 and char_length(description)<=1500 and char_length(revoke_reason)<=1200),
  constraint phase7_certificate_revocation check ((status='active' and revoked_by is null and revoked_at is null) or (status='revoked' and revoked_by is not null and revoked_at is not null)),
  constraint phase7_certificate_codes check (cardinality(competency_codes)<=30),
  unique(class_id,student_id,source_kind,source_id)
);
create index if not exists phase7_certificates_student_idx on public.phase7_certificates(student_id,status,issued_at desc);

create table if not exists public.phase7_equipment (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  asset_tag text not null,
  name text not null,
  category text not null,
  description text not null default '',
  quantity smallint not null default 1,
  status text not null default 'available',
  created_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint phase7_equipment_status check (status in ('available','maintenance','retired')),
  constraint phase7_equipment_quantity check (quantity between 1 and 50),
  constraint phase7_equipment_text check (char_length(trim(asset_tag)) between 2 and 40 and char_length(trim(name)) between 2 and 140 and char_length(trim(category)) between 2 and 80 and char_length(description)<=1500),
  unique(class_id,asset_tag),
  unique(id,class_id)
);
create table if not exists public.phase7_equipment_loans (
  id uuid primary key default gen_random_uuid(),
  equipment_id uuid not null,
  class_id uuid not null,
  borrower_id uuid not null references public.profiles(id) on delete restrict,
  project_id uuid references public.creative_projects(id) on delete set null,
  factory_job_id uuid references public.creative_factory_jobs(id) on delete set null,
  units smallint not null default 1,
  starts_at timestamptz not null,
  due_at timestamptz not null,
  status text not null default 'requested',
  note text not null default '',
  condition_out text not null default '',
  condition_in text not null default '',
  approved_by uuid references public.profiles(id) on delete restrict,
  requested_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  checked_out_at timestamptz,
  returned_at timestamptz,
  constraint phase7_equipment_loan_equipment_fk foreign key(equipment_id,class_id) references public.phase7_equipment(id,class_id) on delete restrict,
  constraint phase7_equipment_loan_status check (status in ('requested','approved','rejected','checked_out','returned','cancelled')),
  constraint phase7_equipment_loan_dates check (due_at>starts_at and due_at<=starts_at+interval '14 days'),
  constraint phase7_equipment_loan_units check (units between 1 and 50),
  constraint phase7_equipment_loan_context check (project_id is null or factory_job_id is null),
  constraint phase7_equipment_loan_text check (char_length(note)<=1500 and char_length(condition_out)<=800 and char_length(condition_in)<=800)
);
create index if not exists phase7_equipment_class_idx on public.phase7_equipment(class_id,status,name);
create index if not exists phase7_equipment_loans_equipment_idx on public.phase7_equipment_loans(equipment_id,starts_at,due_at,status);
create index if not exists phase7_equipment_loans_borrower_idx on public.phase7_equipment_loans(class_id,borrower_id,requested_at desc);

create table if not exists public.phase7_studios (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  name text not null,
  room text not null default '',
  capacity smallint not null default 1,
  amenities jsonb not null default '[]'::jsonb,
  is_active boolean not null default true,
  created_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint phase7_studio_text check (char_length(trim(name)) between 2 and 120 and char_length(room)<=80),
  constraint phase7_studio_capacity check (capacity between 1 and 100),
  constraint phase7_studio_amenities check (jsonb_typeof(amenities)='array' and jsonb_array_length(amenities)<=30),
  unique(id,class_id)
);
create table if not exists public.phase7_studio_bookings (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null,
  class_id uuid not null,
  requested_by uuid not null references public.profiles(id) on delete restrict,
  project_id uuid references public.creative_projects(id) on delete set null,
  factory_job_id uuid references public.creative_factory_jobs(id) on delete set null,
  purpose text not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  attendee_count smallint not null default 1,
  status text not null default 'pending',
  note text not null default '',
  reviewed_by uuid references public.profiles(id) on delete restrict,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint phase7_studio_booking_studio_fk foreign key(studio_id,class_id) references public.phase7_studios(id,class_id) on delete restrict,
  constraint phase7_studio_booking_status check (status in ('pending','approved','rejected','cancelled','completed')),
  constraint phase7_studio_booking_dates check (ends_at>starts_at and ends_at<=starts_at+interval '6 hours'),
  constraint phase7_studio_booking_attendees check (attendee_count between 1 and 100),
  constraint phase7_studio_booking_context check (project_id is null or factory_job_id is null),
  constraint phase7_studio_booking_text check (char_length(trim(purpose)) between 3 and 220 and char_length(note)<=1200)
);
create index if not exists phase7_studios_class_idx on public.phase7_studios(class_id,is_active,name);
create index if not exists phase7_studio_bookings_calendar_idx on public.phase7_studio_bookings(studio_id,starts_at,ends_at,status);
create index if not exists phase7_studio_bookings_requester_idx on public.phase7_studio_bookings(class_id,requested_by,starts_at desc);

create table if not exists public.phase7_notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  class_id uuid references public.classes(id) on delete cascade,
  kind text not null,
  title text not null,
  body text not null default '',
  href text not null default '/phase7',
  created_at timestamptz not null default now(),
  read_at timestamptz,
  constraint phase7_notification_kind check (char_length(trim(kind)) between 2 and 50),
  constraint phase7_notification_text check (char_length(trim(title)) between 2 and 140 and char_length(body)<=600 and char_length(href)<=300)
);
create index if not exists phase7_notifications_user_idx on public.phase7_notifications(recipient_id,created_at desc);
create index if not exists phase7_notifications_unread_idx on public.phase7_notifications(recipient_id,created_at desc) where read_at is null;

create table if not exists public.phase7_system_settings (
  setting_key text primary key,
  setting_value jsonb not null,
  updated_by uuid references public.profiles(id) on delete restrict,
  updated_at timestamptz not null default now(),
  constraint phase7_setting_key check (setting_key in ('ai_tutor_enabled','career_simulator_enabled','freelance_simulator_enabled','competitions_enabled','certificates_enabled','competency_analytics_enabled','teacher_reports_enabled','achievement_dashboard_enabled','equipment_enabled','studio_booking_enabled','notifications_enabled','maintenance_message'))
);
insert into public.phase7_system_settings(setting_key,setting_value) values
 ('ai_tutor_enabled','true'::jsonb),('career_simulator_enabled','true'::jsonb),('freelance_simulator_enabled','true'::jsonb),
 ('competitions_enabled','true'::jsonb),('certificates_enabled','true'::jsonb),('competency_analytics_enabled','true'::jsonb),
 ('teacher_reports_enabled','true'::jsonb),('achievement_dashboard_enabled','true'::jsonb),('equipment_enabled','true'::jsonb),
 ('studio_booking_enabled','true'::jsonb),('notifications_enabled','true'::jsonb),('maintenance_message','""'::jsonb)
on conflict(setting_key) do nothing;
create table if not exists public.phase7_admin_audit (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid not null references public.profiles(id) on delete restrict,
  action text not null,
  target text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint phase7_admin_audit_text check (char_length(trim(action)) between 2 and 100 and char_length(trim(target)) between 2 and 120 and pg_catalog.pg_column_size(details)<=8000)
);
create index if not exists phase7_admin_audit_created_idx on public.phase7_admin_audit(created_at desc);

create or replace function public.dkv_phase7_can_access_class(p_class_id uuid)
returns boolean language sql stable security definer set search_path=''
as $$ select p_class_id is not null and (public.dkv_is_teacher(p_class_id) or public.dkv_is_class_member(p_class_id)) $$;
create or replace function public.dkv_phase7_feature_on(p_key text)
returns boolean language sql stable security definer set search_path=''
as $$
  select coalesce((select (s.setting_value #>> '{}')::boolean from public.phase7_system_settings s where s.setting_key=p_key),false)
$$;
revoke all on function public.dkv_phase7_can_access_class(uuid),public.dkv_phase7_feature_on(text) from public,anon;
grant execute on function public.dkv_phase7_can_access_class(uuid) to authenticated,service_role;
grant execute on function public.dkv_phase7_feature_on(text) to authenticated,service_role;

alter table public.phase7_ai_tutor_sessions enable row level security;
alter table public.phase7_ai_tutor_turns enable row level security;
alter table public.phase7_ai_tutor_usage enable row level security;
alter table public.phase7_career_attempts enable row level security;
alter table public.phase7_freelance_runs enable row level security;
alter table public.phase7_competitions enable row level security;
alter table public.phase7_competition_entries enable row level security;
alter table public.phase7_competition_reviews enable row level security;
alter table public.phase7_certificates enable row level security;
alter table public.phase7_equipment enable row level security;
alter table public.phase7_equipment_loans enable row level security;
alter table public.phase7_studios enable row level security;
alter table public.phase7_studio_bookings enable row level security;
alter table public.phase7_notifications enable row level security;
alter table public.phase7_system_settings enable row level security;
alter table public.phase7_admin_audit enable row level security;

drop policy if exists phase7_tutor_sessions_owner_read on public.phase7_ai_tutor_sessions;
drop policy if exists phase7_tutor_turns_owner_read on public.phase7_ai_tutor_turns;
drop policy if exists phase7_career_owner_read on public.phase7_career_attempts;
drop policy if exists phase7_freelance_owner_read on public.phase7_freelance_runs;
drop policy if exists phase7_competitions_class_read on public.phase7_competitions;
drop policy if exists phase7_competition_entries_owner_teacher_read on public.phase7_competition_entries;
drop policy if exists phase7_competition_reviews_owner_teacher_read on public.phase7_competition_reviews;
drop policy if exists phase7_certificates_owner_teacher_read on public.phase7_certificates;
drop policy if exists phase7_equipment_class_read on public.phase7_equipment;
drop policy if exists phase7_equipment_loans_owner_teacher_read on public.phase7_equipment_loans;
drop policy if exists phase7_studios_class_read on public.phase7_studios;
drop policy if exists phase7_bookings_owner_teacher_read on public.phase7_studio_bookings;
drop policy if exists phase7_notifications_owner_read on public.phase7_notifications;
drop policy if exists phase7_settings_admin_read on public.phase7_system_settings;
drop policy if exists phase7_audit_admin_read on public.phase7_admin_audit;

create policy phase7_tutor_sessions_owner_read on public.phase7_ai_tutor_sessions for select to authenticated using (user_id=auth.uid() and (class_id is null or public.dkv_phase7_can_access_class(class_id)));
create policy phase7_tutor_turns_owner_read on public.phase7_ai_tutor_turns for select to authenticated using (exists(select 1 from public.phase7_ai_tutor_sessions s where s.id=phase7_ai_tutor_turns.session_id and s.user_id=auth.uid()));
create policy phase7_career_owner_read on public.phase7_career_attempts for select to authenticated using (user_id=auth.uid() and public.dkv_phase7_can_access_class(class_id));
create policy phase7_freelance_owner_read on public.phase7_freelance_runs for select to authenticated using (user_id=auth.uid() and public.dkv_phase7_can_access_class(class_id));
create policy phase7_competitions_class_read on public.phase7_competitions for select to authenticated using (public.dkv_phase7_can_access_class(class_id));
create policy phase7_competition_entries_owner_teacher_read on public.phase7_competition_entries for select to authenticated using (student_id=auth.uid() or public.dkv_is_teacher(class_id));
create policy phase7_competition_reviews_owner_teacher_read on public.phase7_competition_reviews for select to authenticated using (public.dkv_is_teacher(class_id) or exists(select 1 from public.phase7_competition_entries e where e.id=phase7_competition_reviews.entry_id and e.student_id=auth.uid()));
create policy phase7_certificates_owner_teacher_read on public.phase7_certificates for select to authenticated using (student_id=auth.uid() or public.dkv_is_teacher(class_id));
create policy phase7_equipment_class_read on public.phase7_equipment for select to authenticated using (public.dkv_phase7_can_access_class(class_id));
create policy phase7_equipment_loans_owner_teacher_read on public.phase7_equipment_loans for select to authenticated using (borrower_id=auth.uid() or public.dkv_is_teacher(class_id));
create policy phase7_studios_class_read on public.phase7_studios for select to authenticated using (public.dkv_phase7_can_access_class(class_id));
create policy phase7_bookings_owner_teacher_read on public.phase7_studio_bookings for select to authenticated using (requested_by=auth.uid() or public.dkv_is_teacher(class_id));
create policy phase7_notifications_owner_read on public.phase7_notifications for select to authenticated using (recipient_id=auth.uid());
create policy phase7_settings_admin_read on public.phase7_system_settings for select to authenticated using (public.dkv_current_role()='admin');
create policy phase7_audit_admin_read on public.phase7_admin_audit for select to authenticated using (public.dkv_current_role()='admin');

grant select on public.phase7_ai_tutor_sessions,public.phase7_ai_tutor_turns,public.phase7_career_attempts,public.phase7_freelance_runs,
 public.phase7_competitions,public.phase7_competition_entries,public.phase7_competition_reviews,public.phase7_certificates,
 public.phase7_equipment,public.phase7_equipment_loans,public.phase7_studios,public.phase7_studio_bookings,
 public.phase7_notifications,public.phase7_system_settings,public.phase7_admin_audit to authenticated;
revoke insert,update,delete on public.phase7_ai_tutor_sessions,public.phase7_ai_tutor_turns,public.phase7_career_attempts,public.phase7_freelance_runs,
 public.phase7_competitions,public.phase7_competition_entries,public.phase7_competition_reviews,public.phase7_certificates,
 public.phase7_equipment,public.phase7_equipment_loans,public.phase7_studios,public.phase7_studio_bookings,
 public.phase7_notifications,public.phase7_system_settings,public.phase7_admin_audit from authenticated;
revoke all on public.phase7_ai_tutor_sessions,public.phase7_ai_tutor_turns,public.phase7_career_attempts,public.phase7_freelance_runs,
 public.phase7_competitions,public.phase7_competition_entries,public.phase7_competition_reviews,public.phase7_certificates,
 public.phase7_equipment,public.phase7_equipment_loans,public.phase7_studios,public.phase7_studio_bookings,
 public.phase7_notifications,public.phase7_system_settings,public.phase7_admin_audit from public,anon;
revoke all privileges on public.phase7_ai_tutor_usage from public,anon,authenticated;
grant all privileges on public.phase7_ai_tutor_sessions,public.phase7_ai_tutor_turns,public.phase7_ai_tutor_usage,public.phase7_career_attempts,public.phase7_freelance_runs,
 public.phase7_competitions,public.phase7_competition_entries,public.phase7_competition_reviews,public.phase7_certificates,
 public.phase7_equipment,public.phase7_equipment_loans,public.phase7_studios,public.phase7_studio_bookings,
 public.phase7_notifications,public.phase7_system_settings,public.phase7_admin_audit to service_role;

create or replace function public.dkv_phase7_feature_flags()
returns jsonb language sql stable security definer set search_path=''
as $$ select coalesce(jsonb_object_agg(setting_key,setting_value),'{}'::jsonb) from public.phase7_system_settings $$;
revoke all on function public.dkv_phase7_feature_flags() from public,anon;
grant execute on function public.dkv_phase7_feature_flags() to authenticated,service_role;

create or replace function public.dkv_phase7_can_tutor(p_class_id uuid,p_project_id uuid)
returns boolean language plpgsql stable security definer set search_path=''
as $$
declare v_class_id uuid; v_turn_count bigint;
begin
  if auth.role()<>'authenticated' or auth.uid() is null or p_class_id is null or not public.dkv_phase7_feature_on('ai_tutor_enabled') then return false; end if;
  v_class_id:=p_class_id;
  if p_project_id is not null then
    select p.class_id into v_class_id from public.creative_projects p where p.id=p_project_id and (p_class_id is null or p.class_id=p_class_id);
    if not found or not (public.dkv_is_project_member(p_project_id) or public.dkv_is_project_teacher(p_project_id)) then return false; end if;
  end if;
  if v_class_id is not null and not public.dkv_phase7_can_access_class(v_class_id) then return false; end if;
  select count(*) into v_turn_count from public.phase7_ai_tutor_usage u
    where u.user_id=auth.uid() and u.reserved_at>pg_catalog.now()-interval '24 hours';
  return v_turn_count<40;
end $$;
revoke all on function public.dkv_phase7_can_tutor(uuid,uuid) from public,anon;
grant execute on function public.dkv_phase7_can_tutor(uuid,uuid) to authenticated,service_role;

create or replace function public.dkv_phase7_reserve_tutor_turn(p_session_id uuid,p_class_id uuid,p_project_id uuid,p_question text)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare
  v_user uuid:=auth.uid();
  v_locked_user uuid;
  v_class_id uuid:=p_class_id;
  v_project_class uuid;
  v_session_id uuid;
  v_last_role text;
  v_usage_count bigint;
  v_history jsonb;
begin
  if auth.role()<>'authenticated' or v_user is null then raise exception 'Sign in is required'; end if;
  if p_class_id is null or not public.dkv_phase7_feature_on('ai_tutor_enabled') then raise exception 'AI Tutor is disabled or no class is selected'; end if;
  if p_question is null or pg_catalog.char_length(pg_catalog.btrim(p_question)) not between 2 and 2500 then raise exception 'Tutor question is outside the allowed length'; end if;
  if p_project_id is not null then
    select p.class_id into v_project_class from public.creative_projects p where p.id=p_project_id;
    if not found or v_project_class is distinct from p_class_id or not (public.dkv_is_project_member(p_project_id) or public.dkv_is_project_teacher(p_project_id)) then raise exception 'Project context is not available to this account'; end if;
    v_class_id:=v_project_class;
  end if;
  if not public.dkv_phase7_can_access_class(v_class_id) then raise exception 'Class context is not available to this account'; end if;

  -- Serialize reservations for this account. Quota rows survive deletion of chat history.
  select p.id into v_locked_user from public.profiles p where p.id=v_user for update;
  if not found then raise exception 'Account profile was not found'; end if;
  delete from public.phase7_ai_tutor_usage u where u.user_id=v_user and u.reserved_at<=pg_catalog.now()-interval '24 hours';
  select count(*) into v_usage_count from public.phase7_ai_tutor_usage u where u.user_id=v_user and u.reserved_at>pg_catalog.now()-interval '24 hours';
  if v_usage_count>=40 then raise exception 'AI Tutor daily request limit has been reached'; end if;

  if p_session_id is null then
    insert into public.phase7_ai_tutor_sessions(user_id,class_id,project_id,title)
      values(v_user,v_class_id,p_project_id,pg_catalog.left(pg_catalog.btrim(p_question),80)) returning id into v_session_id;
  else
    select s.id into v_session_id from public.phase7_ai_tutor_sessions s
      where s.id=p_session_id and s.user_id=v_user and s.class_id=v_class_id and s.project_id is not distinct from p_project_id for update;
    if not found then raise exception 'Tutor session not found or context changed'; end if;
    select t.role into v_last_role from public.phase7_ai_tutor_turns t where t.session_id=v_session_id order by t.created_at desc,t.id desc limit 1;
    if v_last_role='user' then raise exception 'The previous tutor response is still pending; start a new conversation'; end if;
  end if;

  select coalesce(jsonb_agg(jsonb_build_object('role',q.role,'content',q.content) order by q.created_at,q.id),'[]'::jsonb) into v_history
    from (select t.role,t.content,t.created_at,t.id from public.phase7_ai_tutor_turns t where t.session_id=v_session_id order by t.created_at desc,t.id desc limit 8) q;
  insert into public.phase7_ai_tutor_usage(user_id,session_id) values(v_user,v_session_id);
  insert into public.phase7_ai_tutor_turns(session_id,role,content) values(v_session_id,'user',pg_catalog.btrim(p_question));
  update public.phase7_ai_tutor_sessions set updated_at=pg_catalog.now() where id=v_session_id and user_id=v_user;
  return jsonb_build_object('session_id',v_session_id,'history',v_history);
end $$;
revoke all on function public.dkv_phase7_reserve_tutor_turn(uuid,uuid,uuid,text) from public,anon;
grant execute on function public.dkv_phase7_reserve_tutor_turn(uuid,uuid,uuid,text) to authenticated;

create or replace function public.dkv_phase7_save_tutor_exchange(p_session_id uuid,p_class_id uuid,p_project_id uuid,p_question text,p_answer text)
returns uuid language plpgsql security definer set search_path=''
as $$
declare v_user uuid:=auth.uid(); v_session public.phase7_ai_tutor_sessions%rowtype; v_last_role text; v_last_question text;
begin
  if auth.role()<>'authenticated' or v_user is null then raise exception 'Sign in is required'; end if;
  if not public.dkv_phase7_feature_on('ai_tutor_enabled') then raise exception 'AI Tutor is disabled by system administration'; end if;
  if p_session_id is null or p_class_id is null or pg_catalog.char_length(pg_catalog.btrim(p_question)) not between 2 and 2500 or pg_catalog.char_length(pg_catalog.btrim(p_answer)) not between 2 and 6000 then raise exception 'Tutor exchange is invalid'; end if;
  select * into v_session from public.phase7_ai_tutor_sessions s where s.id=p_session_id and s.user_id=v_user for update;
  if not found or v_session.class_id is distinct from p_class_id or v_session.project_id is distinct from p_project_id then raise exception 'Tutor session not found or context changed'; end if;
  if not public.dkv_phase7_can_access_class(v_session.class_id) then raise exception 'Class context is no longer available'; end if;
  if v_session.project_id is not null and not (public.dkv_is_project_member(v_session.project_id) or public.dkv_is_project_teacher(v_session.project_id)) then raise exception 'Project context is no longer available'; end if;
  select t.role,t.content into v_last_role,v_last_question from public.phase7_ai_tutor_turns t where t.session_id=v_session.id order by t.created_at desc,t.id desc limit 1;
  if v_last_role is distinct from 'user' or v_last_question is distinct from pg_catalog.btrim(p_question) then raise exception 'Tutor response does not match a pending user question'; end if;
  insert into public.phase7_ai_tutor_turns(session_id,role,content) values(v_session.id,'assistant',pg_catalog.btrim(p_answer));
  update public.phase7_ai_tutor_sessions set updated_at=pg_catalog.now() where id=v_session.id;
  return v_session.id;
end $$;
revoke all on function public.dkv_phase7_save_tutor_exchange(uuid,uuid,uuid,text,text) from public,anon;
grant execute on function public.dkv_phase7_save_tutor_exchange(uuid,uuid,uuid,text,text) to authenticated;

create or replace function public.dkv_phase7_delete_tutor_session(p_session_id uuid)
returns boolean language plpgsql security definer set search_path=''
as $$ begin delete from public.phase7_ai_tutor_sessions where id=p_session_id and user_id=auth.uid(); return found; end $$;
revoke all on function public.dkv_phase7_delete_tutor_session(uuid) from public,anon;
grant execute on function public.dkv_phase7_delete_tutor_session(uuid) to authenticated;

create or replace function public.dkv_phase7_save_career_attempt(p_class_id uuid,p_career_track text,p_scenario_code text,p_selected_option text,p_score numeric,p_reflection text)
returns uuid language plpgsql security definer set search_path=''
as $$
declare v_id uuid;
begin
  if auth.role()<>'authenticated' or not public.dkv_phase7_can_access_class(p_class_id) or not public.dkv_phase7_feature_on('career_simulator_enabled') then raise exception 'Career simulator is not available for this class/account'; end if;
  if p_score not between 0 and 100 or pg_catalog.char_length(pg_catalog.btrim(p_reflection))>1200 then raise exception 'Invalid scenario result'; end if;
  insert into public.phase7_career_attempts(class_id,user_id,career_track,scenario_code,selected_option,score,reflection)
    values(p_class_id,auth.uid(),pg_catalog.left(pg_catalog.btrim(p_career_track),60),pg_catalog.left(pg_catalog.btrim(p_scenario_code),80),pg_catalog.left(pg_catalog.btrim(p_selected_option),80),p_score,coalesce(pg_catalog.btrim(p_reflection),'')) returning id into v_id;
  return v_id;
end $$;
revoke all on function public.dkv_phase7_save_career_attempt(uuid,text,text,text,numeric,text) from public,anon;
grant execute on function public.dkv_phase7_save_career_attempt(uuid,text,text,text,numeric,text) to authenticated;

create or replace function public.dkv_phase7_save_freelance_run(p_class_id uuid,p_service_code text,p_estimated_hours integer,p_quote_amount numeric,p_direct_cost numeric,p_scope_decision text,p_reflection text)
returns uuid language plpgsql security definer set search_path=''
as $$
declare v_id uuid; v_target numeric; v_profit numeric; v_score numeric;
begin
  if auth.role()<>'authenticated' or not public.dkv_phase7_can_access_class(p_class_id) or not public.dkv_phase7_feature_on('freelance_simulator_enabled') then raise exception 'Freelance simulator is not available for this class/account'; end if;
  if p_estimated_hours not between 1 and 500 or p_quote_amount not between 1 and 1000000000 or p_direct_cost not between 0 and 500000000 or p_scope_decision not in ('change-order','decline','absorb') or pg_catalog.char_length(pg_catalog.btrim(p_reflection))>1200 then raise exception 'Invalid freelance simulation input'; end if;
  v_target:=p_estimated_hours*50000+p_direct_cost*1.25;
  v_profit:=p_quote_amount-p_direct_cost;
  v_score:=50 + case when p_quote_amount>=v_target then 20 else 20*p_quote_amount/nullif(v_target,0) end
    + case when p_quote_amount<=v_target*1.6 then 10 else 0 end
    + case when p_scope_decision in ('change-order','decline') then 15 else 5 end
    + case when pg_catalog.char_length(pg_catalog.btrim(p_reflection))>=30 then 5 else 0 end;
  v_score:=least(100,pg_catalog.round(v_score,2));
  insert into public.phase7_freelance_runs(class_id,user_id,service_code,estimated_hours,quote_amount,direct_cost,scope_decision,simulated_profit,score,reflection)
    values(p_class_id,auth.uid(),pg_catalog.left(pg_catalog.btrim(p_service_code),80),p_estimated_hours,p_quote_amount,p_direct_cost,p_scope_decision,v_profit,v_score,coalesce(pg_catalog.btrim(p_reflection),'')) returning id into v_id;
  return v_id;
end $$;
revoke all on function public.dkv_phase7_save_freelance_run(uuid,text,integer,numeric,numeric,text,text) from public,anon;
grant execute on function public.dkv_phase7_save_freelance_run(uuid,text,integer,numeric,numeric,text,text) to authenticated;

create or replace function public.dkv_phase7_create_competition(p_class_id uuid,p_title text,p_brief text,p_rules text,p_due_at timestamptz,p_announce_at timestamptz)
returns uuid language plpgsql security definer set search_path=''
as $$
declare v_id uuid; v_student_id uuid;
begin
  if auth.role()<>'authenticated' or not public.dkv_is_teacher(p_class_id) or not public.dkv_phase7_feature_on('competitions_enabled') then raise exception 'Competition creation is not permitted'; end if;
  if pg_catalog.char_length(pg_catalog.btrim(p_title)) not between 3 and 140 or pg_catalog.char_length(pg_catalog.btrim(p_brief)) not between 10 and 3000 or pg_catalog.char_length(p_rules)>4000 or p_due_at<=pg_catalog.now() or (p_announce_at is not null and p_announce_at<p_due_at) then raise exception 'Competition content or dates are invalid'; end if;
  insert into public.phase7_competitions(class_id,title,brief,rules,due_at,announce_at,status,created_by) values(p_class_id,pg_catalog.btrim(p_title),pg_catalog.btrim(p_brief),coalesce(pg_catalog.btrim(p_rules),''),p_due_at,p_announce_at,'open',auth.uid()) returning id into v_id;
  for v_student_id in select cm.user_id from public.class_memberships cm join public.profiles pr on pr.id=cm.user_id where cm.class_id=p_class_id and pr.role='siswa' loop
    perform public.dkv_phase7_enqueue_notification(v_student_id,p_class_id,'competition_open','Kompetisi kelas dibuka',pg_catalog.btrim(p_title)||' · tenggat '||p_due_at::date::text,'/phase7');
  end loop;
  return v_id;
end $$;
revoke all on function public.dkv_phase7_create_competition(uuid,text,text,text,timestamptz,timestamptz) from public,anon;
grant execute on function public.dkv_phase7_create_competition(uuid,text,text,text,timestamptz,timestamptz) to authenticated;

create or replace function public.dkv_phase7_set_competition_status(p_competition_id uuid,p_status text)
returns boolean language plpgsql security definer set search_path=''
as $$
declare v_class_id uuid;
begin
  if auth.role()<>'authenticated' or p_status not in ('draft','open','judging','closed') or not public.dkv_phase7_feature_on('competitions_enabled') then raise exception 'Invalid competition status'; end if;
  select class_id into v_class_id from public.phase7_competitions where id=p_competition_id;
  if v_class_id is null or not public.dkv_is_teacher(v_class_id) then raise exception 'Competition was not found or access is denied'; end if;
  update public.phase7_competitions set status=p_status,updated_at=pg_catalog.now() where id=p_competition_id;
  return true;
end $$;
revoke all on function public.dkv_phase7_set_competition_status(uuid,text) from public,anon;
grant execute on function public.dkv_phase7_set_competition_status(uuid,text) to authenticated;

create or replace function public.dkv_phase7_submit_competition_entry(p_competition_id uuid,p_portfolio_item_id uuid,p_title text,p_statement text)
returns uuid language plpgsql security definer set search_path=''
as $$
declare v_comp public.phase7_competitions%rowtype; v_portfolio public.portfolio_items%rowtype; v_project public.creative_projects%rowtype; v_id uuid;
begin
  if auth.role()<>'authenticated' or public.dkv_current_role()<>'siswa' or not public.dkv_phase7_feature_on('competitions_enabled') then raise exception 'Competition submission is not available'; end if;
  select * into v_comp from public.phase7_competitions where id=p_competition_id for update;
  if not found or v_comp.status<>'open' or v_comp.due_at<=pg_catalog.now() or not public.dkv_is_class_member(v_comp.class_id) then raise exception 'Competition is closed or outside the enrolled class'; end if;
  select * into v_portfolio from public.portfolio_items where id=p_portfolio_item_id and class_id=v_comp.class_id and student_id=auth.uid() and status in ('approved','published');
  if not found or v_portfolio.project_id is null then raise exception 'An approved class portfolio linked to a project is required'; end if;
  select * into v_project from public.creative_projects where id=v_portfolio.project_id and class_id=v_comp.class_id and status in ('completed','archived');
  if not found or not public.dkv_is_project_member(v_project.id) then raise exception 'The portfolio project is not available to this student'; end if;
  if pg_catalog.char_length(pg_catalog.btrim(p_title)) not between 3 and 140 or pg_catalog.char_length(pg_catalog.btrim(p_statement)) not between 10 and 2500 then raise exception 'Entry title or artist statement is invalid'; end if;
  insert into public.phase7_competition_entries(competition_id,class_id,student_id,portfolio_item_id,project_id,title,statement)
    values(v_comp.id,v_comp.class_id,auth.uid(),v_portfolio.id,v_project.id,pg_catalog.btrim(p_title),pg_catalog.btrim(p_statement)) returning id into v_id;
  return v_id;
end $$;
revoke all on function public.dkv_phase7_submit_competition_entry(uuid,uuid,text,text) from public,anon;
grant execute on function public.dkv_phase7_submit_competition_entry(uuid,uuid,text,text) to authenticated;

create or replace function public.dkv_phase7_review_competition_entry(p_entry_id uuid,p_decision text,p_score numeric,p_feedback text,p_award_title text)
returns uuid language plpgsql security definer set search_path=''
as $$
declare v_entry public.phase7_competition_entries%rowtype; v_id uuid;
begin
  if auth.role()<>'authenticated' or p_decision not in ('shortlist','award','not_selected','comment') or p_score not between 0 and 100 or pg_catalog.char_length(pg_catalog.btrim(p_feedback)) not between 3 and 2500 or pg_catalog.char_length(p_award_title)>120 or not public.dkv_phase7_feature_on('competitions_enabled') then raise exception 'Invalid competition review'; end if;
  select e.* into v_entry from public.phase7_competition_entries e join public.phase7_competitions c on c.id=e.competition_id and c.class_id=e.class_id where e.id=p_entry_id and c.status in ('open','judging') for update of e;
  if not found or not public.dkv_is_teacher(v_entry.class_id) or v_entry.status in ('withdrawn','awarded','not_selected') then raise exception 'Competition entry was not found or cannot be reviewed'; end if;
  if p_decision='award' and pg_catalog.char_length(pg_catalog.btrim(p_award_title))<2 then raise exception 'An award title is required'; end if;
  insert into public.phase7_competition_reviews(entry_id,class_id,judge_id,decision,score,feedback) values(v_entry.id,v_entry.class_id,auth.uid(),p_decision,p_score,pg_catalog.btrim(p_feedback)) returning id into v_id;
  update public.phase7_competition_entries set
    status=case p_decision when 'shortlist' then 'shortlisted' when 'award' then 'awarded' when 'not_selected' then 'not_selected' else status end,
    award_title=case when p_decision='award' then pg_catalog.btrim(p_award_title) else award_title end,
    reviewer_feedback=pg_catalog.btrim(p_feedback),reviewed_by=auth.uid(),reviewed_at=pg_catalog.now()
    where id=v_entry.id;
  return v_id;
end $$;
revoke all on function public.dkv_phase7_review_competition_entry(uuid,text,numeric,text,text) from public,anon;
grant execute on function public.dkv_phase7_review_competition_entry(uuid,text,numeric,text,text) to authenticated;

create or replace function public.dkv_phase7_issue_certificate(p_class_id uuid,p_student_id uuid,p_source_kind text,p_source_id uuid,p_title text,p_description text,p_competency_codes text[])
returns uuid language plpgsql security definer set search_path=''
as $$
declare v_name text; v_id uuid; v_valid boolean:=false;
begin
  if auth.role()<>'authenticated' or not public.dkv_is_teacher(p_class_id) or not public.dkv_phase7_feature_on('certificates_enabled') then raise exception 'Certificate issue is not permitted'; end if;
  if p_source_kind not in ('portfolio','project','competition','competency') or pg_catalog.char_length(pg_catalog.btrim(p_title)) not between 3 and 160 or pg_catalog.char_length(p_description)>1500 or coalesce(pg_catalog.cardinality(p_competency_codes),0)>30 then raise exception 'Certificate details are invalid'; end if;
  if not exists(select 1 from public.class_memberships cm join public.profiles p on p.id=cm.user_id where cm.class_id=p_class_id and cm.user_id=p_student_id and p.role='siswa') then raise exception 'Recipient must be an enrolled student'; end if;
  select p.full_name into v_name from public.profiles p where p.id=p_student_id;
  if pg_catalog.char_length(pg_catalog.btrim(v_name))<2 then raise exception 'Student display name is missing'; end if;
  if p_source_kind='portfolio' then select exists(select 1 from public.portfolio_items i where i.id=p_source_id and i.class_id=p_class_id and i.student_id=p_student_id and i.status in ('approved','published') and i.project_id is not null) into v_valid;
  elsif p_source_kind='project' then select exists(select 1 from public.creative_projects p join public.creative_project_members m on m.project_id=p.id and m.class_id=p.class_id where p.id=p_source_id and p.class_id=p_class_id and p.status in ('completed','archived') and m.user_id=p_student_id) into v_valid;
  elsif p_source_kind='competition' then select exists(select 1 from public.phase7_competition_entries e where e.id=p_source_id and e.class_id=p_class_id and e.student_id=p_student_id and e.status='awarded') into v_valid;
  elsif p_source_kind='competency' then select exists(select 1 from public.lms_competency_assessments a where a.id=p_source_id and a.class_id=p_class_id and a.student_id=p_student_id) into v_valid;
  end if;
  if not v_valid then raise exception 'Certificate source is not eligible'; end if;
  if coalesce(pg_catalog.cardinality(p_competency_codes),0)>0 and exists(
    select 1 from pg_catalog.unnest(p_competency_codes) as requested(code)
    where not exists(select 1 from public.dkv_competency_catalog c where c.code=requested.code)
      or not exists(select 1 from public.lms_competency_assessments a where a.class_id=p_class_id and a.student_id=p_student_id and a.competency_code=requested.code)
  ) then raise exception 'Certificate competency codes require real reviewed evidence for this student'; end if;
  insert into public.phase7_certificates(class_id,student_id,recipient_name,title,description,source_kind,source_id,competency_codes,credential_code,issued_by)
  values(p_class_id,p_student_id,pg_catalog.btrim(v_name),pg_catalog.btrim(p_title),coalesce(pg_catalog.btrim(p_description),''),p_source_kind,p_source_id,coalesce(p_competency_codes,array[]::text[]),'DKV-'||pg_catalog.upper(pg_catalog.substr(pg_catalog.replace(pg_catalog.gen_random_uuid()::text,'-',''),1,16)),auth.uid()) returning id into v_id;
  return v_id;
end $$;
revoke all on function public.dkv_phase7_issue_certificate(uuid,uuid,text,uuid,text,text,text[]) from public,anon;
grant execute on function public.dkv_phase7_issue_certificate(uuid,uuid,text,uuid,text,text,text[]) to authenticated;

create or replace function public.dkv_phase7_revoke_certificate(p_certificate_id uuid,p_reason text)
returns boolean language plpgsql security definer set search_path=''
as $$
declare v_class_id uuid;
begin
  select class_id into v_class_id from public.phase7_certificates where id=p_certificate_id;
  if auth.role()<>'authenticated' or v_class_id is null or not public.dkv_is_teacher(v_class_id) or pg_catalog.char_length(pg_catalog.btrim(p_reason)) not between 3 and 1200 then raise exception 'Certificate cannot be revoked'; end if;
  update public.phase7_certificates set status='revoked',revoked_by=auth.uid(),revoked_at=pg_catalog.now(),revoke_reason=pg_catalog.btrim(p_reason) where id=p_certificate_id and status='active';
  return found;
end $$;
revoke all on function public.dkv_phase7_revoke_certificate(uuid,text) from public,anon;
grant execute on function public.dkv_phase7_revoke_certificate(uuid,text) to authenticated;

create or replace function public.dkv_phase7_save_equipment(p_equipment_id uuid,p_class_id uuid,p_asset_tag text,p_name text,p_category text,p_description text,p_quantity smallint,p_status text)
returns uuid language plpgsql security definer set search_path=''
as $$
declare v_id uuid; v_reserved integer;
begin
  if auth.role()<>'authenticated' or not public.dkv_is_teacher(p_class_id) or not public.dkv_phase7_feature_on('equipment_enabled') or p_status not in ('available','maintenance','retired') or p_quantity not between 1 and 50 or pg_catalog.char_length(pg_catalog.btrim(p_asset_tag)) not between 2 and 40 or pg_catalog.char_length(pg_catalog.btrim(p_name)) not between 2 and 140 or pg_catalog.char_length(pg_catalog.btrim(p_category)) not between 2 and 80 or pg_catalog.char_length(p_description)>1500 then raise exception 'Equipment record is invalid or access is denied'; end if;
  if p_equipment_id is null then
    insert into public.phase7_equipment(class_id,asset_tag,name,category,description,quantity,status,created_by) values(p_class_id,pg_catalog.btrim(p_asset_tag),pg_catalog.btrim(p_name),pg_catalog.btrim(p_category),coalesce(pg_catalog.btrim(p_description),''),p_quantity,p_status,auth.uid()) returning id into v_id;
  else
    perform 1 from public.phase7_equipment where id=p_equipment_id and class_id=p_class_id for update;
    if not found then raise exception 'Equipment was not found in this class'; end if;
    select coalesce(max((select coalesce(sum(l2.units),0) from public.phase7_equipment_loans l2 where l2.equipment_id=p_equipment_id and l2.status in ('requested','approved','checked_out') and l2.starts_at<=points.starts_at and l2.due_at>points.starts_at)),0)
      into v_reserved from (select distinct l.starts_at from public.phase7_equipment_loans l where l.equipment_id=p_equipment_id and l.status in ('requested','approved','checked_out')) points;
    if v_reserved>p_quantity then raise exception 'Equipment quantity cannot be lower than simultaneous reserved units'; end if;
    update public.phase7_equipment set asset_tag=pg_catalog.btrim(p_asset_tag),name=pg_catalog.btrim(p_name),category=pg_catalog.btrim(p_category),description=coalesce(pg_catalog.btrim(p_description),''),quantity=p_quantity,status=p_status,updated_at=pg_catalog.now() where id=p_equipment_id and class_id=p_class_id returning id into v_id;
  end if;
  return v_id;
end $$;
revoke all on function public.dkv_phase7_save_equipment(uuid,uuid,text,text,text,text,smallint,text) from public,anon;
grant execute on function public.dkv_phase7_save_equipment(uuid,uuid,text,text,text,text,smallint,text) to authenticated;

create or replace function public.dkv_phase7_request_equipment(p_equipment_id uuid,p_units smallint,p_starts_at timestamptz,p_due_at timestamptz,p_project_id uuid,p_factory_job_id uuid,p_note text)
returns uuid language plpgsql security definer set search_path=''
as $$
declare v_equipment public.phase7_equipment%rowtype; v_id uuid; v_reserved integer; v_class uuid; v_context_ok boolean:=true;
begin
  if auth.role()<>'authenticated' or not public.dkv_phase7_feature_on('equipment_enabled') then raise exception 'Equipment requests are disabled'; end if;
  select * into v_equipment from public.phase7_equipment where id=p_equipment_id for update;
  if not found or v_equipment.status<>'available' or not (public.dkv_is_class_member(v_equipment.class_id) or public.dkv_is_teacher(v_equipment.class_id)) then raise exception 'Equipment is unavailable to this account'; end if;
  if p_units not between 1 and v_equipment.quantity or p_starts_at<pg_catalog.now()-interval '1 hour' or p_due_at<=p_starts_at or p_due_at>p_starts_at+interval '14 days' or pg_catalog.char_length(p_note)>1500 or (p_project_id is not null and p_factory_job_id is not null) then raise exception 'Equipment reservation dates or units are invalid'; end if;
  if p_project_id is not null then select class_id into v_class from public.creative_projects where id=p_project_id; v_context_ok:=v_class=v_equipment.class_id and (public.dkv_is_project_member(p_project_id) or public.dkv_is_project_teacher(p_project_id)); end if;
  if p_factory_job_id is not null then select class_id into v_class from public.creative_factory_jobs where id=p_factory_job_id; v_context_ok:=v_class=v_equipment.class_id and (public.dkv_is_factory_member(p_factory_job_id) or public.dkv_is_factory_teacher(p_factory_job_id)); end if;
  if not v_context_ok then raise exception 'Linked project or production job is not accessible'; end if;
  select coalesce(sum(l.units),0) into v_reserved from public.phase7_equipment_loans l where l.equipment_id=p_equipment_id and l.status in ('requested','approved','checked_out') and l.starts_at<p_due_at and l.due_at>p_starts_at;
  if v_reserved+p_units>v_equipment.quantity then raise exception 'Requested time conflicts with existing reservations'; end if;
  insert into public.phase7_equipment_loans(equipment_id,class_id,borrower_id,project_id,factory_job_id,units,starts_at,due_at,note)
    values(p_equipment_id,v_equipment.class_id,auth.uid(),p_project_id,p_factory_job_id,p_units,p_starts_at,p_due_at,coalesce(pg_catalog.btrim(p_note),'')) returning id into v_id;
  perform public.dkv_phase7_enqueue_notification(c.created_by,v_equipment.class_id,'equipment_request','Permintaan alat menunggu review','Ada permintaan peminjaman peralatan baru pada kelas.','/phase7') from public.classes c where c.id=v_equipment.class_id;
  return v_id;
end $$;
revoke all on function public.dkv_phase7_request_equipment(uuid,smallint,timestamptz,timestamptz,uuid,uuid,text) from public,anon;
grant execute on function public.dkv_phase7_request_equipment(uuid,smallint,timestamptz,timestamptz,uuid,uuid,text) to authenticated;

create or replace function public.dkv_phase7_equipment_action(p_loan_id uuid,p_action text,p_note text)
returns boolean language plpgsql security definer set search_path=''
as $$
declare v_loan public.phase7_equipment_loans%rowtype; v_equipment public.phase7_equipment%rowtype; v_reserved integer;
begin
  select * into v_loan from public.phase7_equipment_loans where id=p_loan_id for update;
  if not found or auth.role()<>'authenticated' or pg_catalog.char_length(p_note)>800 then raise exception 'Equipment loan was not found'; end if;
  if not public.dkv_phase7_feature_on('equipment_enabled') and p_action not in ('reject','return','cancel') then raise exception 'New equipment operations are disabled'; end if;
  select * into v_equipment from public.phase7_equipment where id=v_loan.equipment_id for update;
  if p_action in ('approve','reject','checkout') and not public.dkv_is_teacher(v_loan.class_id) then raise exception 'Supervisor access is required'; end if;
  if p_action='approve' then
    if v_loan.status<>'requested' or v_equipment.status<>'available' then raise exception 'Only an available request may be approved'; end if;
    select coalesce(sum(l.units),0) into v_reserved from public.phase7_equipment_loans l where l.equipment_id=v_loan.equipment_id and l.id<>v_loan.id and l.status in ('requested','approved','checked_out') and l.starts_at<v_loan.due_at and l.due_at>v_loan.starts_at;
    if v_reserved+v_loan.units>v_equipment.quantity then raise exception 'Equipment reservation now conflicts with another request'; end if;
    update public.phase7_equipment_loans set status='approved',approved_by=auth.uid(),condition_out=coalesce(pg_catalog.btrim(p_note),''),updated_at=pg_catalog.now() where id=v_loan.id;
  elsif p_action='reject' then
    if v_loan.status<>'requested' then raise exception 'Only a pending request can be rejected'; end if;
    update public.phase7_equipment_loans set status='rejected',approved_by=auth.uid(),condition_in=coalesce(pg_catalog.btrim(p_note),''),updated_at=pg_catalog.now() where id=v_loan.id;
  elsif p_action='checkout' then
    if v_loan.status<>'approved' then raise exception 'Only an approved loan can be checked out'; end if;
    update public.phase7_equipment_loans set status='checked_out',checked_out_at=pg_catalog.now(),updated_at=pg_catalog.now() where id=v_loan.id;
  elsif p_action='return' then
    if v_loan.status<>'checked_out' or (auth.uid()<>v_loan.borrower_id and not public.dkv_is_teacher(v_loan.class_id)) then raise exception 'Only the borrower or supervisor can return checked-out equipment'; end if;
    update public.phase7_equipment_loans set status='returned',condition_in=coalesce(pg_catalog.btrim(p_note),''),returned_at=pg_catalog.now(),updated_at=pg_catalog.now() where id=v_loan.id;
  elsif p_action='cancel' then
    if v_loan.status not in ('requested','approved') or (auth.uid()<>v_loan.borrower_id and not public.dkv_is_teacher(v_loan.class_id)) then raise exception 'Only the borrower or supervisor can cancel a pending/approved equipment loan'; end if;
    if auth.uid()=v_loan.borrower_id and v_loan.starts_at<pg_catalog.now()+interval '1 hour' then raise exception 'Student cancellations must be made at least one hour before pickup'; end if;
    update public.phase7_equipment_loans set status='cancelled',condition_in=coalesce(pg_catalog.btrim(p_note),''),updated_at=pg_catalog.now() where id=v_loan.id;
  else raise exception 'Unknown equipment action'; end if;
  return true;
end $$;
revoke all on function public.dkv_phase7_equipment_action(uuid,text,text) from public,anon;
grant execute on function public.dkv_phase7_equipment_action(uuid,text,text) to authenticated;

create or replace function public.dkv_phase7_save_studio(p_studio_id uuid,p_class_id uuid,p_name text,p_room text,p_capacity smallint,p_amenities jsonb,p_is_active boolean)
returns uuid language plpgsql security definer set search_path=''
as $$
declare v_id uuid;
begin
  if auth.role()<>'authenticated' or not public.dkv_is_teacher(p_class_id) or not public.dkv_phase7_feature_on('studio_booking_enabled') or p_capacity not between 1 and 100 or pg_catalog.char_length(pg_catalog.btrim(p_name)) not between 2 and 120 or pg_catalog.char_length(p_room)>80 or jsonb_typeof(p_amenities)<>'array' or jsonb_array_length(p_amenities)>30 or pg_catalog.pg_column_size(p_amenities)>8000 then raise exception 'Studio details are invalid or access is denied'; end if;
  if p_studio_id is null then insert into public.phase7_studios(class_id,name,room,capacity,amenities,is_active,created_by) values(p_class_id,pg_catalog.btrim(p_name),coalesce(pg_catalog.btrim(p_room),''),p_capacity,p_amenities,p_is_active,auth.uid()) returning id into v_id;
  else update public.phase7_studios set name=pg_catalog.btrim(p_name),room=coalesce(pg_catalog.btrim(p_room),''),capacity=p_capacity,amenities=p_amenities,is_active=p_is_active,updated_at=pg_catalog.now() where id=p_studio_id and class_id=p_class_id returning id into v_id; if v_id is null then raise exception 'Studio was not found in this class'; end if; end if;
  return v_id;
end $$;
revoke all on function public.dkv_phase7_save_studio(uuid,uuid,text,text,smallint,jsonb,boolean) from public,anon;
grant execute on function public.dkv_phase7_save_studio(uuid,uuid,text,text,smallint,jsonb,boolean) to authenticated;

create or replace function public.dkv_phase7_book_studio(p_studio_id uuid,p_starts_at timestamptz,p_ends_at timestamptz,p_attendee_count smallint,p_project_id uuid,p_factory_job_id uuid,p_purpose text,p_note text)
returns uuid language plpgsql security definer set search_path=''
as $$
declare v_studio public.phase7_studios%rowtype; v_id uuid; v_class uuid; v_context_ok boolean:=true; v_conflict boolean;
begin
  if auth.role()<>'authenticated' or not public.dkv_phase7_feature_on('studio_booking_enabled') then raise exception 'Studio booking is disabled'; end if;
  select * into v_studio from public.phase7_studios where id=p_studio_id for update;
  if not found or not v_studio.is_active or not (public.dkv_is_class_member(v_studio.class_id) or public.dkv_is_teacher(v_studio.class_id)) then raise exception 'Studio is not available to this account'; end if;
  if p_starts_at<pg_catalog.now() or p_ends_at<=p_starts_at or p_ends_at>p_starts_at+interval '6 hours' or p_starts_at>pg_catalog.now()+interval '90 days' or p_attendee_count not between 1 and v_studio.capacity or pg_catalog.char_length(pg_catalog.btrim(p_purpose)) not between 3 and 220 or pg_catalog.char_length(p_note)>1200 or (p_project_id is not null and p_factory_job_id is not null) then raise exception 'Booking time or details are invalid'; end if;
  if p_project_id is not null then select class_id into v_class from public.creative_projects where id=p_project_id; v_context_ok:=v_class=v_studio.class_id and (public.dkv_is_project_member(p_project_id) or public.dkv_is_project_teacher(p_project_id)); end if;
  if p_factory_job_id is not null then select class_id into v_class from public.creative_factory_jobs where id=p_factory_job_id; v_context_ok:=v_class=v_studio.class_id and (public.dkv_is_factory_member(p_factory_job_id) or public.dkv_is_factory_teacher(p_factory_job_id)); end if;
  if not v_context_ok then raise exception 'Linked project or production job is not accessible'; end if;
  select exists(select 1 from public.phase7_studio_bookings b where b.studio_id=p_studio_id and b.status in ('pending','approved') and b.starts_at<p_ends_at and b.ends_at>p_starts_at) into v_conflict;
  if v_conflict then raise exception 'Studio time conflicts with an existing booking request'; end if;
  insert into public.phase7_studio_bookings(studio_id,class_id,requested_by,project_id,factory_job_id,purpose,starts_at,ends_at,attendee_count,note)
    values(p_studio_id,v_studio.class_id,auth.uid(),p_project_id,p_factory_job_id,pg_catalog.btrim(p_purpose),p_starts_at,p_ends_at,p_attendee_count,coalesce(pg_catalog.btrim(p_note),'')) returning id into v_id;
  perform public.dkv_phase7_enqueue_notification(c.created_by,v_studio.class_id,'studio_request','Permintaan studio menunggu review','Ada permintaan booking ruang produksi baru pada kelas.','/phase7') from public.classes c where c.id=v_studio.class_id;
  return v_id;
end $$;
revoke all on function public.dkv_phase7_book_studio(uuid,timestamptz,timestamptz,smallint,uuid,uuid,text,text) from public,anon;
grant execute on function public.dkv_phase7_book_studio(uuid,timestamptz,timestamptz,smallint,uuid,uuid,text,text) to authenticated;

create or replace function public.dkv_phase7_review_booking(p_booking_id uuid,p_decision text,p_note text)
returns boolean language plpgsql security definer set search_path=''
as $$
declare v_booking public.phase7_studio_bookings%rowtype; v_conflict boolean;
begin
  select * into v_booking from public.phase7_studio_bookings where id=p_booking_id for update;
  if not found or auth.role()<>'authenticated' or not public.dkv_is_teacher(v_booking.class_id) or p_decision is null or p_decision not in ('approve','reject','complete') or pg_catalog.char_length(p_note)>1200 then raise exception 'Booking review is not permitted'; end if;
  if not public.dkv_phase7_feature_on('studio_booking_enabled') and p_decision='approve' then raise exception 'New studio approvals are disabled'; end if;
  if p_decision='approve' then
    if v_booking.status<>'pending' then raise exception 'Only a pending booking can be approved'; end if;
    perform 1 from public.phase7_studios where id=v_booking.studio_id for update;
    select exists(select 1 from public.phase7_studio_bookings b where b.studio_id=v_booking.studio_id and b.id<>v_booking.id and b.status in ('pending','approved') and b.starts_at<v_booking.ends_at and b.ends_at>v_booking.starts_at) into v_conflict;
    if v_conflict then raise exception 'Studio booking conflicts with another request'; end if;
    update public.phase7_studio_bookings set status='approved',reviewed_by=auth.uid(),reviewed_at=pg_catalog.now(),note=case when pg_catalog.btrim(p_note)='' then note else pg_catalog.btrim(p_note) end,updated_at=pg_catalog.now() where id=v_booking.id;
  elsif p_decision='reject' then
    if v_booking.status<>'pending' then raise exception 'Only a pending booking can be rejected'; end if;
    update public.phase7_studio_bookings set status='rejected',reviewed_by=auth.uid(),reviewed_at=pg_catalog.now(),note=case when pg_catalog.btrim(p_note)='' then note else pg_catalog.btrim(p_note) end,updated_at=pg_catalog.now() where id=v_booking.id;
  else
    if v_booking.status<>'approved' then raise exception 'Only an approved booking can be completed'; end if;
    update public.phase7_studio_bookings set status='completed',reviewed_by=auth.uid(),reviewed_at=pg_catalog.now(),updated_at=pg_catalog.now() where id=v_booking.id;
  end if;
  return true;
end $$;
revoke all on function public.dkv_phase7_review_booking(uuid,text,text) from public,anon;
grant execute on function public.dkv_phase7_review_booking(uuid,text,text) to authenticated;

create or replace function public.dkv_phase7_cancel_booking(p_booking_id uuid)
returns boolean language plpgsql security definer set search_path=''
as $$
declare v_booking public.phase7_studio_bookings%rowtype;
begin
  select * into v_booking from public.phase7_studio_bookings where id=p_booking_id for update;
  if not found or auth.role()<>'authenticated' then raise exception 'Booking was not found'; end if;
  if v_booking.status not in ('pending','approved') then raise exception 'Only a pending or future approved booking can be cancelled'; end if;
  if auth.uid()<>v_booking.requested_by and not public.dkv_is_teacher(v_booking.class_id) then raise exception 'Booking access is denied'; end if;
  if auth.uid()=v_booking.requested_by and v_booking.starts_at<pg_catalog.now()+interval '1 hour' then raise exception 'Student cancellations must be made at least one hour before start'; end if;
  update public.phase7_studio_bookings set status='cancelled',updated_at=pg_catalog.now() where id=v_booking.id;
  return true;
end $$;
revoke all on function public.dkv_phase7_cancel_booking(uuid) from public,anon;
grant execute on function public.dkv_phase7_cancel_booking(uuid) to authenticated;

create or replace function public.dkv_phase7_enqueue_notification(p_user_id uuid,p_class_id uuid,p_kind text,p_title text,p_body text,p_href text)
returns void language plpgsql security definer set search_path=''
as $$ begin
  if public.dkv_phase7_feature_on('notifications_enabled') and p_user_id is not null then
    insert into public.phase7_notifications(recipient_id,class_id,kind,title,body,href)
    values(p_user_id,p_class_id,pg_catalog.left(p_kind,50),pg_catalog.left(p_title,140),pg_catalog.left(p_body,600),pg_catalog.left(p_href,300));
  end if;
end $$;
revoke all on function public.dkv_phase7_enqueue_notification(uuid,uuid,text,text,text,text) from public,anon,authenticated;

create or replace function public.dkv_phase7_notify_certificate()
returns trigger language plpgsql security definer set search_path=''
as $$ begin perform public.dkv_phase7_enqueue_notification(new.student_id,new.class_id,'certificate','Sertifikat digital diterbitkan',new.title||' · kode '||new.credential_code,'/phase7'); return new; end $$;
create or replace function public.dkv_phase7_notify_competition_result()
returns trigger language plpgsql security definer set search_path=''
as $$ begin
  if new.status is distinct from old.status and new.status in ('shortlisted','awarded','not_selected') then
    perform public.dkv_phase7_enqueue_notification(new.student_id,new.class_id,'competition_result','Hasil kompetisi diperbarui',new.title||' · '||case new.status when 'awarded' then 'mendapat penghargaan' when 'shortlisted' then 'masuk daftar finalis' else 'telah dinilai' end,'/phase7');
  end if;
  return new;
end $$;
create or replace function public.dkv_phase7_notify_equipment_loan()
returns trigger language plpgsql security definer set search_path=''
as $$ begin
  if new.status is distinct from old.status then
    perform public.dkv_phase7_enqueue_notification(new.borrower_id,new.class_id,'equipment_'||new.status,'Pembaruan peminjaman alat','Status permintaan alat berubah menjadi '||new.status||'.','/phase7');
  end if;
  return new;
end $$;
create or replace function public.dkv_phase7_notify_studio_booking()
returns trigger language plpgsql security definer set search_path=''
as $$ begin
  if new.status is distinct from old.status then
    perform public.dkv_phase7_enqueue_notification(new.requested_by,new.class_id,'studio_'||new.status,'Pembaruan booking studio','Booking studio berubah menjadi '||new.status||'.','/phase7');
  end if;
  return new;
end $$;
drop trigger if exists phase7_certificate_notify on public.phase7_certificates;
create trigger phase7_certificate_notify after insert on public.phase7_certificates for each row execute function public.dkv_phase7_notify_certificate();
drop trigger if exists phase7_competition_result_notify on public.phase7_competition_entries;
create trigger phase7_competition_result_notify after update of status on public.phase7_competition_entries for each row execute function public.dkv_phase7_notify_competition_result();
drop trigger if exists phase7_equipment_loan_notify on public.phase7_equipment_loans;
create trigger phase7_equipment_loan_notify after update of status on public.phase7_equipment_loans for each row execute function public.dkv_phase7_notify_equipment_loan();
drop trigger if exists phase7_studio_booking_notify on public.phase7_studio_bookings;
create trigger phase7_studio_booking_notify after update of status on public.phase7_studio_bookings for each row execute function public.dkv_phase7_notify_studio_booking();
revoke all on function public.dkv_phase7_notify_certificate(),public.dkv_phase7_notify_competition_result(),public.dkv_phase7_notify_equipment_loan(),public.dkv_phase7_notify_studio_booking() from public,anon,authenticated;

create or replace function public.dkv_phase7_mark_notifications_read(p_notification_ids uuid[])
returns integer language plpgsql security definer set search_path=''
as $$ declare v_count integer; begin
  if auth.role()<>'authenticated' or coalesce(pg_catalog.cardinality(p_notification_ids),0)>100 then raise exception 'Notification update is invalid'; end if;
  update public.phase7_notifications set read_at=pg_catalog.now() where recipient_id=auth.uid() and id=any(p_notification_ids) and read_at is null;
  get diagnostics v_count=row_count; return v_count;
end $$;
revoke all on function public.dkv_phase7_mark_notifications_read(uuid[]) from public,anon;
grant execute on function public.dkv_phase7_mark_notifications_read(uuid[]) to authenticated;

create or replace function public.dkv_phase7_update_setting(p_key text,p_value jsonb)
returns boolean language plpgsql security definer set search_path=''
as $$
declare v_old jsonb;
begin
  if auth.role()<>'authenticated' or public.dkv_current_role()<>'admin' then raise exception 'Administrator access is required'; end if;
  if p_key not in ('ai_tutor_enabled','career_simulator_enabled','freelance_simulator_enabled','competitions_enabled','certificates_enabled','competency_analytics_enabled','teacher_reports_enabled','achievement_dashboard_enabled','equipment_enabled','studio_booking_enabled','notifications_enabled','maintenance_message') then raise exception 'Unknown system setting'; end if;
  if p_key='maintenance_message' then
    if jsonb_typeof(p_value)<>'string' or pg_catalog.char_length(p_value #>> '{}')>500 then raise exception 'Maintenance message is invalid'; end if;
  elsif jsonb_typeof(p_value)<>'boolean' then raise exception 'Feature flags must be boolean'; end if;
  select setting_value into v_old from public.phase7_system_settings where setting_key=p_key for update;
  insert into public.phase7_system_settings(setting_key,setting_value,updated_by,updated_at) values(p_key,p_value,auth.uid(),pg_catalog.now())
    on conflict(setting_key) do update set setting_value=excluded.setting_value,updated_by=excluded.updated_by,updated_at=excluded.updated_at;
  insert into public.phase7_admin_audit(actor_id,action,target,details) values(auth.uid(),'update_setting',p_key,jsonb_build_object('before',v_old,'after',p_value));
  return true;
end $$;
revoke all on function public.dkv_phase7_update_setting(text,jsonb) from public,anon;
grant execute on function public.dkv_phase7_update_setting(text,jsonb) to authenticated;

create or replace function public.dkv_phase7_competency_analytics(p_class_id uuid,p_student_id uuid default null)
returns table(student_id uuid,full_name text,competency_code text,competency_title text,academy_code text,source_type text,score numeric,mastery_level smallint,reviewed_at timestamptz)
language plpgsql stable security definer set search_path=''
as $$
declare v_teacher boolean;
begin
  if auth.role()<>'authenticated' or not public.dkv_phase7_feature_on('competency_analytics_enabled') then raise exception 'Competency analytics are disabled or sign-in is required'; end if;
  v_teacher:=public.dkv_is_teacher(p_class_id);
  if (not v_teacher and (not public.dkv_is_class_member(p_class_id) or (p_student_id is not null and p_student_id<>auth.uid()))) then raise exception 'Class analytics are not available'; end if;
  return query
  select a.student_id,pr.full_name,a.competency_code,co.title,a.academy_code,a.source_type,a.score,a.mastery_level,a.reviewed_at
    from public.lms_competency_assessments a join public.profiles pr on pr.id=a.student_id
    join public.dkv_competency_catalog co on co.code=a.competency_code and co.academy_code=a.academy_code
    where a.class_id=p_class_id and (v_teacher or a.student_id=auth.uid()) and (p_student_id is null or a.student_id=p_student_id)
  union all
  select m.user_id,pr.full_name,'project:'||p.project_type,'Project outcome · '||p.title,'creative-project','project-'||a.scope,a.score,
    greatest(1,least(4,ceil(a.score/25.0)::integer))::smallint,a.reviewed_at
    from public.creative_project_assessments a join public.creative_projects p on p.id=a.project_id and p.class_id=a.class_id
    join public.creative_project_members m on m.project_id=p.id and m.class_id=p.class_id and (a.scope='team' or m.user_id=a.student_id)
    join public.class_memberships cm on cm.class_id=m.class_id and cm.user_id=m.user_id
    join public.profiles pr on pr.id=m.user_id
    where a.class_id=p_class_id and (v_teacher or m.user_id=auth.uid()) and (p_student_id is null or m.user_id=p_student_id)
  union all
  select t.user_id,pr.full_name,'factory:'||j.service_type,'Factory outcome · '||j.title,'teaching-factory',e.scope,
    (case when e.scope='individual' then coalesce(e.contribution_score,e.quality_score) else e.quality_score end)*20,
    greatest(1,least(4,ceil((case when e.scope='individual' then coalesce(e.contribution_score,e.quality_score) else e.quality_score end)::numeric)::integer))::smallint,e.reviewed_at
    from public.creative_factory_evaluations e join public.creative_factory_jobs j on j.id=e.job_id and j.class_id=e.class_id
    join public.creative_factory_team t on t.job_id=j.id and t.class_id=j.class_id and (e.scope='team' or t.user_id=e.student_id)
    join public.class_memberships cm on cm.class_id=t.class_id and cm.user_id=t.user_id
    join public.profiles pr on pr.id=t.user_id
    where e.class_id=p_class_id and (v_teacher or t.user_id=auth.uid()) and (p_student_id is null or t.user_id=p_student_id);
end $$;
revoke all on function public.dkv_phase7_competency_analytics(uuid,uuid) from public,anon;
grant execute on function public.dkv_phase7_competency_analytics(uuid,uuid) to authenticated;

create or replace function public.dkv_phase7_teacher_report(p_class_id uuid)
returns jsonb language plpgsql stable security definer set search_path=''
as $$
declare v_students jsonb; v_class_name text; v_member_count bigint; v_project_count bigint; v_completed_count bigint; v_portfolio_count bigint; v_cert_count bigint; v_competency_count bigint; v_competency_avg numeric; v_factory_count bigint; v_competition_count bigint;
begin
  if auth.role()<>'authenticated' or not public.dkv_is_teacher(p_class_id) or not public.dkv_phase7_feature_on('teacher_reports_enabled') then raise exception 'Teacher report access is denied'; end if;
  select c.name into v_class_name from public.classes c where c.id=p_class_id;
  select count(*) into v_member_count from public.class_memberships cm join public.profiles pr on pr.id=cm.user_id where cm.class_id=p_class_id and pr.role='siswa';
  select count(*),count(*) filter(where p.status in ('completed','archived')) into v_project_count,v_completed_count from public.creative_projects p where p.class_id=p_class_id;
  select count(*) into v_portfolio_count from public.portfolio_items i where i.class_id=p_class_id and i.status in ('approved','published');
  select count(*) into v_cert_count from public.phase7_certificates c where c.class_id=p_class_id and c.status='active';
  select count(*),coalesce(round(avg(a.score),1),0) into v_competency_count,v_competency_avg from public.lms_competency_assessments a where a.class_id=p_class_id;
  select count(*) into v_factory_count from public.creative_factory_jobs j where j.class_id=p_class_id and j.status in ('evaluated','closed');
  select count(*) into v_competition_count from public.phase7_competition_entries e where e.class_id=p_class_id;
  select coalesce(jsonb_agg(jsonb_build_object(
    'user_id',s.user_id,'full_name',s.full_name,'competency_evidence',s.competency_evidence,'competency_average',s.competency_average,
    'project_contributions',s.project_contributions,'approved_portfolio_items',s.portfolio_items,'certificates',s.certificates,
    'competition_entries',s.competition_entries,'career_scenarios',s.career_scenarios,'freelance_simulations',s.freelance_simulations
  ) order by s.full_name),'[]'::jsonb) into v_students
  from (
    select cm.user_id,pr.full_name,
      (select count(*) from public.lms_competency_assessments a where a.class_id=p_class_id and a.student_id=cm.user_id) as competency_evidence,
      (select coalesce(round(avg(a.score),1),0) from public.lms_competency_assessments a where a.class_id=p_class_id and a.student_id=cm.user_id) as competency_average,
      (select count(distinct m.project_id) from public.creative_project_members m join public.creative_projects p on p.id=m.project_id and p.class_id=m.class_id where m.class_id=p_class_id and m.user_id=cm.user_id) as project_contributions,
      (select count(*) from public.portfolio_items i where i.class_id=p_class_id and i.student_id=cm.user_id and i.status in ('approved','published')) as portfolio_items,
      (select count(*) from public.phase7_certificates c where c.class_id=p_class_id and c.student_id=cm.user_id and c.status='active') as certificates,
      (select count(*) from public.phase7_competition_entries e where e.class_id=p_class_id and e.student_id=cm.user_id) as competition_entries,
      (select count(*) from public.phase7_career_attempts ca where ca.class_id=p_class_id and ca.user_id=cm.user_id) as career_scenarios,
      (select count(*) from public.phase7_freelance_runs fr where fr.class_id=p_class_id and fr.user_id=cm.user_id) as freelance_simulations
    from public.class_memberships cm join public.profiles pr on pr.id=cm.user_id where cm.class_id=p_class_id and pr.role='siswa'
  ) s;
  return jsonb_build_object('class_name',coalesce(v_class_name,''),'generated_at',pg_catalog.now(),'student_count',v_member_count,'project_count',v_project_count,
    'completed_projects',v_completed_count,'approved_portfolios',v_portfolio_count,'certificate_count',v_cert_count,'competency_evidence_count',v_competency_count,
    'competency_average',v_competency_avg,'factory_jobs_evaluated',v_factory_count,'competition_entries',v_competition_count,'students',coalesce(v_students,'[]'::jsonb));
end $$;
revoke all on function public.dkv_phase7_teacher_report(uuid) from public,anon;
grant execute on function public.dkv_phase7_teacher_report(uuid) to authenticated;

create or replace function public.dkv_phase7_admin_overview()
returns jsonb language plpgsql stable security definer set search_path=''
as $$ begin
  if auth.role()<>'authenticated' or public.dkv_current_role()<>'admin' then raise exception 'Administrator access is required'; end if;
  return jsonb_build_object('profiles',(select count(*) from public.profiles),'classes',(select count(*) from public.classes),
    'tutor_sessions',(select count(*) from public.phase7_ai_tutor_sessions),'competition_entries',(select count(*) from public.phase7_competition_entries),
    'certificates',(select count(*) from public.phase7_certificates),'equipment',(select count(*) from public.phase7_equipment),
    'studio_bookings',(select count(*) from public.phase7_studio_bookings),'unread_notifications',(select count(*) from public.phase7_notifications where read_at is null));
end $$;
revoke all on function public.dkv_phase7_admin_overview() from public,anon;
grant execute on function public.dkv_phase7_admin_overview() to authenticated;

create or replace function public.dkv_phase7_updated_at()
returns trigger language plpgsql set search_path=''
as $$ begin new.updated_at:=pg_catalog.now(); return new; end $$;
drop trigger if exists phase7_ai_tutor_session_updated_at on public.phase7_ai_tutor_sessions;
create trigger phase7_ai_tutor_session_updated_at before update on public.phase7_ai_tutor_sessions for each row execute function public.dkv_phase7_updated_at();
drop trigger if exists phase7_competition_updated_at on public.phase7_competitions;
create trigger phase7_competition_updated_at before update on public.phase7_competitions for each row execute function public.dkv_phase7_updated_at();
drop trigger if exists phase7_equipment_updated_at on public.phase7_equipment;
create trigger phase7_equipment_updated_at before update on public.phase7_equipment for each row execute function public.dkv_phase7_updated_at();
drop trigger if exists phase7_studio_updated_at on public.phase7_studios;
create trigger phase7_studio_updated_at before update on public.phase7_studios for each row execute function public.dkv_phase7_updated_at();
revoke all on function public.dkv_phase7_updated_at() from public,anon,authenticated;

create or replace function public.dkv_phase7_studio_availability(p_class_id uuid,p_from timestamptz,p_to timestamptz)
returns table(studio_id uuid,starts_at timestamptz,ends_at timestamptz,status text)
language plpgsql stable security definer set search_path=''
as $$
begin
  if auth.role()<>'authenticated' or not public.dkv_phase7_can_access_class(p_class_id) or p_to<=p_from or p_to>p_from+interval '31 days' then raise exception 'Studio availability query is invalid or access is denied'; end if;
  return query select b.studio_id,b.starts_at,b.ends_at,b.status from public.phase7_studio_bookings b
    where b.class_id=p_class_id and b.status in ('pending','approved') and b.starts_at<p_to and b.ends_at>p_from
    order by b.starts_at;
end $$;
revoke all on function public.dkv_phase7_studio_availability(uuid,timestamptz,timestamptz) from public,anon;
grant execute on function public.dkv_phase7_studio_availability(uuid,timestamptz,timestamptz) to authenticated;

-- Expected student/teacher data never become public through this migration. Public certificate
-- verification is intentionally out of scope until consent, revocation, and privacy UX are designed.
