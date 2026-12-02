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
