import { afterEach, describe, expect, it } from "vite-plus/test";

import { expectAaContrast } from "../../testing/accessibility.ts";
import { mount, unmountAll } from "../../testing/mount.tsx";
import { THEME_MODES } from "../../testing/themes.ts";
import { Theme } from "../../theme/index.ts";
import { AccessList } from "./index.ts";

afterEach(unmountAll);

function readers() {
  return (
    <AccessList.Root>
      <AccessList.Item>
        <AccessList.Who>AndesLab’s developers</AccessList.Who>
        <AccessList.Detail>Not in the code, the logs or the database</AccessList.Detail>
        <AccessList.Answer>Never</AccessList.Answer>
      </AccessList.Item>
      <AccessList.Item sees>
        <AccessList.Who>The gateway’s vault</AccessList.Who>
        <AccessList.Answer>Only to call Mailer</AccessList.Answer>
      </AccessList.Item>
    </AccessList.Root>
  );
}

describe("AccessList", () => {
  it("is a list of parties, each said with its detail and its answer", () => {
    const host = mount(readers());
    const rows = [...host.querySelectorAll("ul > li")];
    expect(rows.map((row) => row.textContent)).toEqual([
      "AndesLab’s developersNot in the code, the logs or the databaseNever",
      "The gateway’s vaultOnly to call Mailer",
    ]);
    expect(rows.every((row) => row.querySelector("[aria-hidden=true] svg"))).toBe(true);
  });

  it("marks the party who can read it apart from those who never can", () => {
    const host = mount(
      <Theme name="aikuora" mode="dark">
        {readers()}
      </Theme>,
    );
    const [never, sees] = [...host.querySelectorAll("li")];
    const mark = (row: Element) => row.querySelector("[aria-hidden=true]")!;
    expect(mark(never!).innerHTML).not.toBe(mark(sees!).innerHTML);
    const answer = (row: Element) => getComputedStyle(row.lastElementChild!).color;
    expect(answer(never!)).not.toBe(answer(sees!));
  });

  it.each(THEME_MODES)("has its words at AA contrast in $label", ({ name, mode, label }) => {
    const host = mount(
      <Theme name={name} mode={mode}>
        {readers()}
      </Theme>,
    );
    expectAaContrast(host, label);
  });
});
