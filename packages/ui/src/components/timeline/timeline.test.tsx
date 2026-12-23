import { afterEach, describe, expect, it } from "vite-plus/test";

import { expectAaContrast } from "../../testing/accessibility.ts";
import { mount, unmountAll } from "../../testing/mount.tsx";
import { find } from "../../testing/read.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { Theme } from "../../theme/index.ts";
import { Status } from "../status/index.ts";
import { Timeline } from "./index.ts";

afterEach(unmountAll);

function Today({ raised }: { raised?: boolean }) {
  return (
    <Timeline.Root>
      <Timeline.Group>
        <Timeline.Heading detail="Thursday, December 18">Today</Timeline.Heading>
        <Timeline.List>
          <Timeline.Item time="09:51" mark={<Status.Mark status="success" />} raised={raised}>
            <Timeline.Text aside="Mailer">Sent an email</Timeline.Text>
          </Timeline.Item>
          <Timeline.Item time="09:12" mark={<Status.Mark />} dense>
            <Timeline.Text>Wanted to send an email</Timeline.Text>
          </Timeline.Item>
        </Timeline.List>
      </Timeline.Group>
    </Timeline.Root>
  );
}

describe("Timeline", () => {
  it("is a group under a heading with its moments as an ordered list, each time first", () => {
    const host = mount(<Today />);
    expect(find(host, "section > h3").textContent).toBe("TodayThursday, December 18");
    const items = [...find(host, "section > ol").children];
    expect(items.map((item) => item.textContent)).toEqual([
      "09:51Sent an emailMailer",
      "09:12Wanted to send an email",
    ]);
  });

  it("runs its rail from each moment to the next, and stops it at the last", () => {
    const host = mount(<Today />);
    const rails = [...host.querySelectorAll("li > span:nth-child(2) > span:first-child")].map(
      (rail) => getComputedStyle(rail).display,
    );
    expect(rails).toEqual(["block", "none"]);
  });

  it("lifts a raised moment onto a card, and leaves less room under a dense one", () => {
    const host = mount(
      <Theme name="aikuora" mode="dark">
        <Today raised />
      </Theme>,
    );
    const [raised, dense] = [...host.querySelectorAll("li > div")];
    expect(getComputedStyle(raised!).boxShadow).not.toBe("none");
    expect(getComputedStyle(raised!).backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
    expect(Number.parseFloat(getComputedStyle(dense!).paddingBottom)).toBe(12);
  });

  it("sets the time in the code font, its digits all as wide", () => {
    const host = mount(
      <Theme name="aikuora" mode="dark">
        <Today />
      </Theme>,
    );
    const time = find(host, "li > span:first-child");
    expect(getComputedStyle(time).fontFamily).toContain("Fragment Mono");
    expect(getComputedStyle(time).fontVariantNumeric).toBe("tabular-nums");
  });

  it.each(THEME_MODES)("has its words at AA contrast in $label", ({ name, mode, label }) => {
    for (const raised of [false, true]) {
      const host = mount(
        <Theme name={name} mode={mode}>
          <Today raised={raised} />
        </Theme>,
      );
      expectAaContrast(host, `${raised ? "raised" : "plain"} in ${label}`);
    }
  });
});
