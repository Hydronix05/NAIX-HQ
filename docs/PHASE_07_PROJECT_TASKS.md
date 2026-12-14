# Phase 07 — Project Creation & Task Management

## Delivered
- Project creation form with title, description, product, project type, and visibility.
- New projects are owned by the creator and start in Planning.
- Task creation inside a project with title, description, assignee, priority, and due date.
- Task status can be updated by project Editors, owners, and HQ admins.
- Project progress is calculated by the database as the percentage of tasks whose status is Completed. Projects with no tasks remain at 0%.
- Task assignees must be active HQ members and either the project owner or an assigned collaborator.
- New project collaborators must have active HQ membership.

## Database changes
- Added `tasks.priority` with Low, Normal, High, and Urgent options.
- Added an index for project/status/due-date task queries.
- Added private validation helpers and triggers for project collaborators and task assignees.
- Added a task-change trigger to recalculate project completion.
- Existing task RLS policies remain in force. Task creation and management require the existing project-management permission. Reading tasks follows project access.

## Permission model
- Active HQ members can create projects under the existing project insert policy.
- Project owner and HQ admins manage collaborator access.
- Project Editors, owners, and HQ admins can add tasks and update task status.
- Viewers can read tasks but cannot create or change them.
- Commenters can participate in project discussion but cannot manage tasks.

## Verification
- Confirmed task priority column and constraint exist.
- Confirmed three expected database triggers exist.
- Confirmed four existing task RLS policies remain.
- No project/task sample records were created during implementation.
- Live browser and multi-account interaction tests have not yet been performed.

## Notes
The Supabase database changes were applied directly to the connected project. The SQL reference file records the Phase 07 statements; it is not a Supabase CLI migration history entry.
