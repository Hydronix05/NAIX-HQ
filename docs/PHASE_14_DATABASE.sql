create table if not exists public.finance_transactions (
 id uuid primary key default gen_random_uuid(),
 transaction_type text not null check(transaction_type in ('income','expense')),
 category text not null check(category in ('client_payment','product_revenue','hosting','software','hardware','marketing','operations','subscription','other')),
 description text not null check(length(trim(description)) between 2 and 240),
 amount numeric(14,2) not null check(amount>0),
 currency text not null default 'BDT' check(currency='BDT'),
 transaction_date date not null default ((now() at time zone 'Asia/Dhaka')::date),
 reference_note text null check(reference_note is null or length(reference_note)<=240),
 created_by uuid not null default auth.uid() references auth.users(id),
 created_at timestamptz not null default now()
);
create index if not exists finance_transactions_date_idx on public.finance_transactions(transaction_date desc);
create index if not exists finance_transactions_type_date_idx on public.finance_transactions(transaction_type,transaction_date desc);
create table if not exists public.finance_budgets (
 id uuid primary key default gen_random_uuid(),
 title text not null check(length(trim(title)) between 2 and 120),
 category text not null check(category in ('hosting','software','hardware','marketing','operations','subscription','other')),
 amount numeric(14,2) not null check(amount>0),
 currency text not null default 'BDT' check(currency='BDT'),
 period_start date not null,
 period_end date not null,
 notes text null check(notes is null or length(notes)<=1000),
 created_by uuid not null default auth.uid() references auth.users(id),
 created_at timestamptz not null default now(),
 constraint finance_budgets_period_valid check(period_end>=period_start)
);
create index if not exists finance_budgets_period_idx on public.finance_budgets(period_start,period_end);
alter table public.finance_transactions enable row level security;
alter table public.finance_budgets enable row level security;
revoke all on public.finance_transactions from anon,authenticated;
revoke all on public.finance_budgets from anon,authenticated;
grant select on public.finance_transactions to authenticated;
grant insert(transaction_type,category,description,amount,currency,transaction_date,reference_note) on public.finance_transactions to authenticated;
grant select on public.finance_budgets to authenticated;
grant insert(title,category,amount,currency,period_start,period_end,notes) on public.finance_budgets to authenticated;
create policy finance_transactions_admin_select on public.finance_transactions for select to authenticated using ((select private.is_hq_admin()));
create policy finance_transactions_admin_insert on public.finance_transactions for insert to authenticated with check ((select private.is_hq_admin()) and created_by=(select auth.uid()));
create policy finance_budgets_admin_select on public.finance_budgets for select to authenticated using ((select private.is_hq_admin()));
create policy finance_budgets_admin_insert on public.finance_budgets for insert to authenticated with check ((select private.is_hq_admin()) and created_by=(select auth.uid()));
do $$ begin
 if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='finance_transactions') then alter publication supabase_realtime add table public.finance_transactions; end if;
 if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='finance_budgets') then alter publication supabase_realtime add table public.finance_budgets; end if;
end $$;
