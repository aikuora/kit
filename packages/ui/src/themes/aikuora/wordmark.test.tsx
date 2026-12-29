import { afterEach, describe, expect, it } from "vite-plus/test";

import { mount, unmountAll } from "../../testing/mount.tsx";
import { find } from "../../testing/read.ts";
import { Wordmark } from "./index.ts";

afterEach(unmountAll);

describe("Wordmark", () => {
  it("is one picture in the text's color, 15 pixels high unless told otherwise", () => {
    const host = mount(
      <div style={{ color: "rgb(1, 2, 3)" }}>
        <Wordmark />
        <Wordmark label="Aikuora, start" style={{ height: 30 }} />
      </div>,
    );
    const [mark, larger] = [...host.querySelectorAll("svg[role=img]")];
    expect(mark!.getAttribute("aria-label")).toBe("Aikuora");
    expect(larger!.getAttribute("aria-label")).toBe("Aikuora, start");
    expect(getComputedStyle(find(mark!, "path")).fill).toBe("rgb(1, 2, 3)");
    expect(mark!.getBoundingClientRect().height).toBe(15);
    expect(larger!.getBoundingClientRect().height).toBe(30);
  });
});
