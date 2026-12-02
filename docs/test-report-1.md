# Test Report — Iteration 1

## Automated checks

| Check | Result | Evidence |
|---|---|---|
| Web lint | PASS | `corepack pnpm --filter @hms/web lint` exited 0 |
| Web typecheck | PASS | `corepack pnpm --filter @hms/web typecheck` exited 0 |
| Web tests | PASS | 14 tests passed, 0 failed |
| Production build | PASS | `corepack pnpm --filter @hms/web build` compiled, typechecked, and generated routes successfully |
| Diff whitespace | PASS | `git diff --check` exited 0 |
| UI-only scope | PASS | Changed implementation files are under `apps/web/src/app` and `apps/web/src/components`; supporting records are under `docs/`. No API, database, environment, or package files changed. |
| Live data binding | PASS (source audit) | Metric values, occupancy percent, and progress widths derive from existing `getDashboardSummary()` organization totals. No mockup sample counts were hardcoded. Demo-backed totals are marked DEMO. |

## Required live/photo checks

| Check | Result | Evidence or blocker |
|---|---|---|
| 1440×920 dashboard after screenshot | BLOCKED | `npx.cmd playwright screenshot` did not complete. The local request to `/dashboard` redirects to sign-in (307) without an authenticated browser session; the available local QA image is an older login screenshot, not a usable dashboard image. |
| Start/restart web dev server | BLOCKED | The repository port guard found an existing server on 3000, attempted its owned-process restart, then reported the port remained occupied. A second port attempt was stopped by a Next dev lock whose active process could not be verified. No `.next` files or processes were forcibly removed. |
| Screenshot region-by-region comparison | BLOCKED | No after image was produced. Source-level region differences and intended tokens are recorded in `docs/ui-diff-1.md`; visual match is not claimed. |
| Navigation pill moves on click | UNVERIFIED | Route-driven `aria-current` state remains in the existing navigation component; no authenticated browser was available for a click check. |
| Cards sink within 150ms | UNVERIFIED | Light-theme `:active` transitions and inset shadows are present in `dashboard-press.css`; browser timing/appearance could not be observed. |
| Search receives focus | UNVERIFIED | Search input and focus-within treatment are present; browser focus was not exercised. The repository has no global search behavior. |
| View toggle swaps grid/list | UNVERIFIED | Client control updates its pressed state and the metric-grid `data-view`; browser interaction was not exercised. |
| Theme, avatar, and logout respond | UNVERIFIED | Existing theme/account/logout controls and handlers are retained; no signed-in browser was available to exercise them. |
| Console and network comparison | BLOCKED | Could not capture an authenticated browser console/network baseline. No data-fetching code was changed, but network identity is not asserted without a trace. |
| Responsive overflow at desktop/tablet/mobile | UNVERIFIED | CSS provides 4/2/1 metric breakpoints and responsive shell/header rules; no browser screenshot or layout measurement could run. |

## Iteration and remaining work

One implementation iteration was completed. The required photo loop cannot reach its visual-pass condition in this environment because the protected route needs an authenticated browser session and the requested Playwright capture did not start. No second iteration was attempted without visual evidence. Existing code-level checks are green; photo-based appearance and interactions remain unverified.
