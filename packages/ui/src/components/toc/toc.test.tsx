import { afterEach, describe, expect, it } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";

import { expectAaContrast } from "../../testing/accessibility.ts";
import { mount, unmountAll } from "../../testing/mount.tsx";
import { find } from "../../testing/read.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { Theme } from "../../theme/index.ts";
import { Toc } from "./index.ts";

afterEach(() => {
  unmountAll();
  scrollTo(0, 0);
});

const SECTIONS = [
  { id: "usage", label: "Usage", level: 2 },
  { id: "sizes", label: "Sizes", level: 3 },
  { id: "api", label: "API", level: 2 },
] as const;

function Page() {
  return (
    <div>
      <Toc.Root className="fixed top-0 right-0">
        <Toc.Title>On this page</Toc.Title>
        <Toc.List>
          {SECTIONS.map(({ id, label, level }) => (
            <Toc.Item key={id} id={id} level={level}>
              {label}
            </Toc.Item>
          ))}
        </Toc.List>
      </Toc.Root>
      {SECTIONS.map(({ id, label }) => (
        <section key={id} style={{ height: "150vh" }}>
          <h2 id={id}>{label}</h2>
        </section>
      ))}
    </div>
  );
}

const link = (host: HTMLElement, name: string) =>
  [...host.querySelectorAll<HTMLAnchorElement>("a")].find((node) => node.textContent === name)!;
const current = (host: HTMLElement) =>
  host.querySelector("a[aria-current=location]")?.textContent ?? null;

describe("Toc", () => {
  it("is a navigation named for the page, a link to each section, the third level set in", () => {
    const host = mount(<Page />);
    expect(find(host, "nav").getAttribute("aria-label")).toBe("On this page");
    expect([...host.querySelectorAll("nav a")].map((node) => node.getAttribute("href"))).toEqual([
      "#usage",
      "#sizes",
      "#api",
    ]);
    const indent = (name: string) => parseFloat(getComputedStyle(link(host, name)).paddingLeft);
    expect(indent("Sizes")).toBeGreaterThan(indent("Usage"));
  });

  it("marks the section in view as the page scrolls", async () => {
    const host = mount(<Page />);
    await expect.poll(() => current(host)).toBe("Usage");
    document.getElementById("api")!.scrollIntoView();
    await expect.poll(() => current(host)).toBe("API");
    document.getElementById("sizes")!.scrollIntoView();
    window.scrollBy(0, 200);
    await expect.poll(() => current(host)).toBe("Sizes");
  });

  it("moves to a section and gives its heading the focus when its link is followed", async () => {
    const host = mount(<Page />);
    await userEvent.click(link(host, "API"));
    expect(document.activeElement).toBe(document.getElementById("api"));
    expect(location.hash).toBe("#api");
    await expect.poll(() => current(host)).toBe("API");
    history.replaceState(history.state, "", location.pathname + location.search);
  });

  it.each(THEME_MODES)("has its links at AA: $label", ({ name, mode, label }) => {
    const host = mount(
      <Theme name={name} mode={mode}>
        <Page />
      </Theme>,
    );
    expectAaContrast(find(host, "nav"), `page index in ${label}`);
  });
});
