-- NAIX HQ Phase 02: core schema, PostgreSQL 17
create extension if not exists pgcrypto;
create schema if not exists private;

create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 display_name text not null default 'New member' check (char_length(display_name) between 1 and 80),
 avatar_url text, bio text not null default '' check (char_length(bio)<=500),
 skills text[] not null default '{}', created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table public.hq_memberships (
 id uuid primary key default gen_random_uuid(), user_id uuid not null unique references auth.users(id) on delete cascade,
 role text not null default 'member' check (role in ('owner','admin','member')),
 status text not null default 'pending' check (status in ('pending','active','suspended')),
 joined_at timestamptz, created_at timestamptz not null default now()
);
create table public.products (
 id uuid primary key default gen_random_uuid(), slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
 name text not null, description text not null default '', is_active boolean not null default true,
 created_at timestamptz not null default now()
);
create table public.product_memberships (
 id uuid primary key default gen_random_uuid(), product_id uuid not null references public.products(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 role text not null default 'viewer' check (role in ('viewer','moderator','admin')),
 status text not null default 'active' check (status in ('active','suspended')),
 created_at timestamptz not null default now(), unique(product_id,user_id)
);
create table public.projects (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references auth.users(id) on delete restrict,
 product_id uuid references public.products(id) on delete set null,
 title text not null check (char_length(title) between 1 and 120),
 description text not null default '' check (char_length(description)<=5000),
 project_type text not null default 'other' check (project_type in ('software','animation','design','research','real_world','other')),
 visibility text not null default 'private' check (visibility in ('private','member_public')),
 status text not null default 'planning' check (status in ('planning','not_started','in_progress','on_hold','under_review','completed','cancelled')),
 completion_percent numeric(5,2) not null default 0 check (completion_percent between 0 and 100),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.project_members (
 id uuid primary key default gen_random_uuid(), project_id uuid not null references public.projects(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 permission_level text not null default 'viewer' check (permission_level in ('viewer','commenter','editor')),
 invited_by uuid references auth.users(id) on delete set null, created_at timestamptz not null default now(),
 unique(project_id,user_id)
);
create table public.project_links (
 id uuid primary key default gen_random_uuid(), project_id uuid not null references public.projects(id) on delete cascade,
 label text not null check (char_length(label) between 1 and 100),
 url text not null check (url ~* '^https?://'),
 resource_type text not null default 'other' check (resource_type in ('document','repository','source_code','design','reference','other')),
 created_by uuid not null references auth.users(id) on delete restrict, created_at timestamptz not null default now()
);
create table public.tasks (
 id uuid primary key default gen_random_uuid(), project_id uuid not null references public.projects(id) on delete cascade,
 title text not null check (char_length(title) between 1 and 160),
 description text not null default '' check (char_length(description)<=5000),
 status text not null default 'assigned' check (status in ('assigned','accepted','in_progress','under_review','completed','rejected','cancelled')),
 assigned_to uuid references auth.users(id) on delete set null,
 created_by uuid not null references auth.users(id) on delete restrict, due_at timestamptz,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.task_comments (
 id uuid primary key default gen_random_uuid(), task_id uuid not null references public.tasks(id) on delete cascade,
 author_id uuid not null references auth.users(id) on delete restrict,
 body text not null check (char_length(body) between 1 and 4000),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.notifications (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 title text not null check (char_length(title) between 1 and 120),
 body text not null default '' check (char_length(body)<=1000), target_url text,
 read_at timestamptz, created_at timestamptz not null default now()
);
create table public.activity_events (
 id uuid primary key default gen_random_uuid(), actor_id uuid references auth.users(id) on delete set null,
 event_type text not null check (char_length(event_type) between 1 and 80),
 entity_type text not null check (char_length(entity_type) between 1 and 80),
 entity_id uuid, metadata jsonb not null default '{}'::jsonb, created_at timestamptz not null default now()
);
create table public.xp_ledger (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 amount integer not null check (amount<>0 and amount between -10000 and 10000),
 reason text not null check (char_length(reason) between 1 and 240),
 reference_type text, reference_id uuid, awarded_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now()
);

create index projects_owner_idx on public.projects(owner_id);
create index projects_product_idx on public.projects(product_id);
create index projects_visibility_status_idx on public.projects(visibility,status);
create index project_members_user_idx on public.project_members(user_id);
create index project_links_project_idx on public.project_links(project_id);
create index tasks_project_status_idx on public.tasks(project_id,status);
create index tasks_assigned_to_idx on public.tasks(assigned_to);
create index task_comments_task_created_idx on public.task_comments(task_id,created_at);
create index notifications_user_created_idx on public.notifications(user_id,created_at desc);
create index activity_events_created_idx on public.activity_events(created_at desc);
create index xp_ledger_user_created_idx on public.xp_ledger(user_id,created_at desc);
create index product_memberships_user_idx on public.product_memberships(user_id);

create function private.is_hq_member() returns boolean language sql stable security definer set search_path=''
as $$ select exists(select 1 from public.hq_memberships m where m.user_id=(select auth.uid()) and m.status='active'); $$;
create function private.is_hq_admin() returns boolean language sql stable security definer set search_path=''
as $$ select exists(select 1 from public.hq_memberships m where m.user_id=(select auth.uid()) and m.status='active' and m.role in ('owner','admin')); $$;
create function private.is_product_admin(pid uuid) returns boolean language sql stable security definer set search_path=''
as $$ select private.is_hq_admin() or exists(select 1 from public.product_memberships m where m.product_id=pid and m.user_id=(select auth.uid()) and m.status='active' and m.role='admin'); $$;
create function private.can_access_project(pid uuid) returns boolean language sql stable security definer set search_path=''
as $$ select private.is_hq_admin() or exists(
 select 1 from public.projects p where p.id=pid and
 (p.owner_id=(select auth.uid()) or (p.visibility='member_public' and private.is_hq_member())
  or exists(select 1 from public.project_members pm where pm.project_id=p.id and pm.user_id=(select auth.uid())))
); $$;
create function private.can_manage_project(pid uuid) returns boolean language sql stable security definer set search_path=''
as $$ select private.is_hq_admin() or exists(select 1 from public.projects p where p.id=pid and p.owner_id=(select auth.uid()))
 or exists(select 1 from public.project_members pm where pm.project_id=pid and pm.user_id=(select auth.uid()) and pm.permission_level='editor'); $$;
create function private.can_comment_project(pid uuid) returns boolean language sql stable security definer set search_path=''
as $$ select private.is_hq_admin() or exists(select 1 from public.projects p where p.id=pid and p.owner_id=(select auth.uid()))
 or exists(select 1 from public.project_members pm where pm.project_id=pid and pm.user_id=(select auth.uid()) and pm.permission_level in ('commenter','editor')); $$;

create function public.handle_new_hq_user() returns trigger language plpgsql security definer set search_path=''
as $$ begin
 insert into public.profiles(id,display_name,avatar_url)
 values(new.id,coalesce(nullif(left(new.raw_user_meta_data->>'display_name',80),''),'New member'),nullif(new.raw_user_meta_data->>'avatar_url',''))
 on conflict(id) do nothing;
 return new;
end; $$;
create trigger on_auth_user_created_hq after insert on auth.users for each row execute function public.handle_new_hq_user();
create function public.set_updated_at() returns trigger language plpgsql set search_path=''
as $$ begin new.updated_at=now(); return new; end; $$;
create trigger profiles_set_updated_at before update on public.profiles for each row execute function public.set_updated_at();
create trigger projects_set_updated_at before update on public.projects for each row execute function public.set_updated_at();
create trigger tasks_set_updated_at before update on public.tasks for each row execute function public.set_updated_at();
create trigger task_comments_set_updated_at before update on public.task_comments for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;
alter table public.hq_memberships enable row level security;
alter table public.products enable row level security;
alter table public.product_memberships enable row level security;
alter table public.projects enable row level security;
alter table public.project_members enable row level security;
alter table public.project_links enable row level security;
alter table public.tasks enable row level security;
alter table public.task_comments enable row level security;
alter table public.notifications enable row level security;
alter table public.activity_events enable row level security;
alter table public.xp_ledger enable row level security;

create policy profiles_select_hq on public.profiles for select to authenticated using(id=(select auth.uid()) or private.is_hq_member());
create policy profiles_update_self on public.profiles for update to authenticated using(id=(select auth.uid()) and private.is_hq_member()) with check(id=(select auth.uid()) and private.is_hq_member());
create policy hq_memberships_select on public.hq_memberships for select to authenticated using(user_id=(select auth.uid()) or private.is_hq_admin());
create policy products_select_hq on public.products for select to authenticated using(private.is_hq_member());
create policy product_memberships_select on public.product_memberships for select to authenticated using(user_id=(select auth.uid()) or private.is_product_admin(product_id));
create policy product_memberships_insert_admin on public.product_memberships for insert to authenticated with check(private.is_product_admin(product_id));
create policy product_memberships_update_admin on public.product_memberships for update to authenticated using(private.is_product_admin(product_id)) with check(private.is_product_admin(product_id));
create policy product_memberships_delete_admin on public.product_memberships for delete to authenticated using(private.is_product_admin(product_id));
create policy projects_select_access on public.projects for select to authenticated using(private.can_access_project(id));
create policy projects_insert_member on public.projects for insert to authenticated with check(owner_id=(select auth.uid()) and private.is_hq_member());
create policy projects_update_manage on public.projects for update to authenticated using(private.can_manage_project(id)) with check(private.can_manage_project(id));
create policy projects_delete_owner on public.projects for delete to authenticated using(owner_id=(select auth.uid()) or private.is_hq_admin());
create policy project_members_select_access on public.project_members for select to authenticated using(private.can_access_project(project_id));
create policy project_members_insert_manage on public.project_members for insert to authenticated with check(private.can_manage_project(project_id));
create policy project_members_update_manage on public.project_members for update to authenticated using(private.can_manage_project(project_id)) with check(private.can_manage_project(project_id));
create policy project_members_delete_manage on public.project_members for delete to authenticated using(private.can_manage_project(project_id));
create policy project_links_select_access on public.project_links for select to authenticated using(private.can_access_project(project_id));
create policy project_links_insert_manage on public.project_links for insert to authenticated with check(created_by=(select auth.uid()) and private.can_manage_project(project_id));
create policy project_links_update_manage on public.project_links for update to authenticated using(private.can_manage_project(project_id)) with check(private.can_manage_project(project_id));
create policy project_links_delete_manage on public.project_links for delete to authenticated using(private.can_manage_project(project_id));
create policy tasks_select_access on public.tasks for select to authenticated using(private.can_access_project(project_id));
create policy tasks_insert_manage on public.tasks for insert to authenticated with check(created_by=(select auth.uid()) and private.can_manage_project(project_id));
create policy tasks_update_manage on public.tasks for update to authenticated using(private.can_manage_project(project_id)) with check(private.can_manage_project(project_id));
create policy tasks_delete_manage on public.tasks for delete to authenticated using(private.can_manage_project(project_id));
create policy task_comments_select_access on public.task_comments for select to authenticated using(exists(select 1 from public.tasks t where t.id=task_id and private.can_access_project(t.project_id)));
create policy task_comments_insert_commenters on public.task_comments for insert to authenticated with check(author_id=(select auth.uid()) and exists(select 1 from public.tasks t where t.id=task_id and private.can_comment_project(t.project_id)));
create policy task_comments_update_own on public.task_comments for update to authenticated using(author_id=(select auth.uid())) with check(author_id=(select auth.uid()));
create policy task_comments_delete_own_or_admin on public.task_comments for delete to authenticated using(author_id=(select auth.uid()) or private.is_hq_admin());
create policy notifications_select_own on public.notifications for select to authenticated using(user_id=(select auth.uid()));
create policy notifications_update_own on public.notifications for update to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
create policy activity_events_select_hq on public.activity_events for select to authenticated using(private.is_hq_member());
create policy activity_events_insert_self on public.activity_events for insert to authenticated with check(actor_id=(select auth.uid()) and private.is_hq_member());
create policy xp_ledger_select_own_or_admin on public.xp_ledger for select to authenticated using(user_id=(select auth.uid()) or private.is_hq_admin());

grant usage on schema public, private to authenticated;
grant execute on function private.is_hq_member(),private.is_hq_admin(),private.is_product_admin(uuid),
 private.can_access_project(uuid),private.can_manage_project(uuid),private.can_comment_project(uuid) to authenticated;
revoke all on function public.handle_new_hq_user(),public.set_updated_at() from public,anon,authenticated;
grant select,insert,update,delete on public.profiles,public.hq_memberships,public.products,public.product_memberships,
 public.projects,public.project_members,public.project_links,public.tasks,public.task_comments,
 public.notifications,public.activity_events,public.xp_ledger to authenticated;

insert into public.products(slug,name,description) values
 ('cesc-hub','CESC Hub','Student community platform'),
 ('nainet','Nainet','Community and growth incubator'),
 ('naix-animating','NAIX Animating','Lightweight animation production'),
 ('naixbox','NAIXBOX','Lightweight voxel sandbox')
on conflict(slug) do nothing;

comment on table public.hq_memberships is 'HQ access and global roles. Normal member access requires active status.';
comment on table public.product_memberships is 'Product-specific permissions; a role never grants access to another product.';
comment on table public.projects is 'member_public means visible to active HQ members; private means owner and explicitly shared members only.';
comment on table public.xp_ledger is 'Browser clients have read-only access; trusted XP awarding is planned for a later phase.';
