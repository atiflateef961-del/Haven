"use client";

import { useState } from "react";
import Link from "next/link";

type DashboardView = "grid" | "list";

export function DashboardHeroActions() {
  const [view, setView] = useState<DashboardView>("grid");

  function selectView(nextView: DashboardView) {
    setView(nextView);
    document.querySelector(".dashboard-stats")?.setAttribute("data-view", nextView);
  }

  return (
    <div className="dashboard-hero__actions">
      <div className="dashboard-view-toggle" role="group" aria-label="Dashboard layout">
        <button type="button" aria-label="Grid view" aria-pressed={view === "grid"} onClick={() => selectView("grid")}>
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="4" y="4" width="6" height="6" rx="1" /><rect x="14" y="4" width="6" height="6" rx="1" /><rect x="4" y="14" width="6" height="6" rx="1" /><rect x="14" y="14" width="6" height="6" rx="1" /></svg>
        </button>
        <button type="button" aria-label="List view" aria-pressed={view === "list"} onClick={() => selectView("list")}>
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M9 6h11M9 12h11M9 18h11" /><path d="M4 6h.01M4 12h.01M4 18h.01" /></svg>
        </button>
      </div>
      <Link className="dashboard-new-booking" href="/bookings">
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
        <span>New booking</span>
      </Link>
    </div>
  );
}
