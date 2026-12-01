"use client";

import { MotionConfig } from "framer-motion";
import { createContext, useContext, useMemo, useSyncExternalStore, type ReactNode } from "react";
import { createMotionVariants } from "@/lib/motion";

const ReducedMotionContext = createContext(true);
const reducedMotionQuery = "(prefers-reduced-motion: reduce)";

function subscribeToMotionPreference(onChange: () => void) {
  const mediaQuery = window.matchMedia(reducedMotionQuery);
  mediaQuery.addEventListener("change", onChange);
  return () => mediaQuery.removeEventListener("change", onChange);
}

function getMotionPreference() {
  return window.matchMedia(reducedMotionQuery).matches;
}

function getServerMotionPreference() {
  // Keep server HTML and the first hydration render identical. The browser
  // preference is applied immediately after hydration by useSyncExternalStore.
  return true;
}

export function MotionProvider({ children }: { children: ReactNode }) {
  const reduceMotion = useSyncExternalStore(
    subscribeToMotionPreference,
    getMotionPreference,
    getServerMotionPreference,
  );

  return (
    <ReducedMotionContext.Provider value={reduceMotion}>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </ReducedMotionContext.Provider>
  );
}

export function useMotionReducedPreference() {
  return useContext(ReducedMotionContext);
}

export function useMotionVariants() {
  const reduceMotion = useMotionReducedPreference();
  return useMemo(() => createMotionVariants(reduceMotion), [reduceMotion]);
}
