import { afterEach, describe, expect, it } from "vite-plus/test";

import { expectAaContrast } from "../../testing/accessibility.ts";
import { mount, unmountAll } from "../../testing/mount.tsx";
import { THEME_MODES } from "../../testing/themes.ts";
import { Theme } from "../../theme/index.ts";
import { Flow } from "./index.ts";

afterEach(unmountAll);

function request(width: number) {
  return (
    <Flow.Root style={{ width }}>
      <Flow.Stop>
        <span aria-hidden="true">A</span>
        <Flow.Name>AndesCRM’s AI</Flow.Name>
        <Flow.Caption>When someone asks it</Flow.Caption>
      </Flow.Stop>
      <Flow.Stop crossing="Asks">
        <span aria-hidden="true">G</span>
        <Flow.Name>Gateway</Flow.Name>
        <Flow.Caption>Checks it is allowed, adds the key</Flow.Caption>
      </Flow.Stop>
      <Flow.Stop crossing="Sends it">
        <span aria-hidden="true">M</span>
        <Flow.Name>Mailer</Flow.Name>
        <Flow.Caption>api.mailer.com</Flow.Caption>
      </Flow.Stop>
    </Flow.Root>
  );
}

const names = (host: HTMLElement) =>
  [...host.querySelectorAll("li")].map((stop) => stop.querySelector("span:last-child > span")!);

describe("Flow", () => {
  it("is an ordered list of stops, what crosses to each said before it", () => {
    const host = mount(request(640));
    const stops = [...host.querySelectorAll("ol > li")];
    expect(stops).toHaveLength(3);
    expect(stops[1]!.textContent).toBe("AsksGGatewayChecks it is allowed, adds the key");
    expect(stops[0]!.textContent).toBe("AAndesCRM’s AIWhen someone asks it");
    expect(stops[0]!.querySelector("svg")).toBeNull();
    expect(stops[1]!.querySelector("svg")!.getAttribute("aria-hidden")).toBe("true");
  });

  it("reads across in a wide room, its stops at equal widths, and down in a narrow one", () => {
    const wide = mount(request(640));
    const tops = names(wide).map((name) => Math.round(name.getBoundingClientRect().top));
    expect(new Set(tops).size).toBe(1);
    const widths = [...wide.querySelectorAll("li > span:last-child")].map((point) =>
      Math.round(point.getBoundingClientRect().width),
    );
    expect(Math.max(...widths) - Math.min(...widths)).toBeLessThanOrEqual(1);
    const narrow = mount(request(360));
    const downs = names(narrow).map((name) => name.getBoundingClientRect().top);
    expect(downs).toEqual([...downs].toSorted((a, b) => a - b));
    expect(new Set(downs.map(Math.round)).size).toBe(3);
  });

  it("takes any number of stops", () => {
    const host = mount(
      <Flow.Root style={{ width: 800 }}>
        {["One", "Two", "Three", "Four"].map((name, index) => (
          <Flow.Stop key={name} crossing={index === 0 ? undefined : "then"}>
            <Flow.Name>{name}</Flow.Name>
          </Flow.Stop>
        ))}
      </Flow.Root>,
    );
    const tops = [...host.querySelectorAll("li")].map((li) =>
      Math.round(li.getBoundingClientRect().top),
    );
    expect(new Set(tops).size).toBe(1);
  });

  it.each(THEME_MODES.flatMap((theme) => [640, 360].map((width) => ({ ...theme, width }))))(
    "has its words at AA contrast at $width pixels in $label",
    ({ name, mode, width, label }) => {
      const host = mount(
        <Theme name={name} mode={mode}>
          {request(width)}
        </Theme>,
      );
      expectAaContrast(host, `${width} in ${label}`);
    },
  );
});
