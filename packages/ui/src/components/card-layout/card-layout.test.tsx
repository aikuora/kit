import { afterEach, beforeEach, describe, expect, it } from "vite-plus/test";
import { page } from "vite-plus/test/browser";

import { expectAaContrast, focusRingOf, tabTo } from "../../testing/accessibility.ts";
import { mount, unmountAll } from "../../testing/mount.tsx";
import { find } from "../../testing/read.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { Divider } from "../../primitives/divider/index.ts";
import { Link } from "../../primitives/link/index.ts";
import { Text } from "../../primitives/text/index.ts";
import { Theme } from "../../theme/index.ts";
import { Button } from "../button/index.ts";
import { Pill } from "../pill/index.ts";
import { CardLayout } from "./index.ts";

beforeEach(() => page.viewport(1440, 900));
afterEach(unmountAll);

const box = (element: Element) => element.getBoundingClientRect();
const CLEAR = "rgba(0, 0, 0, 0)";

function signUp() {
  return (
    <CardLayout.Root>
      <CardLayout.Card>
        <CardLayout.Logo href="#home">Notes</CardLayout.Logo>
        <CardLayout.Heading>
          <CardLayout.Title>Create your account</CardLayout.Title>
          <CardLayout.Lead>We’ll send a code to your email.</CardLayout.Lead>
        </CardLayout.Heading>
        <CardLayout.Body render={<form />}>
          <CardLayout.Actions>
            <Button.Root>Close the others</Button.Root>
            <Button.Root>Sign out</Button.Root>
          </CardLayout.Actions>
          <CardLayout.OnPhone>Open it on this device</CardLayout.OnPhone>
          <CardLayout.Section aria-label="Sessions">
            <CardLayout.SectionTitle>Open sessions</CardLayout.SectionTitle>
            <Button.Root size="sm">Close</Button.Root>
          </CardLayout.Section>
        </CardLayout.Body>
        <CardLayout.Links>
          <p>
            Already have an account? <Link href="#in">Sign in</Link>
          </p>
        </CardLayout.Links>
      </CardLayout.Card>
      <CardLayout.Footer>Español</CardLayout.Footer>
    </CardLayout.Root>
  );
}

describe("CardLayout", () => {
  it("is a page a screen reader finds its way in: one main, one h1, a form, a named section", () => {
    const host = mount(signUp());
    expect(find(host, "main h1").textContent).toBe("Create your account");
    expect(find(host, "main form section[aria-label=Sessions] h2").textContent).toBe(
      "Open sessions",
    );
    expect(host.querySelectorAll("main, h1")).toHaveLength(2);
    expect(find(host, "main ~ footer").textContent).toBe("Español");
  });

  it("holds the card in the middle, 416 wide, at one distance from the top", () => {
    const card = box(find(mount(signUp()), "main"));
    expect(card.width).toBe(416);
    expect(card.left + card.width / 2).toBeCloseTo(720, 0);
    expect(card.top).toBe(72);
  });

  it("spaces what it holds by how close it is: 40, 24 and 8 pixels", () => {
    const host = mount(signUp());
    const [logo, title, lead, form] = ["a", "h1", "h1 + p", "form"].map((s) => box(find(host, s)));
    expect(logo!.top + 8 - box(find(host, "main")).top).toBe(40);
    expect(title!.top - (logo!.bottom - 8)).toBe(40);
    expect(lead!.top - title!.bottom).toBe(8);
    expect(form!.top - lead!.bottom).toBe(24);
  });

  it("keeps the page's foot at the bottom of the screen", () => {
    const host = mount(signUp());
    expect(box(find(host, "footer")).bottom).toBe(900);
  });

  it("gives buttons side by side one width, and a row below to one that does not fit", () => {
    const host = mount(signUp());
    const buttons = () => [...host.querySelectorAll("form > div button")].map(box);
    const [others, out] = buttons();
    expect(others!.width).toBeCloseTo(out!.width, 0);
    expect(out!.top).toBe(others!.top);
    find(host, "form").setAttribute("style", "width: 180px");
    const [first, second] = buttons();
    expect(second!.top).toBeGreaterThan(first!.bottom);
    expect(second!.width).toBeCloseTo(180, 0);
  });

  it("lifts a secondary button off the card, and not on a phone, where there is none", async () => {
    const host = mount(signUp());
    const onGround = mount(<Button.Root>On the ground</Button.Root>);
    const fill = (at: Element) => getComputedStyle(find(at, "button")).backgroundColor;
    expect(fill(host)).not.toBe(fill(onGround));
    await page.viewport(390, 844);
    await expect.poll(() => fill(host)).toBe(fill(onGround));
  });

  it("lifts a pill off the card, as a button, and not on a phone", async () => {
    const card = (
      <CardLayout.Root>
        <CardLayout.Card>
          <Pill.Root>This session</Pill.Root>
        </CardLayout.Card>
      </CardLayout.Root>
    );
    const pill = find(mount(<Theme mode="light">{card}</Theme>), "main > span");
    const onGround = find(
      mount(
        <Theme mode="light" render={<p />}>
          <Pill.Root>Now</Pill.Root>
        </Theme>,
      ),
      "p > span",
    );
    const fill = (at: Element) => getComputedStyle(at).backgroundColor;
    expect(fill(pill)).not.toBe(fill(onGround));
    await page.viewport(390, 844);
    await expect.poll(() => fill(pill)).toBe(fill(onGround));
  });

  it("takes the pill's fill back where another theme begins inside the card", () => {
    const light = (
      <Theme mode="light">
        <Pill.Root>Now</Pill.Root>
      </Theme>
    );
    const inside = mount(
      <Theme mode="dark">
        <CardLayout.Root>
          <CardLayout.Card>{light}</CardLayout.Card>
        </CardLayout.Root>
      </Theme>,
    );
    const pill = (host: Element) =>
      getComputedStyle(find(host, "[data-ui-mode=light] > span")).backgroundColor;
    expect(pill(inside)).toBe(pill(mount(light)));
  });

  it("draws no card on a phone: the page is the surface, with controls a finger reaches", async () => {
    await page.viewport(390, 844);
    const host = mount(signUp());
    const card = find(host, "main");
    const look = getComputedStyle(card);
    expect([look.backgroundColor, look.backgroundImage]).toEqual([CLEAR, "none"]);
    expect([box(card).left, box(card).right, box(card).top]).toEqual([24, 366, 0]);
    expect([...host.querySelectorAll("button")].map((b) => box(b).height)).toEqual([44, 44, 36]);
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(390);
  });

  it.each([
    [480, "block"],
    [481, "none"],
  ])("shows what is for a phone alone at %ipx: %s", async (width, display) => {
    await page.viewport(width, 844);
    const host = mount(signUp());
    expect(getComputedStyle(find(host, "form > div + div")).display).toBe(display);
  });

  it.each([
    [1440, 33, 25],
    [481, 33, 25],
    [480, 45, 37],
    [390, 45, 37],
  ])(
    "sets the links at its foot, at %ipx, %i pixels apart and %i high",
    async (width, apart, high) => {
      await page.viewport(width, 844);
      const links = (
        <CardLayout.Links>
          <p>
            New here? <Link href="#up">Create an account</Link>
          </p>
          <p>
            <Link render={<button type="button" />}>I can’t get in</Link>
          </p>
        </CardLayout.Links>
      );
      const host = mount(<CardLayout.Root>{links}</CardLayout.Root>);
      const [first, second] = [box(find(host, "a")), box(find(host, "button"))];
      expect(second.top - first.top).toBeCloseTo(apart, 1);
      expect([first.height, second.height]).toEqual([high, high]);
      expect(first.top - box(find(host, "p").parentElement!).top).toBeCloseTo(24, 1);
      expect(getComputedStyle(find(host, "a")).textAlign).toBe("center");
      const reach = getComputedStyle(find(host, "a"), "::after");
      expect([reach.top, reach.bottom]).toEqual(["0px", "0px"]);
    },
  );

  it("draws the focus ring on the logo", async () => {
    const host = mount(signUp());
    await tabTo(find(host, "main > a"));
    expect(focusRingOf(find(host, "main > a")).drawn).toBe(true);
  });

  it("leaves no room for a live line of a section that says nothing yet, and room for a divider", () => {
    const section = (line: string) => (
      <CardLayout.Section>
        <CardLayout.SectionTitle>Open sessions</CardLayout.SectionTitle>
        <Text role="status">{line}</Text>
      </CardLayout.Section>
    );
    const height = (host: Element) => box(find(host, "section")).height;
    const empty = mount(section(""));
    expect(height(empty)).toBe(box(find(empty, "h2")).height);
    expect(height(mount(section("Closed.")))).toBeGreaterThan(height(empty) + 16);
    const parted = mount(
      <CardLayout.Section>
        <p>One</p>
        <Divider />
      </CardLayout.Section>,
    );
    expect(getComputedStyle(find(parted, "[role=separator]")).marginTop).toBe("0px");
  });

  it.each(THEME_MODES)("has its words at AA contrast in $label", ({ name, mode, label }) => {
    const host = mount(
      <Theme name={name} mode={mode}>
        {signUp()}
      </Theme>,
    );
    expectAaContrast(host, label);
  });
});
