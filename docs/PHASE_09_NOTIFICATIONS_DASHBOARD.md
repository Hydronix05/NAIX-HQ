# Phase 09 — Notifications & Dashboard

## Overview dashboard
- Project count visible to the current member.
- Open, overdue, and completed task counts.
- Product count and unread notification count.
- Active HQ member count for owner/admin roles.
- Recent activity feed and shortcuts to workspace sections.
- Dashboard refreshes when project/task rows change and when the overview is opened.

## Notification center
- Displays up to 100 most recent notifications.
- All, unread, and read filters.
- Mark an individual notification read.
- Mark all of the current user's unread notifications read.
- Header, sidebar, and mobile unread counters stay synchronized.
- Realtime refresh is scoped to the authenticated user's notification rows.

## Automatic notification events
Database triggers create user-scoped notifications for:
- A task being assigned or reassigned to an active HQ member.
- A member being added to a project.
- A direct message arriving for the other conversation participant.
- A new comment on a project for its owner and other project collaborators.
- A new message in the Announcements channel for other active HQ members.

Notification message bodies avoid including direct-message content. Announcement previews are derived from the announcement body.

## Activity timeline
Private-schema trigger functions record minimal events for project creation, task creation, and task status changes. The activity feed uses the existing HQ-member-only read policy.

## Database changes
- Indexes for user-scoped notification timelines and unread lookups.
- Private-schema trigger functions and triggers for the notification events above.
- Activity-event triggers for project/task work.
- Adds `notifications`, `projects`, and `tasks` to the existing `supabase_realtime` publication when not already present.
- Existing notification RLS remains user-scoped: users can read and update only their own notification rows. No client insert policy is added.
- Trigger functions have execute privileges revoked from public, anon, and authenticated roles.

## Verification
- Confirmed the notification table schema and existing RLS policies before changes.
- Confirmed notification trigger definitions exist for tasks, project membership, direct messages, project comments, and announcements.
- Confirmed notifications are in the Realtime publication.
- Confirmed frontend markup and JavaScript include dashboard metrics, filters, mark-as-read controls, and realtime subscriptions.
- Security advisor check reports the existing Auth warning that leaked-password protection is disabled.
- Browser rendering, live multi-account delivery, and end-to-end UI interaction testing remain pending.
