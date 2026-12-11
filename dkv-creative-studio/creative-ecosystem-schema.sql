-- DKV Creative Studio · Creative Production Ecosystem extension (DRAFT ONLY)
-- Apply only AFTER supabase-schema.sql has been reviewed, in the school-owned Supabase project.
-- This file is NOT connected to the browser demo. Test all RLS policies with separate accounts.
-- Uses existing: profiles, classes, class_memberships, dkv_current_role(), dkv_is_member(), dkv_is_teacher(), student-work private bucket.
-- Do not store signatures, national IDs, private contact details, passwords, or student-sensitive data here.

create extension if not exists pgcrypto;

create table if not exists public.creative_projects (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  owner_id uuid not null references public.profiles(id) on delete restrict,
  created_by uuid not null references public.profiles(id) on delete restrict,
  title text not null check (length(title) between 1 and 120),
  project_type text not null check (project_type in (
    'Product photography','Commercial photography','Company profile video','Short film',
    'Documentary','Event documentation','Wedding documentation simulation',
    'Social media content','Live streaming production','Promotional campaign'
  )),
  client_alias text not null default '',
  due_at date,
  stage smallint not null default 0 check (stage between 0 and 12),
  approval_status text not null default 'not-requested' check (approval_status in ('not-requested','pending','approved','revision_requested','rejected')),
  delivery_status text not null default 'draft' check (delivery_status in ('draft','pending','approved','revision_requested')),
  -- Keep stage-specific project data structured and validated by server/RPC code before enabling writes.
  project_data jsonb not null default '{}'::jsonb,
  group_score numeric(5,2) check (group_score is null or group_score between 0 and 100),
  revision_count integer not null default 0 check (revision_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(id,class_id)
);

create table if not exists public.creative_project_members (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.creative_projects(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete restrict,
  team_role text not null check (length(team_role) between 1 and 80),
  assignment text not null default '',
  task_status text not null default 'assigned' check (task_status in ('assigned','in_progress','submitted','reviewed')),
  created_at timestamptz not null default now(),
  unique(project_id,user_id)
);

create table if not exists public.creative_project_events (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.creative_projects(id) on delete cascade,
  actor_id uuid not null references public.profiles(id) on delete restrict,
  event_type text not null check (event_type in ('project-note','evidence-added','task-status','review-comment','file-added')),
  note text not null default '',
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.creative_storyboards (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  project_id uuid,
  owner_id uuid not null references public.profiles(id) on delete restrict,
  title text not null,
  template_key text not null check (template_key in ('short-film','commercial','company-profile','documentary','music-video','social-media')),
  version integer not null default 1 check (version > 0),
  production_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(id,class_id),
  foreign key(project_id,class_id) references public.creative_projects(id,class_id)
);

create table if not exists public.creative_storyboard_scenes (
  id uuid primary key default gen_random_uuid(),
  storyboard_id uuid not null references public.creative_storyboards(id) on delete cascade,
  order_index integer not null check (order_index >= 0),
  title text not null,
  shot_size text not null default '',
  camera_angle text not null default '',
  camera_movement text not null default '',
  duration_seconds numeric(6,2) not null default 4 check (duration_seconds > 0 and duration_seconds <= 600),
  action text not null default '',
  audio_cue text not null default '',
  continuity_notes text not null default '',
  sketch_storage_path text,
  unique(storyboard_id,order_index)
);

create table if not exists public.creative_storyboard_revisions (
  id uuid primary key default gen_random_uuid(),
  storyboard_id uuid not null references public.creative_storyboards(id) on delete cascade,
  actor_id uuid not null references public.profiles(id) on delete restrict,
  version integer not null check (version > 0),
  note text not null check (length(note) between 1 and 4000),
  created_at timestamptz not null default now(),
  unique(storyboard_id,version)
);

create table if not exists public.creative_workspaces (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  project_id uuid,
  owner_id uuid not null references public.profiles(id) on delete restrict,
  workspace_type text not null check (workspace_type in ('audio-simulator','post-timeline','virtual-studio','floor-plan')),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  unique(owner_id,project_id,workspace_type),
  foreign key(project_id,class_id) references public.creative_projects(id,class_id)
);

create table if not exists public.creative_project_files (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  project_id uuid,
  storyboard_id uuid,
  portfolio_item_id uuid,
  owner_id uuid not null references public.profiles(id) on delete restrict,
  storage_path text not null,
  file_name text not null,
  mime_type text not null,
  file_size bigint not null check (file_size between 0 and 524288000),
  purpose text not null check (purpose in ('sketch','evidence','delivery','portfolio','release-reference','export-report','other')),
  created_at timestamptz not null default now(),
  check (storage_path like class_id::text || '/' || owner_id::text || '/creative/%'),
  foreign key(project_id,class_id) references public.creative_projects(id,class_id),
  foreign key(storyboard_id,class_id) references public.creative_storyboards(id,class_id)
);

create table if not exists public.creative_assessments (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  project_id uuid not null,
  teacher_id uuid not null references public.profiles(id) on delete restrict,
  rubric_weights jsonb not null default '{}'::jsonb,
  group_ratings jsonb not null default '{}'::jsonb,
  group_score numeric(5,2) not null check (group_score between 0 and 100),
  feedback text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(project_id),
  foreign key(project_id,class_id) references public.creative_projects(id,class_id)
);

-- Individual score is a separate record; never overwrite or infer it from the group score.
create table if not exists public.creative_individual_assessments (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid not null references public.creative_assessments(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete restrict,
  ratings jsonb not null default '{}'::jsonb,
  score numeric(5,2) not null check (score between 0 and 100),
  evidence_summary text not null default '',
  feedback text not null default '',
  created_at timestamptz not null default now(),
  unique(assessment_id,user_id)
);

create table if not exists public.creative_rights_records (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  project_id uuid,
  owner_id uuid not null references public.profiles(id) on delete restrict,
  record_type text not null check (record_type in ('model','guardian-review','location','music','footage','font','voice','ai-disclosure','safety','publication','other')),
  asset_alias text not null,
  use_scope text not null,
  review_due date,
  notes text not null default '',
  owner_self_checked boolean not null default false,
  -- This is a self-check, not proof of consent. Do not store signatures or identity documents.
  created_at timestamptz not null default now(),
  foreign key(project_id,class_id) references public.creative_projects(id,class_id)
);

create table if not exists public.creative_portfolio_items (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  project_id uuid,
  owner_id uuid not null references public.profiles(id) on delete restrict,
  title text not null,
  item_type text not null,
  description text not null default '',
  role_and_contribution text not null default '',
  skills jsonb not null default '[]'::jsonb,
  process_data jsonb not null default '{}'::jsonb,
  reflection text not null default '',
  rights_confirmed boolean not null default false,
  publication_status text not null default 'draft' check (publication_status in ('draft','pending','revision_requested','published','rejected')),
  approved_by uuid references public.profiles(id) on delete set null,
  approved_at timestamptz,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(id,class_id),
  foreign key(project_id,class_id) references public.creative_projects(id,class_id)
);

create table if not exists public.creative_competitions (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  created_by uuid not null references public.profiles(id) on delete restrict,
  title text not null,
  category text not null,
  eligibility text not null,
  rules text not null,
  due_at timestamptz,
  rubric jsonb not null default '[]'::jsonb,
  status text not null default 'draft' check (status in ('draft','open','closed','results','archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.creative_competition_entries (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references public.creative_competitions(id) on delete cascade,
  owner_id uuid not null references public.profiles(id) on delete restrict,
  title text not null,
  statement text not null,
  rights_confirmed boolean not null default false,
  moderation_status text not null default 'submitted' check (moderation_status in ('submitted','revision_requested','rejected','public','winner')),
  moderated_by uuid references public.profiles(id) on delete set null,
  moderated_at timestamptz,
  created_at timestamptz not null default now(),
  unique(competition_id,owner_id),
  unique(id,competition_id)
);

create table if not exists public.creative_jury_scores (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null references public.creative_competition_entries(id) on delete cascade,
  juror_id uuid not null references public.profiles(id) on delete restrict,
  ratings jsonb not null default '{}'::jsonb,
  weighted_score numeric(5,2) not null check (weighted_score between 0 and 100),
  feedback text not null default '',
  created_at timestamptz not null default now(),
  unique(entry_id,juror_id)
);

create table if not exists public.creative_votes (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references public.creative_competitions(id) on delete cascade,
  entry_id uuid not null,
  voter_id uuid not null references public.profiles(id) on delete restrict,
  moderation_status text not null default 'pending' check (moderation_status in ('pending','approved','rejected')),
  moderated_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  moderated_at timestamptz,
  unique(competition_id,voter_id),
  foreign key(entry_id,competition_id) references public.creative_competition_entries(id,competition_id)
);

create table if not exists public.creative_business_documents (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  project_id uuid,
  owner_id uuid not null references public.profiles(id) on delete restrict,
  document_type text not null check (document_type in ('estimate','quotation','invoice-draft','contract-practice')),
  title text not null,
  document_data jsonb not null default '{}'::jsonb,
  status text not null default 'draft' check (status in ('draft','reviewed','approved-for-classroom-only','archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key(project_id,class_id) references public.creative_projects(id,class_id)
);

-- A trusted helper for project-level reads. The function owner must be a trusted database role.
create or replace function public.dkv_creative_project_visible(target_project uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.creative_projects p
    where p.id = target_project
      and (
        p.created_by = auth.uid()
        or p.owner_id = auth.uid()
        or public.dkv_is_teacher(p.class_id)
        or exists (
          select 1 from public.creative_project_members m
          where m.project_id = p.id and m.user_id = auth.uid()
        )
      )
  )
$$;
revoke all on function public.dkv_creative_project_visible(uuid) from public;
grant execute on function public.dkv_creative_project_visible(uuid) to authenticated;


create or replace function public.dkv_creative_can_manage_project(target_project uuid,target_user uuid default null)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.creative_projects p
    where p.id=target_project
      and (p.owner_id=auth.uid() or public.dkv_is_teacher(p.class_id))
      and (target_user is null or target_user=p.owner_id or exists (
        select 1 from public.class_memberships m where m.class_id=p.class_id and m.user_id=target_user
      ))
  )
$$;
revoke all on function public.dkv_creative_can_manage_project(uuid,uuid) from public;
grant execute on function public.dkv_creative_can_manage_project(uuid,uuid) to authenticated;

create or replace function public.dkv_creative_storyboard_visible(target_storyboard uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.creative_storyboards b
    where b.id=target_storyboard
      and (b.owner_id=auth.uid() or public.dkv_is_teacher(b.class_id)
        or (b.project_id is not null and public.dkv_creative_project_visible(b.project_id)))
  )
$$;
revoke all on function public.dkv_creative_storyboard_visible(uuid) from public;
grant execute on function public.dkv_creative_storyboard_visible(uuid) to authenticated;


do $$ begin
  if not exists(select 1 from pg_constraint where conname='creative_project_files_portfolio_class_fk' and conrelid='public.creative_project_files'::regclass) then
    alter table public.creative_project_files
      add constraint creative_project_files_portfolio_class_fk
      foreign key(portfolio_item_id,class_id) references public.creative_portfolio_items(id,class_id);
  end if;
end $$;

create index if not exists creative_projects_class_stage_idx on public.creative_projects(class_id,stage,due_at);
create index if not exists creative_projects_owner_idx on public.creative_projects(owner_id,updated_at desc);
create index if not exists creative_members_user_idx on public.creative_project_members(user_id,project_id);
create index if not exists creative_events_project_idx on public.creative_project_events(project_id,created_at desc);
create index if not exists creative_storyboards_owner_idx on public.creative_storyboards(owner_id,updated_at desc);
create index if not exists creative_files_project_idx on public.creative_project_files(project_id,created_at desc);
create index if not exists creative_portfolio_status_idx on public.creative_portfolio_items(class_id,publication_status,display_order);
create index if not exists creative_competitions_due_idx on public.creative_competitions(class_id,status,due_at);
create index if not exists creative_entries_competition_idx on public.creative_competition_entries(competition_id,moderation_status);

create or replace function public.dkv_creative_touch_updated_at()
returns trigger language plpgsql set search_path = public
as $$ begin new.updated_at = now(); return new; end $$;

do $$
declare t text;
begin
  foreach t in array array['creative_projects','creative_storyboards','creative_workspaces','creative_assessments','creative_portfolio_items','creative_competitions','creative_business_documents'] loop
    execute format('drop trigger if exists %I on public.%I', t || '_touch_updated_at', t);
    execute format('create trigger %I before update on public.%I for each row execute function public.dkv_creative_touch_updated_at()', t || '_touch_updated_at', t);
  end loop;
end $$;

-- Protect workflow/approval and public status fields from client-side role spoofing.
create or replace function public.dkv_creative_guard_owned_record()
returns trigger language plpgsql set search_path = public
as $$
begin
  if current_user = 'authenticated' and tg_op = 'UPDATE' then
    if (to_jsonb(new)->>'owner_id') is distinct from (to_jsonb(old)->>'owner_id')
      or (to_jsonb(new)->>'class_id') is distinct from (to_jsonb(old)->>'class_id')
      or (to_jsonb(new)->>'project_id') is distinct from (to_jsonb(old)->>'project_id') then
      raise exception 'Owner, class and project links are immutable from the browser client';
    end if;
  end if;
  return new;
end $$;

drop trigger if exists creative_storyboards_guard_identity on public.creative_storyboards;
create trigger creative_storyboards_guard_identity before update on public.creative_storyboards
for each row execute function public.dkv_creative_guard_owned_record();
drop trigger if exists creative_workspaces_guard_identity on public.creative_workspaces;
create trigger creative_workspaces_guard_identity before update on public.creative_workspaces
for each row execute function public.dkv_creative_guard_owned_record();
drop trigger if exists creative_rights_guard_identity on public.creative_rights_records;
create trigger creative_rights_guard_identity before update on public.creative_rights_records
for each row execute function public.dkv_creative_guard_owned_record();
drop trigger if exists creative_business_guard_identity on public.creative_business_documents;
create trigger creative_business_guard_identity before update on public.creative_business_documents
for each row execute function public.dkv_creative_guard_owned_record();

create or replace function public.dkv_creative_guard_project_fields()
returns trigger language plpgsql set search_path = public
as $$
begin
  if current_user = 'authenticated' then
    if tg_op = 'INSERT' then
      if new.created_by is distinct from auth.uid()
        or new.stage <> 0
        or new.approval_status <> 'not-requested'
        or new.delivery_status <> 'draft'
        or new.group_score is not null
        or new.revision_count <> 0
        or (new.owner_id <> auth.uid() and not public.dkv_is_teacher(new.class_id)) then
        raise exception 'New projects must start in an unreviewed state; use trusted school tooling for assignment/workflow actions';
      end if;
    elsif tg_op = 'UPDATE' then
      if new.class_id is distinct from old.class_id
        or new.owner_id is distinct from old.owner_id
        or new.created_by is distinct from old.created_by
        or new.stage is distinct from old.stage
        or new.approval_status is distinct from old.approval_status
        or new.delivery_status is distinct from old.delivery_status
        or new.group_score is distinct from old.group_score
        or new.revision_count is distinct from old.revision_count then
        raise exception 'Workflow gates, assignment and grading must use a trusted server-side RPC';
      end if;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists creative_projects_guard_fields on public.creative_projects;
create trigger creative_projects_guard_fields before insert or update on public.creative_projects
for each row execute function public.dkv_creative_guard_project_fields();

create or replace function public.dkv_creative_guard_publication()
returns trigger language plpgsql set search_path = public
as $$
begin
  if current_user = 'authenticated' then
    if tg_op = 'INSERT' then
      if new.owner_id is distinct from auth.uid()
        or new.publication_status not in ('draft','pending')
        or new.approved_by is not null or new.approved_at is not null then
        raise exception 'Portfolio items start as private drafts or pending review';
      end if;
    elsif tg_op = 'UPDATE' then
      if new.class_id is distinct from old.class_id
        or new.project_id is distinct from old.project_id
        or new.owner_id is distinct from old.owner_id
        or new.publication_status is distinct from old.publication_status
        or new.approved_by is distinct from old.approved_by
        or new.approved_at is distinct from old.approved_at then
        raise exception 'Portfolio publication and ownership changes require a trusted teacher RPC';
      end if;
      if old.publication_status = 'published' and (
        new.title is distinct from old.title
        or new.item_type is distinct from old.item_type
        or new.description is distinct from old.description
        or new.role_and_contribution is distinct from old.role_and_contribution
        or new.skills is distinct from old.skills
        or new.process_data is distinct from old.process_data
        or new.reflection is distinct from old.reflection
        or new.rights_confirmed is distinct from old.rights_confirmed
      ) then
        raise exception 'Published work must be resubmitted for review before content changes';
      end if;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists creative_portfolio_guard_publication on public.creative_portfolio_items;
create trigger creative_portfolio_guard_publication before insert or update on public.creative_portfolio_items
for each row execute function public.dkv_creative_guard_publication();

create or replace function public.dkv_creative_guard_competition_entry()
returns trigger language plpgsql set search_path = public
as $$
begin
  if current_user = 'authenticated' then
    if tg_op = 'INSERT' then
      if new.owner_id is distinct from auth.uid()
        or new.moderation_status <> 'submitted'
        or not new.rights_confirmed
        or new.moderated_by is not null or new.moderated_at is not null then
        raise exception 'Competition entries require a rights confirmation and start as submitted';
      end if;
    elsif tg_op = 'UPDATE' then
      if new.owner_id is distinct from old.owner_id
        or new.competition_id is distinct from old.competition_id
        or new.moderation_status is distinct from old.moderation_status
        or new.moderated_by is distinct from old.moderated_by
        or new.moderated_at is distinct from old.moderated_at then
        raise exception 'Entry moderation changes require trusted teacher tooling';
      end if;
      if old.moderation_status in ('public','winner') and (
        new.title is distinct from old.title
        or new.statement is distinct from old.statement
        or new.rights_confirmed is distinct from old.rights_confirmed
      ) then
        raise exception 'Public entries must be resubmitted for moderation before content changes';
      end if;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists creative_entries_guard on public.creative_competition_entries;
create trigger creative_entries_guard before insert or update on public.creative_competition_entries
for each row execute function public.dkv_creative_guard_competition_entry();

create or replace function public.dkv_creative_guard_competition_status()
returns trigger language plpgsql set search_path = public
as $$
begin
  if current_user = 'authenticated' then
    if tg_op = 'INSERT' then
      if new.created_by is distinct from auth.uid() or new.status <> 'draft' then
        raise exception 'Competitions start as drafts owned by the creating teacher';
      end if;
    elsif tg_op = 'UPDATE' then
      if new.class_id is distinct from old.class_id
        or new.created_by is distinct from old.created_by
        or new.status is distinct from old.status then
        raise exception 'Competition status and ownership changes require trusted teacher tooling';
      end if;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists creative_competitions_guard_status on public.creative_competitions;
create trigger creative_competitions_guard_status before insert or update on public.creative_competitions
for each row execute function public.dkv_creative_guard_competition_status();

create or replace function public.dkv_creative_guard_business_status()
returns trigger language plpgsql set search_path = public
as $$
begin
  if current_user = 'authenticated' then
    if tg_op = 'INSERT' then
      if new.owner_id is distinct from auth.uid() or new.status <> 'draft' then
        raise exception 'Business practice documents start as private drafts';
      end if;
    elsif tg_op = 'UPDATE' and new.status is distinct from old.status then
      raise exception 'Business-document review status is server/teacher controlled';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists creative_business_guard_status on public.creative_business_documents;
create trigger creative_business_guard_status before insert or update on public.creative_business_documents
for each row execute function public.dkv_creative_guard_business_status();

create or replace function public.dkv_creative_guard_vote()
returns trigger language plpgsql set search_path = public
as $$
declare
  entry_owner uuid;
begin
  if tg_op = 'INSERT' then
    select e.owner_id into entry_owner
      from public.creative_competition_entries e
      where e.id=new.entry_id and e.competition_id=new.competition_id;
    if entry_owner is null or new.voter_id = entry_owner then
      raise exception 'Cannot vote for your own entry';
    end if;
    if current_user = 'authenticated' and (
      new.voter_id is distinct from auth.uid()
      or new.moderation_status <> 'pending'
      or new.moderated_by is not null or new.moderated_at is not null
    ) then
      raise exception 'Votes must be submitted by the voter and start pending moderation';
    end if;
  elsif tg_op = 'UPDATE' and current_user = 'authenticated' then
    if new.competition_id is distinct from old.competition_id
      or new.entry_id is distinct from old.entry_id
      or new.voter_id is distinct from old.voter_id
      or new.moderation_status is distinct from old.moderation_status
      or new.moderated_by is distinct from old.moderated_by
      or new.moderated_at is distinct from old.moderated_at then
      raise exception 'Vote moderation and identity changes require trusted teacher tooling';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists creative_votes_guard on public.creative_votes;
create trigger creative_votes_guard before insert or update on public.creative_votes
for each row execute function public.dkv_creative_guard_vote();

alter table public.creative_projects enable row level security;
alter table public.creative_project_members enable row level security;
alter table public.creative_project_events enable row level security;
alter table public.creative_storyboards enable row level security;
alter table public.creative_storyboard_scenes enable row level security;
alter table public.creative_storyboard_revisions enable row level security;
alter table public.creative_workspaces enable row level security;
alter table public.creative_project_files enable row level security;
alter table public.creative_assessments enable row level security;
alter table public.creative_individual_assessments enable row level security;
alter table public.creative_rights_records enable row level security;
alter table public.creative_portfolio_items enable row level security;
alter table public.creative_competitions enable row level security;
alter table public.creative_competition_entries enable row level security;
alter table public.creative_jury_scores enable row level security;
alter table public.creative_votes enable row level security;
alter table public.creative_business_documents enable row level security;

-- Projects: private to owner, assigned members and class teachers.
drop policy if exists creative_projects_select on public.creative_projects;
create policy creative_projects_select on public.creative_projects for select to authenticated
using (public.dkv_creative_project_visible(id));
drop policy if exists creative_projects_insert on public.creative_projects;
create policy creative_projects_insert on public.creative_projects for insert to authenticated
with check (created_by=auth.uid() and (
  (owner_id=auth.uid() and (public.dkv_is_member(class_id) or public.dkv_is_teacher(class_id)))
  or (public.dkv_is_teacher(class_id) and exists(
    select 1 from public.class_memberships m where m.class_id=creative_projects.class_id and m.user_id=creative_projects.owner_id
  ))
));
drop policy if exists creative_projects_update_owner_or_teacher on public.creative_projects;
create policy creative_projects_update_owner_or_teacher on public.creative_projects for update to authenticated
using (owner_id=auth.uid() or created_by=auth.uid() or public.dkv_is_teacher(class_id))
with check (owner_id=auth.uid() or created_by=auth.uid() or public.dkv_is_teacher(class_id));
drop policy if exists creative_projects_delete_teacher on public.creative_projects;
create policy creative_projects_delete_teacher on public.creative_projects for delete to authenticated using (public.dkv_is_teacher(class_id));

-- Team / task assignment: project owner or class teacher manages memberships; members see only their membership.
drop policy if exists creative_members_select on public.creative_project_members;
create policy creative_members_select on public.creative_project_members for select to authenticated
using (user_id=auth.uid() or public.dkv_creative_project_visible(project_id));
drop policy if exists creative_members_owner_teacher_insert on public.creative_project_members;
create policy creative_members_owner_teacher_insert on public.creative_project_members for insert to authenticated
with check (public.dkv_creative_can_manage_project(project_id,user_id));
drop policy if exists creative_members_owner_teacher_update on public.creative_project_members;
create policy creative_members_owner_teacher_update on public.creative_project_members for update to authenticated
using (public.dkv_creative_can_manage_project(project_id,user_id))
with check (public.dkv_creative_can_manage_project(project_id,user_id));
drop policy if exists creative_members_owner_teacher_delete on public.creative_project_members;
create policy creative_members_owner_teacher_delete on public.creative_project_members for delete to authenticated
using (public.dkv_creative_can_manage_project(project_id,user_id));

drop policy if exists creative_events_read on public.creative_project_events;
create policy creative_events_read on public.creative_project_events for select to authenticated using (public.dkv_creative_project_visible(project_id));
drop policy if exists creative_events_insert on public.creative_project_events;
create policy creative_events_insert on public.creative_project_events for insert to authenticated
with check (actor_id=auth.uid() and public.dkv_creative_project_visible(project_id));

-- Storyboard / layouts / timeline / audio session JSON are private to owner, project team and teacher.
drop policy if exists creative_storyboards_read on public.creative_storyboards;
create policy creative_storyboards_read on public.creative_storyboards for select to authenticated
using (owner_id=auth.uid() or public.dkv_is_teacher(class_id) or (project_id is not null and public.dkv_creative_project_visible(project_id)));
drop policy if exists creative_storyboards_insert on public.creative_storyboards;
create policy creative_storyboards_insert on public.creative_storyboards for insert to authenticated
with check (owner_id=auth.uid() and public.dkv_is_member(class_id)
  and (project_id is null or public.dkv_creative_project_visible(project_id)));
drop policy if exists creative_storyboards_update on public.creative_storyboards;
create policy creative_storyboards_update on public.creative_storyboards for update to authenticated
using (owner_id=auth.uid() or public.dkv_is_teacher(class_id) or (project_id is not null and public.dkv_creative_project_visible(project_id)))
with check ((public.dkv_is_member(class_id) or public.dkv_is_teacher(class_id))
  and (project_id is null or public.dkv_creative_project_visible(project_id)));
drop policy if exists creative_storyboards_delete on public.creative_storyboards;
create policy creative_storyboards_delete on public.creative_storyboards for delete to authenticated using (owner_id=auth.uid() or public.dkv_is_teacher(class_id));

drop policy if exists creative_scenes_read on public.creative_storyboard_scenes;
create policy creative_scenes_read on public.creative_storyboard_scenes for select to authenticated
using (exists(select 1 from public.creative_storyboards b where b.id=storyboard_id and (b.owner_id=auth.uid() or public.dkv_is_teacher(b.class_id) or (b.project_id is not null and public.dkv_creative_project_visible(b.project_id)))));
drop policy if exists creative_scenes_owner_manage on public.creative_storyboard_scenes;
create policy creative_scenes_owner_manage on public.creative_storyboard_scenes for all to authenticated
using (exists(select 1 from public.creative_storyboards b where b.id=storyboard_id and (b.owner_id=auth.uid() or public.dkv_is_teacher(b.class_id))))
with check (exists(select 1 from public.creative_storyboards b where b.id=storyboard_id and (b.owner_id=auth.uid() or public.dkv_is_teacher(b.class_id))));

drop policy if exists creative_storyboard_revisions_read on public.creative_storyboard_revisions;
create policy creative_storyboard_revisions_read on public.creative_storyboard_revisions for select to authenticated
using (exists(select 1 from public.creative_storyboards b where b.id=storyboard_id and (b.owner_id=auth.uid() or public.dkv_is_teacher(b.class_id))));
drop policy if exists creative_storyboard_revisions_insert on public.creative_storyboard_revisions;
create policy creative_storyboard_revisions_insert on public.creative_storyboard_revisions for insert to authenticated
with check (actor_id=auth.uid() and exists(select 1 from public.creative_storyboards b where b.id=storyboard_id and (b.owner_id=auth.uid() or public.dkv_is_teacher(b.class_id))));

drop policy if exists creative_workspaces_owner_read on public.creative_workspaces;
create policy creative_workspaces_owner_read on public.creative_workspaces for select to authenticated
using (owner_id=auth.uid() or public.dkv_is_teacher(class_id) or (project_id is not null and public.dkv_creative_project_visible(project_id)));
drop policy if exists creative_workspaces_owner_write on public.creative_workspaces;
create policy creative_workspaces_owner_write on public.creative_workspaces for all to authenticated
using (owner_id=auth.uid() or public.dkv_is_teacher(class_id))
with check (((owner_id=auth.uid() and (public.dkv_is_member(class_id) or public.dkv_is_teacher(class_id)))
    or (public.dkv_is_teacher(class_id) and (owner_id=auth.uid() or exists(
      select 1 from public.class_memberships m where m.class_id=creative_workspaces.class_id and m.user_id=creative_workspaces.owner_id
    ))))
  and (project_id is null or public.dkv_creative_project_visible(project_id)));

-- Files stay in existing PRIVATE student-work bucket. No public URLs; use short-lived signed URLs after authorization.
drop policy if exists creative_files_read on public.creative_project_files;
create policy creative_files_read on public.creative_project_files for select to authenticated
using (owner_id=auth.uid() or public.dkv_is_teacher(class_id) or (project_id is not null and public.dkv_creative_project_visible(project_id)));
drop policy if exists creative_files_insert on public.creative_project_files;
create policy creative_files_insert on public.creative_project_files for insert to authenticated
with check (owner_id=auth.uid() and public.dkv_is_member(class_id)
  and storage_path like class_id::text || '/' || auth.uid()::text || '/creative/%'
  and (project_id is null or public.dkv_creative_project_visible(project_id))
  and (storyboard_id is null or public.dkv_creative_storyboard_visible(storyboard_id))
  and (portfolio_item_id is null or exists(select 1 from public.creative_portfolio_items p where p.id=portfolio_item_id and p.class_id=class_id and (p.owner_id=auth.uid() or public.dkv_is_teacher(p.class_id)))));
drop policy if exists creative_files_delete on public.creative_project_files;
create policy creative_files_delete on public.creative_project_files for delete to authenticated
using (owner_id=auth.uid() or public.dkv_is_teacher(class_id));
-- Object path convention: <class_uuid>/<owner_uuid>/creative/<project-or-board>/<random-object-name>.
-- Validate MIME, size, virus/scanning requirements and file ownership in a trusted server path before metadata insertion.

-- Group assessment and individual-contribution assessment have different rows and review scopes.
drop policy if exists creative_assessments_teacher_read on public.creative_assessments;
create policy creative_assessments_teacher_read on public.creative_assessments for select to authenticated
using (public.dkv_is_teacher(class_id) or exists(select 1 from public.creative_projects p where p.id=project_id and p.owner_id=auth.uid()));
drop policy if exists creative_assessments_teacher_write on public.creative_assessments;
create policy creative_assessments_teacher_write on public.creative_assessments for all to authenticated
using (public.dkv_is_teacher(class_id)) with check (public.dkv_is_teacher(class_id) and teacher_id=auth.uid());
drop policy if exists creative_individual_read_self_or_teacher on public.creative_individual_assessments;
create policy creative_individual_read_self_or_teacher on public.creative_individual_assessments for select to authenticated
using (user_id=auth.uid() or exists(select 1 from public.creative_assessments a where a.id=assessment_id and public.dkv_is_teacher(a.class_id)));
drop policy if exists creative_individual_teacher_write on public.creative_individual_assessments;
create policy creative_individual_teacher_write on public.creative_individual_assessments for all to authenticated
using (exists(select 1 from public.creative_assessments a where a.id=assessment_id and public.dkv_is_teacher(a.class_id)))
with check (exists(
  select 1 from public.creative_assessments a
  join public.creative_projects p on p.id=a.project_id and p.class_id=a.class_id
  where a.id=assessment_id and public.dkv_is_teacher(a.class_id)
    and (user_id=p.owner_id or exists(select 1 from public.class_memberships m where m.class_id=a.class_id and m.user_id=creative_individual_assessments.user_id))
));

-- Rights logs are private to owner / class teachers.
drop policy if exists creative_rights_read on public.creative_rights_records;
create policy creative_rights_read on public.creative_rights_records for select to authenticated
using (owner_id=auth.uid() or public.dkv_is_teacher(class_id));
drop policy if exists creative_rights_insert on public.creative_rights_records;
create policy creative_rights_insert on public.creative_rights_records for insert to authenticated
with check (owner_id=auth.uid() and public.dkv_is_member(class_id) and (project_id is null or public.dkv_creative_project_visible(project_id)));
drop policy if exists creative_rights_update on public.creative_rights_records;
create policy creative_rights_update on public.creative_rights_records for update to authenticated
using (owner_id=auth.uid() or public.dkv_is_teacher(class_id)) with check (owner_id=auth.uid() or public.dkv_is_teacher(class_id));

-- Portfolio drafts are private; published works visible to classmates and teachers.
drop policy if exists creative_portfolio_read on public.creative_portfolio_items;
create policy creative_portfolio_read on public.creative_portfolio_items for select to authenticated
using (owner_id=auth.uid() or public.dkv_is_teacher(class_id) or (publication_status='published' and public.dkv_is_member(class_id)));
drop policy if exists creative_portfolio_insert on public.creative_portfolio_items;
create policy creative_portfolio_insert on public.creative_portfolio_items for insert to authenticated
with check (owner_id=auth.uid() and public.dkv_is_member(class_id) and publication_status in ('draft','pending') and (project_id is null or public.dkv_creative_project_visible(project_id)));
drop policy if exists creative_portfolio_update_owner_teacher on public.creative_portfolio_items;
create policy creative_portfolio_update_owner_teacher on public.creative_portfolio_items for update to authenticated
using (owner_id=auth.uid() or public.dkv_is_teacher(class_id))
with check ((owner_id=auth.uid() and public.dkv_is_member(class_id)) or public.dkv_is_teacher(class_id));
drop policy if exists creative_portfolio_delete_owner_teacher on public.creative_portfolio_items;
create policy creative_portfolio_delete_owner_teacher on public.creative_portfolio_items for delete to authenticated
using (owner_id=auth.uid() or public.dkv_is_teacher(class_id));

-- Competition brief is class-readable when open/results; owner and teachers can inspect all states.
drop policy if exists creative_competitions_read on public.creative_competitions;
create policy creative_competitions_read on public.creative_competitions for select to authenticated
using (created_by=auth.uid() or public.dkv_is_teacher(class_id) or (status in ('open','closed','results') and public.dkv_is_member(class_id)));
drop policy if exists creative_competitions_teacher_manage on public.creative_competitions;
create policy creative_competitions_teacher_manage on public.creative_competitions for all to authenticated
using (public.dkv_is_teacher(class_id)) with check (public.dkv_is_teacher(class_id) and created_by=auth.uid());
drop policy if exists creative_entries_read on public.creative_competition_entries;
create policy creative_entries_read on public.creative_competition_entries for select to authenticated
using (owner_id=auth.uid() or exists(select 1 from public.creative_competitions c where c.id=competition_id and public.dkv_is_teacher(c.class_id))
  or (moderation_status in ('public','winner') and exists(select 1 from public.creative_competitions c where c.id=competition_id and public.dkv_is_member(c.class_id))));
drop policy if exists creative_entries_insert on public.creative_competition_entries;
create policy creative_entries_insert on public.creative_competition_entries for insert to authenticated
with check (owner_id=auth.uid() and rights_confirmed and moderation_status='submitted'
  and exists(select 1 from public.creative_competitions c where c.id=competition_id and c.status='open' and public.dkv_is_member(c.class_id)));
drop policy if exists creative_entries_update_owner_teacher on public.creative_competition_entries;
create policy creative_entries_update_owner_teacher on public.creative_competition_entries for update to authenticated
using (owner_id=auth.uid() or exists(select 1 from public.creative_competitions c where c.id=competition_id and public.dkv_is_teacher(c.class_id)))
with check (owner_id=auth.uid() or exists(select 1 from public.creative_competitions c where c.id=competition_id and public.dkv_is_teacher(c.class_id)));
drop policy if exists creative_entries_delete_owner_teacher on public.creative_competition_entries;
create policy creative_entries_delete_owner_teacher on public.creative_competition_entries for delete to authenticated
using (owner_id=auth.uid() or exists(select 1 from public.creative_competitions c where c.id=competition_id and public.dkv_is_teacher(c.class_id)));

drop policy if exists creative_jury_teacher_read on public.creative_jury_scores;
create policy creative_jury_teacher_read on public.creative_jury_scores for select to authenticated
using (exists(select 1 from public.creative_competition_entries e join public.creative_competitions c on c.id=e.competition_id where e.id=entry_id and public.dkv_is_teacher(c.class_id)));
drop policy if exists creative_jury_teacher_write on public.creative_jury_scores;
create policy creative_jury_teacher_write on public.creative_jury_scores for all to authenticated
using (exists(select 1 from public.creative_competition_entries e join public.creative_competitions c on c.id=e.competition_id where e.id=entry_id and public.dkv_is_teacher(c.class_id)))
with check (juror_id=auth.uid() and exists(select 1 from public.creative_competition_entries e join public.creative_competitions c on c.id=e.competition_id where e.id=entry_id and public.dkv_is_teacher(c.class_id)));

drop policy if exists creative_votes_self_or_moderator_read on public.creative_votes;
create policy creative_votes_self_or_moderator_read on public.creative_votes for select to authenticated
using (voter_id=auth.uid() or exists(select 1 from public.creative_competitions c where c.id=competition_id and public.dkv_is_teacher(c.class_id)));
drop policy if exists creative_votes_insert_self on public.creative_votes;
create policy creative_votes_insert_self on public.creative_votes for insert to authenticated
with check (voter_id=auth.uid() and moderation_status='pending'
  and exists(select 1 from public.creative_competitions c where c.id=competition_id and c.status='open' and public.dkv_is_member(c.class_id))
  and exists(select 1 from public.creative_competition_entries e where e.id=entry_id and e.competition_id=creative_votes.competition_id and e.moderation_status='public' and e.owner_id<>auth.uid()));
drop policy if exists creative_votes_teacher_moderate on public.creative_votes;
create policy creative_votes_teacher_moderate on public.creative_votes for update to authenticated
using (exists(select 1 from public.creative_competitions c where c.id=competition_id and public.dkv_is_teacher(c.class_id)))
with check (exists(select 1 from public.creative_competitions c where c.id=competition_id and public.dkv_is_teacher(c.class_id)));

-- Business estimates and draft documents are private to owner and teacher; no payment processing is modeled.
drop policy if exists creative_business_read on public.creative_business_documents;
create policy creative_business_read on public.creative_business_documents for select to authenticated
using (owner_id=auth.uid() or public.dkv_is_teacher(class_id));
drop policy if exists creative_business_insert on public.creative_business_documents;
create policy creative_business_insert on public.creative_business_documents for insert to authenticated
with check (owner_id=auth.uid() and public.dkv_is_member(class_id) and (project_id is null or public.dkv_creative_project_visible(project_id)));
drop policy if exists creative_business_update on public.creative_business_documents;
create policy creative_business_update on public.creative_business_documents for update to authenticated
using (owner_id=auth.uid() or public.dkv_is_teacher(class_id)) with check (owner_id=auth.uid() or public.dkv_is_teacher(class_id));
drop policy if exists creative_business_delete on public.creative_business_documents;
create policy creative_business_delete on public.creative_business_documents for delete to authenticated
using (owner_id=auth.uid() or public.dkv_is_teacher(class_id));

-- API privileges are paired with RLS (no anon grant). Keep service_role keys server-side only.
grant select,insert,update,delete on table
  public.creative_projects,public.creative_project_members,public.creative_project_events,
  public.creative_storyboards,public.creative_storyboard_scenes,public.creative_storyboard_revisions,
  public.creative_workspaces,public.creative_project_files,public.creative_assessments,
  public.creative_individual_assessments,public.creative_rights_records,public.creative_portfolio_items,
  public.creative_competitions,public.creative_competition_entries,public.creative_jury_scores,
  public.creative_votes,public.creative_business_documents to authenticated;

-- IMPORTANT DEPLOYMENT GATES before connecting any UI to this draft:
-- 1) Add a server/RPC transition function for project stages, approvals, delivery and publication; never trust client-provided role/stage.
-- 2) Add/verify storage.objects policies for this path format while keeping student-work PRIVATE; never expose raw public URLs.
-- 3) Test RLS as at least two students in different classes, one teacher per class, and one administrator.
-- 4) Review consent, child-safety, retention, deletion, backups/restore, malware scanning, file MIME/size and school privacy policy.
-- 5) Add transactional assessment/audit rules and competition vote moderation before public launch.
-- 6) This extension does not migrate IndexedDB/localStorage data or connect creative-ecosystem.js to Supabase.
