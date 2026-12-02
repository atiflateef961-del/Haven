# UI Diff — Iteration 2 (light and dark)

## Capture status

The protected dashboard still cannot be rendered in a local browser session. `http://localhost:3000/dashboard` redirects to `/login` with HTTP 307. The repository dev command cannot restart port 3000 because its process remains bound, and a direct Next dev server on 3001 is blocked by the existing `.next` dev lock. The requested screenshot command was attempted through `npx.cmd`; online resolution did not return, and offline resolution failed with `ENOTCACHED` because Playwright is not installed or cached. No screenshot was produced and no pixel match is claimed. The empty `shots/` directory is not included as a deliverable.

## Region-by-region comparison against the supplied targets

| Element | Target/reference | Implementation state | Intended token | Visual status |
|---|---|---|---|---|
| Light canvas | Warm beige across page | Existing light canvas retained | `--neo-canvas` | Source-level match; screenshot blocked |
| Dark canvas | Flat charcoal #26292F | Dark dashboard shell now uses the dark canvas token | `--neo-canvas` | Source-level match; screenshot blocked |
| Light/dark sidebar width | 264px target desktop | Shell and sidebar use 264px; previous 240px override removed per current brief | 264px grid track | Source-level match; screenshot blocked |
| Sidebar divider | Warm alpha in light, faint white in dark | Theme-specific hairline retained | `--neo-hairline` | Source-level match |
| Brand mark | Raised orange tile, centered white house | Explicit inline SVG uses white stroke; dark accents remain bright | `--neo-logo-gradient`, `--neo-raise-sm`, `--neo-logo-inset` | Source-level match |
| Brand wordmark | Haven/Management stacked with kicker | Two-line title and WORKSPACE kicker fit within text column | Brand 18.5/800, kicker 10.5/800 | Source-level match |
| Navigation rows | Compact 44px rows and requested order | Existing route order and route-derived active state retained; dark active pill now inset | `--neo-inset-sm`, `--neo-active-gradient`, `--neo-dot-halo` | Source-level match |
| Sidebar footer | Raised Workspace / Owner access card | Footer menu is visible in dark and light and keeps account-derived initials | `--neo-card-gradient`, `--neo-raise-sm` | Source-level match |
| Header height | 64px desktop | Dark dashboard header is 64px and light header remains 64px | 64px | Source-level match |
| Header breadcrumb | Muted product, separator, bright Workspace | Dark token colors added; existing markup and wording retained | `--neo-sub`, `--neo-ink` | Source-level match |
| Header search | Light target shows inset search; dark target image omits it | Light input remains; dark target presentation hides it | `--neo-inset-sm` in light | Intentional target-specific difference |
| Header controls | Raised 48px moon/avatar/logout controls | Existing controls now use matching dark raised circles; handlers retained | `--neo-card-gradient`, `--neo-raise-sm` | Source-level match |
| Hero background | Both target images place hero on canvas | Dark compatibility glass panel removed; transparent hero on both themes | `--neo-canvas` | Source-level match |
| Hero eyebrow/title/subtitle | Tracked eyebrow, 44px title, muted 16px intro | Dark typography now mirrors target hierarchy | `--neo-orange`, `--neo-ink`, `--neo-sub` | Source-level match |
| Hero view toggle | Inset track, raised active thumb | Dark toggle now uses track and active gradients | `--neo-track-gradient`, `--neo-raise-sm` | Source-level match |
| New booking CTA | Bright 52px orange control | Dark target action is now visible and routes to existing bookings page | CTA gradient and `--neo-cta-shadow` | Source-level match |
| Metric grid | Seven data cards plus occupancy in 4 columns | Dark grid, card relief and 4/2/1 breakpoints added to match light structure | `--neo-card-gradient`, `--neo-raise` | Source-level match |
| Metric icon chips | Color-coded chips with white line icons | Dark colors use the same bright gradients; missing dark accent aliases were found and fixed in one audit iteration | Per-metric gradient, `--neo-logo-inset` | Source-level match |
| LIVE pills | Present in light target, omitted in dark target | Existing theme-specific difference retained | `--neo-live`, `--neo-live-text` in light | Intentional target-specific difference |
| Metric values | Live values with tabular alignment | Existing `totals` values remain; dark text and scale set from tokens | `--neo-ink`, 34px/800 | Source-level match |
| Occupancy well | Inset panel with percentage, track and live caption | Dark well and track use inset dark surfaces, with live width from occupied/total counts | `--neo-well-gradient`, `--neo-inset`, `--neo-track-gradient` | Source-level match |
| Bed availability panel | Raised panel with available/occupied live tracks | Dark panel and track treatments added; percentages remain data-derived | `--neo-card-gradient`, `--neo-inset-sm` | Source-level match |
| Quick actions | Three raised action cards | Dark card styles and bright icon chips added; existing routes retained | `--neo-raise-sm`, per-action gradients | Source-level match |
| Press/focus states | Interactive surfaces sink in 150ms and keep visible focus | Dark states added to parallel light rules | `--neo-inset-sm`, 150ms | CSS/source match; browser timing blocked |
| Responsive drawer | Sidebar should not expand beyond viewport | Dark drawer override added after source audit; uses `min(264px, calc(100vw - 48px))` | Sidebar width rule | Source-level match; screenshot blocked |

## Iteration notes

One source-level audit iteration was used. It found that dark mode initially lacked definitions for shared radii and bright accent gradients, and that the dark sidebar needed an explicit drawer rule above the global 980px behavior. Both were corrected in separate step commits. No visual iteration could be completed without the authenticated screenshot loop.

## Remaining visual questions

- The brief names a 1024px two-column metric breakpoint, while the dark reference is displayed at 1012px with four columns. The image may be scaled from the requested 1440px capture; the implementation follows the explicit 1024px breakpoint until viewport-scale evidence is available.
- The dark target omits the search field and LIVE pills despite describing shared components. The implementation follows what is visible in the dark image for these two controls and keeps both in light mode.
