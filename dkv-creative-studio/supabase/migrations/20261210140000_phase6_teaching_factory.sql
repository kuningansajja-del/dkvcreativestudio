-- DKV Creative Studio · Phase 6 Teaching Factory: Creative Media Production
-- Apply after the Phase 1 baseline, Phase 2/3/5 migrations, on a disposable staging project first.
-- All client and production records are class-scoped. Contracts/invoices are learning simulations only.

create table if not exists public.creative_factory_clients (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete restrict,
  client_name text not null,
  organization text not null default '',
  client_type text not null default 'simulation',
  contact_name text not null default '',
  contact_email text not null default '',
  contact_phone text not null default '',
  notes text not null default '',
  is_active boolean not null default true,
  created_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint creative_factory_client_type check (client_type in ('simulation','community','business','internal')),
  constraint creative_factory_client_name_length check (char_length(trim(client_name)) between 2 and 140),
  constraint creative_factory_client_org_length check (char_length(organization)<=160),
  constraint creative_factory_client_contact_length check (char_length(contact_name)<=120 and char_length(contact_email)<=254 and char_length(contact_phone)<=40),
  constraint creative_factory_client_notes_length check (char_length(notes)<=2000),
  unique(id,class_id)
);

create table if not exists public.creative_factory_jobs (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete restrict,
  client_id uuid not null,
  job_code text not null unique,
  title text not null,
  service_type text not null,
  client_brief text not null,
  target_audience text not null default '',
  objective text not null default '',
  deliverables jsonb not null default '[]'::jsonb,
  constraints text not null default '',
  due_at timestamptz not null,
  status text not null default 'briefed',
  created_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint creative_factory_job_client_fk foreign key(client_id,class_id) references public.creative_factory_clients(id,class_id) on delete restrict,
  constraint creative_factory_job_service check (service_type in ('branding','graphic-design','photography','product-photography','videography','short-film','live-streaming','social-content','other')),
  constraint creative_factory_job_status check (status in ('briefed','ready_for_production','in_production','revision','ready_for_delivery','delivered','evaluated','closed','cancelled')),
  constraint creative_factory_job_title_length check (char_length(trim(title)) between 3 and 160),
  constraint creative_factory_job_brief_length check (char_length(trim(client_brief)) between 20 and 5000),
  constraint creative_factory_job_audience_length check (char_length(target_audience)<=1000 and char_length(objective)<=2000 and char_length(constraints)<=2000),
  constraint creative_factory_job_deliverables check (jsonb_typeof(deliverables)='array' and jsonb_array_length(deliverables) between 1 and 20),
  unique(id,class_id)
);

create table if not exists public.creative_factory_team (
  job_id uuid not null,
  class_id uuid not null,
  user_id uuid not null references public.profiles(id) on delete restrict,
  production_role text not null,
  responsibility text not null,
  assigned_by uuid not null references public.profiles(id) on delete restrict,
  joined_at timestamptz not null default now(),
  constraint creative_factory_team_job_fk foreign key(job_id,class_id) references public.creative_factory_jobs(id,class_id) on delete restrict,
  constraint creative_factory_team_role_length check (char_length(trim(production_role)) between 2 and 80),
  constraint creative_factory_team_responsibility_length check (char_length(trim(responsibility)) between 3 and 600),
  primary key(job_id,user_id)
);

create table if not exists public.creative_factory_documents (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null,
  class_id uuid not null,
  kind text not null,
  title text not null,
  payload jsonb not null default '{}'::jsonb,
  total_amount numeric(14,0) not null default 0,
  status text not null default 'draft',
  version integer not null default 1,
  created_by uuid not null references public.profiles(id) on delete restrict,
  updated_by uuid not null references public.profiles(id) on delete restrict,
  reviewed_by uuid references public.profiles(id) on delete restrict,
  reviewed_at timestamptz,
  review_feedback text not null default '',
  decision_by uuid references public.profiles(id) on delete restrict,
  decision_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint creative_factory_document_job_fk foreign key(job_id,class_id) references public.creative_factory_jobs(id,class_id) on delete restrict,
  constraint creative_factory_document_kind check (kind in ('proposal','budget','quotation','contract','invoice','portfolio')),
  constraint creative_factory_document_status check (status in ('draft','pending','approved','rejected','accepted','signed','issued','paid')),
  constraint creative_factory_document_title_length check (char_length(trim(title)) between 2 and 180),
  constraint creative_factory_document_amount check (total_amount between 0 and 1000000000000),
  constraint creative_factory_document_payload_size check (pg_catalog.pg_column_size(payload)<=65536),
  constraint creative_factory_document_review_feedback check (char_length(review_feedback)<=3000),
  constraint creative_factory_document_version check (version between 1 and 10000),
  unique(job_id,kind)
);

create table if not exists public.creative_factory_milestones (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null,
  class_id uuid not null,
  code text not null,
  title text not null,
  instructions text not null,
  position smallint not null,
  due_at timestamptz not null,
  status text not null default 'not_started',
  submission_note text not null default '',
  submitted_at timestamptz,
  teacher_feedback text not null default '',
  reviewed_by uuid references public.profiles(id) on delete restrict,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint creative_factory_milestone_job_fk foreign key(job_id,class_id) references public.creative_factory_jobs(id,class_id) on delete restrict,
  constraint creative_factory_milestone_code check (code in ('kickoff','preproduction','production','quality-review','delivery')),
  constraint creative_factory_milestone_status check (status in ('not_started','in_progress','submitted','changes_requested','approved')),
  constraint creative_factory_milestone_position check (position between 1 and 10),
  constraint creative_factory_milestone_text check (char_length(trim(title)) between 2 and 160 and char_length(trim(instructions)) between 10 and 2000 and char_length(submission_note)<=3000 and char_length(teacher_feedback)<=3000),
  unique(job_id,code),
  unique(job_id,position),
  unique(id,job_id,class_id)
);

create table if not exists public.creative_factory_reviews (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null,
  class_id uuid not null,
  milestone_id uuid not null,
  reviewer_id uuid not null references public.profiles(id) on delete restrict,
  decision text not null,
  feedback text not null,
  created_at timestamptz not null default now(),
  constraint creative_factory_review_milestone_fk foreign key(milestone_id,job_id,class_id) references public.creative_factory_milestones(id,job_id,class_id) on delete restrict,
  constraint creative_factory_review_decision check (decision in ('approved','changes_requested')),
  constraint creative_factory_review_feedback check (char_length(trim(feedback)) between 3 and 3000)
);

create table if not exists public.creative_factory_assets (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null,
  class_id uuid not null,
  milestone_id uuid,
  uploaded_by uuid not null references public.profiles(id) on delete restrict,
  asset_type text not null,
  storage_path text not null unique,
  file_name text not null,
  mime_type text not null,
  byte_size bigint not null,
  caption text not null default '',
  created_at timestamptz not null default now(),
  constraint creative_factory_asset_job_fk foreign key(job_id,class_id) references public.creative_factory_jobs(id,class_id) on delete restrict,
  constraint creative_factory_asset_milestone_fk foreign key(milestone_id,job_id,class_id) references public.creative_factory_milestones(id,job_id,class_id) on delete restrict,
  constraint creative_factory_asset_type check (asset_type in ('evidence','delivery','portfolio')),
  constraint creative_factory_asset_path check (storage_path !~ '(^/|//|\.\.)'),
  constraint creative_factory_asset_name check (char_length(trim(file_name)) between 1 and 180),
  constraint creative_factory_asset_mime check (mime_type in ('application/pdf','text/plain','text/markdown','image/jpeg','image/png','image/webp','video/mp4','video/webm','video/quicktime','audio/mpeg','audio/wav','audio/mp4')),
  constraint creative_factory_asset_size check (byte_size between 1 and 52428800),
  constraint creative_factory_asset_caption check (char_length(caption)<=1500)
);

create table if not exists public.creative_factory_worklogs (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null,
  class_id uuid not null,
  milestone_id uuid,
  user_id uuid not null references public.profiles(id) on delete restrict,
  activity text not null,
  minutes integer not null,
  note text not null default '',
  created_at timestamptz not null default now(),
  constraint creative_factory_worklog_job_fk foreign key(job_id,class_id) references public.creative_factory_jobs(id,class_id) on delete restrict,
  constraint creative_factory_worklog_milestone_fk foreign key(milestone_id,job_id,class_id) references public.creative_factory_milestones(id,job_id,class_id) on delete restrict,
  constraint creative_factory_worklog_activity check (char_length(trim(activity)) between 3 and 180 and char_length(note)<=1500),
  constraint creative_factory_worklog_minutes check (minutes between 1 and 1440)
);

create table if not exists public.creative_factory_cost_entries (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null,
  class_id uuid not null,
  entered_by uuid not null references public.profiles(id) on delete restrict,
  category text not null,
  description text not null,
  amount numeric(14,0) not null,
  occurred_on date not null default current_date,
  created_at timestamptz not null default now(),
  constraint creative_factory_cost_job_fk foreign key(job_id,class_id) references public.creative_factory_jobs(id,class_id) on delete restrict,
  constraint creative_factory_cost_text check (char_length(trim(category)) between 2 and 100 and char_length(trim(description)) between 3 and 500),
  constraint creative_factory_cost_amount check (amount between 1 and 1000000000000)
);

create table if not exists public.creative_factory_evaluations (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null,
  class_id uuid not null,
  scope text not null,
  student_id uuid references public.profiles(id) on delete restrict,
  quality_score numeric(3,1) not null,
  contribution_score numeric(3,1),
  rubric_scores jsonb not null default '{}'::jsonb,
  feedback text not null,
  reviewer_id uuid not null references public.profiles(id) on delete restrict,
  reviewed_at timestamptz not null default now(),
  constraint creative_factory_evaluation_job_fk foreign key(job_id,class_id) references public.creative_factory_jobs(id,class_id) on delete restrict,
  constraint creative_factory_evaluation_scope check ((scope='team' and student_id is null and contribution_score is null) or (scope='individual' and student_id is not null and contribution_score between 1 and 5)),
  constraint creative_factory_evaluation_scores check (quality_score between 1 and 5 and (contribution_score is null or contribution_score between 1 and 5)),
  constraint creative_factory_evaluation_feedback check (char_length(trim(feedback)) between 3 and 3000),
  constraint creative_factory_evaluation_rubric check (pg_catalog.pg_column_size(rubric_scores)<=16000)
);
create unique index if not exists creative_factory_team_eval_once on public.creative_factory_evaluations(job_id) where scope='team';
create unique index if not exists creative_factory_individual_eval_once on public.creative_factory_evaluations(job_id,student_id) where scope='individual';

create index if not exists creative_factory_clients_class_idx on public.creative_factory_clients(class_id,is_active,created_at desc);
create index if not exists creative_factory_jobs_class_status_idx on public.creative_factory_jobs(class_id,status,due_at);
create index if not exists creative_factory_team_user_idx on public.creative_factory_team(class_id,user_id,job_id);
create index if not exists creative_factory_documents_job_idx on public.creative_factory_documents(job_id,kind,status);
create index if not exists creative_factory_milestones_job_idx on public.creative_factory_milestones(job_id,position,status);
create index if not exists creative_factory_assets_job_idx on public.creative_factory_assets(job_id,created_at desc);
create index if not exists creative_factory_worklogs_job_idx on public.creative_factory_worklogs(job_id,user_id,created_at desc);
create index if not exists creative_factory_cost_entries_job_idx on public.creative_factory_cost_entries(job_id,occurred_on desc);
create index if not exists creative_factory_evaluations_job_idx on public.creative_factory_evaluations(job_id,scope,student_id);

create or replace function public.dkv_is_factory_member(p_job_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists(
    select 1 from public.creative_factory_team t
    join public.creative_factory_jobs j on j.id=t.job_id and j.class_id=t.class_id
    join public.class_memberships cm on cm.class_id=j.class_id and cm.user_id=t.user_id
    where t.job_id=p_job_id and t.user_id=auth.uid()
  )
$$;
create or replace function public.dkv_is_factory_teacher(p_job_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $$ select exists(select 1 from public.creative_factory_jobs j where j.id=p_job_id and public.dkv_is_teacher(j.class_id)) $$;
revoke all on function public.dkv_is_factory_member(uuid) from public,anon;
revoke all on function public.dkv_is_factory_teacher(uuid) from public,anon;
grant execute on function public.dkv_is_factory_member(uuid),public.dkv_is_factory_teacher(uuid) to authenticated,service_role;

create or replace function public.dkv_factory_roster(p_class_id uuid,p_job_id uuid)
returns table(user_id uuid,full_name text,role public.dkv_role)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if auth.role()<>'authenticated' then raise exception 'Authenticated session required'; end if;
  if public.dkv_is_teacher(p_class_id) then
    return query select p.id,p.full_name,p.role from public.class_memberships cm join public.profiles p on p.id=cm.user_id where cm.class_id=p_class_id and p.role='siswa' order by p.full_name,p.id;
    return;
  end if;
  if p_job_id is not null and exists(select 1 from public.creative_factory_jobs j where j.id=p_job_id and j.class_id=p_class_id) and public.dkv_is_factory_member(p_job_id) then
    return query select p.id,p.full_name,p.role from public.creative_factory_team t join public.class_memberships cm on cm.class_id=t.class_id and cm.user_id=t.user_id join public.profiles p on p.id=t.user_id where t.job_id=p_job_id and p.role='siswa' order by p.full_name,p.id;
    return;
  end if;
  raise exception 'Factory roster access is limited to the assigned class supervisor or job team';
end $$;
revoke all on function public.dkv_factory_roster(uuid,uuid) from public,anon;
grant execute on function public.dkv_factory_roster(uuid,uuid) to authenticated;

create or replace function public.dkv_factory_save_client(
  p_client_id uuid,p_class_id uuid,p_client_name text,p_organization text,p_client_type text,
  p_contact_name text,p_contact_email text,p_contact_phone text,p_notes text,p_is_active boolean
) returns uuid language plpgsql security definer set search_path = ''
as $$
declare v_id uuid;
begin
  if auth.role()<>'authenticated' or not public.dkv_is_teacher(p_class_id) then raise exception 'Only the assigned teacher or administrator can manage factory clients'; end if;
  if trim(coalesce(p_client_name,''))='' or char_length(trim(p_client_name)) not between 2 and 140 then raise exception 'Client name must be 2 to 140 characters'; end if;
  if p_client_type not in ('simulation','community','business','internal') then raise exception 'Unsupported client type'; end if;
  if char_length(coalesce(p_organization,''))>160 or char_length(coalesce(p_contact_name,''))>120 or char_length(coalesce(p_contact_email,''))>254 or char_length(coalesce(p_contact_phone,''))>40 or char_length(coalesce(p_notes,''))>2000 then raise exception 'Client details exceed the allowed length'; end if;
  if p_client_id is null then
    insert into public.creative_factory_clients(class_id,client_name,organization,client_type,contact_name,contact_email,contact_phone,notes,is_active,created_by)
    values(p_class_id,trim(p_client_name),trim(coalesce(p_organization,'')),p_client_type,trim(coalesce(p_contact_name,'')),trim(coalesce(p_contact_email,'')),trim(coalesce(p_contact_phone,'')),trim(coalesce(p_notes,'')),coalesce(p_is_active,true),auth.uid()) returning id into v_id;
  else
    update public.creative_factory_clients c set client_name=trim(p_client_name),organization=trim(coalesce(p_organization,'')),client_type=p_client_type,
      contact_name=trim(coalesce(p_contact_name,'')),contact_email=trim(coalesce(p_contact_email,'')),contact_phone=trim(coalesce(p_contact_phone,'')),notes=trim(coalesce(p_notes,'')),is_active=coalesce(p_is_active,true),updated_at=pg_catalog.now()
    where c.id=p_client_id and c.class_id=p_class_id returning c.id into v_id;
    if v_id is null then raise exception 'Client record was not found in this class'; end if;
  end if;
  return v_id;
end $$;
revoke all on function public.dkv_factory_save_client(uuid,uuid,text,text,text,text,text,text,text,boolean) from public,anon;
grant execute on function public.dkv_factory_save_client(uuid,uuid,text,text,text,text,text,text,text,boolean) to authenticated;

create or replace function public.dkv_factory_create_job(
  p_class_id uuid,p_client_id uuid,p_title text,p_service_type text,p_client_brief text,
  p_target_audience text,p_objective text,p_deliverables jsonb,p_constraints text,p_due_at timestamptz,p_team jsonb
) returns uuid language plpgsql security definer set search_path = ''
as $$
declare
  v_job_id uuid:=gen_random_uuid(); v_job_code text; v_item jsonb; v_user_id uuid; v_count integer; v_seen uuid[]:=array[]::uuid[];
  v_ratio numeric; v_position integer:=0; v_stage record;
begin
  if auth.role()<>'authenticated' or not public.dkv_is_teacher(p_class_id) then raise exception 'Only the assigned teacher or administrator can open a factory job'; end if;
  if not exists(select 1 from public.creative_factory_clients c where c.id=p_client_id and c.class_id=p_class_id and c.is_active) then raise exception 'Choose an active client in this class'; end if;
  if char_length(trim(coalesce(p_title,''))) not between 3 and 160 or char_length(trim(coalesce(p_client_brief,''))) not between 20 and 5000 then raise exception 'Job title and client brief are required'; end if;
  if p_service_type not in ('branding','graphic-design','photography','product-photography','videography','short-film','live-streaming','social-content','other') then raise exception 'Unsupported creative service'; end if;
  if jsonb_typeof(p_deliverables) is distinct from 'array' then raise exception 'Deliverables must be supplied as a list'; end if;
  if jsonb_array_length(p_deliverables) not between 1 and 20 then raise exception 'Add between 1 and 20 deliverables'; end if;
  if exists(select 1 from jsonb_array_elements(p_deliverables) as item(value) where jsonb_typeof(item.value) is distinct from 'string' or char_length(trim(item.value#>>'{}')) not between 2 and 300) then raise exception 'Each deliverable must be a 2 to 300 character text item'; end if;
  if p_due_at is null or p_due_at<=pg_catalog.now()+interval '2 days' or p_due_at>pg_catalog.now()+interval '365 days' then raise exception 'Deadline must be between 2 and 365 days from now'; end if;
  if jsonb_typeof(p_team) is distinct from 'array' then raise exception 'Production team must be a JSON array'; end if;
  v_count:=jsonb_array_length(p_team);
  if v_count not between 1 and 8 then raise exception 'A production team must have 1 to 8 students'; end if;
  for v_item in select value from jsonb_array_elements(p_team) loop
    if jsonb_typeof(v_item) is distinct from 'object' or coalesce(v_item->>'user_id','') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then raise exception 'Team entry is invalid'; end if;
    v_user_id:=(v_item->>'user_id')::uuid;
    if v_user_id=any(v_seen) then raise exception 'Production team cannot include duplicate students'; end if;
    v_seen:=array_append(v_seen,v_user_id);
    if not exists(select 1 from public.class_memberships cm join public.profiles p on p.id=cm.user_id where cm.class_id=p_class_id and cm.user_id=v_user_id and p.role='siswa') then raise exception 'Every production member must be an enrolled student'; end if;
    if char_length(trim(coalesce(v_item->>'production_role',''))) not between 2 and 80 or char_length(trim(coalesce(v_item->>'responsibility',''))) not between 3 and 600 then raise exception 'Each student needs a production role and responsibility'; end if;
  end loop;
  v_job_code:='TF-'||to_char(pg_catalog.now(),'YYMMDD')||'-'||upper(substr(v_job_id::text,1,6));
  insert into public.creative_factory_jobs(id,class_id,client_id,job_code,title,service_type,client_brief,target_audience,objective,deliverables,constraints,due_at,status,created_by)
  values(v_job_id,p_class_id,p_client_id,v_job_code,trim(p_title),p_service_type,trim(p_client_brief),trim(coalesce(p_target_audience,'')),trim(coalesce(p_objective,'')),p_deliverables,trim(coalesce(p_constraints,'')),p_due_at,'briefed',auth.uid());
  for v_item in select value from jsonb_array_elements(p_team) loop
    insert into public.creative_factory_team(job_id,class_id,user_id,production_role,responsibility,assigned_by)
    values(v_job_id,p_class_id,(v_item->>'user_id')::uuid,trim(v_item->>'production_role'),trim(v_item->>'responsibility'),auth.uid());
  end loop;
  insert into public.creative_factory_documents(job_id,class_id,kind,title,payload,created_by,updated_by)
  values
    (v_job_id,p_class_id,'proposal','Creative proposal','{}'::jsonb,auth.uid(),auth.uid()),
    (v_job_id,p_class_id,'budget','Production budget','{"lines":[]}'::jsonb,auth.uid(),auth.uid()),
    (v_job_id,p_class_id,'quotation','Client quotation','{"lines":[]}'::jsonb,auth.uid(),auth.uid()),
    (v_job_id,p_class_id,'contract','Educational contract template','{}'::jsonb,auth.uid(),auth.uid()),
    (v_job_id,p_class_id,'portfolio','Project portfolio','{}'::jsonb,auth.uid(),auth.uid());
  for v_stage in select * from (values
    ('kickoff','Creative direction & kickoff','Kembangkan proposal yang menjawab brief, kunci tujuan, dan samakan ekspektasi tim.',0.18::numeric),
    ('preproduction','Pre-production & readiness','Siapkan aset, jadwal, production plan, dan checklist sebelum produksi.',0.38::numeric),
    ('production','Production & process evidence','Catat aktivitas, kontribusi kru, penggunaan biaya, dan bukti proses produksi.',0.64::numeric),
    ('quality-review','Quality review & revisions','Periksa kualitas terhadap brief, dokumentasikan feedback, lalu revisi bila diperlukan.',0.86::numeric),
    ('delivery','Final delivery & handoff','Serahkan file final, format, versi, catatan handoff, dan checklist penerimaan.',1.00::numeric)
  ) as stages(code,title,instructions,due_ratio) order by due_ratio loop
    v_position:=v_position+1;
    v_ratio:=extract(epoch from (p_due_at-pg_catalog.now()))*v_stage.due_ratio;
    insert into public.creative_factory_milestones(job_id,class_id,code,title,instructions,position,due_at,status)
    values(v_job_id,p_class_id,v_stage.code,v_stage.title,v_stage.instructions,v_position,pg_catalog.now()+pg_catalog.make_interval(secs=>v_ratio::double precision), 'not_started');
  end loop;
  return v_job_id;
end $$;
revoke all on function public.dkv_factory_create_job(uuid,uuid,text,text,text,text,text,jsonb,text,timestamptz,jsonb) from public,anon;
grant execute on function public.dkv_factory_create_job(uuid,uuid,text,text,text,text,text,jsonb,text,timestamptz,jsonb) to authenticated;

create or replace function public.dkv_factory_payload_total(p_kind text,p_payload jsonb)
returns numeric language plpgsql immutable set search_path = ''
as $$
declare v_line jsonb; v_count integer; v_qty numeric; v_unit_amount numeric; v_total numeric:=0; v_amount_key text;
begin
  if p_kind not in ('budget','quotation') then return 0; end if;
  if jsonb_typeof(p_payload->'lines') is distinct from 'array' then return 0; end if;
  v_count:=jsonb_array_length(p_payload->'lines');
  if v_count>40 then raise exception 'A financial document is limited to 40 line items'; end if;
  v_amount_key:=case when p_kind='budget' then 'unit_cost' else 'unit_price' end;
  for v_line in select value from jsonb_array_elements(p_payload->'lines') loop
    if char_length(trim(coalesce(v_line->>'label',''))) not between 2 and 160 then raise exception 'Each budget/quotation item needs a short label'; end if;
    if coalesce(v_line->>'quantity','') !~ '^[0-9]+(\.[0-9]{1,2})?$' or coalesce(v_line->>v_amount_key,'') !~ '^[0-9]+(\.[0-9]{1,2})?$' then raise exception 'Quantity and unit amounts must be non-negative numbers'; end if;
    v_qty:=(v_line->>'quantity')::numeric; v_unit_amount:=(v_line->>v_amount_key)::numeric;
    if v_qty<=0 or v_qty>10000 or v_unit_amount<0 or v_unit_amount>100000000000 then raise exception 'Quantity or unit amount is outside the allowed range'; end if;
    v_total:=v_total+v_qty*v_unit_amount;
  end loop;
  return round(v_total,0);
end $$;
revoke all on function public.dkv_factory_payload_total(text,jsonb) from public,anon;
grant execute on function public.dkv_factory_payload_total(text,jsonb) to authenticated,service_role;

create or replace function public.dkv_factory_save_document(p_job_id uuid,p_kind text,p_title text,p_payload jsonb)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare v_doc public.creative_factory_documents%rowtype; v_id uuid; v_amount numeric; v_role public.dkv_role;
begin
  if auth.role()<>'authenticated' then raise exception 'Authenticated session required'; end if;
  if p_kind not in ('proposal','budget','quotation','contract','portfolio','invoice') or jsonb_typeof(p_payload) is distinct from 'object' or pg_catalog.pg_column_size(p_payload)>65536 then raise exception 'Factory document payload is invalid or too large'; end if;
  if not (public.dkv_is_factory_member(p_job_id) or public.dkv_is_factory_teacher(p_job_id)) then raise exception 'Only the assigned production team or class supervisor can access this job'; end if;
  v_role:=public.dkv_current_role();
  if p_kind='invoice' and v_role not in ('admin','guru') then raise exception 'Only a teacher can prepare the simulated invoice'; end if;
  if p_kind<>'invoice' and v_role='siswa' and p_kind not in ('proposal','budget','quotation','contract','portfolio') then raise exception 'This role cannot edit the selected document'; end if;
  if char_length(trim(coalesce(p_title,''))) not between 2 and 180 then raise exception 'Document title must be 2 to 180 characters'; end if;
  if p_kind='portfolio' and not exists(select 1 from public.creative_factory_jobs j where j.id=p_job_id and j.status='evaluated') then raise exception 'Portfolio drafts unlock after project evaluation'; end if;
  v_amount:=case when p_kind in ('budget','quotation') then public.dkv_factory_payload_total(p_kind,p_payload) else 0 end;
  select d.* into v_doc from public.creative_factory_documents d where d.job_id=p_job_id and d.kind=p_kind for update;
  if found then
    if v_doc.status not in ('draft','rejected') then raise exception 'Approved or in-review documents are locked; request revision from the supervisor'; end if;
    if v_doc.kind='invoice' and v_role='siswa' then raise exception 'Students cannot edit invoice records'; end if;
    update public.creative_factory_documents d set title=trim(p_title),payload=p_payload,total_amount=v_amount,status='draft',version=d.version+1,
      updated_by=auth.uid(),reviewed_by=null,reviewed_at=null,review_feedback='',decision_by=null,decision_at=null,updated_at=pg_catalog.now()
    where d.id=v_doc.id returning d.id into v_id;
  else
    insert into public.creative_factory_documents(job_id,class_id,kind,title,payload,total_amount,created_by,updated_by)
    select p_job_id,j.class_id,p_kind,trim(p_title),p_payload,v_amount,auth.uid(),auth.uid() from public.creative_factory_jobs j where j.id=p_job_id returning id into v_id;
  end if;
  return v_id;
end $$;
revoke all on function public.dkv_factory_save_document(uuid,text,text,jsonb) from public,anon;
grant execute on function public.dkv_factory_save_document(uuid,text,text,jsonb) to authenticated;

create or replace function public.dkv_factory_submit_document(p_job_id uuid,p_kind text)
returns boolean language plpgsql security definer set search_path = ''
as $$
declare v_doc public.creative_factory_documents%rowtype; v_proposal text; v_budget text; v_quote text;
begin
  if auth.role()<>'authenticated' or not (public.dkv_is_factory_member(p_job_id) or public.dkv_is_factory_teacher(p_job_id)) then raise exception 'Only the production team can submit a job document'; end if;
  if p_kind not in ('proposal','budget','quotation','contract','portfolio') then raise exception 'This document is not submitted for supervisor review'; end if;
  select d.* into v_doc from public.creative_factory_documents d where d.job_id=p_job_id and d.kind=p_kind for update;
  if not found or v_doc.status not in ('draft','rejected') then raise exception 'Save a draft or revise a returned document before submission'; end if;
  if p_kind='proposal' and (char_length(trim(coalesce(v_doc.payload->>'summary','')))<20 or char_length(trim(coalesce(v_doc.payload->>'concept','')))<20) then raise exception 'Proposal needs a clear summary and creative concept'; end if;
  if p_kind='budget' then
    if jsonb_typeof(v_doc.payload->'lines') is distinct from 'array' then raise exception 'Production budget items must be a list'; end if;
    if v_doc.total_amount<=0 or jsonb_array_length(v_doc.payload->'lines')<1 then raise exception 'Production budget needs at least one cost line'; end if;
  end if;
  if p_kind='quotation' then
    if jsonb_typeof(v_doc.payload->'lines') is distinct from 'array' then raise exception 'Quotation items must be a list'; end if;
    if v_doc.total_amount<=0 or jsonb_array_length(v_doc.payload->'lines')<1 then raise exception 'Quotation needs at least one priced deliverable'; end if;
  end if;
  if p_kind='budget' then select status into v_proposal from public.creative_factory_documents where job_id=p_job_id and kind='proposal'; if v_proposal is distinct from 'approved' then raise exception 'Supervisor approval of the proposal is required before budget review'; end if; end if;
  if p_kind='quotation' then
    select status into v_proposal from public.creative_factory_documents where job_id=p_job_id and kind='proposal';
    select status into v_budget from public.creative_factory_documents where job_id=p_job_id and kind='budget';
    if v_proposal is distinct from 'approved' or v_budget is distinct from 'approved' then raise exception 'Proposal and budget must be approved before quotation review'; end if;
  end if;
  if p_kind='contract' then
    select status into v_quote from public.creative_factory_documents where job_id=p_job_id and kind='quotation';
    if v_quote is distinct from 'accepted' or char_length(trim(coalesce(v_doc.payload->>'terms','')))<30 then raise exception 'An accepted quotation and clear contract terms are required'; end if;
  end if;
  if p_kind='portfolio' then
    if not exists(select 1 from public.creative_factory_jobs j where j.id=p_job_id and j.status='evaluated') then raise exception 'Project evaluation must be complete before portfolio review'; end if;
    if char_length(trim(coalesce(v_doc.payload->>'portfolio_title',''))) not between 3 and 160 or char_length(trim(coalesce(v_doc.payload->>'summary','')))<20 or char_length(coalesce(v_doc.payload->>'credit_line',''))>500 then raise exception 'Portfolio needs a title, project summary, and valid crew credit'; end if;
    if coalesce(v_doc.payload->>'cover_asset_id','') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then raise exception 'Choose a valid final work file for the portfolio'; end if;
    if not exists(select 1 from public.creative_factory_assets a where a.id=(v_doc.payload->>'cover_asset_id')::uuid and a.job_id=p_job_id and a.asset_type in ('delivery','portfolio')) then raise exception 'Portfolio cover must be a delivery asset from this job'; end if;
    if exists(select 1 from public.creative_factory_team t where t.job_id=p_job_id and not exists(select 1 from public.creative_factory_evaluations e where e.job_id=p_job_id and e.scope='individual' and e.student_id=t.user_id)) then raise exception 'Every team member needs an individual contribution evaluation'; end if;
    if not exists(select 1 from public.creative_factory_evaluations e where e.job_id=p_job_id and e.scope='team') or not exists(select 1 from public.creative_factory_assets a where a.job_id=p_job_id and a.asset_type in ('delivery','portfolio')) then raise exception 'Team evaluation and final work are required before portfolio review'; end if;
  end if;
  update public.creative_factory_documents d set status='pending',updated_by=auth.uid(),updated_at=pg_catalog.now() where d.id=v_doc.id;
  return true;
end $$;
revoke all on function public.dkv_factory_submit_document(uuid,text) from public,anon;
grant execute on function public.dkv_factory_submit_document(uuid,text) to authenticated;

create or replace function public.dkv_factory_review_document(p_document_id uuid,p_decision text,p_feedback text)
returns boolean language plpgsql security definer set search_path = ''
as $$
declare v_doc public.creative_factory_documents%rowtype;
begin
  if auth.role()<>'authenticated' or p_decision not in ('approved','rejected') or char_length(trim(coalesce(p_feedback,''))) not between 3 and 3000 then raise exception 'Supervisor decision and written feedback are required'; end if;
  select d.* into v_doc from public.creative_factory_documents d where d.id=p_document_id for update;
  if not found or not public.dkv_is_factory_teacher(v_doc.job_id) then raise exception 'Only the assigned class supervisor can review this document'; end if;
  if v_doc.status<>'pending' or v_doc.kind='invoice' then raise exception 'This document is not awaiting supervisor review'; end if;
  if v_doc.kind='quotation' then
    if not exists(select 1 from public.creative_factory_documents d where d.job_id=v_doc.job_id and d.kind='proposal' and d.status='approved') or not exists(select 1 from public.creative_factory_documents d where d.job_id=v_doc.job_id and d.kind='budget' and d.status='approved') then raise exception 'Approve the proposal and budget before quotation'; end if;
  end if;
  if v_doc.kind='contract' and not exists(select 1 from public.creative_factory_documents d where d.job_id=v_doc.job_id and d.kind='quotation' and d.status='accepted') then raise exception 'Client-simulated quotation acceptance is required before contract approval'; end if;
  update public.creative_factory_documents d set status=p_decision,reviewed_by=auth.uid(),reviewed_at=pg_catalog.now(),review_feedback=trim(p_feedback),updated_at=pg_catalog.now() where d.id=v_doc.id;
  return true;
end $$;
revoke all on function public.dkv_factory_review_document(uuid,text,text) from public,anon;
grant execute on function public.dkv_factory_review_document(uuid,text,text) to authenticated;

create or replace function public.dkv_factory_accept_document(p_document_id uuid,p_action text)
returns boolean language plpgsql security definer set search_path = ''
as $$
declare v_doc public.creative_factory_documents%rowtype;
begin
  if auth.role()<>'authenticated' then raise exception 'Authenticated supervisor session required'; end if;
  select d.* into v_doc from public.creative_factory_documents d where d.id=p_document_id for update;
  if not found or not public.dkv_is_factory_teacher(v_doc.job_id) then raise exception 'Only the assigned supervisor can record a simulated client/contract decision'; end if;
  if p_action='accept_quote' and v_doc.kind='quotation' and v_doc.status='approved' then
    update public.creative_factory_documents set status='accepted',decision_by=auth.uid(),decision_at=pg_catalog.now(),updated_at=pg_catalog.now() where id=v_doc.id;
  elsif p_action='sign_contract' and v_doc.kind='contract' and v_doc.status='approved'
    and exists(select 1 from public.creative_factory_documents q where q.job_id=v_doc.job_id and q.kind='quotation' and q.status='accepted') then
    update public.creative_factory_documents set status='signed',decision_by=auth.uid(),decision_at=pg_catalog.now(),updated_at=pg_catalog.now() where id=v_doc.id;
    update public.creative_factory_jobs set status='ready_for_production',updated_at=pg_catalog.now() where id=v_doc.job_id and status='briefed';
  else raise exception 'The requested acceptance or simulated signature is not available'; end if;
  return true;
end $$;
revoke all on function public.dkv_factory_accept_document(uuid,text) from public,anon;
grant execute on function public.dkv_factory_accept_document(uuid,text) to authenticated;

create or replace function public.dkv_factory_authorize_production(p_job_id uuid)
returns boolean language plpgsql security definer set search_path = ''
as $$
begin
  if auth.role()<>'authenticated' or not public.dkv_is_factory_teacher(p_job_id) then raise exception 'Only the class supervisor can authorize production'; end if;
  if not exists(select 1 from public.creative_factory_jobs j where j.id=p_job_id and j.status='ready_for_production')
    or not exists(select 1 from public.creative_factory_documents d where d.job_id=p_job_id and d.kind='proposal' and d.status='approved')
    or not exists(select 1 from public.creative_factory_documents d where d.job_id=p_job_id and d.kind='budget' and d.status='approved')
    or not exists(select 1 from public.creative_factory_documents d where d.job_id=p_job_id and d.kind='quotation' and d.status='accepted')
    or not exists(select 1 from public.creative_factory_documents d where d.job_id=p_job_id and d.kind='contract' and d.status='signed') then raise exception 'Proposal, budget, accepted quotation, and simulated signed contract are required'; end if;
  update public.creative_factory_jobs set status='in_production',updated_at=pg_catalog.now() where id=p_job_id;
  update public.creative_factory_milestones set status='in_progress',updated_at=pg_catalog.now() where job_id=p_job_id and position=1;
  return true;
end $$;
revoke all on function public.dkv_factory_authorize_production(uuid) from public,anon;
grant execute on function public.dkv_factory_authorize_production(uuid) to authenticated;

create or replace function public.dkv_factory_valid_object_name(p_name text)
returns boolean language sql immutable set search_path = ''
as $$ select p_name ~ '^factory/[0-9a-fA-F-]{36}/[0-9a-fA-F-]{36}/[0-9a-fA-F-]{36}/[A-Za-z0-9_-]{8,40}_[^/]{1,180}$' and p_name !~ '(^/|//|\.\.)' $$;
revoke all on function public.dkv_factory_valid_object_name(text) from public,anon;
grant execute on function public.dkv_factory_valid_object_name(text) to authenticated,service_role;

create or replace function public.dkv_factory_can_upload_object(p_name text)
returns boolean language plpgsql stable security definer set search_path = ''
as $$
declare v_class uuid; v_job uuid; v_owner uuid;
begin
  if auth.role()<>'authenticated' or not public.dkv_factory_valid_object_name(p_name) then return false; end if;
  v_class:=split_part(p_name,'/',2)::uuid; v_job:=split_part(p_name,'/',3)::uuid; v_owner:=split_part(p_name,'/',4)::uuid;
  return v_owner=auth.uid() and exists(select 1 from public.creative_factory_jobs j where j.id=v_job and j.class_id=v_class and (public.dkv_is_factory_member(j.id) or public.dkv_is_factory_teacher(j.id)));
exception when others then return false;
end $$;
create or replace function public.dkv_factory_can_read_object(p_name text)
returns boolean language plpgsql stable security definer set search_path = ''
as $$
begin
  if auth.role()<>'authenticated' or not public.dkv_factory_valid_object_name(p_name) then return false; end if;
  return exists(select 1 from public.creative_factory_assets a join public.creative_factory_jobs j on j.id=a.job_id and j.class_id=a.class_id
    where a.storage_path=p_name and (public.dkv_is_factory_member(j.id) or public.dkv_is_factory_teacher(j.id)));
end $$;
create or replace function public.dkv_factory_can_delete_unlinked_object(p_name text)
returns boolean language plpgsql stable security definer set search_path = ''
as $$
declare v_class uuid; v_job uuid; v_owner uuid;
begin
  if auth.role()<>'authenticated' or not public.dkv_factory_valid_object_name(p_name) then return false; end if;
  v_class:=split_part(p_name,'/',2)::uuid; v_job:=split_part(p_name,'/',3)::uuid; v_owner:=split_part(p_name,'/',4)::uuid;
  return v_owner=auth.uid() and exists(select 1 from public.creative_factory_jobs j where j.id=v_job and j.class_id=v_class and (public.dkv_is_factory_member(j.id) or public.dkv_is_factory_teacher(j.id)))
    and not exists(select 1 from public.creative_factory_assets a where a.storage_path=p_name);
exception when others then return false;
end $$;
revoke all on function public.dkv_factory_can_upload_object(text),public.dkv_factory_can_read_object(text),public.dkv_factory_can_delete_unlinked_object(text) from public,anon;
grant execute on function public.dkv_factory_can_upload_object(text),public.dkv_factory_can_read_object(text),public.dkv_factory_can_delete_unlinked_object(text) to authenticated,service_role;

create or replace function public.dkv_factory_register_asset(p_job_id uuid,p_milestone_id uuid,p_asset_type text,p_storage_path text,p_file_name text,p_mime_type text,p_byte_size bigint,p_caption text)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare v_job public.creative_factory_jobs%rowtype; v_stage public.creative_factory_milestones%rowtype; v_id uuid;
begin
  if auth.role()<>'authenticated' or not (public.dkv_is_factory_member(p_job_id) or public.dkv_is_factory_teacher(p_job_id)) then raise exception 'Only the production team or supervisor can attach a factory asset'; end if;
  select j.* into v_job from public.creative_factory_jobs j where j.id=p_job_id;
  if not found then raise exception 'Factory job not found'; end if;
  if not public.dkv_factory_valid_object_name(p_storage_path) or split_part(p_storage_path,'/',2)::uuid<>v_job.class_id or split_part(p_storage_path,'/',3)::uuid<>p_job_id or split_part(p_storage_path,'/',4)::uuid<>auth.uid() then raise exception 'Asset path must be generated in the current user/job namespace'; end if;
  if p_asset_type not in ('evidence','delivery','portfolio') or char_length(trim(coalesce(p_file_name,''))) not between 1 and 180 or p_byte_size not between 1 and 52428800 or char_length(coalesce(p_caption,''))>1500 then raise exception 'Asset metadata is invalid'; end if;
  if p_mime_type not in ('application/pdf','text/plain','text/markdown','image/jpeg','image/png','image/webp','video/mp4','video/webm','video/quicktime','audio/mpeg','audio/wav','audio/mp4') then raise exception 'File type is not allowed'; end if;
  if p_asset_type in ('evidence','delivery') and p_milestone_id is null then raise exception 'Process and delivery assets must be attached to a production milestone'; end if;
  if p_milestone_id is not null then
    select m.* into v_stage from public.creative_factory_milestones m where m.id=p_milestone_id and m.job_id=p_job_id and m.class_id=v_job.class_id;
    if not found then raise exception 'Milestone does not belong to this job'; end if;
    if v_stage.status not in ('in_progress','changes_requested') then raise exception 'Only an open or revision-requested milestone can receive assets'; end if;
    if p_asset_type='delivery' and v_stage.code<>'delivery' then raise exception 'Final delivery assets must be attached to the delivery milestone'; end if;
  end if;
  if p_asset_type='portfolio' and v_job.status<>'evaluated' then raise exception 'Portfolio assets can be attached after supervisor evaluation'; end if;
  if not exists(select 1 from storage.objects o where o.bucket_id='dkv-factory' and o.name=p_storage_path) then raise exception 'Upload the private file before registering its metadata'; end if;
  insert into public.creative_factory_assets(job_id,class_id,milestone_id,uploaded_by,asset_type,storage_path,file_name,mime_type,byte_size,caption)
  values(p_job_id,v_job.class_id,p_milestone_id,auth.uid(),p_asset_type,p_storage_path,trim(p_file_name),p_mime_type,p_byte_size,trim(coalesce(p_caption,''))) returning id into v_id;
  return v_id;
end $$;
revoke all on function public.dkv_factory_register_asset(uuid,uuid,text,text,text,text,bigint,text) from public,anon;
grant execute on function public.dkv_factory_register_asset(uuid,uuid,text,text,text,text,bigint,text) to authenticated;

create or replace function public.dkv_factory_submit_milestone(p_milestone_id uuid,p_submission_note text)
returns boolean language plpgsql security definer set search_path = ''
as $$
declare v_m public.creative_factory_milestones%rowtype; v_job_status text; v_asset_type text;
begin
  if auth.role()<>'authenticated' then raise exception 'Authenticated production-team session required'; end if;
  select m.* into v_m from public.creative_factory_milestones m where m.id=p_milestone_id for update;
  if not found or not public.dkv_is_factory_member(v_m.job_id) then raise exception 'Only an assigned student can submit this milestone'; end if;
  select j.status into v_job_status from public.creative_factory_jobs j where j.id=v_m.job_id;
  if v_job_status not in ('in_production','revision','ready_for_delivery') or v_m.status not in ('in_progress','changes_requested') then raise exception 'This milestone is not open for production submission'; end if;
  if char_length(trim(coalesce(p_submission_note,''))) not between 5 and 3000 then raise exception 'Explain the work submitted (5 to 3000 characters)'; end if;
  if exists(select 1 from public.creative_factory_milestones prior where prior.job_id=v_m.job_id and prior.position<v_m.position and prior.status<>'approved') then raise exception 'Earlier production stages must be supervisor-approved first'; end if;
  v_asset_type:=case when v_m.code='delivery' then 'delivery' else 'evidence' end;
  if not exists(select 1 from public.creative_factory_assets a where a.job_id=v_m.job_id and a.milestone_id=v_m.id and a.asset_type=v_asset_type) then raise exception 'Attach private process evidence or a final delivery file before submitting'; end if;
  update public.creative_factory_milestones set status='submitted',submission_note=trim(p_submission_note),submitted_at=pg_catalog.now(),updated_at=pg_catalog.now() where id=v_m.id;
  return true;
end $$;
revoke all on function public.dkv_factory_submit_milestone(uuid,text) from public,anon;
grant execute on function public.dkv_factory_submit_milestone(uuid,text) to authenticated;

create or replace function public.dkv_factory_review_milestone(p_milestone_id uuid,p_decision text,p_feedback text)
returns boolean language plpgsql security definer set search_path = ''
as $$
declare v_m public.creative_factory_milestones%rowtype; v_next uuid;
begin
  if auth.role()<>'authenticated' or p_decision not in ('approved','changes_requested') or char_length(trim(coalesce(p_feedback,''))) not between 3 and 3000 then raise exception 'A supervisor decision with written feedback is required'; end if;
  select m.* into v_m from public.creative_factory_milestones m where m.id=p_milestone_id for update;
  if not found or not public.dkv_is_factory_teacher(v_m.job_id) then raise exception 'Only the assigned teacher or administrator can review production'; end if;
  if v_m.status<>'submitted' then raise exception 'Milestone must be submitted before review'; end if;
  insert into public.creative_factory_reviews(job_id,class_id,milestone_id,reviewer_id,decision,feedback)
  values(v_m.job_id,v_m.class_id,v_m.id,auth.uid(),p_decision,trim(p_feedback));
  update public.creative_factory_milestones set status=p_decision,teacher_feedback=trim(p_feedback),reviewed_by=auth.uid(),reviewed_at=pg_catalog.now(),updated_at=pg_catalog.now() where id=v_m.id;
  if p_decision='changes_requested' then
    update public.creative_factory_jobs set status='revision',updated_at=pg_catalog.now() where id=v_m.job_id;
  else
    select m.id into v_next from public.creative_factory_milestones m where m.job_id=v_m.job_id and m.position=v_m.position+1;
    if v_m.code='quality-review' then
      update public.creative_factory_jobs set status='ready_for_delivery',updated_at=pg_catalog.now() where id=v_m.job_id;
      update public.creative_factory_milestones set status='in_progress',updated_at=pg_catalog.now() where id=v_next;
    elsif v_m.code='delivery' then
      update public.creative_factory_jobs set status='delivered',updated_at=pg_catalog.now() where id=v_m.job_id;
    else
      update public.creative_factory_jobs set status='in_production',updated_at=pg_catalog.now() where id=v_m.job_id;
      update public.creative_factory_milestones set status='in_progress',updated_at=pg_catalog.now() where id=v_next;
    end if;
  end if;
  return true;
end $$;
revoke all on function public.dkv_factory_review_milestone(uuid,text,text) from public,anon;
grant execute on function public.dkv_factory_review_milestone(uuid,text,text) to authenticated;

create or replace function public.dkv_factory_issue_invoice(p_job_id uuid,p_due_at date,p_notes text)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare v_job public.creative_factory_jobs%rowtype; v_quote public.creative_factory_documents%rowtype; v_doc public.creative_factory_documents%rowtype; v_id uuid; v_number text;
begin
  if auth.role()<>'authenticated' or not public.dkv_is_factory_teacher(p_job_id) then raise exception 'Only the class supervisor can issue a simulated invoice'; end if;
  select j.* into v_job from public.creative_factory_jobs j where j.id=p_job_id for update;
  if not found or v_job.status not in ('delivered','evaluated') then raise exception 'Final delivery must be approved before invoicing'; end if;
  select d.* into v_quote from public.creative_factory_documents d where d.job_id=p_job_id and d.kind='quotation' and d.status='accepted';
  if not found then raise exception 'Only the accepted client quotation can be invoiced'; end if;
  if p_due_at is null or p_due_at<=current_date or p_due_at>current_date+interval '180 days' or char_length(coalesce(p_notes,''))>2000 then raise exception 'Invoice due date or notes are invalid'; end if;
  select d.* into v_doc from public.creative_factory_documents d where d.job_id=p_job_id and d.kind='invoice' for update;
  if found and v_doc.status in ('issued','paid') then raise exception 'An issued invoice cannot be replaced'; end if;
  v_number:='INV-'||v_job.job_code;
  if found then
    update public.creative_factory_documents set title='Invoice simulation · '||v_job.job_code,
      payload=jsonb_build_object('invoice_number',v_number,'due_at',p_due_at,'notes',trim(coalesce(p_notes,'')),'disclaimer','Simulasi pembelajaran; bukan tagihan nyata atau nasihat pajak.'),
      total_amount=v_quote.total_amount,status='issued',updated_by=auth.uid(),decision_by=auth.uid(),decision_at=pg_catalog.now(),updated_at=pg_catalog.now()
    where id=v_doc.id returning id into v_id;
  else
    insert into public.creative_factory_documents(job_id,class_id,kind,title,payload,total_amount,status,created_by,updated_by,decision_by,decision_at)
    values(p_job_id,v_job.class_id,'invoice','Invoice simulation · '||v_job.job_code,
      jsonb_build_object('invoice_number',v_number,'due_at',p_due_at,'notes',trim(coalesce(p_notes,'')),'disclaimer','Simulasi pembelajaran; bukan tagihan nyata atau nasihat pajak.'),
      v_quote.total_amount,'issued',auth.uid(),auth.uid(),auth.uid(),pg_catalog.now()) returning id into v_id;
  end if;
  return v_id;
end $$;
revoke all on function public.dkv_factory_issue_invoice(uuid,date,text) from public,anon;
grant execute on function public.dkv_factory_issue_invoice(uuid,date,text) to authenticated;

create or replace function public.dkv_factory_mark_invoice_paid(p_job_id uuid)
returns boolean language plpgsql security definer set search_path = ''
as $$
declare v_doc public.creative_factory_documents%rowtype;
begin
  if auth.role()<>'authenticated' or not public.dkv_is_factory_teacher(p_job_id) then raise exception 'Only the supervisor can mark a simulated invoice as paid'; end if;
  select d.* into v_doc from public.creative_factory_documents d where d.job_id=p_job_id and d.kind='invoice' for update;
  if not found or v_doc.status<>'issued' then raise exception 'An issued invoice is required'; end if;
  update public.creative_factory_documents set status='paid',decision_by=auth.uid(),decision_at=pg_catalog.now(),updated_at=pg_catalog.now() where id=v_doc.id;
  return true;
end $$;
revoke all on function public.dkv_factory_mark_invoice_paid(uuid) from public,anon;
grant execute on function public.dkv_factory_mark_invoice_paid(uuid) to authenticated;

create or replace function public.dkv_factory_save_evaluation(p_job_id uuid,p_scope text,p_student_id uuid,p_quality_score numeric,p_contribution_score numeric,p_rubric_scores jsonb,p_feedback text)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare v_job public.creative_factory_jobs%rowtype; v_id uuid;
begin
  if auth.role()<>'authenticated' or not public.dkv_is_factory_teacher(p_job_id) then raise exception 'Only the assigned supervisor can assess this job'; end if;
  select j.* into v_job from public.creative_factory_jobs j where j.id=p_job_id for update;
  if not found or v_job.status not in ('delivered','evaluated') then raise exception 'Evaluation starts after approved final delivery'; end if;
  if p_scope not in ('team','individual') or p_quality_score not between 1 and 5 or char_length(trim(coalesce(p_feedback,''))) not between 3 and 3000 or jsonb_typeof(p_rubric_scores) is distinct from 'object' then raise exception 'Evaluation scores and feedback are invalid'; end if;
  if p_scope='team' and (p_student_id is not null or p_contribution_score is not null) then raise exception 'Team assessment cannot identify one student'; end if;
  if p_scope='individual' and (p_student_id is null or p_contribution_score not between 1 and 5 or not exists(select 1 from public.creative_factory_team t where t.job_id=p_job_id and t.user_id=p_student_id)) then raise exception 'Individual evaluation must target an assigned team member'; end if;
  if p_scope='team' then
    insert into public.creative_factory_evaluations(job_id,class_id,scope,student_id,quality_score,contribution_score,rubric_scores,feedback,reviewer_id)
    values(p_job_id,v_job.class_id,'team',null,p_quality_score,null,p_rubric_scores,trim(p_feedback),auth.uid())
    on conflict (job_id) where scope='team' do update set quality_score=excluded.quality_score,rubric_scores=excluded.rubric_scores,feedback=excluded.feedback,reviewer_id=excluded.reviewer_id,reviewed_at=pg_catalog.now()
    returning id into v_id;
  else
    insert into public.creative_factory_evaluations(job_id,class_id,scope,student_id,quality_score,contribution_score,rubric_scores,feedback,reviewer_id)
    values(p_job_id,v_job.class_id,'individual',p_student_id,p_quality_score,p_contribution_score,p_rubric_scores,trim(p_feedback),auth.uid())
    on conflict (job_id,student_id) where scope='individual' do update set quality_score=excluded.quality_score,contribution_score=excluded.contribution_score,rubric_scores=excluded.rubric_scores,feedback=excluded.feedback,reviewer_id=excluded.reviewer_id,reviewed_at=pg_catalog.now()
    returning id into v_id;
  end if;
  if exists(select 1 from public.creative_factory_evaluations e where e.job_id=p_job_id and e.scope='team')
    and not exists(select 1 from public.creative_factory_team t where t.job_id=p_job_id and not exists(select 1 from public.creative_factory_evaluations e where e.job_id=p_job_id and e.scope='individual' and e.student_id=t.user_id)) then
    update public.creative_factory_jobs set status='evaluated',updated_at=pg_catalog.now() where id=p_job_id;
  end if;
  return v_id;
end $$;
revoke all on function public.dkv_factory_save_evaluation(uuid,text,uuid,numeric,numeric,jsonb,text) from public,anon;
grant execute on function public.dkv_factory_save_evaluation(uuid,text,uuid,numeric,numeric,jsonb,text) to authenticated;

alter table public.creative_factory_clients enable row level security;
alter table public.creative_factory_jobs enable row level security;
alter table public.creative_factory_team enable row level security;
alter table public.creative_factory_documents enable row level security;
alter table public.creative_factory_milestones enable row level security;
alter table public.creative_factory_reviews enable row level security;
alter table public.creative_factory_assets enable row level security;
alter table public.creative_factory_worklogs enable row level security;
alter table public.creative_factory_cost_entries enable row level security;
alter table public.creative_factory_evaluations enable row level security;

drop policy if exists creative_factory_clients_select on public.creative_factory_clients;
create policy creative_factory_clients_select on public.creative_factory_clients for select to authenticated using (
  public.dkv_is_teacher(class_id) or exists(select 1 from public.creative_factory_jobs j where j.client_id=creative_factory_clients.id and public.dkv_is_factory_member(j.id))
);
drop policy if exists creative_factory_clients_teacher_insert on public.creative_factory_clients;
create policy creative_factory_clients_teacher_insert on public.creative_factory_clients for insert to authenticated with check (created_by=auth.uid() and public.dkv_is_teacher(class_id));
drop policy if exists creative_factory_clients_teacher_update on public.creative_factory_clients;
create policy creative_factory_clients_teacher_update on public.creative_factory_clients for update to authenticated using (public.dkv_is_teacher(class_id)) with check (public.dkv_is_teacher(class_id));
drop policy if exists creative_factory_jobs_member_teacher_read on public.creative_factory_jobs;
create policy creative_factory_jobs_member_teacher_read on public.creative_factory_jobs for select to authenticated using (public.dkv_is_factory_member(id) or public.dkv_is_factory_teacher(id));
drop policy if exists creative_factory_team_member_teacher_read on public.creative_factory_team;
create policy creative_factory_team_member_teacher_read on public.creative_factory_team for select to authenticated using (public.dkv_is_factory_member(job_id) or public.dkv_is_factory_teacher(job_id));
drop policy if exists creative_factory_documents_member_teacher_read on public.creative_factory_documents;
create policy creative_factory_documents_member_teacher_read on public.creative_factory_documents for select to authenticated using (public.dkv_is_factory_member(job_id) or public.dkv_is_factory_teacher(job_id));
drop policy if exists creative_factory_milestones_member_teacher_read on public.creative_factory_milestones;
create policy creative_factory_milestones_member_teacher_read on public.creative_factory_milestones for select to authenticated using (public.dkv_is_factory_member(job_id) or public.dkv_is_factory_teacher(job_id));
drop policy if exists creative_factory_reviews_member_teacher_read on public.creative_factory_reviews;
create policy creative_factory_reviews_member_teacher_read on public.creative_factory_reviews for select to authenticated using (public.dkv_is_factory_member(job_id) or public.dkv_is_factory_teacher(job_id));
drop policy if exists creative_factory_assets_member_teacher_read on public.creative_factory_assets;
create policy creative_factory_assets_member_teacher_read on public.creative_factory_assets for select to authenticated using (public.dkv_is_factory_member(job_id) or public.dkv_is_factory_teacher(job_id));
drop policy if exists creative_factory_worklogs_member_read on public.creative_factory_worklogs;
create policy creative_factory_worklogs_member_read on public.creative_factory_worklogs for select to authenticated using (public.dkv_is_factory_member(job_id) or public.dkv_is_factory_teacher(job_id));
drop policy if exists creative_factory_worklogs_member_insert on public.creative_factory_worklogs;
create policy creative_factory_worklogs_member_insert on public.creative_factory_worklogs for insert to authenticated with check (
  user_id=auth.uid() and (public.dkv_is_factory_member(job_id) or public.dkv_is_factory_teacher(job_id))
);
drop policy if exists creative_factory_costs_member_read on public.creative_factory_cost_entries;
create policy creative_factory_costs_member_read on public.creative_factory_cost_entries for select to authenticated using (public.dkv_is_factory_member(job_id) or public.dkv_is_factory_teacher(job_id));
drop policy if exists creative_factory_costs_member_insert on public.creative_factory_cost_entries;
create policy creative_factory_costs_member_insert on public.creative_factory_cost_entries for insert to authenticated with check (
  entered_by=auth.uid() and (public.dkv_is_factory_member(job_id) or public.dkv_is_factory_teacher(job_id))
);
drop policy if exists creative_factory_evaluations_scoped_read on public.creative_factory_evaluations;
create policy creative_factory_evaluations_scoped_read on public.creative_factory_evaluations for select to authenticated using (
  public.dkv_is_factory_teacher(job_id) or (scope='team' and public.dkv_is_factory_member(job_id)) or (scope='individual' and student_id=auth.uid() and public.dkv_is_factory_member(job_id))
);

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('dkv-factory','dkv-factory',false,52428800,array['application/pdf','text/plain','text/markdown','image/jpeg','image/png','image/webp','video/mp4','video/webm','video/quicktime','audio/mpeg','audio/wav','audio/mp4'])
on conflict(id) do update set name=excluded.name,public=false,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
drop policy if exists dkv_factory_objects_read on storage.objects;
drop policy if exists dkv_factory_objects_read on storage.objects;
create policy dkv_factory_objects_read on storage.objects for select to authenticated using (bucket_id='dkv-factory' and public.dkv_factory_can_read_object(name));
drop policy if exists dkv_factory_objects_insert on storage.objects;
drop policy if exists dkv_factory_objects_insert on storage.objects;
create policy dkv_factory_objects_insert on storage.objects for insert to authenticated with check (bucket_id='dkv-factory' and public.dkv_factory_can_upload_object(name));
drop policy if exists dkv_factory_objects_update on storage.objects;
drop policy if exists dkv_factory_objects_delete on storage.objects;
drop policy if exists dkv_factory_objects_delete on storage.objects;
create policy dkv_factory_objects_delete on storage.objects for delete to authenticated using (bucket_id='dkv-factory' and public.dkv_factory_can_delete_unlinked_object(name));

grant usage on schema public to authenticated,service_role;
grant select on public.creative_factory_clients,public.creative_factory_jobs,public.creative_factory_team,public.creative_factory_documents,public.creative_factory_milestones,public.creative_factory_reviews,public.creative_factory_assets,public.creative_factory_worklogs,public.creative_factory_cost_entries,public.creative_factory_evaluations to authenticated;
grant insert,select on public.creative_factory_worklogs,public.creative_factory_cost_entries to authenticated;
revoke update,delete on public.creative_factory_worklogs,public.creative_factory_cost_entries from authenticated;
revoke insert,update,delete on public.creative_factory_jobs,public.creative_factory_team,public.creative_factory_documents,public.creative_factory_milestones,public.creative_factory_reviews,public.creative_factory_assets,public.creative_factory_evaluations from authenticated;
revoke update,delete on public.creative_factory_clients from authenticated;
grant all privileges on public.creative_factory_clients,public.creative_factory_jobs,public.creative_factory_team,public.creative_factory_documents,public.creative_factory_milestones,public.creative_factory_reviews,public.creative_factory_assets,public.creative_factory_worklogs,public.creative_factory_cost_entries,public.creative_factory_evaluations to service_role;
revoke all on public.creative_factory_clients,public.creative_factory_jobs,public.creative_factory_team,public.creative_factory_documents,public.creative_factory_milestones,public.creative_factory_reviews,public.creative_factory_assets,public.creative_factory_worklogs,public.creative_factory_cost_entries,public.creative_factory_evaluations from public,anon;

create or replace function public.dkv_factory_updated_at()
returns trigger language plpgsql set search_path = ''
as $$ begin new.updated_at:=pg_catalog.now(); return new; end $$;
revoke all on function public.dkv_factory_updated_at() from public,anon;

drop trigger if exists creative_factory_clients_updated_at on public.creative_factory_clients;
create trigger creative_factory_clients_updated_at before update on public.creative_factory_clients for each row execute function public.dkv_factory_updated_at();
drop trigger if exists creative_factory_jobs_updated_at on public.creative_factory_jobs;
create trigger creative_factory_jobs_updated_at before update on public.creative_factory_jobs for each row execute function public.dkv_factory_updated_at();
drop trigger if exists creative_factory_documents_updated_at on public.creative_factory_documents;
create trigger creative_factory_documents_updated_at before update on public.creative_factory_documents for each row execute function public.dkv_factory_updated_at();
drop trigger if exists creative_factory_milestones_updated_at on public.creative_factory_milestones;
create trigger creative_factory_milestones_updated_at before update on public.creative_factory_milestones for each row execute function public.dkv_factory_updated_at();
