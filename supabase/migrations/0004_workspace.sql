-- 0004 Event workspace: checklist, budget, documents, schedule, guests, inspiration.

create table public.checklist_templates (
  id uuid primary key default gen_random_uuid(),
  occasion text not null,
  title text not null,
  months_before numeric(4, 1) not null,
  category text,
  position integer not null default 0
);

create table public.project_tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.event_projects (id) on delete cascade,
  title text not null check (length(title) between 2 and 200),
  due_date date,
  category text,
  done_at timestamptz,
  position integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.budget_lines (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.event_projects (id) on delete cascade,
  category text not null,
  label text not null,
  estimate bigint not null default 0 check (estimate >= 0),
  booking_id uuid references public.bookings (id),
  created_at timestamptz not null default now()
);

create table public.project_documents (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.event_projects (id) on delete cascade,
  title text not null,
  url text,
  note text not null default '',
  created_by uuid references auth.users (id),
  created_at timestamptz not null default now()
);

create table public.project_schedule_items (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.event_projects (id) on delete cascade,
  starts_at time not null,
  title text not null,
  owner text not null default '',
  position integer not null default 0
);

create table public.guests (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.event_projects (id) on delete cascade,
  name text not null,
  email citext,
  phone text,
  party_size integer not null default 1 check (party_size between 1 and 20),
  rsvp text not null default 'invited' check (rsvp in ('invited', 'attending', 'declined', 'maybe')),
  dietary text not null default '',
  created_at timestamptz not null default now()
);

create table public.inspiration_items (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.event_projects (id) on delete cascade,
  title text not null,
  url text,
  note text not null default '',
  ai_generated boolean not null default false,
  created_at timestamptz not null default now()
);

-- Budget view: estimate / committed / paid / outstanding per project, reconciled with bookings.
create or replace view public.project_budget_summary with (security_invoker = true) as
select p.id as project_id, p.currency, p.budget_total,
  coalesce((select sum(estimate) from public.budget_lines bl where bl.project_id = p.id and bl.booking_id is null), 0) as estimated_uncommitted,
  coalesce((select sum(total) from public.bookings b where b.project_id = p.id and b.status not in ('cancelled_by_customer', 'cancelled_by_vendor')), 0) as committed,
  coalesce((select sum(amount_paid) from public.bookings b where b.project_id = p.id), 0) as paid,
  coalesce((select sum(total - amount_paid) from public.bookings b where b.project_id = p.id and b.status not in ('cancelled_by_customer', 'cancelled_by_vendor')), 0) as outstanding
from public.event_projects p;

-- Apply a checklist template to a project.
create or replace function public.apply_checklist_template(p_project uuid)
returns integer language plpgsql security definer set search_path = public as $$
declare p record; n integer;
begin
  if not has_project_permission(p_project, 'edit') then raise exception 'not allowed' using errcode = 'insufficient_privilege'; end if;
  select * into p from event_projects where id = p_project;
  insert into project_tasks (project_id, title, due_date, category, position)
    select p_project, t.title,
      case when p.event_date is null then null else (p.event_date - (t.months_before * 30)::integer) end,
      t.category, t.position
    from checklist_templates t where t.occasion = p.occasion
      and not exists (select 1 from project_tasks x where x.project_id = p_project and x.title = t.title);
  get diagnostics n = row_count;
  return n;
end $$;

-- Accept a collaborator invite addressed to the caller's email.
create or replace function public.accept_project_invite(p_project uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_email citext;
begin
  select email into v_email from auth.users where id = auth.uid();
  update project_collaborators set user_id = auth.uid(), accepted_at = now()
    where project_id = p_project and invited_email = v_email and accepted_at is null;
  if not found then raise exception 'no pending invitation'; end if;
end $$;

-- Wedding checklist template (proof-one, masterplan F2 stage 5).
insert into public.checklist_templates (occasion, title, months_before, category, position) values
  ('wedding', 'Set your budget and guest count', 12, null, 0),
  ('wedding', 'Book the venue', 11, 'wedding-venues', 1),
  ('wedding', 'Book a wedding planner or coordinator', 11, 'wedding-planners', 2),
  ('wedding', 'Book photographer and videographer', 10, 'wedding-photographers', 3),
  ('wedding', 'Book caterer and arrange a tasting', 8, 'wedding-caterers', 4),
  ('wedding', 'Choose décor and florals', 6, 'decorators', 5),
  ('wedding', 'Book DJ, band or MC', 6, 'djs', 6),
  ('wedding', 'Send save-the-dates', 6, null, 7),
  ('wedding', 'Arrange hair and make-up trial', 3, 'makeup-artists', 8),
  ('wedding', 'Send invitations and collect RSVPs', 3, null, 9),
  ('wedding', 'Confirm run-of-show with every supplier', 1, null, 10),
  ('wedding', 'Pay outstanding balances', 0.5, null, 11),
  ('birthday', 'Set budget and guest list', 2, null, 0),
  ('birthday', 'Book the venue', 1.5, 'party-venues', 1),
  ('birthday', 'Book catering or a cake', 1, 'cake-designers', 2),
  ('birthday', 'Book entertainment', 1, 'djs', 3),
  ('corporate', 'Agree objectives, budget and headcount', 6, null, 0),
  ('corporate', 'Book venue and AV', 5, 'conference-venues', 1),
  ('corporate', 'Book catering', 3, 'caterers', 2),
  ('corporate', 'Open registration', 3, null, 3);

alter table public.checklist_templates enable row level security;
alter table public.project_tasks enable row level security;
alter table public.budget_lines enable row level security;
alter table public.project_documents enable row level security;
alter table public.project_schedule_items enable row level security;
alter table public.guests enable row level security;
alter table public.inspiration_items enable row level security;

create policy templates_read on public.checklist_templates for select to anon, authenticated using (true);
do $$ declare t text; begin
  foreach t in array array['project_tasks', 'budget_lines', 'project_documents', 'project_schedule_items', 'guests', 'inspiration_items'] loop
    execute format('create policy %1$s_read on public.%1$s for select to authenticated using (public.has_project_permission(project_id, ''view''))', t);
    execute format('create policy %1$s_write on public.%1$s for all to authenticated using (public.has_project_permission(project_id, ''edit'')) with check (public.has_project_permission(project_id, ''edit''))', t);
    execute format('grant select, insert, update, delete on public.%1$s to authenticated', t);
  end loop;
end $$;
grant select on public.checklist_templates to anon, authenticated;
grant select on public.project_budget_summary to authenticated;
