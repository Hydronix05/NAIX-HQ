# NAIX HQ — Phase 01: Infrastructure & Foundation

**Status:** In progress  
**Repository:** `Hydronix05/NAIX-HQ`  
**Default branch:** `main`

## 1. Repository and source control
- [x] Confirm repository and access.
- [x] Confirm default branch.
- [x] Initialize the repository with a first commit.
- [x] Add README and .gitignore.
- [ ] Verify a normal follow-up commit from the owner's development device.

## 2. Development standards and architecture
- [x] Establish naming and code-style standards.
- [x] Establish security and Git standards.
- [x] Document initial application architecture.
- [x] Create a lightweight HTML/CSS/JS foundation.
- [ ] Review the scaffold locally on the target Chromebook and phone.

## 3. Supabase infrastructure
- [x] Record the supplied project URL in the local configuration template.
- [ ] Confirm project status and access through the Supabase connection.
- [ ] Obtain the project's publishable key and configure local `js/config.js`.
- [ ] Verify the browser client can initialize.
- [ ] Verify a safe, non-destructive database connectivity check.
- [ ] Review existing database tables, schemas and security posture.
- [ ] Document backup and recovery procedure.

**Access note:** The connected Supabase tools currently return a permission error for this project. No database changes were made and no key was retrieved. Supabase setup remains blocked until access is available.

## 4. Vercel hosting
- [ ] Confirm the Vercel project and GitHub integration.
- [ ] Confirm production branch is `main`.
- [ ] Confirm root directory and build/output settings for a static site.
- [ ] Deploy the initial shell.
- [ ] Verify the live site loads CSS and JavaScript without console errors.
- [ ] Verify a GitHub commit triggers the expected deployment.

## 5. Configuration and secret handling
- [x] Add a local config template.
- [x] Ignore the real local config file in Git.
- [x] Document that service-role/secret keys must never be used in browser code.
- [ ] Confirm no credentials are committed.
- [ ] Confirm setup can be reproduced on another device.

## 6. Final verification
- [x] Confirm first commit exists.
- [x] Confirm base files and documentation are present.
- [ ] Test local startup in a browser.
- [ ] Test mobile layout and low-end performance.
- [ ] Complete Supabase verification.
- [ ] Complete Vercel verification.
- [ ] Review backups and recovery.
- [ ] Record final phase approval.

## Completion gate
Phase 01 is complete only when the local app runs, Supabase is safely configured and verified, Vercel deployment is verified, secret handling is checked, and the recovery procedure is documented and tested.

## Current execution record
- Completed: repository initialization, base app shell, architecture and standards documentation, local configuration template.
- Blocked: Supabase connector access.
- Pending: local device test, publishable key setup, database review, Vercel deployment and backup verification.
- Approval: pending.
