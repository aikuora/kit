import { afterEach, describe, expect, it, onTestFinished } from "vite-plus/test";

import { expectAaContrast } from "../../testing/accessibility.ts";
import { mount, unmountAll } from "../../testing/mount.tsx";
import { find } from "../../testing/read.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { Theme } from "../../theme/index.ts";
import { Working } from "./index.ts";

afterEach(unmountAll);

describe("Working", () => {
  it("shows a turning ring and its words, both hidden from a screen reader, from the first frame", () => {
    const host = mount(<Working.Root />);
    const ring = find(host, "svg");
    expect(ring.getAttribute("aria-hidden")).toBe("true");
    expect(getComputedStyle(ring).animationName).not.toBe("none");
    const words = find(host, "p > span[aria-hidden=true]");
    expect(words.textContent).toBe("Working on it…");
  });

  it("tells a screen reader its words through a live region already in the page, empty", async () => {
    const changes: MutationRecord[] = [];
    const watch = new MutationObserver((records) => changes.push(...records));
    watch.observe(document.body, { childList: true, subtree: true });
    onTestFinished(() => watch.disconnect());
    const host = mount(<Working.Root>Checking your calendar…</Working.Root>);
    const region = find(host, "[role=status]");
    await expect.poll(() => region.textContent).toBe("Checking your calendar…");
    changes.push(...watch.takeRecords());
    // Only a change made while the region is in the body reaches this watch, so a region drawn
    // with its words already in it leaves none here.
    const filled = changes
      .filter((change) => change.target === region)
      .map((change) => ({
        before: change.removedNodes.length,
        after: [...change.addedNodes].map((node) => node.textContent),
      }));
    expect(filled).toEqual([{ before: 0, after: ["Checking your calendar…"] }]);
    expect(region.getBoundingClientRect().width).toBeLessThanOrEqual(1);
  });

  it.each(THEME_MODES)("has its words at AA contrast in $label", ({ name, mode, label }) => {
    const host = mount(
      <Theme name={name} mode={mode}>
        <Working.Root />
      </Theme>,
    );
    expectAaContrast(host, label);
  });
});
