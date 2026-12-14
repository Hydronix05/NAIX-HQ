create unique index if not exists xp_ledger_task_completion_once
 on public.xp_ledger(reference_type,reference_id)
 where reference_type='task_completion' and reference_id is not null;
create index if not exists xp_ledger_user_created_idx
 on public.xp_ledger(user_id,created_at desc);
create or replace function private.award_task_completion_xp()
returns trigger language plpgsql security definer set search_path=''
as $$
begin
 if new.status='completed' and old.status is distinct from new.status and new.assigned_to is not null then
  insert into public.xp_ledger(user_id,amount,reason,reference_type,reference_id,awarded_by)
  values(new.assigned_to,10,'Completed task: '||left(new.title,200),'task_completion',new.id,null)
  on conflict (reference_type,reference_id)
  where reference_type='task_completion' and reference_id is not null do nothing;
 end if;
 return new;
end;
$$;
revoke all on function private.award_task_completion_xp() from public,anon,authenticated;
drop trigger if exists tasks_award_completion_xp on public.tasks;
create trigger tasks_award_completion_xp after update of status on public.tasks
for each row when (new.status='completed' and old.status is distinct from new.status)
execute function private.award_task_completion_xp();
do $$ begin
 if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='xp_ledger') then
  alter publication supabase_realtime add table public.xp_ledger;
 end if;
end $$;
