# Phase 16 — Product Administration

## Purpose
Central product portfolio administration for NAIX Studio inside the private NAIX HQ workspace.

## Features
- Product directory remains available to active HQ members.
- HQ owners/admins can register a product with a unique slug, name, description, optional website URL and optional repository URL.
- HQ owners/admins can edit product details and activate/pause products.
- Product deletion is intentionally omitted to preserve linked project and membership history.
- HQ owners/admins can assign active HQ members to a product as Viewer, Moderator or Administrator.
- Product membership roles/status can be updated; suspension is reversible.
- Product website/repository links are read from the database. Existing CESC Hub and NAIXBOX links remain fallback links until explicitly saved in product records.

## Database and security
- `products.website_url` and `products.repository_url` are nullable, HTTP(S)-validated text fields.
- Product SELECT requires active HQ membership.
- Product INSERT and UPDATE require active HQ owner/admin.
- Anonymous access is not granted.
- Product membership access continues to use product-scoped RLS policies.
- A trigger prevents product membership assignment to non-active HQ accounts.
- Product membership deletion is not granted to authenticated users; use suspension to remove access without destroying history.
- Product create/update and product membership insert/update events are recorded in `hq_admin_audit`.
- Audit table remains readable only to active HQ admins; client-side writes are not granted.

## Verification and limitations
- Verified new product URL columns and constraints.
- Verified product RLS policies and authenticated grants; no anon privileges.
- Verified product membership RLS policies and insert/update grants.
- Verified active-HQ-membership trigger and product audit triggers.
- Existing data: four products; no product memberships and no projects at verification time.
- JavaScript syntax and frontend event wiring checked after commit.
- Browser rendering, actual product create/edit, membership assignment and multi-account RLS tests remain pending.
