# NAIX HQ — Initial Architecture

## Architectural direction
NAIX HQ starts as a lightweight static web application:
- HTML provides semantic page structure.
- CSS owns layout, visual tokens and responsive behavior.
- Vanilla JavaScript owns startup and feature modules.
- Supabase is the planned platform for authentication, PostgreSQL, storage metadata and realtime features.
- Vercel is the planned static hosting platform.

## Initial directory map
```
naix-hq/
├── index.html
├── assets/
│   ├── images/
│   └── icons/
├── css/
│   └── main.css
├── js/
│   ├── app.js
│   ├── config.example.js
│   ├── config.js              # local only; ignored by Git
│   ├── shared/
│   ├── modules/
│   └── services/
├── docs/
│   ├── ARCHITECTURE.md
│   ├── DEVELOPMENT_STANDARDS.md
│   └── PHASE_01_CHECKLIST.md
├── .gitignore
└── README.md
```

Directories for future modules are created when their first real files are added; avoid empty placeholder files.

## Dependency boundaries
- UI modules must not contain privileged credentials.
- Supabase access should be centralized under `js/services/`.
- Feature modules should not create independent Supabase clients.
- Shared UI utilities belong under `js/shared/`.
- Configuration is read from one central module.

## Security boundary
The browser is an untrusted environment. Only a Supabase publishable key may be used in browser code, and only alongside correctly designed RLS policies. A service-role/secret key must never be committed, embedded in frontend code, or placed in Vercel browser-exposed variables. Privileged owner-panel operations require a trusted local backend design before implementation.

## Deployment direction
The application is intended for static hosting. A production deployment must serve the root `index.html` and preserve relative asset paths. Vercel connection and deployment verification remain outstanding.
