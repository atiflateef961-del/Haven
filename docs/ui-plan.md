# UI Plan — Warm Neumorphic Dashboard

## Framework and development workflow

- **Framework:** Next.js 16.4.6 App Router, React 19.3, TypeScript.
- **Styling:** repository CSS in `apps/web/src/app/globals.css` and `haven-light.css`; no component styling framework is used for this dashboard.
- **Dev command:** `corepack pnpm --filter @hms/web dev` (the workspace predev port guard runs as part of the script). The README's API command starts the separate backend and is not the dashboard server.
- **Baseline status:** localhost port 3000 was not listening during Stage 0. The current screenshot supplied by the user is the comparison baseline. A signed-in browser session is needed to capture the protected dashboard locally; no test credentials will be invented.

## Ordered implementation map

The requested one-step-at-a-time order will be followed. Each step will run `git status --short` and `git diff --stat` before moving on, and will be committed as `ui(step N): ...` when repository permissions allow.

1. **Tokens — `apps/web/src/app/tokens.css` and `apps/web/src/app/layout.tsx`:** define the exact warm palette, raised/inset/CTA shadow tokens, type scale, radii, and light source under the light theme; import the token file without altering dark-theme values.
2. **App shell — `apps/web/src/app/dashboard-neomorphism.css` and `layout.tsx`:** establish the dashboard-only canvas, sizing, spacing, and 900/1024/640 responsive breakpoints; preserve all other routes and dark mode.
3. **Sidebar — `apps/web/src/components/navigation/protected-workspace-shell.tsx`, `workspace-navigation.tsx`, and dashboard stylesheet:** add presentational account footer and align the existing navigation order/active state. Keep existing pathname-driven navigation, theme control, account menu, and logout action intact.
4. **Top bar — protected shell markup and dashboard stylesheet:** add the visual search field and compact existing theme/avatar/logout controls. Search will remain a focusable presentation control unless an existing global-search behavior is found; no new data fetching is planned.
5. **Hero — dashboard page markup, a small dashboard action/view component, and stylesheet:** move the eyebrow/title/subtitle onto the canvas; connect New booking to the existing `/bookings` page and the view switch to a local presentational state.
6. **Stat grid and occupancy well — dashboard page markup and stylesheet:** preserve live values from `getDashboardSummary`, arrange the seven non-revenue metric cells and a live occupancy cell, and keep demo/live values bound to their existing source. Do not add the mockup's example counts.
7. **Bottom panels — dashboard markup and stylesheet:** add availability tracks calculated from existing totals and quick-action links to the existing bookings, students, and complaints flows.
8. **Press states — dashboard stylesheet:** apply 150ms raise/inset feedback to interactive tiles, chips, buttons, and the active navigation pill; retain the active route state.

## Verification and deliverables

- Start the web dev server using the command above and attempt the requested `npx playwright screenshot --viewport-size=1440,920 --wait-for-timeout=2500` capture to `shots/`.
- Compare target/current screenshots by region and record any remaining deltas in `docs/ui-diff-N.md`.
- Run web lint, typecheck, production build, and the existing web tests. Check responsive overflow and the protected dashboard's existing controls where an authenticated session is available.
- Record pass/fail and blockers in `docs/test-report-N.md`; report screenshots, UI-only changed files, iterations, and accepted deviations.

## Forbidden paths and data boundary

**Forbidden/read-only:** `apps/api/`, server code, routes/controllers/models, migrations, Prisma schema/seeds, SQL, `.env*`, authentication logic, and data-fetching/business logic. No runtime dependencies or `package.json` scripts may change. Only UI markup, CSS, static assets, `docs/`, and `shots/` may be changed. Existing dashboard data and actions remain the source of truth.
