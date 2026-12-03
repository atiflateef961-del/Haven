# Visual Comparison — Iteration 1

## Capture status

The before image is the current desktop dashboard screenshot supplied in the request (the local `qa-screenshots/dashboard-desktop.png` is an older sign-in capture and is not a dashboard baseline). The requested after capture could not be produced: `http://localhost:3000/dashboard` returned a 307 sign-in redirect without a browser session, and the `npx.cmd playwright screenshot` invocation did not complete in this restricted environment. The app's port guard also could not restart the already-running dev process. Therefore the following is a source-level target comparison; none of these visual matches is claimed as photo-verified.

## Region deltas and intended tokens

| Element | Target vs. supplied current image | Implemented treatment | Visual status |
|---|---|---|---|
| Canvas | Target uses a uniform warm beige surface; current has a gridded/radial ambient treatment. | `--neo-canvas`, overridden light ambient layer | Needs authenticated capture |
| Sidebar width | Target is 264px; current is about 360px in the 1917px capture. | 264px shell/sidebar track | Needs authenticated capture |
| Brand tile | Target has a 52px orange home tile and soft edge relief; current tile is larger and harder-edged. | `--neo-logo-gradient`, `--neo-raise-sm`, `--neo-logo-inset` | Needs authenticated capture |
| Brand title | Target aligns Haven Management beside the icon with WORKSPACE below; current has a single line and separate lower section label. | Sidebar wordmark grid and kicker | Needs authenticated capture |
| Navigation density | Target uses compact 44px rows; current rows and icons are much taller. | 44px link rows, 18px icons | Needs authenticated capture |
| Navigation ordering | Target begins with Overview and then Hostels/Room availability; current capture begins at Bookings due scroll position. | Existing route order retained; overview glyph changed to home | Needs route/session check |
| Active navigation | Target is an inset pill with orange dot; current has no active row visible in capture. | `--neo-inset-sm` and `--neo-dot-halo` | Needs authenticated capture |
| Sidebar footer | Target pins a raised account card; current has no equivalent. | Account menu trigger using existing menu state; initials remain account-derived | Needs authenticated capture |
| Top bar height | Target is compact at 64px; current header is taller. | 64px desktop header | Needs authenticated capture |
| Breadcrumb | Target separates the muted product name and bold Workspace. | Existing copy wrapped in separate title spans | Needs authenticated capture |
| Search | Target has a 300×46 inset search; current has no search field. | Focusable search input, `--neo-inset-sm`, focus inset | Needs authenticated capture; input is presentation-only |
| Header actions | Target has three 48px circles; current controls are larger. | Existing theme/avatar/logout controls resized and retained | Needs authenticated interaction check |
| Hero placement | Target title sits on canvas; current title is inside a large bright card. | Light hero has transparent canvas treatment | Needs authenticated capture |
| Hero title scale | Target uses 44px; current title is substantially larger. | 44px clamp at desktop | Needs authenticated capture |
| Hero actions | Target has view toggle and New booking CTA; current has neither. | Toggle changes grid/list state; CTA links to existing `/bookings` flow | Needs interaction check |
| Metric grid | Target has 4 columns and eight cells; current shows seven large cards in two rows. | Seven data-backed metrics plus the occupancy well; 4/2/1 breakpoints | Needs authenticated capture |
| Card surface | Target uses warm gradients and two-sided outer relief; current uses bright white cards and stripe accents. | `--neo-card-gradient`, `--neo-raise` | Needs authenticated capture |
| Icon chips | Target uses 48px color-coded chips; current chips are larger. | 48px chips with per-metric gradients | Needs authenticated capture |
| Live badge | Target labels cards with inset LIVE pills; current has none. | LIVE for API-backed values, DEMO for demo-backed values | Needs authenticated capture |
| Metric values | Target uses 34px tabular values and compact labels. | 34px/800 values, 15px/700 labels | Needs authenticated capture |
| Occupancy | Target places a live percentage and track in the eighth cell; current puts a ring in the lower panel. | Occupancy well bound to occupied beds and total active beds | Needs authenticated capture |
| Availability panel | Target has two live tracks and View details; current has a ring and capacity table. | Available/occupied proportions computed from existing totals, with `/room-availability` link | Needs authenticated capture |
| Quick actions | Target has three raised flow links; current has none. | Links to existing bookings, students, and complaints routes | Needs authenticated capture |
| Detailed hostel table | Not visible in target viewport, but exists in current dashboard. | Retained below the target bottom panels, using the same live rows | Needs authenticated capture |
| Press behavior | Target sinks controls within 150ms; current primarily lifts on hover. | `:active` inset styles with 150ms transitions | Needs browser interaction check |
| Theme preservation | Earlier user screenshot showed dark mode working. | Redesign rules are light-scoped; compatibility styles retain dark hero and suppress light-only controls | Needs authenticated dark-mode capture |

## Known deviations

- Plus Jakarta Sans is named first in the requested stack but no local font asset exists and no runtime dependency or external font request was added. The browser falls back to Inter/system UI.
- No lucide package was added; the UI uses the repository's existing inline SVG icon system and the existing home icon asset.
- The account footer says “Workspace access” rather than asserting “Owner access”; the shell receives account names but no role field, so claiming owner access would be inaccurate.
- The search accepts focus and text but has no global search data/action in the current app; it does not invent a new query behavior.
- A zero occupied-bed total produces a true zero-width occupied track instead of a decorative 3% sample sliver.
