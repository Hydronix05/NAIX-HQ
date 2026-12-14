# NAIX HQ — Deployment Setup

## Hosting target
Vercel static deployment from the GitHub repository `Hydronix05/NAIX-HQ`.

## Expected project settings
- Framework preset: Other
- Root directory: `./`
- Build command: leave empty (no build step is currently required)
- Output directory: `./` (repository root)
- Production branch: `main`

The app uses relative asset paths and browser-native JavaScript modules. It must be served over HTTPS or a local HTTP server, not opened directly with `file://`.

## First deployment checklist
- [ ] Import `Hydronix05/NAIX-HQ` into the Vercel account.
- [ ] Confirm the settings above.
- [ ] Deploy the `main` branch.
- [ ] Open the deployment and confirm the page, stylesheet, icon and JavaScript load.
- [ ] Check the browser console for errors.
- [ ] Push a small documented change and verify automatic redeployment.

## Supabase configuration
The current frontend reads local settings from `js/config.js`. That file is intentionally ignored by Git. For a hosted deployment, do not rely on a developer's ignored local file. A later deployment setup step must supply the public project URL and publishable key as build-time or runtime public configuration without exposing any secret key.

Only the Supabase publishable key may be exposed to the browser. Never add a Supabase secret/service-role key to Vercel environment variables that are bundled into client-side code.

## Current status
Deployment has not been connected or verified. No Vercel account action was performed from this session.
