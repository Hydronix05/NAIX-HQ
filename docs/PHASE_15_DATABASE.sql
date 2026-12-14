create or replace function private.is_hq_owner()
returns boolean language sql stable security definer set search_path=''
as $$ select exists(select 1 from public.hq_memberships m where m.user_id=(select auth.uid()) and m.status='active' and m.role='owner'); $$;
revoke all on function private.is_hq_owner() from public,anon;
grant execute on function private.is_hq_owner() to authenticated;
create table if not exists public.hq_settings(id smallint primary key default 1 check(id=1),studio_name text not null default 'NAIX Studio' check(length(trim(studio_name)) between 2 and 100),description text not null default 'Private internal workspace for NAIX Studio.' check(length(description)<=500),timezone text not null default 'Asia/Dhaka' check(length(timezone) between 3 and 80),updated_by uuid null references auth.users(id),updated_at timestamptz not null default now());
insert into public.hq_settings(id) values(1) on conflict(id) do nothing;
alter table public.hq_settings enable row level security;
revoke all on public.hq_settings from anon,authenticated;
grant select on public.hq_settings to authenticated;
grant update(studio_name,description,timezone,updated_by,updated_at) on public.hq_settings to authenticated;
create policy hq_settings_admin_select on public.hq_settings for select to authenticated using ((select private.is_hq_admin()));
create policy hq_settings_owner_update on public.hq_settings for update to authenticated using ((select private.is_hq_owner())) with check ((select private.is_hq_owner()) and updated_by=(select auth.uid()));
create table if not exists public.hq_admin_audit(id uuid primary key default gen_random_uuid(),actor_id uuid null references auth.users(id) on delete set null,target_user_id uuid null references auth.users(id) on delete set null,action text not null check(length(action) between 2 and 80),old_values jsonb not null default '{}'::jsonb,new_values jsonb not null default '{}'::jsonb,created_at timestamptz not null default now());
create index if not exists hq_admin_audit_created_idx on public.hq_admin_audit(created_at desc);
alter table public.hq_admin_audit enable row level security;
revoke all on public.hq_admin_audit from anon,authenticated;
grant select on public.hq_admin_audit to authenticated;
create policy hq_admin_audit_select on public.hq_admin_audit for select to authenticated using ((select private.is_hq_admin()));
create or replace function private.audit_hq_admin_change()
returns trigger language plpgsql security definer set search_path=''
as $$
begin
 if tg_table_name='hq_memberships' then
  if old.role is distinct from new.role or old.status is distinct from new.status then
   insert into public.hq_admin_audit(actor_id,target_user_id,action,old_values,new_values) values((select auth.uid()),new.user_id,'membership_updated',jsonb_build_object('role',old.role,'status',old.status),jsonb_build_object('role',new.role,'status',new.status));
  end if;
 elsif tg_table_name='hq_settings' then
  if old.studio_name is distinct from new.studio_name or old.description is distinct from new.description or old.timezone is distinct from new.timezone then
   insert into public.hq_admin_audit(actor_id,action,old_values,new_values) values((select auth.uid()),'hq_settings_updated',jsonb_build_object('studio_name',old.studio_name,'description',old.description,'timezone',old.timezone),jsonb_build_object('studio_name',new.studio_name,'description',new.description,'timezone',new.timezone));
  end if;
 end if;
 return new;
end;
$$;
revoke all on function private.audit_hq_admin_change() from public,anon,authenticated;
drop trigger if exists hq_memberships_admin_audit on public.hq_memberships;
create trigger hq_memberships_admin_audit after update of role,status on public.hq_memberships for each row execute function private.audit_hq_admin_change();
drop trigger if exists hq_settings_admin_audit on public.hq_settings;
create trigger hq_settings_admin_audit after update of studio_name,description,timezone on public.hq_settings for each row execute function private.audit_hq_admin_change();
create or replace function public.admin_update_hq_membership(target_user_id uuid,new_role text,new_status text)
returns void language plpgsql security definer set search_path=''
as $$
declare v_actor_role text;v_target_role text;v_target_status text;
begin
 if (select auth.uid()) is null then raise exception 'Authentication required'; end if;
 select m.role into v_actor_role from public.hq_memberships m where m.user_id=(select auth.uid()) and m.status='active';
 if coalesce(v_actor_role,'') not in ('owner','admin') then raise exception 'Only HQ owners and admins can manage membership'; end if;
 if target_user_id=(select auth.uid()) then raise exception 'You cannot change your own membership here'; end if;
 if new_role not in ('owner','admin','member') or new_status not in ('pending','active','suspended') then raise exception 'Invalid role or membership status'; end if;
 select m.role,m.status into v_target_role,v_target_status from public.hq_memberships m where m.user_id=target_user_id for update;
 if not found then raise exception 'HQ membership not found'; end if;
 if v_target_role='owner' then raise exception 'The HQ owner account cannot be changed here'; end if;
 if new_role='owner' then raise exception 'Owner role cannot be assigned through employee management'; end if;
 if v_actor_role='admin' and (v_target_role<>'member' or new_role<>'member') then raise exception 'Admins can update member status but cannot change administrative roles'; end if;
 update public.hq_memberships set role=new_role,status=new_status,joined_at=case when new_status='active' and v_target_status<>'active' then now() else joined_at end where user_id=target_user_id;
end;
$$;
revoke all on function public.admin_update_hq_membership(uuid,text,text) from public,anon;
grant execute on function public.admin_update_hq_membership(uuid,text,text) to authenticated;
