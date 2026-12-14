-- Phase 16 — Product Administration
-- Requires Phase 02 product tables and Phase 15 hq_admin_audit + private.is_hq_admin()/is_hq_member().

alter table public.products add column if not exists website_url text null;
alter table public.products add column if not exists repository_url text null;
alter table public.products drop constraint if exists products_website_url_check;
alter table public.products add constraint products_website_url_check
 check(website_url is null or (length(website_url)<=500 and website_url ~* '^https?://'));
alter table public.products drop constraint if exists products_repository_url_check;
alter table public.products add constraint products_repository_url_check
 check(repository_url is null or (length(repository_url)<=500 and repository_url ~* '^https?://'));

alter table public.products enable row level security;
revoke all on public.products from anon,authenticated;
grant select,insert,update on public.products to authenticated;
drop policy if exists products_select_hq on public.products;
create policy products_select_hq on public.products for select to authenticated
 using ((select private.is_hq_member()));
drop policy if exists products_insert_hq_admin on public.products;
create policy products_insert_hq_admin on public.products for insert to authenticated
 with check ((select private.is_hq_admin()));
drop policy if exists products_update_hq_admin on public.products;
create policy products_update_hq_admin on public.products for update to authenticated
 using ((select private.is_hq_admin())) with check ((select private.is_hq_admin()));

-- Team memberships remain product-scoped. No hard-delete permission is exposed.
revoke delete on public.product_memberships from authenticated;
grant select,insert,update on public.product_memberships to authenticated;

create or replace function private.ensure_active_hq_product_member()
returns trigger language plpgsql security definer set search_path=''
as $$
begin
 if not exists(select 1 from public.hq_memberships h where h.user_id=new.user_id and h.status='active') then
  raise exception 'Product access can only be assigned to active HQ members';
 end if;
 return new;
end;
$$;
revoke all on function private.ensure_active_hq_product_member() from public,anon,authenticated;
drop trigger if exists product_memberships_require_active_hq on public.product_memberships;
create trigger product_memberships_require_active_hq
 before insert or update of user_id,product_id,role,status on public.product_memberships
 for each row execute function private.ensure_active_hq_product_member();

-- Extend Phase 15 audit function to include product and product-team changes.
create or replace function private.audit_hq_admin_change()
returns trigger language plpgsql security definer set search_path=''
as $$
declare v_actor uuid; v_action text; v_old jsonb; v_new jsonb;
begin
 v_actor := (select auth.uid());
 if tg_table_name='hq_memberships' then
  if old.role is distinct from new.role or old.status is distinct from new.status then
   insert into public.hq_admin_audit(actor_id,target_user_id,action,old_values,new_values)
   values(v_actor,new.user_id,'membership_updated',
    jsonb_build_object('role',old.role,'status',old.status),
    jsonb_build_object('role',new.role,'status',new.status));
  end if;
 elsif tg_table_name='hq_settings' then
  if old.studio_name is distinct from new.studio_name or old.description is distinct from new.description or old.timezone is distinct from new.timezone then
   insert into public.hq_admin_audit(actor_id,action,old_values,new_values)
   values(v_actor,'hq_settings_updated',
    jsonb_build_object('studio_name',old.studio_name,'description',old.description,'timezone',old.timezone),
    jsonb_build_object('studio_name',new.studio_name,'description',new.description,'timezone',new.timezone));
  end if;
 elsif tg_table_name='products' then
  v_action := case when tg_op='INSERT' then 'product_created' else 'product_updated' end;
  v_old := case when tg_op='INSERT' then '{}'::jsonb else
   jsonb_build_object('slug',old.slug,'name',old.name,'description',old.description,'is_active',old.is_active,'website_url',old.website_url,'repository_url',old.repository_url) end;
  v_new := jsonb_build_object('slug',new.slug,'name',new.name,'description',new.description,'is_active',new.is_active,'website_url',new.website_url,'repository_url',new.repository_url);
  insert into public.hq_admin_audit(actor_id,action,old_values,new_values)
  values(v_actor,v_action,v_old,v_new);
 elsif tg_table_name='product_memberships' then
  v_action := case when tg_op='INSERT' then 'product_member_added' else 'product_member_updated' end;
  v_old := case when tg_op='INSERT' then '{}'::jsonb else
   jsonb_build_object('product_id',old.product_id,'user_id',old.user_id,'role',old.role,'status',old.status) end;
  v_new := jsonb_build_object('product_id',new.product_id,'user_id',new.user_id,'role',new.role,'status',new.status);
  insert into public.hq_admin_audit(actor_id,target_user_id,action,old_values,new_values)
  values(v_actor,new.user_id,v_action,v_old,v_new);
 end if;
 return new;
end;
$$;
revoke all on function private.audit_hq_admin_change() from public,anon,authenticated;

drop trigger if exists products_admin_audit on public.products;
create trigger products_admin_audit after insert or update on public.products
 for each row execute function private.audit_hq_admin_change();
drop trigger if exists product_memberships_admin_audit on public.product_memberships;
create trigger product_memberships_admin_audit after insert or update on public.product_memberships
 for each row execute function private.audit_hq_admin_change();
