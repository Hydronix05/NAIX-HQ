-- Phase 06 database change applied to NAIX HQ Supabase project.
-- This is a record of the SQL executed directly against the project.
-- It is not a generated Supabase CLI migration file.

create table if not exists public.project_comments (
 id uuid primary key default gen_random_uuid(),
 project_id uuid not null references public.projects(id) on delete cascade,
 author_id uuid not null references auth.users(id) on delete cascade,
 body text not null check (char_length(body) between 1 and 3000),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);

create index if not exists project_comments_project_created_idx
 on public.project_comments(project_id, created_at);

alter table public.project_comments enable row level security;
revoke all on public.project_comments from anon;
grant select, insert, update, delete on public.project_comments to authenticated;

create policy project_comments_select_access on public.project_comments
 for select to authenticated using (private.can_access_project(project_id));

create policy project_comments_insert_commenters on public.project_comments
 for insert to authenticated with check (
  author_id = (select auth.uid()) and private.can_comment_project(project_id)
 );

create policy project_comments_update_own_or_admin on public.project_comments
 for update to authenticated
 using (
  (author_id = (select auth.uid()) and private.can_comment_project(project_id))
  or private.is_hq_admin()
 )
 with check (
  (author_id = (select auth.uid()) and private.can_comment_project(project_id))
  or private.is_hq_admin()
 );

create policy project_comments_delete_own_or_admin on public.project_comments
 for delete to authenticated using (
  (author_id = (select auth.uid()) and private.can_comment_project(project_id))
  or private.is_hq_admin()
 );
