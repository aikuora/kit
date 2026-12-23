import { afterEach, describe, expect, it } from "vite-plus/test";

import { mount, unmountAll } from "../../testing/mount.tsx";
import { find } from "../../testing/read.ts";
import { Theme } from "../../theme/index.ts";
import { Swatch } from "./index.ts";

afterEach(unmountAll);

describe("Swatch", () => {
  it("is a dot of the accent of the theme around it, hidden from a screen reader", () => {
    const host = mount(
      <Theme name="neutral" mode="light" tokens={{ "--ui-accent": "rgb(10, 120, 200)" }}>
        <Swatch.Root />
      </Theme>,
    );
    const dot = find(host, "span[aria-hidden]");
    expect(getComputedStyle(dot).backgroundColor).toBe("rgb(10, 120, 200)");
    expect(getComputedStyle(dot).borderTopLeftRadius).not.toBe("0px");
    const box = dot.getBoundingClientRect();
    expect(box.width).toBe(box.height);
    expect(box.width).toBe(12);
  });

  it("comes in a larger size", () => {
    const host = mount(<Swatch.Root size="md" />);
    expect(find(host, "span").getBoundingClientRect().width).toBe(16);
  });
});
