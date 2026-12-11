-- DKV CREATIVE STUDIO · React Phase 1 starter schema
-- Review on a staging project before production. Do NOT apply blindly to a legacy project.
-- The React app depends on these columns and RLS policies. Supabase Auth remains the identity provider.

create extension if not exists pgcrypto;
do $$ begin create type public.dkv_role as enum ('admin','guru','siswa');
exception when duplicate_object then null; end $$;

create table if not exists public.roles (
  role public.dkv_role primary key,
  label text not null unique,
  description text not null default '',
  created_at timestamptz not null default now()
);
insert into public.roles(role,label,description) values
  ('admin','Super Admin','Mengelola akun, role, konfigurasi, kelas, dan audit platform.'),
  ('guru','Guru','Mengelola kelas, pembelajaran, asesmen, dan portofolio sesuai kelas.'),
  ('siswa','Siswa','Mengakses pembelajaran dan karya sesuai enrollment.')
on conflict (role) do update set label=excluded.label,description=excluded.description;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  role public.dkv_role not null default 'siswa' references public.roles(role),
  avatar_path text,
  school_name text,
  bio text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_full_name_length check (char_length(full_name) <= 100),
  constraint profiles_school_name_length check (char_length(school_name) <= 140),
  constraint profiles_bio_length check (char_length(bio) <= 1000)
);

create table if not exists public.classes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  school_name text not null default '',
  created_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint classes_name_length check (char_length(trim(name)) between 2 and 80),
  constraint classes_school_length check (char_length(school_name) <= 140)
);

create table if not exists public.class_memberships (
  class_id uuid not null references public.classes(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (class_id, user_id)
);

create table if not exists public.learning_materials (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  title text not null,
  description text not null default '',
  storage_path text,
  created_by uuid not null references public.profiles(id) on delete restrict,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  constraint learning_materials_title_length check (char_length(trim(title)) between 1 and 160)
);

create table if not exists public.video_resources (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  provider text not null,
  provider_video_id text not null,
  title text not null,
  verified_at timestamptz,
  created_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  unique (provider, provider_video_id),
  constraint video_provider_allowlist check (provider in ('youtube'))
);

create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  title text not null,
  instructions text not null default '',
  due_at timestamptz,
  created_by uuid not null references public.profiles(id) on delete restrict,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint assignments_title_length check (char_length(trim(title)) between 1 and 160)
);

create table if not exists public.submissions (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.assignments(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  storage_path text,
  note text not null default '',
  submitted_at timestamptz not null default now(),
  score numeric(5,2),
  feedback text not null default '',
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  unique (assignment_id, student_id),
  constraint submissions_score_range check (score is null or score between 0 and 100)
);

create table if not exists public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.assignments(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  answers jsonb not null default '{}'::jsonb,
  score numeric(5,2),
  reviewed_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint quiz_attempts_score_range check (score is null or score between 0 and 100)
);

create table if not exists public.course_progress (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  module_key text not null,
  progress_percent numeric(5,2) not null default 0,
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (class_id, student_id, module_key),
  constraint course_progress_percent check (progress_percent between 0 and 100)
);

create table if not exists public.portfolio_items (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  class_id uuid references public.classes(id) on delete set null,
  title text not null,
  description text not null default '',
  storage_path text,
  status text not null default 'draft',
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint portfolio_items_status check (status in ('draft','pending','approved','rejected','published'))
);

create index if not exists class_memberships_user_idx on public.class_memberships(user_id);
create index if not exists classes_created_by_idx on public.classes(created_by);
create index if not exists learning_materials_class_published_idx on public.learning_materials(class_id,published);
create index if not exists assignments_class_due_idx on public.assignments(class_id,due_at);
create index if not exists submissions_student_idx on public.submissions(student_id,submitted_at desc);
create index if not exists course_progress_student_idx on public.course_progress(student_id,updated_at desc);
create index if not exists portfolio_items_student_status_idx on public.portfolio_items(student_id,status);

create or replace function public.dkv_current_role()
returns public.dkv_role language sql stable security definer set search_path = ''
as $$ select role from public.profiles where id = auth.uid() $$;

create or replace function public.dkv_is_teacher(target_class uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select public.dkv_current_role() = 'admin'
  or (public.dkv_current_role() = 'guru' and (
    exists (select 1 from public.classes c where c.id = target_class and c.created_by = auth.uid())
    or exists (select 1 from public.class_memberships cm where cm.class_id = target_class and cm.user_id = auth.uid())
  ))
$$;

create or replace function public.dkv_is_class_member(target_class uuid)
returns boolean language sql stable security definer set search_path = ''
as $$ select exists(select 1 from public.class_memberships cm where cm.class_id=target_class and cm.user_id=auth.uid()) $$;
revoke all on function public.dkv_current_role() from public,anon;
revoke all on function public.dkv_is_teacher(uuid) from public,anon;
revoke all on function public.dkv_is_class_member(uuid) from public,anon;
grant execute on function public.dkv_current_role() to authenticated,service_role;
grant execute on function public.dkv_is_teacher(uuid) to authenticated,service_role;
grant execute on function public.dkv_is_class_member(uuid) to authenticated,service_role;

-- Role changes are performed only through the trusted Edge Function. The advisory lock
-- makes last-admin protection atomic even if two admins submit demotions concurrently.
create or replace function public.dkv_admin_set_role(p_target_user_id uuid, p_target_role public.dkv_role, p_actor_id uuid)
returns void language plpgsql security definer set search_path = ''
as $$
declare existing_role public.dkv_role; admin_count bigint;
begin
  if coalesce(auth.role(),'') <> 'service_role' then raise exception 'Service-side role management only'; end if;
  if p_target_user_id is null or p_actor_id is null or p_target_role is null then raise exception 'Role change arguments are required'; end if;
  if p_target_user_id = p_actor_id then raise exception 'An administrator cannot change their own role'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('dkv_admin_role_guard',0));
  if not exists(select 1 from public.profiles p where p.id=p_actor_id and p.role='admin') then
    raise exception 'Acting account is not a Super Admin';
  end if;
  select p.role into existing_role from public.profiles p where p.id=p_target_user_id;
  if not found then raise exception 'Target profile does not exist'; end if;
  if existing_role='admin' and p_target_role <> 'admin' then
    select count(*) into admin_count from public.profiles p where p.role='admin';
    if admin_count <= 1 then raise exception 'The last Super Admin cannot be demoted'; end if;
  end if;
  update public.profiles p set role=p_target_role where p.id=p_target_user_id;
end $$;
revoke all on function public.dkv_admin_set_role(uuid,public.dkv_role,uuid) from public,anon,authenticated;
grant execute on function public.dkv_admin_set_role(uuid,public.dkv_role,uuid) to service_role;

create or replace function public.dkv_validate_class_owner()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare owner_role public.dkv_role;
begin
  if auth.role() = 'authenticated' then
    if tg_op='UPDATE' and new.created_by is distinct from old.created_by and public.dkv_current_role() is distinct from 'admin' then
      raise exception 'Only an administrator can transfer class ownership';
    end if;
    select p.role into owner_role from public.profiles p where p.id=new.created_by;
    if owner_role is null or owner_role not in ('admin','guru') then raise exception 'A class owner must have a teacher or administrator role'; end if;
    if public.dkv_current_role() is distinct from 'admin' and new.created_by<>auth.uid() then
      raise exception 'Teachers may create classes only under their own account';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists classes_owner_guard on public.classes;
create trigger classes_owner_guard before insert or update on public.classes
for each row execute function public.dkv_validate_class_owner();

create or replace function public.dkv_guard_profile_update()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if auth.role() = 'authenticated' then
    if new.id <> old.id then raise exception 'Profile identity cannot be changed'; end if;
    if new.role is distinct from old.role then raise exception 'Role changes are restricted to trusted server-side admin operations'; end if;
    if new.created_at is distinct from old.created_at then raise exception 'Profile creation time cannot be changed'; end if;
    if public.dkv_current_role() is distinct from 'admin' and new.school_name is distinct from old.school_name then
      raise exception 'Only an administrator can change school assignment';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists profiles_guard_update on public.profiles;
create trigger profiles_guard_update before update on public.profiles
for each row execute function public.dkv_guard_profile_update();

create or replace function public.dkv_validate_class_membership()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare target_role public.dkv_role;
begin
  if auth.role() = 'authenticated' then
    if not public.dkv_is_teacher(new.class_id) then raise exception 'Only a teacher or administrator for this class may add members'; end if;
    select role into target_role from public.profiles where id=new.user_id;
    if target_role is null then raise exception 'Target profile does not exist'; end if;
    if public.dkv_current_role() is distinct from 'admin' and target_role is distinct from 'siswa' then raise exception 'Teachers may enroll student accounts only'; end if;
  end if;
  return new;
end $$;
drop trigger if exists class_memberships_insert_guard on public.class_memberships;
create trigger class_memberships_insert_guard before insert on public.class_memberships
for each row execute function public.dkv_validate_class_membership();

create or replace function public.dkv_validate_class_membership_delete()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare target_role public.dkv_role;
begin
  if auth.role()='authenticated' and public.dkv_current_role() is distinct from 'admin' then
    select p.role into target_role from public.profiles p where p.id=old.user_id;
    if target_role is distinct from 'siswa' then raise exception 'Only an administrator can remove teacher/staff class membership'; end if;
  end if;
  return old;
end $$;
drop trigger if exists class_memberships_delete_guard on public.class_memberships;
create trigger class_memberships_delete_guard before delete on public.class_memberships
for each row execute function public.dkv_validate_class_membership_delete();

create or replace function public.dkv_guard_class_content_creator()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if auth.role()='authenticated' then
    if tg_op='UPDATE' and new.created_by is distinct from old.created_by then raise exception 'Content author cannot be reassigned'; end if;
    if new.created_by<>auth.uid() or not public.dkv_is_teacher(new.class_id) then
      raise exception 'Content must be created by an assigned teacher or administrator';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists learning_materials_creator_guard on public.learning_materials;
create trigger learning_materials_creator_guard before insert or update on public.learning_materials
for each row execute function public.dkv_guard_class_content_creator();
drop trigger if exists video_resources_creator_guard on public.video_resources;
create trigger video_resources_creator_guard before insert or update on public.video_resources
for each row execute function public.dkv_guard_class_content_creator();
drop trigger if exists assignments_creator_guard on public.assignments;
create trigger assignments_creator_guard before insert or update on public.assignments
for each row execute function public.dkv_guard_class_content_creator();

create or replace function public.dkv_guard_submission()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare actor_role public.dkv_role; target_class uuid; target_published boolean;
begin
  if auth.role() <> 'authenticated' then return new; end if;
  actor_role := public.dkv_current_role();
  if tg_op='INSERT' then
    if actor_role is distinct from 'siswa' or new.student_id<>auth.uid() then raise exception 'Students may submit only their own work'; end if;
    select a.class_id,a.published into target_class,target_published from public.assignments a where a.id=new.assignment_id;
    if not found or target_published is distinct from true or not public.dkv_is_class_member(target_class) then
      raise exception 'Submission requires a published assignment in an enrolled class';
    end if;
    if new.score is not null or new.feedback<>'' or new.reviewed_by is not null or new.reviewed_at is not null then
      raise exception 'Students cannot submit teacher review fields';
    end if;
    return new;
  end if;
  if new.id is distinct from old.id or new.assignment_id is distinct from old.assignment_id or new.student_id is distinct from old.student_id then
    raise exception 'Submission identity cannot be changed';
  end if;
  select a.class_id into target_class from public.assignments a where a.id=old.assignment_id;
  if actor_role in ('admin','guru') and public.dkv_is_teacher(target_class) then
    if new.score is distinct from old.score or new.feedback is distinct from old.feedback or new.reviewed_by is distinct from old.reviewed_by or new.reviewed_at is distinct from old.reviewed_at then
      new.reviewed_by := auth.uid();
      new.reviewed_at := coalesce(new.reviewed_at,pg_catalog.now());
    end if;
    return new;
  end if;
  if actor_role='siswa' and old.student_id=auth.uid() then
    if old.reviewed_by is not null or old.reviewed_at is not null then raise exception 'Reviewed submissions cannot be edited by students'; end if;
    if new.score is distinct from old.score or new.feedback is distinct from old.feedback or new.reviewed_by is distinct from old.reviewed_by or new.reviewed_at is distinct from old.reviewed_at or new.submitted_at is distinct from old.submitted_at then
      raise exception 'Students cannot modify scores, feedback, or review metadata';
    end if;
    return new;
  end if;
  raise exception 'Submission update is not permitted';
end $$;
drop trigger if exists submissions_guard on public.submissions;
create trigger submissions_guard before insert or update on public.submissions
for each row execute function public.dkv_guard_submission();

create or replace function public.dkv_guard_quiz_attempt()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare actor_role public.dkv_role; target_class uuid; assignment_published boolean;
begin
  if auth.role() <> 'authenticated' then return new; end if;
  actor_role := public.dkv_current_role();
  if tg_op='INSERT' then
    if actor_role is distinct from 'siswa' or new.student_id<>auth.uid() then raise exception 'Students may create only their own quiz attempts'; end if;
    select a.class_id,a.published into target_class,assignment_published from public.assignments a where a.id=new.assignment_id;
    if not found or assignment_published is distinct from true or not public.dkv_is_class_member(target_class) then
      raise exception 'Quiz attempt requires a published assignment in an enrolled class';
    end if;
    if new.score is not null or new.reviewed_by is not null then raise exception 'Students cannot submit quiz review fields'; end if;
    return new;
  end if;
  if new.id is distinct from old.id or new.assignment_id is distinct from old.assignment_id or new.student_id is distinct from old.student_id or new.created_at is distinct from old.created_at then
    raise exception 'Quiz attempt identity cannot be changed';
  end if;
  select a.class_id into target_class from public.assignments a where a.id=old.assignment_id;
  if actor_role in ('admin','guru') and public.dkv_is_teacher(target_class) then
    if new.score is distinct from old.score or new.reviewed_by is distinct from old.reviewed_by then new.reviewed_by:=auth.uid(); end if;
    return new;
  end if;
  if actor_role='siswa' and old.student_id=auth.uid() then
    if old.reviewed_by is not null then raise exception 'Reviewed quiz attempts cannot be edited by students'; end if;
    if new.score is distinct from old.score or new.reviewed_by is distinct from old.reviewed_by then raise exception 'Students cannot modify quiz scores or review metadata'; end if;
    return new;
  end if;
  raise exception 'Quiz attempt update is not permitted';
end $$;
drop trigger if exists quiz_attempts_guard on public.quiz_attempts;
create trigger quiz_attempts_guard before insert or update on public.quiz_attempts
for each row execute function public.dkv_guard_quiz_attempt();

create or replace function public.dkv_guard_course_progress()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare actor_role public.dkv_role;
begin
  if auth.role() <> 'authenticated' then return new; end if;
  actor_role := public.dkv_current_role();
  if tg_op='INSERT' then
    if actor_role='siswa' and new.student_id=auth.uid() and public.dkv_is_class_member(new.class_id) then return new; end if;
    if actor_role in ('admin','guru') and public.dkv_is_teacher(new.class_id) then return new; end if;
    raise exception 'Progress must belong to an enrolled student or be managed by the class teacher';
  end if;
  if new.id is distinct from old.id or new.class_id is distinct from old.class_id or new.student_id is distinct from old.student_id or new.module_key is distinct from old.module_key then
    raise exception 'Course progress identity cannot be changed';
  end if;
  if actor_role='siswa' and old.student_id=auth.uid() and public.dkv_is_class_member(old.class_id) then return new; end if;
  if actor_role in ('admin','guru') and public.dkv_is_teacher(old.class_id) then return new; end if;
  raise exception 'Course progress update is not permitted';
end $$;
drop trigger if exists course_progress_guard on public.course_progress;
create trigger course_progress_guard before insert or update on public.course_progress
for each row execute function public.dkv_guard_course_progress();

create or replace function public.dkv_guard_portfolio_item()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare actor_role public.dkv_role;
begin
  if auth.role() <> 'authenticated' then return new; end if;
  actor_role := public.dkv_current_role();
  if tg_op='INSERT' then
    if actor_role='siswa' and new.student_id=auth.uid()
      and (new.status='draft' or (new.status='pending' and new.class_id is not null and public.dkv_is_class_member(new.class_id)))
      and new.reviewed_by is null and new.reviewed_at is null and new.published_at is null
      and (new.class_id is null or public.dkv_is_class_member(new.class_id)) then return new; end if;
    raise exception 'A student may submit only their own unpublished portfolio draft for review';
  end if;
  if new.id is distinct from old.id or new.student_id is distinct from old.student_id or new.created_at is distinct from old.created_at then
    raise exception 'Portfolio owner and identity cannot be changed';
  end if;
  if new.class_id is distinct from old.class_id and not (
    actor_role='siswa' and old.student_id=auth.uid() and old.status='draft' and new.status='draft'
    and (new.class_id is null or public.dkv_is_class_member(new.class_id))
  ) then raise exception 'Portfolio class can be assigned only by its owner while in draft'; end if;
  if actor_role='siswa' and old.student_id=auth.uid() then
    if old.status not in ('draft','rejected','pending') or new.status not in ('draft','rejected','pending') then
      raise exception 'Students cannot approve or publish portfolio work';
    end if;
    if new.status='pending' and (new.class_id is null or not public.dkv_is_class_member(new.class_id)) then
      raise exception 'A portfolio must be assigned to an enrolled class before review';
    end if;
    if old.status='rejected' and new.status in ('draft','pending') then
      new.reviewed_by:=null; new.reviewed_at:=null; new.published_at:=null;
    elsif new.reviewed_by is distinct from old.reviewed_by or new.reviewed_at is distinct from old.reviewed_at or new.published_at is distinct from old.published_at then
      raise exception 'Students cannot modify review or publication metadata';
    end if;
    return new;
  end if;
  if actor_role in ('admin','guru') and old.class_id is not null and public.dkv_is_teacher(old.class_id) then
    if old.status='pending' and new.status in ('approved','rejected') then
      new.reviewed_by:=auth.uid(); new.reviewed_at:=coalesce(new.reviewed_at,pg_catalog.now()); new.published_at:=null;
      return new;
    end if;
    if old.status='approved' and new.status='published' and old.reviewed_by is not null then
      new.reviewed_by:=old.reviewed_by; new.reviewed_at:=old.reviewed_at; new.published_at:=coalesce(new.published_at,pg_catalog.now());
      return new;
    end if;
    raise exception 'Teacher review must follow pending → approved/rejected → published';
  end if;
  raise exception 'Portfolio update is not permitted';
end $$;
drop trigger if exists portfolio_items_guard on public.portfolio_items;
create trigger portfolio_items_guard before insert or update on public.portfolio_items
for each row execute function public.dkv_guard_portfolio_item();

create or replace function public.dkv_touch_updated_at()
returns trigger language plpgsql as $$ begin new.updated_at = now(); return new; end $$;
drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at before update on public.profiles for each row execute function public.dkv_touch_updated_at();
drop trigger if exists classes_updated_at on public.classes;
create trigger classes_updated_at before update on public.classes for each row execute function public.dkv_touch_updated_at();
drop trigger if exists assignments_updated_at on public.assignments;
create trigger assignments_updated_at before update on public.assignments for each row execute function public.dkv_touch_updated_at();
drop trigger if exists course_progress_updated_at on public.course_progress;
create trigger course_progress_updated_at before update on public.course_progress for each row execute function public.dkv_touch_updated_at();
drop trigger if exists portfolio_items_updated_at on public.portfolio_items;
create trigger portfolio_items_updated_at before update on public.portfolio_items for each row execute function public.dkv_touch_updated_at();

create or replace function public.dkv_create_profile_for_auth_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles(id,full_name,role)
  values(new.id,coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'),''),''),'siswa')
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists dkv_on_auth_user_created on auth.users;
create trigger dkv_on_auth_user_created after insert on auth.users
for each row execute function public.dkv_create_profile_for_auth_user();

alter table public.roles enable row level security;
alter table public.profiles enable row level security;
alter table public.classes enable row level security;
alter table public.class_memberships enable row level security;
alter table public.learning_materials enable row level security;
alter table public.video_resources enable row level security;
alter table public.assignments enable row level security;
alter table public.submissions enable row level security;
alter table public.quiz_attempts enable row level security;
alter table public.course_progress enable row level security;
alter table public.portfolio_items enable row level security;

-- Roles are descriptive. Role assignment is protected by a profile guard and server credentials.
drop policy if exists roles_read_authenticated on public.roles;
create policy roles_read_authenticated on public.roles for select to authenticated using (true);

-- Profiles: own profile, same-class profiles for a teacher, plus profiles enrolled in a class the teacher manages.
drop policy if exists profiles_select_self_or_class on public.profiles;
create policy profiles_select_self_or_class on public.profiles for select to authenticated
using (id=auth.uid() or public.dkv_current_role()='admin'
  or exists(select 1 from public.class_memberships mine join public.class_memberships other on other.class_id=mine.class_id where mine.user_id=auth.uid() and other.user_id=profiles.id and public.dkv_current_role()='guru')
  or exists(select 1 from public.class_memberships other where other.user_id=profiles.id and public.dkv_is_teacher(other.class_id)));
drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self on public.profiles for update to authenticated using (id=auth.uid() or public.dkv_current_role()='admin') with check (id=auth.uid() or public.dkv_current_role()='admin');
drop policy if exists profiles_insert_self on public.profiles;
create policy profiles_insert_self on public.profiles for insert to authenticated with check (id=auth.uid() and role='siswa');

-- Class teacher/admin can manage; a student sees only enrolled classes.
drop policy if exists classes_select_accessible on public.classes;
create policy classes_select_accessible on public.classes for select to authenticated using (public.dkv_is_teacher(id) or public.dkv_is_class_member(id));
drop policy if exists classes_insert_teacher on public.classes;
create policy classes_insert_teacher on public.classes for insert to authenticated with check (public.dkv_current_role()='admin' or (public.dkv_current_role()='guru' and created_by=auth.uid()));
drop policy if exists classes_update_teacher on public.classes;
create policy classes_update_teacher on public.classes for update to authenticated using (public.dkv_is_teacher(id)) with check (public.dkv_is_teacher(id));
drop policy if exists classes_delete_teacher on public.classes;
create policy classes_delete_teacher on public.classes for delete to authenticated using (public.dkv_is_teacher(id));

-- Members: a user sees their own memberships; class teacher/admin can list, add, remove.
drop policy if exists memberships_select_class on public.class_memberships;
create policy memberships_select_class on public.class_memberships for select to authenticated using (user_id=auth.uid() or public.dkv_is_teacher(class_id));
drop policy if exists memberships_teacher_insert on public.class_memberships;
create policy memberships_teacher_insert on public.class_memberships for insert to authenticated with check (public.dkv_is_teacher(class_id));
drop policy if exists memberships_teacher_delete on public.class_memberships;
create policy memberships_teacher_delete on public.class_memberships for delete to authenticated using (public.dkv_is_teacher(class_id));

-- Students may read published class resources but never edit or delete them.
drop policy if exists learning_materials_access on public.learning_materials;
drop policy if exists learning_materials_select on public.learning_materials;
create policy learning_materials_select on public.learning_materials for select to authenticated
using (public.dkv_is_teacher(class_id) or (published and public.dkv_is_class_member(class_id)));
drop policy if exists learning_materials_insert_teacher on public.learning_materials;
create policy learning_materials_insert_teacher on public.learning_materials for insert to authenticated with check (public.dkv_is_teacher(class_id));
drop policy if exists learning_materials_update_teacher on public.learning_materials;
create policy learning_materials_update_teacher on public.learning_materials for update to authenticated using (public.dkv_is_teacher(class_id)) with check (public.dkv_is_teacher(class_id));
drop policy if exists learning_materials_delete_teacher on public.learning_materials;
create policy learning_materials_delete_teacher on public.learning_materials for delete to authenticated using (public.dkv_is_teacher(class_id));

drop policy if exists video_resources_access on public.video_resources;
drop policy if exists video_resources_select on public.video_resources;
create policy video_resources_select on public.video_resources for select to authenticated
using (public.dkv_is_teacher(class_id) or public.dkv_is_class_member(class_id));
drop policy if exists video_resources_insert_teacher on public.video_resources;
create policy video_resources_insert_teacher on public.video_resources for insert to authenticated with check (public.dkv_is_teacher(class_id));
drop policy if exists video_resources_update_teacher on public.video_resources;
create policy video_resources_update_teacher on public.video_resources for update to authenticated using (public.dkv_is_teacher(class_id)) with check (public.dkv_is_teacher(class_id));
drop policy if exists video_resources_delete_teacher on public.video_resources;
create policy video_resources_delete_teacher on public.video_resources for delete to authenticated using (public.dkv_is_teacher(class_id));

drop policy if exists assignments_access on public.assignments;
drop policy if exists assignments_select on public.assignments;
create policy assignments_select on public.assignments for select to authenticated
using (public.dkv_is_teacher(class_id) or (published and public.dkv_is_class_member(class_id)));
drop policy if exists assignments_insert_teacher on public.assignments;
create policy assignments_insert_teacher on public.assignments for insert to authenticated with check (public.dkv_is_teacher(class_id));
drop policy if exists assignments_update_teacher on public.assignments;
create policy assignments_update_teacher on public.assignments for update to authenticated using (public.dkv_is_teacher(class_id)) with check (public.dkv_is_teacher(class_id));
drop policy if exists assignments_delete_teacher on public.assignments;
create policy assignments_delete_teacher on public.assignments for delete to authenticated using (public.dkv_is_teacher(class_id));

-- Students submit their own work; grades/review metadata are writable only by the assigned teacher/admin.
drop policy if exists submissions_access on public.submissions;
drop policy if exists submissions_select on public.submissions;
create policy submissions_select on public.submissions for select to authenticated
using (student_id=auth.uid() or exists(select 1 from public.assignments a where a.id=submissions.assignment_id and public.dkv_is_teacher(a.class_id)));
drop policy if exists submissions_insert_student on public.submissions;
create policy submissions_insert_student on public.submissions for insert to authenticated with check (
  student_id=auth.uid() and exists(select 1 from public.assignments a where a.id=submissions.assignment_id and a.published and public.dkv_is_class_member(a.class_id))
);
drop policy if exists submissions_update_owner_or_teacher on public.submissions;
create policy submissions_update_owner_or_teacher on public.submissions for update to authenticated
using (student_id=auth.uid() or exists(select 1 from public.assignments a where a.id=submissions.assignment_id and public.dkv_is_teacher(a.class_id)))
with check (student_id=auth.uid() or exists(select 1 from public.assignments a where a.id=submissions.assignment_id and public.dkv_is_teacher(a.class_id)));
drop policy if exists submissions_delete_teacher on public.submissions;
create policy submissions_delete_teacher on public.submissions for delete to authenticated
using (exists(select 1 from public.assignments a where a.id=submissions.assignment_id and public.dkv_is_teacher(a.class_id)));

drop policy if exists quiz_attempts_access on public.quiz_attempts;
drop policy if exists quiz_attempts_select on public.quiz_attempts;
create policy quiz_attempts_select on public.quiz_attempts for select to authenticated
using (student_id=auth.uid() or exists(select 1 from public.assignments a where a.id=quiz_attempts.assignment_id and public.dkv_is_teacher(a.class_id)));
drop policy if exists quiz_attempts_insert_student on public.quiz_attempts;
create policy quiz_attempts_insert_student on public.quiz_attempts for insert to authenticated with check (
  student_id=auth.uid() and exists(select 1 from public.assignments a where a.id=quiz_attempts.assignment_id and a.published and public.dkv_is_class_member(a.class_id))
);
drop policy if exists quiz_attempts_update_owner_or_teacher on public.quiz_attempts;
create policy quiz_attempts_update_owner_or_teacher on public.quiz_attempts for update to authenticated
using (student_id=auth.uid() or exists(select 1 from public.assignments a where a.id=quiz_attempts.assignment_id and public.dkv_is_teacher(a.class_id)))
with check (student_id=auth.uid() or exists(select 1 from public.assignments a where a.id=quiz_attempts.assignment_id and public.dkv_is_teacher(a.class_id)));
drop policy if exists quiz_attempts_delete_teacher on public.quiz_attempts;
create policy quiz_attempts_delete_teacher on public.quiz_attempts for delete to authenticated
using (exists(select 1 from public.assignments a where a.id=quiz_attempts.assignment_id and public.dkv_is_teacher(a.class_id)));

-- Progress rows are scoped to a learner's enrolled class; stable keys cannot be reassigned.
drop policy if exists course_progress_access on public.course_progress;
drop policy if exists course_progress_select on public.course_progress;
create policy course_progress_select on public.course_progress for select to authenticated
using ((student_id=auth.uid() and public.dkv_is_class_member(class_id)) or public.dkv_is_teacher(class_id));
drop policy if exists course_progress_insert on public.course_progress;
create policy course_progress_insert on public.course_progress for insert to authenticated
with check ((student_id=auth.uid() and public.dkv_is_class_member(class_id)) or public.dkv_is_teacher(class_id));
drop policy if exists course_progress_update on public.course_progress;
create policy course_progress_update on public.course_progress for update to authenticated
using ((student_id=auth.uid() and public.dkv_is_class_member(class_id)) or public.dkv_is_teacher(class_id))
with check ((student_id=auth.uid() and public.dkv_is_class_member(class_id)) or public.dkv_is_teacher(class_id));
drop policy if exists course_progress_delete_teacher on public.course_progress;
create policy course_progress_delete_teacher on public.course_progress for delete to authenticated using (public.dkv_is_teacher(class_id));

-- Portfolio publication is a teacher-reviewed state machine. Public listing is deliberately deferred:
-- do not grant anon access to raw student_id or private storage_path columns.
drop policy if exists portfolio_items_access on public.portfolio_items;
drop policy if exists portfolio_items_select_owner_or_teacher on public.portfolio_items;
create policy portfolio_items_select_owner_or_teacher on public.portfolio_items for select to authenticated
using (student_id=auth.uid() or (class_id is not null and public.dkv_is_teacher(class_id)));
drop policy if exists portfolio_items_insert_student on public.portfolio_items;
create policy portfolio_items_insert_student on public.portfolio_items for insert to authenticated with check (
  student_id=auth.uid() and ((status='draft') or (status='pending' and class_id is not null and public.dkv_is_class_member(class_id)))
);
drop policy if exists portfolio_items_update_owner_or_teacher on public.portfolio_items;
create policy portfolio_items_update_owner_or_teacher on public.portfolio_items for update to authenticated
using ((student_id=auth.uid() and status in ('draft','rejected','pending')) or (class_id is not null and public.dkv_is_teacher(class_id)))
with check (
  (student_id=auth.uid() and status in ('draft','rejected','pending') and (status<>'pending' or (class_id is not null and public.dkv_is_class_member(class_id))))
  or (class_id is not null and public.dkv_is_teacher(class_id))
);
drop policy if exists portfolio_items_delete_owner_or_teacher on public.portfolio_items;
create policy portfolio_items_delete_owner_or_teacher on public.portfolio_items for delete to authenticated
using ((student_id=auth.uid() and status in ('draft','rejected','pending')) or (class_id is not null and public.dkv_is_teacher(class_id)));
drop policy if exists portfolio_items_published_read on public.portfolio_items;

-- API grants are not a substitute for RLS; all row access remains controlled by policies.
grant usage on schema public to authenticated,service_role;
grant select on public.roles to authenticated;
grant select,insert,update,delete on table
  public.profiles,public.classes,public.class_memberships,public.learning_materials,
  public.video_resources,public.assignments,public.submissions,public.quiz_attempts,
  public.course_progress,public.portfolio_items to authenticated;
grant all privileges on table
  public.roles,public.profiles,public.classes,public.class_memberships,public.learning_materials,
  public.video_resources,public.assignments,public.submissions,public.quiz_attempts,
  public.course_progress,public.portfolio_items to service_role;
revoke all on table
  public.roles,public.profiles,public.classes,public.class_memberships,public.learning_materials,
  public.video_resources,public.assignments,public.submissions,public.quiz_attempts,
  public.course_progress,public.portfolio_items from public,anon;

-- The first trusted admin must be promoted manually from a project-owner context after signup:
-- update public.profiles set role='admin' where id='REAL_AUTH_USER_UUID';
-- Never send a service-role key to the browser. See docs/SUPABASE_SETUP.md for staged deployment/security tests.
