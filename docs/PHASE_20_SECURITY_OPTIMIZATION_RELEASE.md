# Phase 20 — Security, Optimization and Release

Status: In progress  
Audit date: 2026-12-14  
Supabase project: NAIX-HQ (`bmwerowdsmbqivmavfmn`)  
Repository: `Hydronix05/NAIX-HQ`

## Scope and approach

Phase 20 begins with a read-only audit, followed by low-risk database hardening. No application feature behavior or production records were intentionally changed. Schema changes were applied as Supabase migrations and verified with read-only SQL.

## Baseline findings

- Supabase project status: `ACTIVE_HEALTHY`; PostgreSQL 17.
- 30 public tables inspected; all 30 have Row Level Security enabled.
- No public-schema RLS policies were assigned to the `anon` role.
- Six HQ-only tables had unnecessary direct table privileges for `anon`.
- 17 foreign-key columns were missing covering indexes.
- `hq_event_attendees` had two permissive INSERT policies.
- Supabase Security Advisor reported two exposed `SECURITY DEFINER` RPC functions:
  - `public.admin_update_hq_membership(...)`
  - `public.owner_control_snapshot()`
- Supabase Auth leaked-password protection is disabled.
- No database health advisor issues were reported at audit time.

## Changes applied

### Migration: `phase_20_database_hardening_and_indexes`

- Added covering indexes for all 17 foreign-key columns identified by the advisor.
- Consolidated the two `hq_event_attendees` INSERT policies into one policy preserving both intended paths:
  - An active HQ member can RSVP for their own account.
  - An HQ admin can add an active member to an existing event.

### Migration: `phase_20_revoke_anonymous_hq_table_access`

Revoked all direct table privileges from `anon` on:
- `employee_records`
- `hq_department_members`
- `hq_departments`
- `hq_employee_records`
- `hq_event_attendees`
- `hq_events`

Authenticated member workflows retain their existing grants and RLS policies.

## Verification completed

- Confirmed all 30 public tables still have RLS enabled.
- Confirmed all 52 public foreign keys now have covering indexes.
- Confirmed the six HQ-only tables no longer grant direct table privileges to `anon`.
- Confirmed `hq_event_attendees` now has one INSERT policy, retaining self-RSVP and admin-invite conditions.
- Confirmed Supabase project remains `ACTIVE_HEALTHY`.
- Confirmed the migration history contains both Phase 20 migrations.

## Findings intentionally not changed yet

### Exposed privileged RPCs

The two flagged RPC functions are currently used by the browser application. Their bodies perform explicit active-role checks (membership management) and owner checks (owner snapshot). The membership RPC needs elevated privileges to update the membership table under its current RLS design. Blindly revoking authenticated execution or switching it to invoker security would break the intended workflow. Keep this warning open until the functions can be moved behind a safer server-side boundary or their authorization model is redesigned and tested.

### Leaked-password protection

Enable this in the Supabase Dashboard under Authentication password/security settings. This is a project-level Auth setting, not a SQL migration. Re-run the Security Advisor after enabling it.

### Unused indexes

Do not delete indexes based only on the current advisor output. The project is newly created and usage statistics are not yet representative. Revisit after meaningful production traffic exists.

## Remaining release gates

- [ ] Enable leaked-password protection in Supabase Auth.
- [ ] Redesign or explicitly accept and document the two authenticated privileged RPC endpoints; test with owner, admin, member, pending, and suspended accounts.
- [ ] Verify signup, email confirmation, sign-in, sign-out, session refresh, and membership approval flows.
- [ ] Test project privacy, project collaborator roles, finance visibility, department management, event RSVP, and direct-message isolation with multiple accounts.
- [ ] Inspect storage buckets and policies if any are used by the application.
- [ ] Verify responsive behavior and error states in a real browser.
- [ ] Run a final Supabase Security, Performance, and Health Advisor review.
- [ ] Verify the deployed GitHub Pages build after all checks pass.

## Release status

**Not production-ready yet.** The database hardening changes above are applied and verified, but manual Auth configuration and multi-account/browser tests remain. Advisor warnings about the two privileged RPCs remain open by design pending a safe redesign.
