import { createContext, use, useEffect, useState } from "react";

/** The letter that opens the palette, with ⌘ on Apple's systems and Ctrl elsewhere; none by default. */
export const ShortcutContext = createContext<string | undefined>(undefined);

export function useShortcutKey(): string | undefined {
  return use(ShortcutContext);
}

/**
 * The keys of the shortcut as the person's keyboard shows them: ⌘ K on Apple's systems, Ctrl K
 * elsewhere. The first draw, on the server and in the browser alike, says ⌘; the browser's platform
 * corrects it.
 */
export function useShortcutKeys(key: string | undefined): readonly string[] | undefined {
  const [apple, setApple] = useState(true);
  useEffect(() => {
    setApple(/mac|iphone|ipad/i.test(navigator.platform));
  }, []);
  if (key === undefined) {
    return undefined;
  }
  return [apple ? "⌘" : "Ctrl", key.toUpperCase()];
}

/** ⌘ or Ctrl with `key`, anywhere in the page, runs `toggle`. */
export function useShortcut(key: string | undefined, toggle: () => void): void {
  useEffect(() => {
    if (key === undefined) {
      return;
    }
    const listen = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === key.toLowerCase()) {
        event.preventDefault();
        toggle();
      }
    };
    document.addEventListener("keydown", listen);
    return () => document.removeEventListener("keydown", listen);
  }, [key, toggle]);
}
