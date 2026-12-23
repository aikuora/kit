import type { ThemeMode } from "@aikuora/ui";
import { useCallback, useEffect, useState } from "react";

/** Where the visitor's choice is kept, so the next page and the next visit draw in it. */
const STORAGE_KEY = "aikuora-docs-mode";

/** Aikuora's own default; the site never follows the operating system, the visitor's switch decides. */
const DEFAULT_MODE: ThemeMode = "dark";

function isMode(value: string | null): value is ThemeMode {
  return value === "dark" || value === "light";
}

/** The mode kept from an earlier visit; a browser that refuses its storage keeps none. */
function readSaved(): ThemeMode | null {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return isMode(saved) ? saved : null;
  } catch {
    return null;
  }
}

function save(mode: ThemeMode): void {
  try {
    localStorage.setItem(STORAGE_KEY, mode);
  } catch {
    // The choice still holds for this visit, which is all a refused storage allows.
  }
}

/**
 * The site's mode and the way to change it. The first draw is the default, in the prerendered page
 * and in the browser alike, and the visitor's saved choice replaces it once the page is alive.
 */
export function useMode(): [ThemeMode, (mode: ThemeMode) => void] {
  const [mode, setMode] = useState<ThemeMode>(DEFAULT_MODE);
  // The document's own ground follows the mode, so the page never shows the browser's behind it.
  useEffect(() => {
    document.documentElement.setAttribute("data-ui-mode", mode);
  }, [mode]);
  useEffect(() => {
    const saved = readSaved();
    if (saved !== null) {
      setMode(saved);
    }
  }, []);
  const choose = useCallback((next: ThemeMode) => {
    setMode(next);
    save(next);
  }, []);
  return [mode, choose];
}
