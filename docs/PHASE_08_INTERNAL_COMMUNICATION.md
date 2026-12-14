# Phase 08 — Internal Communication

## Features
- HQ team channels, including General and Announcements.
- Direct conversations between two active HQ members.
- Persistent messages with sender identity and timestamps.
- Channel creation is restricted to HQ owners and administrators.
- Only HQ owners and administrators can post to Announcements.
- Direct-message rows are visible only to their two participants.
- Realtime message changes refresh the active conversation and conversation lists.

## Database
- `hq_channels`
- `hq_channel_messages`
- `hq_direct_conversations`
- `hq_direct_messages`
- All tables have RLS enabled and anon privileges revoked.
- Active HQ members can discover active member profiles for starting conversations; pending and suspended members are not included.
- The two message tables are included in the existing `supabase_realtime` publication.
- Conversation pairs are unique and self-conversations are prohibited.
- Direct messages require both participants to have active HQ membership when sending.

## Verification limits
- Confirmed all four tables exist with RLS enabled.
- Confirmed General and Announcements seed channels exist.
- Confirmed message tables are in the Realtime publication.
- Confirmed table policies and the direct-conversation timestamp trigger.
- Browser UI and two-account realtime testing remain pending.
