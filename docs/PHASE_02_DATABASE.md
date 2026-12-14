# NAIX HQ — Phase 02 Database

## Applied migrations

The following migrations have been applied to the NAIX-HQ Supabase project and are committed in this repository:

1. `202612140001_phase_02_core_schema.sql` — core tables, indexes, triggers, initial RLS policies and product seed rows.
2. `202612140002_phase_02_security_hardening.sql` — explicit grants, trusted audit-event writes, safer comment policies and private auth-trigger function.
3. `202612140003_phase_02_product_boundaries.sql` — product-scoped visibility and owner/admin-only project collaborator management.

## Core tables

- `profiles`: member profile data.
- `hq_memberships`: HQ-level role and approval status.
- `products`: NAIX products (CESC Hub, Nainet, NAIX Animating, NAIXBOX).
- `product_memberships`: isolated product-specific roles.
- `projects`: project metadata, status, visibility and progress.
- `project_members`: per-project viewer/commenter/editor permissions.
- `project_links`: repository, document and design links.
- `tasks`, `task_comments`: task tracking and discussion.
- `notifications`: per-user notifications.
- `activity_events`: trusted audit timeline (read-only from browser).
- `xp_ledger`: contribution ledger (read-only from browser).

All 12 public tables have RLS enabled. The initial product catalog contains four rows. No HQ members, projects, tasks, or personal records have been inserted.

## First-owner bootstrap

The first owner must be activated once, manually, by the project owner in the Supabase SQL Editor. This is intentionally not exposed through the browser because there is not yet an existing administrator who can approve the first account.

1. Create/sign in to the account that will own NAIX HQ.
2. Open the Supabase SQL Editor for the NAIX-HQ project.
3. Replace `YOUR_LOGIN_EMAIL` below with the email used for that account, then run:

```sql
insert into public.hq_memberships (user_id, role, status, joined_at)
select id, 'owner', 'active', now()
from auth.users
where lower(email) = lower('YOUR_LOGIN_EMAIL')
on conflict (user_id) do update
set role = 'owner', status = 'active', joined_at = coalesce(public.hq_memberships.joined_at, now());

insert into public.profiles (id)
select id from auth.users
where lower(email) = lower('YOUR_LOGIN_EMAIL')
on conflict (id) do nothing;
```

4. Verify that exactly one expected account has `role = 'owner'` and `status = 'active'` in `public.hq_memberships`.

Do not send account emails, passwords, tokens, or secret keys in chat. Keep the service-role/secret key out of all browser code.

## Permission model

- HQ owner/admin: HQ-wide administration.
- Product admin: administration only for that product.
- Product roles do not grant access to another product.
- Private projects: owner and explicitly shared collaborators only.
- Product-linked member-public projects: visible to active members of that product.
- Projects without a product: member-public projects are visible to active HQ members.
- Only project owners/HQ admins can manage collaborator permissions.
- Project editors can edit ordinary project content, but cannot transfer ownership or change project visibility/product assignment.
- Browser clients cannot write audit events or XP awards.

## Deliberately deferred

DMs/group chats, finance and payment records, attendance, detailed work-session tracking, owner-only local control panel, storage buckets, and trusted XP award workflows are not part of this migration. These need separate designs and security reviews before implementation.

## Verification snapshot

After migration, Supabase reported:
- 12 public tables, all with RLS enabled.
- 4 seeded product rows.
- 32 public RLS policies.
- Security, performance and health checks completed with no warning-or-higher findings at the time of verification.

Re-run Supabase advisors after future schema changes. RLS and grants should be reviewed whenever a new table, view, RPC or storage bucket is added.
