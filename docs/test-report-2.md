# Test Report — Iteration 2 (light and dark)

## Automated checks

| Check | Result | Evidence |
|---|---|---|
| Web typecheck | PASS | `corepack pnpm --filter @hms/web typecheck` exited 0. |
| Web lint | PASS | `corepack pnpm --filter @hms/web lint` exited 0. |
| Existing web tests | PASS | 14 tests passed; 0 failed. |
| Production build | PASS | `corepack pnpm --filter @hms/web build` compiled, typechecked, and generated all 20 app routes. |
| Diff whitespace | PASS | `git diff --check` exited 0 after CSS changes. |
| UI-only boundary | PASS | Implementation commits touch dashboard/workspace CSS and presentation markup only; remaining uncommitted changes are `docs/`. No API, database, environment, auth, data-fetching, dependency, or package-script files changed. |
| Live data binding | PASS (source audit) | Metric cards, occupancy rate, and both availability widths continue to use the existing dashboard `totals`. Reference counts were not added to the page. |
| Existing action wiring | PASS (source audit) | Booking/quick-action links retain existing routes; the view switch remains local state; navigation remains pathname-driven. |

## Browser and visual checks

| Check | Result | Evidence or blocker |
|---|---|---|
| 1440×920 light dashboard screenshot | BLOCKED | `/dashboard` on localhost redirects to `/login` (307); no authenticated session is available. |
| 1440×920 dark dashboard screenshot | BLOCKED | Same protected-route redirect. No local Playwright package is present; `npx.cmd` resolution stalled and offline resolution returned `ENOTCACHED`. |
| Dashboard dev-server start | BLOCKED | The repository port guard could not restart the process on 3000; direct Next startup on 3001 reported the existing `.next` development lock. The existing 3000 route still answers with the login redirect. |
| Region-by-region screenshot comparison | BLOCKED | No dashboard after screenshot exists. Source-level deltas are listed in `docs/ui-diff-2.md`; visual pass is not asserted. |
| Navigation active pill moves on click | UNVERIFIED | Source retains pathname-driven `aria-current` with one matching route item; browser click not available. |
| Cards/buttons sink within 150ms | UNVERIFIED | Dark and light CSS defines 150ms transitions and active inset shadows; no browser timing check. |
| Search focus | UNVERIFIED | Light search retains its focus-within style. Dark target hides search. Browser focus check unavailable. |
| Grid/list toggle | UNVERIFIED | Existing client component updates local view state and `data-view`; browser interaction not available. |
| Theme toggle | PARTIAL | Source audit confirms the root `data-theme` and `localStorage` update. Existing provider also writes the same-site theme cookie for server-rendered preference; it makes no backend/API call. The explicit browser toggle check is blocked. |
| Avatar/account menu | UNVERIFIED | Existing button and account-menu keyboard/outside-click behavior are retained; browser interaction not available. |
| Logout | UNVERIFIED | Existing `LogoutButton` is retained; browser interaction not available. |
| Console and network baseline | BLOCKED | No authenticated browser trace was available to compare console output or network traffic. |
| Responsive overflow | UNVERIFIED | Desktop/tablet/mobile breakpoints and drawer width are present in CSS; no rendered viewport measurement could run. |
| Dark visual rows after toggle | BLOCKED | Requires authenticated dashboard and a browser session. |

## Remaining work

The requested live-photo loop cannot pass its visual or interaction rows in this environment because the protected dashboard requires an authenticated session, port 3000 is occupied by a server that cannot be restarted here, the existing Next dev lock prevents a second server, and Playwright is neither installed nor available from the offline npm cache. Source-level validation and production checks pass. No screenshot-level match is claimed.
