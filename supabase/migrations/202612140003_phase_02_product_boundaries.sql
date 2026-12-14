-- Phase 02 follow-up: enforce product boundaries and safe project delegation.
create or replace function private.can_access_project(pid uuid)
returns boolean language sql stable security definer set search_path=''
as $$
 select private.is_hq_admin() or exists(
  select 1 from public.projects p
  where p.id=pid and (
   p.owner_id=(select auth.uid())
   or exists(select 1 from public.project_members pm where pm.project_id=p.id and pm.user_id=(select auth.uid()))
   or (
    p.visibility='member_public' and (
      (p.product_id is null and private.is_hq_member())
      or exists(select 1 from public.product_memberships pm
        where pm.product_id=p.product_id and pm.user_id=(select auth.uid()) and pm.status='active')
    )
   )
  )
 );
$$;

create or replace function private.can_manage_project_access(pid uuid)
returns boolean language sql stable security definer set search_path=''
as $$
 select private.is_hq_admin() or exists(
  select 1 from public.projects p where p.id=pid and p.owner_id=(select auth.uid())
 );
$$;
revoke all on function private.can_manage_project_access(uuid) from public,anon;
grant execute on function private.can_manage_project_access(uuid) to authenticated;

-- Editors can edit project content, but cannot transfer ownership, reassign products,
-- or change visibility. Visibility is chosen at creation for this initial release.
revoke update on public.projects from authenticated;
grant update(title,description,project_type,status,completion_percent)
 on public.projects to authenticated;

-- Only project owners and HQ admins may add, promote, or remove project collaborators.
drop policy if exists project_members_insert_manage on public.project_members;
drop policy if exists project_members_update_manage on public.project_members;
drop policy if exists project_members_delete_manage on public.project_members;
create policy project_members_insert_owner_admin on public.project_members
 for insert to authenticated with check(private.can_manage_project_access(project_id));
create policy project_members_update_owner_admin on public.project_members
 for update to authenticated using(private.can_manage_project_access(project_id))
 with check(private.can_manage_project_access(project_id));
create policy project_members_delete_owner_admin on public.project_members
 for delete to authenticated using(private.can_manage_project_access(project_id));

comment on function private.can_access_project(uuid) is 'Product projects are visible to active product members; explicit project shares and project ownership also grant access.';
comment on function private.can_manage_project_access(uuid) is 'Only project owner or HQ admin may manage project collaborator permissions.';
