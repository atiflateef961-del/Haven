"use client";

import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";
import Link from "next/link";
import { WorkspaceNavigation } from "@/components/navigation/workspace-navigation";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { LogoutButton } from "@/components/auth/logout-button";
import { DEMO_MODE } from "@/lib/demo-data";

function getAccountPresentation(account: { firstName: string; lastName: string }) {
  const firstName = account.firstName.trim();
  const lastName = account.lastName.trim();
  const distinctLastName = lastName && lastName.toLowerCase() !== firstName.toLowerCase()
    ? lastName
    : "";
  const names = [firstName, distinctLastName].filter(Boolean);

  return {
    name: names.join(" "),
    initials: names.map((name) => name.charAt(0).toUpperCase()).join("").slice(0, 2),
  };
}

export function ProtectedWorkspaceShell({
  children,
  account,
}: {
  children: ReactNode;
  account: { firstName: string; lastName: string };
}) {
  const [navigationOpen, setNavigationOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [demoDataActive, setDemoDataActive] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const navigationRef = useRef<HTMLElement>(null);
  const accountMenuRef = useRef<HTMLDivElement>(null);
  const accountDropdownRef = useRef<HTMLDivElement>(null);
  const accountButtonRef = useRef<HTMLButtonElement>(null);
  const accountPresentation = getAccountPresentation(account);

  useEffect(() => {
    if (!DEMO_MODE) return;
    const refreshDemoStatus = () => setDemoDataActive(Boolean(document.querySelector("[data-demo-data='true']")));
    const observer = new MutationObserver(refreshDemoStatus);
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-demo-data"] });
    const frame = window.requestAnimationFrame(refreshDemoStatus);
    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!navigationOpen) return;

    navigationRef.current?.querySelector<HTMLAnchorElement>("a[href]")?.focus({ preventScroll: true });
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setNavigationOpen(false);
      menuButtonRef.current?.focus();
    };

    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [navigationOpen]);

  useEffect(() => {
    if (!accountMenuOpen) return;
    accountDropdownRef.current?.querySelector<HTMLElement>("[role='menuitem']")?.focus({ preventScroll: true });
    const closeOnPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Element && event.target.closest(".protected-sidebar__account")) return;
      if (!accountMenuRef.current?.contains(event.target as Node)) {
        setAccountMenuOpen(false);
        window.requestAnimationFrame(() => accountButtonRef.current?.focus({ preventScroll: true }));
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setAccountMenuOpen(false);
      window.requestAnimationFrame(() => accountButtonRef.current?.focus({ preventScroll: true }));
    };
    window.addEventListener("pointerdown", closeOnPointerDown);
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      window.removeEventListener("pointerdown", closeOnPointerDown);
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [accountMenuOpen]);

  function handleAccountMenuKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    const items = Array.from(event.currentTarget.querySelectorAll<HTMLElement>("[role='menuitem']:not([aria-disabled='true'])"));
    if (items.length === 0) return;
    const currentIndex = items.indexOf(document.activeElement as HTMLElement);
    let nextIndex: number | null = null;
    if (event.key === "ArrowDown") nextIndex = currentIndex < 0 ? 0 : (currentIndex + 1) % items.length;
    if (event.key === "ArrowUp") nextIndex = currentIndex < 0 ? items.length - 1 : (currentIndex - 1 + items.length) % items.length;
    if (event.key === "Home") nextIndex = 0;
    if (event.key === "End") nextIndex = items.length - 1;
    if (nextIndex !== null) {
      event.preventDefault();
      items[nextIndex]?.focus();
    }
  }

  function closeAccountMenu() {
    setAccountMenuOpen(false);
    window.requestAnimationFrame(() => accountButtonRef.current?.focus({ preventScroll: true }));
  }

  const closeNavigation = () => {
    setNavigationOpen(false);
    if (navigationOpen) menuButtonRef.current?.focus();
  };

  return (
    <div className="protected-shell">
      <aside
        className={`protected-sidebar${navigationOpen ? " protected-sidebar--open" : ""}`}
        id="workspace-navigation"
        ref={navigationRef}
        aria-label="Workspace menu"
      >
        <Link className="protected-brand" href="/dashboard" onClick={closeNavigation}>
          <span className="protected-brand__mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m3 10.5 9-7.5 9 7.5M5 9v12h14V9M9 21v-7h6v7" />
            </svg>
          </span>
          <span className="protected-brand__wordmark"><span>Haven</span><span>Management</span></span>
          <small>WORKSPACE</small>
        </Link>
        <WorkspaceNavigation onNavigate={closeNavigation} />
        <button
          className="protected-sidebar__account"
          type="button"
          aria-label="Open account menu"
          aria-haspopup="menu"
          aria-expanded={accountMenuOpen}
          aria-controls="workspace-account-options"
          onClick={() => setAccountMenuOpen((open) => !open)}
        >
          <span className="protected-sidebar__account-avatar" aria-hidden="true">{accountPresentation.initials}</span>
          <span className="protected-sidebar__account-copy"><strong>Workspace</strong><small>Owner access</small></span>
          <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8"><path strokeLinecap="round" strokeLinejoin="round" d="m7 4 6 6-6 6" /></svg>
        </button>
      </aside>
      {navigationOpen ? (
        <button className="protected-scrim" type="button" aria-label="Close navigation" onClick={closeNavigation} />
      ) : null}
      <div className="protected-main">
        <header className="protected-header">
          <button
            ref={menuButtonRef}
            className="protected-menu-button"
            type="button"
            aria-label={navigationOpen ? "Close navigation" : "Open navigation"}
            aria-expanded={navigationOpen}
            aria-controls="workspace-navigation"
            onClick={() => setNavigationOpen((open) => !open)}
          >
            <span /><span /><span />
          </button>
          <span className="protected-header__title"><span>Haven Management</span><span aria-hidden="true">|</span><strong>Workspace</strong></span>
          {demoDataActive ? <span className="demo-data-badge">Demo data</span> : null}
          <label className="protected-header__search">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="10.8" cy="10.8" r="6.8" /><path strokeLinecap="round" d="m16 16 4.5 4.5" /></svg>
            <input type="search" aria-label="Search hostels and students" placeholder="Search hostels, students..." />
          </label>
          <div className="protected-header__actions">
            <div className="protected-header__control-capsule">
              <div className="protected-theme-control"><ThemeToggle /></div>
              <div className="protected-account__menu" ref={accountMenuRef}>
              <button
                ref={accountButtonRef}
                className="protected-account__identity"
                type="button"
                aria-label="Account menu"
                aria-expanded={accountMenuOpen}
                aria-haspopup="menu"
                aria-controls="workspace-account-options"
                title="Account menu"
                data-tooltip="Account menu"
                onClick={() => setAccountMenuOpen((open) => !open)}
              >
                <span className="protected-account__avatar" aria-hidden="true">{accountPresentation.initials}</span>
                <span className="protected-account__name">{accountPresentation.name}</span>
                <svg className="protected-account__chevron" aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8"><path strokeLinecap="round" strokeLinejoin="round" d="m5 7.5 5 5 5-5" /></svg>
              </button>
              {accountMenuOpen ? (
                <div className="protected-account__dropdown" id="workspace-account-options" ref={accountDropdownRef} role="menu" aria-label="Account options" onKeyDown={handleAccountMenuKeyDown}>
                  <Link role="menuitem" href="/my-profile" onClick={closeAccountMenu}>Profile</Link>
                  <Link role="menuitem" href="/my-profile#hostel-preferences" onClick={closeAccountMenu}>Hostel &amp; room preferences</Link>
                  <div className="protected-account__dropdown-divider" role="separator" />
                  <LogoutButton appearance="menuitem" />
                </div>
              ) : null}
            </div>
            </div>
            <LogoutButton />
          </div>
        </header>
        <div className="protected-content">{children}</div>
      </div>
    </div>
  );
}
