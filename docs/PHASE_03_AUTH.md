# NAIX HQ — Phase 03 Authentication & Onboarding

## Included
- Supabase browser client using the project's public publishable key.
- Email/password sign-up and sign-in.
- Session persistence and automatic token refresh.
- Profile creation through the existing Auth trigger.
- New Auth users receive an HQ membership with role `member` and status `pending`.
- Existing membership rows are not overwritten; the first active owner remains active.
- Authenticated users can see their own role and membership status.
- Pending and suspended users are shown an access-state screen.
- Sign-out.

## Security boundaries
- The publishable key is intentionally public and is not an admin credential.
- No service-role or secret key is present in browser code.
- RLS remains the authority for database access. Hiding a UI is not authorization.
- New users are not automatically activated as HQ members.
- Do not grant a user an owner/admin role from client-side JavaScript.

## Deployment
The app is static and uses a pinned major-version Supabase JS CDN import. The public config module contains only the project URL and publishable key. Configure the Supabase Auth Site URL and Redirect URLs to include the deployed Vercel domain and local development origin if used.

## Verification
The database migration was applied. Test with:
1. Existing owner account: sign in; expect role `owner`, status `active`.
2. New test account: sign up; confirm email if required; sign in; expect role `member`, status `pending`.
3. Sign out; refresh; confirm the session is cleared.
4. Verify an unapproved user cannot access protected tables because RLS remains enabled.
