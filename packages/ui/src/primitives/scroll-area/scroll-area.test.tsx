import { afterEach, describe, expect, it } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";

import { mount, unmountAll } from "../../testing/mount.tsx";
import { find } from "../../testing/read.ts";
import { Theme } from "../../theme/index.ts";
import { ScrollArea } from "./index.ts";

afterEach(unmountAll);

function List({ count, current }: { count: number; current?: number }) {
  return (
    <Theme name="aikuora" mode="dark">
      <ScrollArea render={<nav aria-label="Pages" />} style={{ height: "200px" }}>
        {Array.from({ length: count }, (_, index) => (
          <a
            key={index}
            href={`#${index}`}
            aria-current={index === current ? "page" : undefined}
            style={{ display: "block", height: "32px" }}
          >
            Page {index}
          </a>
        ))}
      </ScrollArea>
    </Theme>
  );
}

const edges = (area: Element) => [
  area.hasAttribute("data-overflow-top"),
  area.hasAttribute("data-overflow-bottom"),
];

describe("ScrollArea", () => {
  it("draws no scrollbar, and takes no room for one", () => {
    const area = find(mount(<List count={30} />), "nav");
    expect(getComputedStyle(area).scrollbarWidth).toBe("none");
    expect(area.offsetWidth).toBe(area.clientWidth);
    expect(area.scrollHeight).toBeGreaterThan(area.clientHeight);
  });

  it("still scrolls by the wheel and by the keyboard", async () => {
    const area = find(mount(<List count={30} />), "nav");
    await userEvent.wheel(area, { delta: { y: 120 } });
    await expect.poll(() => area.scrollTop).toBeGreaterThan(0);
    area.scrollTop = 0;
    find(area, "a:last-child").focus();
    await expect.poll(() => area.scrollTop).toBeGreaterThan(0);
  });

  it("fades only an edge with more beyond it, and neither when all of it fits", async () => {
    const area = find(mount(<List count={30} />), "nav");
    await expect.poll(() => edges(area)).toEqual([false, true]);
    expect(getComputedStyle(area).maskImage).not.toBe("none");
    area.scrollTop = 160;
    await expect.poll(() => edges(area)).toEqual([true, true]);
    area.scrollTop = area.scrollHeight;
    await expect.poll(() => edges(area)).toEqual([true, false]);
    unmountAll();
    const short = find(mount(<List count={3} />), "nav");
    await expect.poll(() => edges(short)).toEqual([false, false]);
  });

  it("shows its current item, never scrolling the page", async () => {
    const host = mount(<List count={30} current={24} />);
    const area = find(host, "nav");
    const item = find(host, "[aria-current]").getBoundingClientRect();
    const room = area.getBoundingClientRect();
    expect(item.top).toBeGreaterThanOrEqual(room.top);
    expect(item.bottom).toBeLessThanOrEqual(room.bottom);
    expect(document.scrollingElement?.scrollTop ?? 0).toBe(0);
  });
});
