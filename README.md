# NAIX HQ

NAIX HQ is the private online workspace for NAIX Studio members.

## Development status
Phases 01–18 are implemented to varying levels; see the phase documentation for verification limits.

## Technology
- HTML, CSS and vanilla JavaScript
- Supabase Auth and PostgreSQL with Row Level Security
- GitHub for source control
- GitHub Pages for static hosting

## Local setup
Serve the repository through a local HTTP server (ES modules do not work reliably from `file://`). The browser client uses `js/config.js`, which contains only the public project URL and publishable key.

Never put a Supabase secret/service-role key in browser code, GitHub, or Vercel frontend variables. The publishable key is designed for browser use and must always be paired with correct RLS policies.

## Authentication
Email/password sign-up and sign-in are available. New signups receive a pending HQ membership and must be approved by an administrator. Existing owner/admin memberships are not modified by the signup trigger.

See `docs/PHASE_02_DATABASE.md`, `docs/PHASE_03_AUTH.md`, and `docs/ARCHITECTURE.md`.


## Phase 04 — HQ Dashboard

The authenticated dashboard includes overview metrics, product portfolio, member directory, accessible projects, personal notifications, and responsive role-aware navigation. See [Phase 04 documentation](docs/PHASE_04_DASHBOARD.md).


## Phase 05 — Product Connections & Ecosystem
- Added a dedicated product directory for the NAIX portfolio.
- Shows active status, accessible project counts, and product-level membership information according to the signed-in user's permissions.
- Adds known product and repository links for CESC Hub and NAIXBOX. Other product links remain unconfigured until their canonical URLs are confirmed.
- Project cards now identify their linked product where one is assigned.
- No new database tables, policies, grants, or privileged credentials were added.


## Phase 06 — Project Collaboration & Resources
Project workspaces include resources, collaborators, permissions, and project discussion. See [Phase 06 documentation](docs/PHASE_06_PROJECT_COLLABORATION.md).

## Project management foundation
Project creation and task management are already present in the current application. The dedicated Task Management and Monitoring roadmap phase remains planned for a later expansion.

## Phase 07 — Project Progress & Version History
- Retains automatic task-based project completion percentages.
- Adds project milestones with due dates, descriptions, and status tracking.
- Adds project version records with unique per-project version numbers, release dates, titles, and release notes.
- Milestone and version data follow existing project access and project-management RLS rules.
- See [Phase 07 documentation](docs/PHASE_07_PROJECT_TASKS.md).


## Phase 08 — Internal Communication
- Adds private HQ team channels and direct conversations between active HQ members.
- Seeds General and Announcements channels. Only HQ owners/admins can post announcements or create channels.
- Direct conversations are restricted to their two participants; both accounts must be active to start a conversation or send a message.
- Messages use Supabase Realtime Postgres Changes for live refresh and remain stored in PostgreSQL.
- All communication tables have Row Level Security enabled; no service-role key is used in the browser.
- See [Phase 08 documentation](docs/PHASE_08_INTERNAL_COMMUNICATION.md).


## Phase 09 — Notifications & Dashboard
- Expands the overview with project, task, overdue-task, completed-task, product, unread-notification, and active-member metrics.
- Adds workspace shortcuts and a recent activity feed.
- Adds notification filters, individual mark-as-read, and mark-all-as-read.
- Adds live notification badge/feed refresh through Supabase Realtime.
- Database triggers create notifications for task assignments, project collaboration, direct messages, project comments, and HQ announcements.
- Notifications remain user-scoped through existing RLS; trigger functions live in the private schema and are not executable by client roles.
- See [Phase 09 documentation](docs/PHASE_09_NOTIFICATIONS_DASHBOARD.md).


## Phase 10 — Employee Management
- Adds a private employee record table linked to HQ memberships, with department, job title, employment type, manager and start date.
- Employee records are readable by the employee and HQ administrators; administrative writes are protected by RLS.
- Adds employee directory search and summary counts for total, active, pending and suspended accounts.
- Owner/admin users can manage employee details; membership access updates use the existing protected `admin_update_hq_membership` RPC.
- The owner account is protected from changes in employee management. Admins can manage member access but cannot manage administrator accounts or assign administrative roles.
- Manager assignments must reference an active HQ member.
- See [Phase 10 documentation](docs/PHASE_10_EMPLOYEE_MANAGEMENT.md).


## Phase 11 — Task Management and Monitoring
- Adds a central Task Management workspace across projects visible to the signed-in member.
- Shows visible task totals, open tasks, overdue tasks and tasks assigned to the current member.
- Filters by all visible tasks, assigned to me, overdue and completed; supports priority filtering and text search.
- Displays project, assignee, priority, status and deadline for each task, with overdue indicators.
- Task status changes are available only to HQ admins, project owners and project editors; database RLS remains the final authority.
- Reuses the existing task schema and project permission model; no duplicate task table or new privileged endpoint.
- Realtime refreshes the task workspace when task or project rows change.
- See [Phase 11 documentation](docs/PHASE_11_TASK_MONITORING.md).

## Phase 12 — Attendance Management
- Adds a daily attendance workspace with member check-in and check-out.
- Server-side trigger controls check-in and check-out timestamps; the browser cannot choose attendance dates or backdate times.
- Enforces one attendance record per member per Bangladesh calendar day.
- Members can read their own attendance history; HQ owner/admin can review team attendance.
- Attendance history filters by 7, 30 or 90 days; administrators can search by member display name.
- No GPS, background location, screenshots, or continuous monitoring is collected.
- Attendance table uses RLS, narrow column grants, and server-side validation; realtime refreshes the attendance screen.
- See [Phase 12 documentation](docs/PHASE_12_ATTENDANCE.md).

## Phase 13 — XP and Performance System
- Reuses the existing append-only XP ledger and activity records; no parallel points table.
- Adds an XP & Performance workspace with personal lifetime XP, current-month XP, assigned-task completion totals and the latest 100 ledger entries.
- HQ owner/admin can review an active-member contribution summary, XP totals and assigned-task completion counts.
- Automatically awards 10 XP when an assigned task changes into completed status.
- A partial unique index makes the task-completion award idempotent: one award per task, even if its status later changes and is completed again.
- XP ledger remains read-only to authenticated clients; the award trigger writes through a private, non-callable function.
- XP is recognition only; it has no cash value, transfer, purchase or salary effect.
- See [Phase 13 documentation](docs/PHASE_13_XP_PERFORMANCE.md).

## Phase 14 — Financial Management
- Adds an owner/admin-only finance workspace in desktop navigation and mobile More.
- Internal bookkeeping in BDT: income, expenses, net recorded balance and planned budgets.
- Adds append-only income/expense transactions with date, category, description and optional reference note.
- Adds budget records with category, amount, date range and notes.
- Financial tables are protected by RLS and admin-only policies; no finance records are visible to ordinary members.
- Transaction records cannot be updated or deleted through the client; budgets are also create/read-only in this phase.
- No bank, payment gateway, tax, payroll or accounting-provider integration.
- See [Phase 14 documentation](docs/PHASE_14_FINANCIAL_MANAGEMENT.md).

## Phase 15 — HQ Administration
- Adds an owner/admin-only HQ Administration workspace to desktop and mobile navigation.
- Pending membership approval queue with approve and suspend actions.
- Administrator directory; only the HQ owner can promote or demote administrators.
- Internal HQ workspace settings (studio name, description, timezone); editable by owner only.
- Read-only administrative audit log for membership role/status changes and HQ settings changes.
- Adds `hq_settings` and `hq_admin_audit` with RLS, admin-only reads and owner-only settings updates.
- Tightens `admin_update_hq_membership` to reject missing/invalid actors, preserve the owner account and prevent admins from changing administrative roles.
- See [Phase 15 documentation](docs/PHASE_15_HQ_ADMINISTRATION.md).

## Phase 16 — Product Administration
- Adds an owner/admin-only Product Administration area inside the existing Products page.
- Create products with unique slug, name, description and optional website/repository URLs.
- Edit product details and activate/pause products; product deletion is intentionally unavailable to preserve project and membership history.
- Assign active HQ members to products as Viewer, Moderator or Administrator; update role and suspend/reactivate access.
- Adds optional `website_url` and `repository_url` columns to `products`, with HTTP(S) validation.
- Product create/update is restricted by RLS to active HQ owners/admins. Existing product membership policies remain product-scoped; active HQ membership is enforced by a database trigger.
- Product create/update and team assignment/updates are recorded in `hq_admin_audit`.
- See [Phase 16 documentation](docs/PHASE_16_PRODUCT_ADMINISTRATION.md).


## Phase 18 — Organizational Tools
- Adds a department directory with department leads and member assignments.
- Active HQ owner/admin users can create, archive/reactivate departments and manage department membership.
- Adds shared HQ events for meetings, workshops, deadlines, holidays and general scheduling.
- Members can RSVP for themselves; event creators and HQ owner/admin users can manage event records.
- Adds four RLS-protected tables with validation constraints, indexes and private updated-at triggers.
- Adds the Organizational Tools page to desktop and mobile navigation.
- Event invitations, recurring events and a calendar grid remain deferred.
- See [Phase 18 documentation](docs/PHASE_18_ORGANIZATIONAL_TOOLS.md).
