# Phase 10 — Employee Management

## Employee directory
- Reuses Auth-linked profiles and HQ memberships as the employee identity source.
- Search supports display name, skills, department, job title, role and membership status.
- Owner/admin views show total, active, pending and suspended account counts.
- Member views show the directory and their own employment record only.

## Employee records
New table: `public.hq_employee_records`
- `user_id`: one-to-one link to HQ membership.
- `department`, `job_title`.
- `employment_type`: core, volunteer or contractor.
- `manager_id`: optional active HQ member.
- `start_date`, `created_at`, `updated_at`.

Employee records are readable by their subject and HQ administrators. Inserts and updates are restricted to authorized administrators by RLS. A database trigger validates that an assigned manager is an active HQ member and maintains `updated_at`.

## Membership administration
- Owner can change member roles and statuses, including promoting a member to admin.
- Admin can change member status, but cannot grant admin privileges or manage another admin.
- Neither owner nor admin can change their own membership through this interface.
- The owner account cannot be modified or reassigned from Employee Management.
- Membership changes use the existing `public.admin_update_hq_membership` RPC, which validates the caller and target server-side.
- Direct UPDATE permission on `hq_memberships` remains revoked from authenticated clients.

## Verification
- Confirmed employee-record table columns, RLS policies, and private authorization helpers.
- Confirmed authenticated clients can call the existing protected membership RPC, but cannot directly update `hq_memberships`.
- Confirmed employee-record RLS and manager validation trigger are installed.
- No employee records or additional memberships existed at implementation time; the directory initially contains the existing owner account.
- Browser rendering and multi-account role-transition tests remain pending.

## Security notes
- Employee records intentionally omit salary, bank details, government identifiers, home address and other sensitive HR data.
- The Supabase security advisor still reports the existing leaked-password protection warning and flags the existing public membership RPC because it is SECURITY DEFINER. The RPC contains server-side role, self-change and owner-protection checks; review it during the final security phase.
