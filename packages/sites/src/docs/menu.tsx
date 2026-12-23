import { NavList } from "@aikuora/ui";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent, ReactElement, RefObject } from "react";

/** Wider than this the pages' list is a sidebar, and the menu button is not drawn. */
const WIDE = "(min-width: 768px)";

export interface Menu {
  /** The id of what the button opens: the pages' list. */
  id: string;
  open: boolean;
  button: RefObject<HTMLButtonElement | null>;
  toggle: () => void;
  /** Escape, inside the open list, closes it and gives the focus back to the button. */
  onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
}

/**
 * The state of the menu that holds the pages' list on a narrow screen. Opening it moves the focus to
 * the page the visitor is on and holds the page under it still; a visit to another page, Escape, or
 * a screen wide enough for the sidebar closes it.
 */
export function useMenu(pathname: string): Menu {
  const id = useId();
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) {
      return;
    }
    const list = document.getElementById(id);
    const here = list?.querySelector<HTMLElement>("[aria-current='page']");
    (here ?? list?.querySelector<HTMLElement>("a"))?.focus();
    const root = document.documentElement;
    root.style.overflow = "hidden";
    const wide = window.matchMedia(WIDE);
    const close = () => wide.matches && setOpen(false);
    wide.addEventListener("change", close);
    return () => {
      root.style.overflow = "";
      wide.removeEventListener("change", close);
    };
  }, [open, id]);
  const toggle = useCallback(() => setOpen((now) => !now), []);
  const onKeyDown = useCallback(
    (event: KeyboardEvent<HTMLElement>) => {
      if (event.key === "Escape" && open) {
        setOpen(false);
        button.current?.focus();
      }
    },
    [open],
  );
  return { id, open, button, toggle, onKeyDown };
}

/** The header's button that opens the pages' list on a narrow screen; a wider one has the sidebar. */
export function MenuButton({ menu }: { menu: Menu }): ReactElement {
  return (
    <NavList.Toggle
      ref={menu.button}
      open={menu.open}
      aria-controls={menu.id}
      className="sk:md:hidden"
      onClick={menu.toggle}
      onKeyDown={menu.onKeyDown}
    />
  );
}
