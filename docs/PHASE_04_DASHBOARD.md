# NAIX HQ — Phase 04 Dashboard

## Included
- Authenticated workspace shell with responsive sidebar navigation.
- Overview metrics for accessible projects, unread notifications, and (for HQ owner/admin) membership count.
- NAIX product portfolio panel.
- Recent activity panel (read-only; populated by trusted workflows).
- Member directory using profile data visible under existing RLS. Owner/admin can additionally see role and membership status.
- Project list limited by existing project access policies.
- Personal notification list with mark-as-read and safe HTTP(S) target links.
- Role-aware display and sign-out from the dashboard.

## Security boundaries
- No new database tables, policies, grants, or privileged functions were added.
- The dashboard uses the existing authenticated Supabase client and existing RLS.
- The member directory does not grant regular members access to other members' membership records; only owner/admin roles receive that data under the current policy.
- Activity events remain read-only to browser clients.
- No service-role or secret key is used in frontend code.
- UI visibility is not authorization; database RLS remains authoritative.

## Deployment
GitHub Pages serves the static app from the repository. Changes to the dashboard files publish through the existing GitHub Pages deployment. Supabase Auth redirect settings should include the GitHub Pages origin:
`https://hydronix05.github.io`
and callback URL:
`https://hydronix05.github.io/NAIX-HQ/`

## Verification checklist
- [ ] Existing owner signs in and reaches Overview.
- [ ] Overview displays project, product, unread-notification and owner membership metrics.
- [ ] Owner/admin can view member roles and statuses.
- [ ] Active regular member can view profile directory without seeing membership roles/statuses.
- [ ] Projects are limited to rows allowed by project RLS.
- [ ] Notifications are limited to the signed-in user.
- [ ] Mark as read updates only the signed-in user's notification.
- [ ] Pending and suspended accounts do not enter the dashboard.
- [ ] Sign-out clears the session and returns to the sign-in screen.
- [ ] Test on mobile width and desktop width.


## Shared design system adaptation
- Reused the CESC Hub interface patterns in an HQ-specific shell: fixed translucent header, collapsible 68px/220px desktop sidebar, active navigation states, notification badges, profile dropdown, and mobile five-item bottom navigation with a More drawer.
- Added persistent dark/light theme switching and saved desktop sidebar expansion preference.
- Kept NAIX HQ navigation, product identity, membership gates, project access, and existing Supabase/RLS behavior. CESC-specific student, chat, wallet, and CEIN features were not imported.
- The interface update is committed, but visual and interaction testing on the live GitHub Pages deployment remains outstanding.


## Phase 05 — Product directory
- Added a Products page to desktop navigation and the mobile More drawer.
- The directory reads the existing `products`, `product_memberships`, and `projects` tables under their current RLS policies.
- HQ owner/admin sees active product team counts; regular members see only their own product-level access.
- Project counts represent projects visible to the current user, not a global count.
- Known links are provided for CESC Hub and NAIXBOX. Nainet and NAIX Animating links are intentionally left unconfigured pending canonical URLs.
- The Projects page now displays the linked product name when `projects.product_id` is set.
- No schema changes were needed because product membership and project-product relationships already exist.
- Browser visual and role-based runtime testing remains outstanding.
