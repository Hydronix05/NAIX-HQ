create table if not exists public.attendance_records (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.hq_memberships(user_id) on delete cascade,
 attendance_date date not null default ((now() at time zone 'Asia/Dhaka')::date),
 check_in_at timestamptz not null default now(),
 check_out_at timestamptz null,
 created_at timestamptz not null default now(),
 constraint attendance_records_one_per_day unique(user_id,attendance_date),
 constraint attendance_records_checkout_after_checkin check(check_out_at is null or check_out_at>check_in_at)
);
create index if not exists attendance_records_date_user_idx on public.attendance_records(attendance_date,user_id);
create index if not exists attendance_records_user_date_idx on public.attendance_records(user_id,attendance_date desc);
alter table public.attendance_records enable row level security;
revoke all on public.attendance_records from anon,authenticated;
grant select on public.attendance_records to authenticated;
grant insert(user_id) on public.attendance_records to authenticated;
grant update(check_out_at) on public.attendance_records to authenticated;
create policy attendance_records_select on public.attendance_records for select to authenticated using (user_id=(select auth.uid()) or (select private.is_hq_admin()));
create policy attendance_records_insert_self on public.attendance_records for insert to authenticated with check (user_id=(select auth.uid()) and exists(select 1 from public.hq_memberships m where m.user_id=(select auth.uid()) and m.status='active') and attendance_date=(now() at time zone 'Asia/Dhaka')::date);
create policy attendance_records_checkout_self on public.attendance_records for update to authenticated using (user_id=(select auth.uid()) and check_out_at is null) with check (user_id=(select auth.uid()) and check_out_at is not null);
create or replace function private.attendance_guard_write()
returns trigger language plpgsql set search_path=''
as $$
begin
 if tg_op='INSERT' then
  if (select auth.uid()) is null or new.user_id is distinct from (select auth.uid()) then raise exception 'You can only check in for your own account'; end if;
  if not exists(select 1 from public.hq_memberships m where m.user_id=(select auth.uid()) and m.status='active') then raise exception 'An active HQ membership is required'; end if;
  new.attendance_date := (now() at time zone 'Asia/Dhaka')::date;
  new.check_in_at := now(); new.check_out_at := null; new.created_at := now();
  return new;
 end if;
 if old.user_id is distinct from (select auth.uid()) then raise exception 'You can only check out your own attendance'; end if;
 if old.check_out_at is not null then raise exception 'This attendance record has already been checked out'; end if;
 new.user_id := old.user_id; new.attendance_date := old.attendance_date; new.check_in_at := old.check_in_at; new.created_at := old.created_at; new.check_out_at := now();
 return new;
end;
$$;
revoke all on function private.attendance_guard_write() from public,anon,authenticated;
create trigger attendance_guard_write before insert or update on public.attendance_records for each row execute function private.attendance_guard_write();
do $$ begin if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='attendance_records') then alter publication supabase_realtime add table public.attendance_records; end if; end $$;
