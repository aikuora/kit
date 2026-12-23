import type { ReactElement } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import type { Root } from "react-dom/client";

const mounted: { root: Root; host: HTMLElement }[] = [];

/** Draws `element` in the page, synchronously, and returns the box it was drawn in. */
export function mount(element: ReactElement): HTMLElement {
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  flushSync(() => root.render(element));
  mounted.push({ root, host });
  return host;
}

/** Takes down everything `mount` drew. */
export function unmountAll(): void {
  for (const { root, host } of mounted.splice(0)) {
    flushSync(() => root.unmount());
    host.remove();
  }
}
