# NAIX HQ

NAIX HQ is the private online workspace for NAIX Studio members.

## Current status
- Phase 01 — Infrastructure & Foundation
- Initial repository scaffold
- No member-facing business features have been implemented yet

## Technology
- HTML, CSS and vanilla JavaScript
- Supabase (PostgreSQL, Auth and Realtime) — connection setup pending
- GitHub for source control
- Vercel for static hosting — deployment setup pending

## Local setup
1. Serve this folder using a local static HTTP server (ES modules do not work reliably from `file://`).
2. Copy `js/config.example.js` to `js/config.js`.
3. Add the Supabase project URL and publishable key to `js/config.js`.
4. Open the local site through the HTTP server.

Never put a Supabase secret/service-role key in browser code. The browser may use only the publishable key. Privileged owner operations will require a trusted local backend in a later phase.

## Project structure
See `docs/ARCHITECTURE.md`.

## Development
See `docs/DEVELOPMENT_STANDARDS.md` and `docs/PHASE_01_CHECKLIST.md`.
