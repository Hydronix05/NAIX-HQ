# Phase 06 — Project Collaboration & Resources

## Delivered

- Project cards now open a project collaboration workspace.
- Project details show status, type, completion, and description.
- Resource links can be added as documents, repositories, designs, references, or other links. Only HTTP(S) URLs are accepted by the UI.
- Project teams are listed with their project permission level.
- HQ owners and admins can add active HQ profiles as project collaborators and choose Viewer, Commenter, or Editor.
- Project-level discussion supports authenticated comments and displays author names and dates.
- Existing project and resource RLS policies remain the authorization boundary.

## Database

The existing Phase 02 tables were reused:
- `projects`
- `project_members`
- `project_links`

Added `public.project_comments` with UUID primary key, project and author references, body length constraint (1–3000 characters), timestamps, project/time index, and RLS policies.

The table grants authenticated users SELECT/INSERT/UPDATE/DELETE at the SQL privilege layer; RLS restricts:
- Reading comments to people who can access the project.
- Creating comments to the author and people with commenter/editor permission (or HQ admins).
- Editing/deleting comments to the author with comment permission or HQ admins.

Project resource writes continue to use existing `private.can_manage_project` policies. Collaborator assignment continues to use existing `private.can_manage_project_access` policies (project owner or HQ admin).

## Important permission note

The project role meanings are:
- Viewer: read project details/resources/team/discussion.
- Commenter: viewer access plus project discussion.
- Editor: commenter access plus resource/task management.
- Project owner or HQ admin: collaborator management.

The app's collaborator form is shown only to the project owner or HQ owner/admin. Database RLS remains authoritative.

## Verification

- Confirmed `public.project_comments` exists.
- Confirmed RLS is enabled and four policies exist.
- Existing project, member, resource, and task policies were inspected before implementation.
- Not yet tested in a live browser session with multiple real user accounts. Test Viewer, Commenter, Editor, project owner, and HQ admin accounts before relying on the workflow in production.
