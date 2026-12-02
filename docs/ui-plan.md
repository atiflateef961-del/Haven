# UI Plan — Light and Dark Neumorphic Dashboard

## Detected stack and commands

- Framework: Next.js 16.4.6 App Router, React 19.3, TypeScript.
- Styling: imported CSS files in `apps/web/src/app`; no component styling framework is used for this workspace.
- Web dev command: `corepack pnpm --filter @hms/web dev` (the README selection for `@hms/api` starts the backend, not the UI).
- Verification: `corepack pnpm --filter @hms/web lint`, `typecheck`, `test`, and `build`.
- The running local `/dashboard` currently responds with a 307 redirect to `/login`. The repository dev command cannot restart port 3000 because it stays occupied. No authenticated browser session is available; screenshots and interactions on the protected dashboard may remain blocked.

## Build sequence and file map

The light theme already has most target components. Changes will be made in the brief's order, with a `git status --short` and `git diff --stat` after each step. Each implementation step is intended to be committed as `ui(step N): ...`; existing pending changes from the immediately preceding logo/sidebar fix will be folded into the relevant shell/sidebar step.

1. **Tokens:** `apps/web/src/app/tokens.css` — add exact dark custom properties, preserving the current light tokens and the same shadow geometry in both themes.
2. **App shell:** `apps/web/src/app/workspace-shell.css` and, only as needed for dark overrides, `apps/web/src/app/dashboard-dark-compat.css` — match target canvas, main-column spacing, 64px header, and responsive shell. Keep the existing light shell and avoid changing other routes.
3. **Sidebar:** `apps/web/src/app/workspace-sidebar.css`, `apps/web/src/app/dashboard-dark-compat.css`, `apps/web/src/components/navigation/protected-workspace-shell.tsx` — make dark brand/nav/footer match target; keep route-driven active state, existing account menu, and logout wiring. Apply target 264px sidebar for desktop in both themes unless authenticated responsive evidence resolves the 1012px target/spec breakpoint conflict.
4. **Top bar:** `apps/web/src/app/workspace-topbar.css`, shell markup, and dark overrides — style breadcrumb and theme/avatar/logout consistently. Keep existing handlers. Keep search as presentation-only; its display in dark mode will follow the supplied dark screenshot (which omits search) unless shared-component requirements indicate otherwise.
5. **Hero:** `apps/web/src/app/dashboard-hero.css` and `dashboard-dark-compat.css` — show the eyebrow, title, subtitle and existing booking/view actions in dark mode, connected to current routes/state.
6. **Stat grid and occupancy:** `apps/web/src/app/dashboard-metrics.css` and dark overrides — apply dark card, chip, label/value, LIVE visibility and occupancy well styling. Values and percentages remain from `getDashboardSummary()`; do not enter reference sample values.
7. **Bottom panels:** `apps/web/src/app/dashboard-panels.css` and dark overrides — match availability and quick-action panels while retaining existing live proportions and route links.
8. **Press states:** `apps/web/src/app/dashboard-press.css` and dark overrides — use 150ms raise/inset behavior for interactive surfaces, retain persistent route-active navigation, and check reduced-motion behavior.

No backend, API, route handlers, authentication, business logic, database, or data fetching changes are planned. The JSX may change only when needed to add or expose presentation elements; displayed data stays bound to the current data layer.

## Visual check and test plan

- After a usable signed-in local session exists, capture at 1440×920 with `npx playwright screenshot --viewport-size=1440,920 --wait-for-timeout=2500 URL shots/step-N.png` and compare light and dark screenshots region by region. Until then, do not claim screenshot-level passes.
- Check the supplied 1012px dark target against the requested 1024px collapse breakpoint; report any accepted deviation if viewport scaling cannot be determined.
- Exercise navigation active state, card/button press feedback, search focus, view toggle, theme toggle, avatar/account menu, logout, booking link and quick-action routes.
- Run web lint, typecheck, existing tests, production build, and `git diff --check`. Record outcomes and any protected-route/browser blockers in `docs/ui-diff-N.md` and `docs/test-report-N.md`.

## Forbidden paths and data boundary

**Read-only / forbidden:** backend/API code, server routes/controllers/models, migrations, Prisma schema/seeds, SQL, `.env*`, auth logic, and all data-fetching/business logic. No runtime dependency or package script changes. Only presentation markup, CSS, static assets, docs, and screenshots may change. Existing live data and actions remain the source of truth.
