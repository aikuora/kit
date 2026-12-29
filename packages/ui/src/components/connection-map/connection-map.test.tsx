import { afterEach, describe, expect, it } from "vite-plus/test";

import { expectAaContrast, focusRingOf, tabTo } from "../../testing/accessibility.ts";
import { contrastRatio, groundOf, over, toRgba } from "../../testing/colors.ts";
import { mount, unmountAll } from "../../testing/mount.tsx";
import { find } from "../../testing/read.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { Theme } from "../../theme/index.ts";
import { Tile } from "../tile/index.ts";
import { ConnectionMap } from "./index.ts";
import type { ConnectionMapTarget } from "./index.ts";

afterEach(unmountAll);

const TARGETS: ConnectionMapTarget[] = [
  {
    id: "mailer",
    name: "Mailer",
    caption: "Sends and replies to emails",
    tile: <Tile.Root>M</Tile.Root>,
    state: "live",
    stateLabel: "Live",
    onLine: "137 today",
    href: "#mailer",
  },
  {
    id: "crm",
    name: "CRM",
    caption: "Can't update opportunities",
    tile: <Tile.Root>C</Tile.Root>,
    state: "blocked",
    stateLabel: "No key",
    onLine: "No key",
  },
  {
    id: "calendar",
    name: "Calendar",
    caption: "Booking meetings waits for you",
    tile: <Tile.Root>K</Tile.Root>,
    state: "waiting",
    stateLabel: "1 waits",
    onLine: "New in version 4",
  },
];

function Map({ width, targets = TARGETS }: { width: number; targets?: ConnectionMapTarget[] }) {
  return (
    <div style={{ width }}>
      <ConnectionMap.Root
        label="Where the AI reaches"
        source={{ name: "AndesCRM", caption: "Its AI asks to act", tile: <Tile.Root>A</Tile.Root> }}
        hub={{ name: "Gateway", caption: "Checks every call", tile: <Tile.Root>G</Tile.Root> }}
        targets={targets}
        legend={[
          { state: "live", label: "Live: calls go through" },
          { state: "waiting", label: "Waits for you" },
          { state: "blocked", label: "Blocked: no key" },
        ]}
      />
    </div>
  );
}

const lines = (host: HTMLElement) => find(host, "figure svg[aria-hidden=true]");

describe("ConnectionMap", () => {
  it("is a figure named by its label, its nodes a list a screen reader reads in order", () => {
    const host = mount(<Map width={1100} />);
    expect(find(host, "figure").getAttribute("aria-label")).toBe("Where the AI reaches");
    const items = [...find(host, "figure ul").children].map((item) => item.textContent);
    expect(items).toEqual([
      "AAndesCRMIts AI asks to act",
      "GGatewayChecks every call",
      "MMailerSends and replies to emailsLive137 today",
      "CCRMCan't update opportunitiesNo keyNo key",
      "KCalendarBooking meetings waits for you1 waitsNew in version 4",
    ]);
  });

  it("reads across when wide: the hub between the source and the targets, a line to each", async () => {
    const host = mount(<Map width={1100} />);
    await expect.poll(() => host.querySelector("figure svg")).not.toBeNull();
    const [source, hub, ...targets] = [...find(host, "figure ul").children].map((item) =>
      item.firstElementChild!.getBoundingClientRect(),
    );
    expect(hub!.left).toBeGreaterThan(source!.right);
    expect(targets.every((target) => target.left > hub!.right)).toBe(true);
    const drawn = lines(host).querySelectorAll(":scope > g > path:first-child");
    expect(drawn).toHaveLength(1 + TARGETS.length);
    const chips = [...host.querySelectorAll("figure span[aria-hidden=true]")].map(
      (chip) => chip.textContent,
    );
    expect(chips).toEqual(expect.arrayContaining(["137 today", "No key", "New in version 4"]));
  });

  it("reads top to bottom as a tree when narrow, its figures left off the lines", async () => {
    const host = mount(<Map width={380} />);
    await expect.poll(() => host.querySelector("figure svg")).not.toBeNull();
    const [source, hub, first] = [...find(host, "figure ul").children].map((item) =>
      item.firstElementChild!.getBoundingClientRect(),
    );
    expect(hub!.top).toBeGreaterThan(source!.bottom);
    expect(first!.top).toBeGreaterThan(hub!.bottom);
    expect(host.querySelectorAll("figure > div > span[aria-hidden=true]")).toHaveLength(0);
  });

  it("draws each line by its state: live with moving traffic, waiting dashed, blocked dotted", async () => {
    const host = mount(<Map width={1100} />);
    await expect.poll(() => host.querySelector("figure svg")).not.toBeNull();
    const branches = [...lines(host).querySelectorAll(":scope > g")].slice(1);
    expect(branches[0]!.querySelector("animate")).not.toBeNull();
    const dashes = branches.map((branch) =>
      branch.querySelector("path")!.getAttribute("stroke-dasharray"),
    );
    expect(dashes).toEqual([null, "1.5 5", "5 5"]);
    const legend = [...host.querySelectorAll("figure > ul li")].map((item) => item.textContent);
    expect(legend).toEqual(["Live: calls go through", "Waits for you", "Blocked: no key"]);
  });

  it("makes a target with an address a link the keyboard reaches, ringed when focused", async () => {
    const host = mount(<Map width={1100} />);
    const link = find(host, "a[href='#mailer']");
    await tabTo(link);
    expect(focusRingOf(link).drawn).toBe(true);
  });

  it("draws a target's link with a router's own link through render, its line still reaching it", async () => {
    const routed = TARGETS.map((target) =>
      target.id === "crm" ? { ...target, render: <a href="/crm" data-router="" /> } : target,
    );
    const host = mount(<Map width={1100} targets={routed} />);
    const link = find(host, "a[data-router]");
    expect(link.getAttribute("href")).toBe("/crm");
    expect(link.className).toBe(find(host, "a[href='#mailer']").className);
    expect(link.textContent).toContain("CRM");
    await tabTo(link);
    expect(focusRingOf(link).drawn).toBe(true);
    await expect.poll(() => host.querySelector("figure svg")).not.toBeNull();
    expect(lines(host).querySelectorAll(":scope > g")).toHaveLength(4);
  });

  it.each(THEME_MODES)("draws every line at 3:1 on its ground in $label", async (each) => {
    const host = mount(
      <Theme name={each.name} mode={each.mode}>
        <Map width={1100} />
      </Theme>,
    );
    await expect.poll(() => host.querySelector("figure svg")).not.toBeNull();
    const svg = lines(host);
    const ground = groundOf(svg.parentElement!);
    for (const path of svg.querySelectorAll(":scope > g > path:first-child")) {
      const ink = over(toRgba(getComputedStyle(path).stroke), ground);
      expect(contrastRatio(ink, ground), each.label).toBeGreaterThanOrEqual(3);
    }
  });

  it.each(THEME_MODES)("rings the target it is about at 3:1 in $label", async (each) => {
    const about = TARGETS.map((target) => ({ ...target, focus: target.id === "crm" }));
    const host = mount(
      <Theme name={each.name} mode={each.mode}>
        <Map width={1100} targets={about} />
      </Theme>,
    );
    await expect.poll(() => host.querySelector("figure svg")).not.toBeNull();
    const target = find(host, "figure ul").children[3]!.firstElementChild!;
    // The shadows are one list; the ring is the one 1.5 px wide around the box.
    const [, ring = ""] =
      /(\w+\([^)]*\)) 0px 0px 0px 1\.5px/.exec(getComputedStyle(target).boxShadow) ?? [];
    const ground = groundOf(target.parentElement!);
    expect(contrastRatio(over(toRgba(ring), ground), ground), each.label).toBeGreaterThanOrEqual(3);
  });

  it.each(THEME_MODES)("has its words at AA contrast in $label", async ({ name, mode, label }) => {
    const host = mount(
      <Theme name={name} mode={mode}>
        <Map width={1100} />
      </Theme>,
    );
    await expect.poll(() => host.querySelector("figure svg")).not.toBeNull();
    expectAaContrast(host, label);
  });
});
