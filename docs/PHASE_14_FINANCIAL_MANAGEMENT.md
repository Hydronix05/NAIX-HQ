# Phase 14 — Financial Management

## Purpose
A private internal bookkeeping area for NAIX Studio. All values are denominated in Bangladeshi taka (BDT). This is a recordkeeping tool only; it does not process payments or connect to banks, payroll, tax services or accounting providers.

## Access
- Visible in the desktop sidebar and mobile More menu only to active HQ owners and administrators.
- The page checks the current HQ role before loading data.
- Both finance tables use RLS with admin-only SELECT and INSERT policies.
- No finance data is exposed to ordinary members or anonymous visitors.

## Transactions
Table: `public.finance_transactions`
- Income or expense type.
- Category, description, positive amount, BDT currency.
- Transaction date and optional reference note.
- Creator and server timestamp.
- Append-only from the browser: authenticated clients have SELECT and narrowly scoped INSERT only. There are no UPDATE or DELETE policies or grants.

## Budgets
Table: `public.finance_budgets`
- Title, category, positive planned amount.
- Start/end dates and optional notes.
- Creator and server timestamp.
- Browser access is SELECT and narrowly scoped INSERT only. Budget editing and deletion are not included in this phase.

## Dashboard
- Total recorded income.
- Total recorded expenses.
- Net recorded balance (income minus expenses).
- Total planned budgets.
- Recent transaction and budget lists.
- Realtime refresh when records change.

## Security
- RLS enabled on both tables.
- No privileges granted to `anon`.
- Authenticated role has table-level SELECT only; INSERT is restricted to explicitly granted columns.
- RLS limits both SELECT and INSERT to active HQ owner/admin membership.
- Creator must match `auth.uid()`.
- No payment credentials, bank account details, card data or personal financial account connections are stored.

## Verification and limitations
- Confirmed both tables exist with expected columns and constraints.
- Confirmed RLS is enabled, owner/admin policies exist, and Realtime publication includes both tables.
- Confirmed table-level grants: authenticated SELECT only; no table-level INSERT/UPDATE/DELETE and no anon privileges. INSERT is via column-level grants.
- Frontend JavaScript syntax, finance page markup, navigation, role guard and Realtime listeners checked.
- No finance records have been entered; live create/read workflow and browser rendering still need testing.
- Finance summary totals are calculated from the most recent 500 transaction rows and 200 budget rows, so this is a lightweight dashboard rather than a complete audited accounting system.
