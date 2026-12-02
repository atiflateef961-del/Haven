# UI Analysis — Haven Workspace Dashboard

## Inputs and baseline

- **Current UI photo:** the supplied 1917 × 916 browser capture of `/dashboard` at `192.168.1.50:3000`, in the light theme. It shows the current wide desktop shell and the current live metric cards. The local dev port 3000 had no listener during this analysis, so no authenticated localhost session or browser-side behavior could be inspected yet.
- **Target photo:** the supplied 1012 × 645 desktop mockup. It shows a 264px warm sidebar, compact header, dashboard hero/actions, seven live metric cards plus an occupancy well, then availability and quick-action panels.
- **Shadow guide:** no separate third image was present in the supplied attachments. The brief includes the shadow direction and exact shadow values; those are treated as the shadow reference.
- **Data and markup baseline:** `apps/web/src/app/(protected)/dashboard/page.tsx` already renders metrics from `getDashboardSummary()` and existing organization data. It has seven normal metrics for live organizations, and an eighth revenue metric in demo mode. `WorkspaceNavigation`, theme toggle, and logout are existing working controls. The dashboard currently lacks the target search, view toggle, live badges, occupancy well in the stat grid, availability panel, and quick actions.

## Region inventory

1. **Canvas and page frame:** target warm beige canvas spans the work area, beginning immediately beside the fixed-width sidebar. Current photo has a large padded content region, bright hero surface, and visibly separate header/canvas bands.
2. **Sidebar brand:** target has a 52px rounded orange home tile; two-line wordmark and WORKSPACE kicker sit to its right. Current has a larger tile and single-line wordmark, then a separate WORKSPACE section label below.
3. **Sidebar navigation:** target uses compact 44px rows, Overview first and visibly pressed. Current sidebar is taller and scrolls within its navigation, starts at Bookings in the captured viewport, and uses larger line spacing/icons.
4. **Sidebar footer:** target pins a raised account card with avatar, Workspace, Owner access, and chevron near the bottom. Current capture has no equivalent footer card.
5. **Top bar breadcrumb:** target uses a compact 64px bar and a muted/bold breadcrumb. Current bar is taller and only displays Haven Management | Workspace at left.
6. **Top bar search:** target has a 300 × 46 inset search pill. Current bar has no search field.
7. **Top bar controls:** target has three raised circles for theme, avatar, and logout. Current has similar controls but they are larger, spaced farther apart, and not grouped with the target compact proportions.
8. **Hero eyebrow:** target uses a small orange, widely tracked YOUR WORKSPACE label above the title. Current places the eyebrow inside a large white rounded panel.
9. **Hero title:** target title is 44px, heavy, and directly on the canvas. Current title is oversized/bold inside the white hero card and appears more dominant than its companion content.
10. **Hero subtitle:** target subtitle is a compact muted line on the canvas. Current subtitle sits inside the hero card with more visual weight and width.
11. **Hero actions:** target places a pressed/raised two-state view switch and orange New booking CTA on the title row. Current dashboard has neither action.
12. **Metric grid:** target uses four equal columns with 22px gaps and eight cells (last cell is occupancy). Current uses four columns, but metrics are larger, the cards use bright white backgrounds, top accent stripes, and lack occupancy as a grid cell.
13. **Metric card shape:** target cards have warm two-tone gradients, 22px corners, and clear soft outer relief. Current cards are flatter white rectangles with thin borders and small ambient shadows.
14. **Metric icon chips:** target uses 48px colored chips with rounded 15px corners and raised treatment. Current uses 60px square-ish, saturated tiles without a consistent warm gradient or target inset detail.
15. **LIVE status:** target shows a small inset LIVE pill in each metric card. Current cards show no live indicator.
16. **Metric typography:** target uses 15px labels and 34px tabular values. Current labels and values are enlarged by the overall page scale and have less clear label/value hierarchy.
17. **Occupancy well:** target dedicates the eighth grid cell to a deeply inset occupancy surface with live percentage, progress track, and occupied/capacity caption. Current occupancy appears lower in a separate two-column section rather than in the metric grid.
18. **Lower availability panel:** target shows available and occupied bars, labels, counts, and a View details link. Current has a hostel occupancy table rather than the compact two-track panel.
19. **Quick actions panel:** target has a one-third width panel with three raised action buttons and colored icon chips. Current has no quick-action section on the dashboard.
20. **Responsive hierarchy:** target depicts a dense desktop dashboard with sidebar and aligned cards. Current desktop is usable but its wide padding and oversized hero push the key dashboard metrics lower on screen.
21. **Press and active feedback:** target describes active navigation as a persistent inset pill and all interactive surfaces as briefly sinking on press. Current uses mostly hover transitions and has no unified press feedback system.

## Shadow direction rule

Light comes from the **top-left**. Raised surfaces must pair a pale highlight shifted up/left with a warmer, darker shadow shifted down/right. Inset surfaces reverse that relationship: the warm darker edge sits up/left inside the surface and the pale highlight sits down/right inside. The supplied raise, raise-sm, inset, inset-sm, CTA, logo-in, and dot-halo values in the request are the exact reference. Cards, panels, chips, buttons, and the logo tile are raised; search, tracks, occupancy well, active navigation, and toggle track are inset; the CTA uses its orange-tinted CTA shadow.

## Dark-theme target analysis (supplemental)

### Evidence and live-app access

The supplied dark target is a 1012 × 645 capture of the dashboard at desktop width. Earlier supplied images in this conversation include the warm light target and a large light-theme current-app capture. The separate annotated shadow-guide image mentioned in the brief is not available in the current attachment set; the numerical shadow recipe in the brief is the reference. I checked the local app at `http://localhost:3000/dashboard`: it redirects to `/login` (307), so this environment has no authenticated dashboard view to compare with the target. Restarting through the repository dev command also stopped with port 3000 still occupied. I did not change app code or attempt to bypass authentication during analysis.

### Dark target region inventory and concrete differences

1. **Overall canvas:** the dark target uses a uniform charcoal workspace (#26292F range), while the earlier current screenshot uses pale warm canvas and an oversized white hero card. Use the dark canvas token throughout the shell.
2. **Sidebar width:** target sidebar is about 190px at a 1012px viewport; the written light-theme spec calls for 264px desktop sidebar. Keep the documented 264px light layout and check the target's compact dark presentation independently.
3. **Sidebar divider:** target has a subtle vertical hairline; use the specified low-opacity white border in dark mode.
4. **Brand tile:** target is a compact orange raised tile, 36px-ish in the provided scaled capture, with a centered white house icon. The existing light mark must remain white and theme-independent.
5. **Brand name:** target stacks Haven / Management in a small bold two-line lockup, with a tiny orange WORKSPACE kicker; it does not consume the sidebar width on one line.
6. **Navigation density:** target rows are compact and begin with Overview; earlier current capture begins lower in the nav and has larger spacing. Keep the intended item order and 44px row sizing from the specification, allowing screenshot scale to account for rendered pixels.
7. **Active navigation:** target Overview is a dark inset pill with orange icon/text and a right-edge orange dot, rather than the larger warm light pill.
8. **Sidebar footer:** target pins a dark raised account card with an orange J avatar, Workspace, and Owner access at the bottom. The current dark compatibility rule hides the account footer, so this is a concrete missing dark-mode region.
9. **Header placement:** target breadcrumb starts at the top of the main column, with the theme/avatar/logout controls at the right. The dark target does not show the search field; the light target includes it. This is a theme-specific difference in the supplied images, to be reconciled with the brief's request for shared components.
10. **Header controls:** target circles are small, dark raised controls with compact gaps; avatar is a bright orange circle and logout remains an icon button.
11. **Hero surface:** dark target hero is directly on the canvas, not inside the bordered/glass panel shown by the earlier current dark appearance. Target title is roughly 32px in this scaled image and subtitle is muted gray.
12. **Hero eyebrow:** target uses orange, uppercase, tracked YOUR WORKSPACE above the heading; it is absent from the earlier compact dark compatibility presentation if the general hero styles suppress it.
13. **Hero actions:** target shows a dark inset grid/list switch and an orange New booking CTA on the title row. Existing dark compatibility hides the hero action group, which conflicts with this target.
14. **Metric layout:** target places four cards in the first row and three cards plus occupancy in the second. The current main dashboard already has live metric structures, but dark compatibility does not fully apply the target grid treatment.
15. **Metric card surface:** target cards are dark gray raised panels with subtle top-left highlights and bottom-right shadows, without the thick bright accent stripes visible in the earlier light app screenshot.
16. **Metric icons:** target uses 32px colored square-ish chips with white icons and warm orange, gray, rust, teal, rose, and amber gradients; target icon treatment is smaller than the light spec's 48px chips.
17. **LIVE badges:** target dark image omits LIVE pills, while the light target includes them. Existing dark compatibility hides them, matching this target region.
18. **Metric text:** labels are muted gray, values are high-contrast off-white, and values are visually smaller than the light target's 34px values due to image scale.
19. **Occupancy well:** target is inset charcoal, has OCCUPANCY, orange 0%, dark inset track and live caption. Existing dark compatibility places occupancy in the grid but needs the exact dark geometry and palette.
20. **Bottom-left panel:** target shows Bed availability, View details, two labeled live tracks, teal available and rose occupied fills. The earlier current screenshot did not show this panel at the same viewport position.
21. **Bottom-right panel:** target shows Quick actions with three compact raised dark buttons and orange/amber/rust chips; this panel is absent from the earlier current dashboard screenshot.
22. **Typography scale:** target is a compact dashboard density compared with the earlier oversized capture. Preserve Plus Jakarta Sans-first fallback stack and the values in the spec where they apply; do not infer CSS pixels directly from a downscaled screenshot.
23. **Responsive composition:** target is a 1012px wide image that still has a sidebar plus main content, four stat columns, and the two lower panels. The spec's 1024px two-column breakpoint would collapse at a nominal 1012px viewport, so breakpoint behavior is an explicit target/spec conflict to resolve from actual viewport/browser scale before changing it.
24. **Data:** target's visible sample counts are illustrative only. All displayed values and occupancy/track widths must continue to derive from the existing dashboard summary.
25. **Actions and state:** the theme toggle must keep changing root `data-theme`; avatar/account and logout must retain their existing behavior. View switch, booking and quick-action controls must remain connected to existing UI state/routes.

### Shadow direction rule

The light reference says light arrives from the top-left: raised surfaces get a pale highlight up/left and warm darker shadow down/right; inset surfaces reverse the pair. The dark reference keeps the same offsets and blur, replacing highlight colors with subtle white and the dark shadow with black. Thus the direction and geometry do not change between themes; only shadow colors and opacities do. Use the brief's supplied raise, raise-sm, inset, inset-sm, CTA, logo-in, and dot-halo formulas as the canonical values.
