# NAIX HQ

NAIX HQ is the private online workspace for NAIX Studio members.

## Current status
- Phase 01 — Infrastructure & Foundation
- Phase 02 — Core database and permission model
- Phase 03 — Authentication & member onboarding

## Technology
- HTML, CSS and vanilla JavaScript
- Supabase Auth and PostgreSQL with Row Level Security
- GitHub for source control
- Vercel for static hosting

## Local setup
Serve the repository through a local HTTP server (ES modules do not work reliably from `file://`). The browser client uses `js/config.js`, which contains only the public project URL and publishable key.

Never put a Supabase secret/service-role key in browser code, GitHub, or Vercel frontend variables. The publishable key is designed for browser use and must always be paired with correct RLS policies.

## Authentication
Email/password sign-up and sign-in are available. New signups receive a pending HQ membership and must be approved by an administrator. Existing owner/admin memberships are not modified by the signup trigger.

See `docs/PHASE_02_DATABASE.md`, `docs/PHASE_03_AUTH.md`, and `docs/ARCHITECTURE.md`.


## Phase 04 — HQ Dashboard

The authenticated dashboard includes overview metrics, product portfolio, member directory, accessible projects, personal notifications, and responsive role-aware navigation. See [Phase 04 documentation](docs/PHASE_04_DASHBOARD.md).
