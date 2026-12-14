# NAIX HQ — Development Standards

## Code style
- Use semantic HTML and accessible labels.
- Use modern vanilla JavaScript modules; do not add a framework without an explicit architecture decision.
- Use descriptive camelCase names for JavaScript variables and functions.
- Use lowercase kebab-case for CSS classes and file names.
- Prefer small functions with one responsibility.
- Keep shared logic centralized instead of duplicating it.

## Reliability
- Handle expected errors explicitly.
- Do not silently swallow failed network or database operations.
- Keep user-facing error messages understandable; keep sensitive details out of the UI.
- Test mobile widths and low-powered devices as well as desktop.
- Avoid unnecessary dependencies and heavy animations.

## Security
- Never commit passwords, access tokens, service-role keys, secret keys or private credentials.
- Use only publishable Supabase keys in the browser.
- Treat all browser input and client-side role checks as untrusted.
- Authorization must be enforced by database RLS or trusted server-side code, not by hiding buttons.
- Do not log tokens, passwords, private messages or sensitive financial data.

## Git workflow
- Use clear, focused commit messages.
- Keep `main` deployable.
- Test changes before committing.
- Do not rewrite history or force-push without explicit approval.
- Document configuration changes in the README.

## UI direction
- Dark charcoal foundation, restrained red accent and subdued warm neutrals.
- Prioritize clarity, speed, responsive behavior and low-end device support.
- Avoid visual clutter and unnecessary motion.
