# Phase 15 — HQ Administration

## Scope
Internal controls for the private NAIX HQ workspace. This phase does not add public administration, billing, authentication-provider user deletion, or service-role access in the browser.

## Workspace access
- HQ Administration appears only for active HQ owner/admin memberships.
- The page re-checks the role before loading protected data.
- Pending member approvals and suspension controls are available to active HQ owners/admins.
- Only the owner can promote/demote administrators or change internal workspace settings.
- The owner membership is protected from changes through the standard membership RPC.
- Admins can only update ordinary member status; they cannot grant admin or owner roles.

## HQ settings
Table: `public.hq_settings`
- Singleton row stores workspace studio name, description and timezone.
- Active HQ admins can read.
- Only active HQ owner can update.
- Default workspace timezone: `Asia/Dhaka`.
- Updates are recorded in the audit log.

## Audit history
Table: `public.hq_admin_audit`
- Stores actor, optional target, action, old/new JSON values and timestamp.
- Automatically records membership role/status changes and HQ settings changes.
- Readable by active HQ admins.
- No client insert/update/delete grants or policies.

## Database hardening
- `private.is_hq_owner()` is a private SECURITY DEFINER predicate with empty search_path; execute is granted only to authenticated users because RLS policy evaluation requires it.
- `private.audit_hq_admin_change()` is private and not callable by API roles.
- `admin_update_hq_membership` now rejects missing/invalid actor roles, protects owner account, blocks owner assignment and restricts admins to ordinary member status updates.
- The existing public membership RPC remains SECURITY DEFINER and authenticated-callable by design, with actor/target/role checks in its body. Supabase advisor reports this as a warning; review if a future backend-only alternative is introduced.
- No service-role key is exposed in the frontend.

## Verification and limitations
- Confirmed HQ settings and audit tables, RLS policies, audit triggers and workspace seed row.
- Confirmed owner/admin UI role checks, pending queue, administrator controls, settings form and audit log wiring.
- Confirmed JavaScript syntax.
- Confirmed `private.is_hq_owner()` is executable by authenticated for policy checks and not anon; private audit trigger function is not executable by client roles.
- Current HQ has one active owner account and no pending/other members, so multi-account approvals, administrator promotion/demotion and audit generation still need end-to-end testing.
- Browser rendering and live interactions remain untested.
- Existing Supabase security advisor warnings: authenticated execution of the guarded membership RPC and disabled leaked-password protection. The latter must be enabled in Supabase Auth settings by the project owner.
