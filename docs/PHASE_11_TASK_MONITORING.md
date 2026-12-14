# Phase 11 — Task Management and Monitoring

## Purpose
Phase 07 already provides project-scoped task creation, assignment, priority, due dates, status changes and project completion calculations. Phase 11 adds a central operational view without duplicating the task schema or project workflows.

## Central Task Management workspace
- New desktop navigation entry and mobile More-menu entry.
- Lists up to 300 tasks visible to the signed-in user through existing task RLS.
- Summary cards: visible tasks, open tasks, overdue tasks and tasks assigned to the current user.
- Filters: all visible tasks, assigned to me, overdue and completed.
- Priority filter: urgent, high, normal and low.
- Search across task title, description, project name, assignee, status and priority.
- Each task shows its project, assignee, priority, status and deadline.
- Overdue tasks are identified when their deadline has passed and their status is neither completed nor cancelled.

## Permissions
- Task visibility is inherited from the existing project access policy.
- Status changes are enabled in the UI only for HQ owner/admin, project owners and project editors.
- The existing database task UPDATE policy remains authoritative and validates project management permission.
- No new public RPC, service key or broad task write policy was added.

## Live updates
The existing dashboard Realtime channel refreshes the task monitor when task or project rows change. The channel is subscribed once per authenticated session.

## Database
No new database table or migration was necessary. The feature reuses:
- `public.tasks`
- `public.projects`
- `public.project_members`
- `public.profiles`
- Existing task RLS policies and project-completion triggers.

## Verification and limitations
- Confirmed task schema, task RLS policies, project ownership fields, project collaborator permission fields and existing task indexes.
- Confirmed frontend navigation, task list, filters, summary calculations and realtime refresh wiring.
- JavaScript syntax checked after implementation.
- Current database contains one HQ member, zero projects and zero tasks. Therefore the live task workflow, cross-member workload and role-specific status changes cannot yet be exercised with real task data.
- Browser rendering and multi-account interaction testing remain pending.
