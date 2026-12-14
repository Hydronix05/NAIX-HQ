create table if not exists public.hq_departments (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 2 and 80),
  description text not null default '' check (char_length(description) <= 1000),
  color text not null default '#9b5149' check (color ~ '^#[0-9A-Fa-f]{6}$'),
  is_active boolean not null default true,
  created_by uuid not null references auth.users(id) on delete restrict default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists hq_departments_name_lower_uidx on public.hq_departments (lower(name));
create index if not exists hq_departments_active_idx on public.hq_departments (is_active, name);

create table if not exists public.hq_department_members (
  id uuid primary key default gen_random_uuid(),
  department_id uuid not null references public.hq_departments(id) on delete cascade,
  user_id uuid not null references public.hq_memberships(user_id) on delete restrict,
  department_role text not null default 'member' check (department_role in ('lead','member')),
  added_by uuid not null references auth.users(id) on delete restrict default auth.uid(),
  joined_at timestamptz not null default now(),
  unique (department_id,user_id)
);
create unique index if not exists hq_department_one_lead_uidx on public.hq_department_members(department_id) where department_role='lead';
create index if not exists hq_department_members_user_idx on public.hq_department_members(user_id);

create table if not exists public.hq_events (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 2 and 140),
  description text not null default '' check (char_length(description) <= 3000),
  event_type text not null default 'general' check (event_type in ('meeting','workshop','deadline','holiday','general')),
  status text not null default 'scheduled' check (status in ('scheduled','completed','cancelled')),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  all_day boolean not null default false,
  location text not null default '' check (char_length(location) <= 200),
  meeting_url text check (meeting_url is null or (length(meeting_url)<=500 and meeting_url ~* '^https?://')),
  department_id uuid references public.hq_departments(id) on delete set null,
  created_by uuid not null references auth.users(id) on delete restrict default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint hq_events_time_order check (ends_at > starts_at)
);
create index if not exists hq_events_starts_idx on public.hq_events(starts_at,status);
create index if not exists hq_events_department_idx on public.hq_events(department_id,starts_at);

create table if not exists public.hq_event_attendees (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.hq_events(id) on delete cascade,
  user_id uuid not null references public.hq_memberships(user_id) on delete restrict,
  rsvp_status text not null default 'invited' check (rsvp_status in ('invited','accepted','declined')),
  responded_at timestamptz,
  created_at timestamptz not null default now(),
  unique(event_id,user_id)
);
create index if not exists hq_event_attendees_user_idx on public.hq_event_attendees(user_id,event_id);

create or replace function private.hq_touch_updated_at()
returns trigger language plpgsql set search_path = ''
as $$
begin new.updated_at = now(); return new; end;
$$;
revoke all on function private.hq_touch_updated_at() from public, anon, authenticated;
drop trigger if exists hq_departments_touch_updated_at on public.hq_departments;
create trigger hq_departments_touch_updated_at before update on public.hq_departments for each row execute function private.hq_touch_updated_at();
drop trigger if exists hq_events_touch_updated_at on public.hq_events;
create trigger hq_events_touch_updated_at before update on public.hq_events for each row execute function private.hq_touch_updated_at();

alter table public.hq_departments enable row level security;
alter table public.hq_department_members enable row level security;
alter table public.hq_events enable row level security;
alter table public.hq_event_attendees enable row level security;

drop policy if exists hq_departments_read_active on public.hq_departments;
create policy hq_departments_read_active on public.hq_departments for select to authenticated using ((select private.is_hq_member()));
drop policy if exists hq_departments_create_admin on public.hq_departments;
create policy hq_departments_create_admin on public.hq_departments for insert to authenticated with check ((select private.is_hq_admin()) and created_by=(select auth.uid()));
drop policy if exists hq_departments_update_admin on public.hq_departments;
create policy hq_departments_update_admin on public.hq_departments for update to authenticated using ((select private.is_hq_admin())) with check ((select private.is_hq_admin()));
drop policy if exists hq_departments_delete_admin on public.hq_departments;
create policy hq_departments_delete_admin on public.hq_departments for delete to authenticated using ((select private.is_hq_admin()));

drop policy if exists hq_department_members_read_active on public.hq_department_members;
create policy hq_department_members_read_active on public.hq_department_members for select to authenticated using ((select private.is_hq_member()));
drop policy if exists hq_department_members_manage_admin on public.hq_department_members;
create policy hq_department_members_manage_admin on public.hq_department_members for all to authenticated using ((select private.is_hq_admin())) with check ((select private.is_hq_admin()) and added_by=(select auth.uid()));

drop policy if exists hq_events_read_active on public.hq_events;
create policy hq_events_read_active on public.hq_events for select to authenticated using ((select private.is_hq_member()));
drop policy if exists hq_events_create_member on public.hq_events;
create policy hq_events_create_member on public.hq_events for insert to authenticated with check ((select private.is_hq_member()) and created_by=(select auth.uid()));
drop policy if exists hq_events_update_owner_admin on public.hq_events;
create policy hq_events_update_owner_admin on public.hq_events for update to authenticated using (created_by=(select auth.uid()) or (select private.is_hq_admin())) with check (created_by=(select auth.uid()) or (select private.is_hq_admin()));
drop policy if exists hq_events_delete_owner_admin on public.hq_events;
create policy hq_events_delete_owner_admin on public.hq_events for delete to authenticated using (created_by=(select auth.uid()) or (select private.is_hq_admin()));

drop policy if exists hq_event_attendees_read_active on public.hq_event_attendees;
create policy hq_event_attendees_read_active on public.hq_event_attendees for select to authenticated using ((select private.is_hq_member()));
drop policy if exists hq_event_attendees_rsvp_self on public.hq_event_attendees;
create policy hq_event_attendees_rsvp_self on public.hq_event_attendees for insert to authenticated with check (user_id=(select auth.uid()) and (select private.is_hq_member()));
drop policy if exists hq_event_attendees_update_self on public.hq_event_attendees;
create policy hq_event_attendees_update_self on public.hq_event_attendees for update to authenticated using (user_id=(select auth.uid()) and (select private.is_hq_member())) with check (user_id=(select auth.uid()) and (select private.is_hq_member()));

grant usage on schema public to authenticated;
grant select, insert, update, delete on public.hq_departments to authenticated;
grant select, insert, update, delete on public.hq_department_members to authenticated;
grant select, insert, update, delete on public.hq_events to authenticated;
grant select, insert on public.hq_event_attendees to authenticated;
grant update (rsvp_status, responded_at) on public.hq_event_attendees to authenticated;