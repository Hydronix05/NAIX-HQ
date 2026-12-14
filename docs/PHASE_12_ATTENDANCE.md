# Phase 12 — Attendance Management

## Scope
A simple attendance workflow for active NAIX HQ members. Attendance is a voluntary daily record, not a location or activity surveillance system.

## Member workflow
- One check-in record per member per Bangladesh calendar day.
- Check-in uses the database server timestamp.
- Check-out is available only after check-in and is also set by the database server.
- Once checked out, the record is final.
- Members can view their own attendance history.

## Administrator workflow
- HQ owner and administrators can view team attendance.
- History is filtered to the last 7, 30 or 90 days.
- Administrators can search the visible history by member display name.
- Administrators cannot create, edit or delete another member's attendance record through this interface.

## Data model
Table: `public.attendance_records`
- `id`: record UUID.
- `user_id`: HQ membership owner.
- `attendance_date`: Bangladesh calendar date (Asia/Dhaka).
- `check_in_at`: server-generated timestamp.
- `check_out_at`: server-generated timestamp, nullable until checkout.
- `created_at`: server-generated creation timestamp.

A unique constraint prevents multiple records for one member on the same Bangladesh date. A check constraint ensures checkout is later than check-in.

## Security
- RLS enabled.
- Members can select only their own records; HQ owner/admin can select team records.
- Insert is limited to the authenticated user's own active membership and current Bangladesh date.
- Only the `check_out_at` column is updateable by authenticated users.
- The database trigger overwrites client-supplied timestamps and prevents changing the user, date, check-in time or creation time.
- Checkout can happen only once.
- No location, GPS, screenshots or background tracking is collected.
- Realtime publication includes the attendance table.

## Verification
- Confirmed table columns, defaults and constraints.
- Confirmed the attendance table is in the Realtime publication.
- Confirmed JavaScript syntax and attendance page/navigation wiring.
- Security advisor still reports two pre-existing warnings: the membership-management SECURITY DEFINER RPC and disabled leaked-password protection. No new public SECURITY DEFINER function was added for attendance.
- Browser interaction and multi-account tests remain pending. The database currently has one HQ membership and no historical attendance records.
