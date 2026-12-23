import { afterEach, describe, expect, it } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";

import { mount } from "../testing/mount.tsx";
import { Metadata, Shell } from "./index.ts";
import type { LinkProps } from "./index.ts";

const BRAND = { name: "Aikuora", href: "/" };
const LINKS = [
  { label: "Start", href: "/start/", current: true },
  { label: "Showcase", href: "/showcase/" },
];

let unmount: (() => void) | undefined;
afterEach(() => unmount?.());

function draw(element: Parameters<typeof mount>[0]): HTMLElement {
  const mounted = mount(element);
  unmount = mounted.unmount;
  return mounted.host;
}

describe("Shell", () => {
  it("draws a header with the brand, the links and the actions, above the page in a main region", () => {
    const host = draw(
      <Shell brand={BRAND} links={LINKS} actions={<button type="button">Sign in</button>}>
        <h1>The page</h1>
      </Shell>,
    );
    const header = host.querySelector("header");
    expect(header?.querySelector("a[href='/']")?.textContent).toBe("Aikuora");
    expect(header?.querySelector("nav a[href='/showcase/']")?.textContent).toBe("Showcase");
    expect(header?.querySelector("button")?.textContent).toBe("Sign in");
    expect(host.querySelector("main h1")?.textContent).toBe("The page");
  });

  it("marks the link of the current page and no other", () => {
    const host = draw(<Shell brand={BRAND} links={LINKS} />);
    const current = host.querySelectorAll("[aria-current='page']");
    expect([...current].map((link) => link.textContent)).toEqual(["Start"]);
  });

  it("draws a logo beside the site's name, both inside the link to the site", () => {
    const host = draw(
      <Shell brand={{ ...BRAND, name: "UI", logo: <svg role="img" aria-label="Aikuora" /> }} />,
    );
    const brand = host.querySelector("header a[href='/']");
    expect(brand?.querySelector("svg")?.getAttribute("aria-label")).toBe("Aikuora");
    expect(brand?.textContent).toBe("UI");
  });

  it("draws no navigation when the site gives no links", () => {
    const host = draw(<Shell brand={BRAND} />);
    expect(host.querySelector("nav")).toBeNull();
  });

  it("draws every link with the component the site gives, so a router can stand in", () => {
    function RouterLink({ href, children, ...rest }: LinkProps) {
      return (
        <a data-router-link="" href={`/ui${href}`} {...rest}>
          {children}
        </a>
      );
    }
    const host = draw(<Shell brand={BRAND} links={LINKS} link={RouterLink} />);
    const hrefs = [...host.querySelectorAll("[data-router-link]")].map((a) =>
      a.getAttribute("href"),
    );
    expect(hrefs).toEqual(["/ui/", "/ui/start/", "/ui/showcase/"]);
  });

  it("is reached by the keyboard, brand first, with a visible focus", async () => {
    const host = draw(<Shell brand={BRAND} links={LINKS} />);
    await userEvent.tab();
    const brand = host.querySelector("header a");
    expect(document.activeElement).toBe(brand);
    const style = getComputedStyle(brand as Element);
    expect(style.outlineStyle).not.toBe("none");
    expect(Number.parseFloat(style.outlineWidth)).toBeGreaterThan(0);
  });
});

describe("Metadata", () => {
  it("tells the document the page's title, description and address", () => {
    draw(
      <Metadata
        title="Button"
        description="A button."
        canonical="https://aikuora.com/ui/button/"
      />,
    );
    expect(document.title).toBe("Button");
    expect(document.head.querySelector("meta[name='description']")?.getAttribute("content")).toBe(
      "A button.",
    );
    expect(document.head.querySelector("link[rel='canonical']")?.getAttribute("href")).toBe(
      "https://aikuora.com/ui/button/",
    );
  });
});
