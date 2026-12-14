-- Phase 07 — Task priority, collaborator/assignee validation, progress.
-- Applied directly to the NAIX HQ Supabase project.
alter table public.tasks add column if not exists priority text not null default 'normal';
alter table public.tasks drop constraint if exists tasks_priority_check;
alter table public.tasks add constraint tasks_priority_check check (priority in ('low','normal','high','urgent'));
create index if not exists tasks_project_status_due_idx on public.tasks(project_id,status,due_at);

create or replace function private.is_active_hq_member(target_user_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $$ select exists(select 1 from public.hq_memberships h where h.user_id=target_user_id and h.status='active'); $$;
revoke all on function private.is_active_hq_member(uuid) from public,anon,authenticated;

create or replace function private.validate_project_collaborator()
returns trigger language plpgsql security definer set search_path = ''
as $$ begin
 if not private.is_active_hq_member(new.user_id) then
  raise exception 'Only active HQ members can be assigned to a project.';
 end if;
 return new;
end; $$;
revoke all on function private.validate_project_collaborator() from public,anon,authenticated;
drop trigger if exists project_members_validate_active_hq on public.project_members;
create trigger project_members_validate_active_hq before insert or update of user_id on public.project_members
for each row execute function private.validate_project_collaborator();

create or replace function private.validate_task_assignee()
returns trigger language plpgsql security definer set search_path = ''
as $$ begin
 if new.assigned_to is not null and not exists(
  select 1 from public.projects p where p.id=new.project_id and
  (p.owner_id=new.assigned_to or exists(select 1 from public.project_members pm where pm.project_id=new.project_id and pm.user_id=new.assigned_to))
 ) then raise exception 'Task assignee must be the project owner or an assigned project collaborator.'; end if;
 if new.assigned_to is not null and not private.is_active_hq_member(new.assigned_to) then
  raise exception 'Task assignee must have active HQ membership.';
 end if;
 return new;
end; $$;
revoke all on function private.validate_task_assignee() from public,anon,authenticated;
drop trigger if exists tasks_validate_assignee on public.tasks;
create trigger tasks_validate_assignee before insert or update of project_id,assigned_to on public.tasks
for each row execute function private.validate_task_assignee();

create or replace function private.refresh_project_completion()
returns trigger language plpgsql set search_path = ''
as $$ declare pid uuid; begin
 if tg_op='DELETE' then pid:=old.project_id; else pid:=new.project_id; end if;
 update public.projects p set completion_percent=coalesce((
  select round(100.0*count(*) filter(where t.status='completed')/nullif(count(*),0),0)
  from public.tasks t where t.project_id=pid
 ),0),updated_at=now() where p.id=pid;
 if tg_op='UPDATE' and old.project_id is distinct from new.project_id then
  update public.projects p set completion_percent=coalesce((
   select round(100.0*count(*) filter(where t.status='completed')/nullif(count(*),0),0)
   from public.tasks t where t.project_id=old.project_id
  ),0),updated_at=now() where p.id=old.project_id;
 end if;
 if tg_op='DELETE' then return old; else return new; end if;
end; $$;
revoke all on function private.refresh_project_completion() from public,anon,authenticated;
drop trigger if exists tasks_refresh_project_completion on public.tasks;
create trigger tasks_refresh_project_completion after insert or update of status,project_id or delete on public.tasks
for each row execute function private.refresh_project_completion();
