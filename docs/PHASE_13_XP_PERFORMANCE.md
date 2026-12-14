# Phase 13 — XP and Performance System

## Purpose
A transparent contribution-recognition layer built on the existing XP ledger. XP is a non-financial recognition metric only. It is not salary, a cash equivalent, a transferable balance, or a measure of a person's worth.

## Award rule
- Completing an assigned task awards 10 XP to the task assignee.
- Tasks without an assignee do not generate an award.
- Award happens only when status transitions into `completed`.
- A partial unique index on `(reference_type, reference_id)` for `task_completion` prevents duplicate awards for the same task, including after a task is reopened and completed again.
- XP is written by a private database trigger function. Authenticated clients cannot execute the function or write directly to the ledger.

## Member experience
- Lifetime XP balance (sum of ledger entries).
- Current calendar-month XP.
- Assigned task completion count and assigned task count.
- Latest 100 personal ledger entries with reason, amount, reference type and date.

## HQ owner/admin experience
- Summary of active HQ members.
- Lifetime XP total for each member.
- Completed versus assigned task counts.
- No manual award or deduction control is included in this phase.

## Data and security
- Reuses `public.xp_ledger`, `public.tasks`, `public.hq_memberships` and `public.profiles`.
- XP ledger retains existing RLS: members read their own records, HQ admins read team records.
- Ledger writes remain unavailable to authenticated clients.
- Private trigger function uses an empty search_path and is not executable by authenticated users.
- Realtime publication includes XP ledger changes.
- No public SECURITY DEFINER endpoint was added.

## Verification and limitations
- Confirmed existing ledger constraints, read-only grants and RLS.
- Confirmed completion trigger, private function privileges, idempotency index and Realtime publication.
- Frontend JavaScript syntax checked; navigation and page wiring checked.
- Current project contains one active HQ member, zero tasks and zero XP records. Therefore automatic award behavior and team summaries still need testing with real task data and multiple accounts.
- Browser rendering and live interactions remain untested.

## Deferred
- Manual XP awards and deductions with approval/audit trail.
- Performance reviews, goals and qualitative feedback.
- Levels, badges, streaks or leaderboards. These should be designed only after the organization has meaningful contribution data.
