# Phase 18 — Organizational Tools

## Scope
- Department directory with descriptions, accent colours, active/archive state and department lead/member assignments.
- Active HQ owner/admin users can create departments and manage department membership.
- All active HQ members can read organizational structure.
- Shared events for meetings, workshops, deadlines, holidays and general events.
- Events can be associated with a department or the whole HQ.
- Members can RSVP to events; responses are limited to the signed-in member's own record.
- Event creator or HQ owner/admin can update or cancel/delete event records through the database permission model.

## Database
Added:
- `hq_departments`
- `hq_department_members`
- `hq_events`
- `hq_event_attendees`

All four tables have RLS enabled and four policies each. The schema includes uniqueness, date ordering, allowed role/type/status values, URL validation, foreign keys and supporting indexes. Updated-at triggers use a private helper function with an empty search path and no client execute grants.

## Application
- Adds Organizational Tools to desktop navigation and mobile More.
- Department summary, directory, department creation, active member assignment, lead designation and archive/reactivate controls.
- Event scheduling, event filters, event details, meeting links and RSVP.
- Uses the existing Supabase Auth session and publishable key; no service-role key is exposed.

## Permission boundaries
- Active HQ members: read departments, memberships and events; create events; RSVP for themselves.
- HQ owner/admin: create/update/archive departments and manage department memberships.
- Event creator or HQ owner/admin: update/delete event records.
- Attendee rows: users can only insert/update their own RSVP fields.

## Verification notes
- Database migration applied successfully.
- Confirmed all four tables exist, RLS is enabled, and each has four policies.
- Frontend source changes committed to GitHub.
- Live browser interactions and multi-account permission tests still need to be run.

## Deferred
- Event invitations sent by organizers (current attendee workflow is self-RSVP).
- Calendar month/week grid and recurring events.
- Department-specific private chat (existing HQ Communications remains the messaging area).
