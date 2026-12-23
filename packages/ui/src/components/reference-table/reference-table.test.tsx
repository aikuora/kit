import { afterEach, describe, expect, it } from "vite-plus/test";
import { page } from "vite-plus/test/browser";

import { expectAaContrast } from "../../testing/accessibility.ts";
import { mount, unmountAll } from "../../testing/mount.tsx";
import { find } from "../../testing/read.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { Theme } from "../../theme/index.ts";
import { ReferenceTable } from "./index.ts";
import { membersOf } from "./members.ts";

afterEach(unmountAll);

const UNION = "'primary' | 'secondary' | 'ghost' | Record<'a' | 'b', number>";

function Props() {
  return (
    <ReferenceTable.Root caption="Props of Toc" columns={3} style={{ width: "736px" }}>
      <ReferenceTable.Head>
        <ReferenceTable.Column>Prop</ReferenceTable.Column>
        <ReferenceTable.Column>Type</ReferenceTable.Column>
        <ReferenceTable.Column>Default</ReferenceTable.Column>
      </ReferenceTable.Head>
      <ReferenceTable.Group title="Toc.Root">
        <ReferenceTable.Row>
          <ReferenceTable.Name>
            aria-label
            <ReferenceTable.Note>Required</ReferenceTable.Note>
          </ReferenceTable.Name>
          <ReferenceTable.Cell label="Type">
            <ReferenceTable.Type of="string" />
          </ReferenceTable.Cell>
          <ReferenceTable.Cell label="Default">
            <ReferenceTable.Code>'On this page'</ReferenceTable.Code>
          </ReferenceTable.Cell>
          <ReferenceTable.Detail>The index's name for a screen reader.</ReferenceTable.Detail>
        </ReferenceTable.Row>
        <ReferenceTable.Row>
          <ReferenceTable.Name>variant</ReferenceTable.Name>
          <ReferenceTable.Cell label="Type">
            <ReferenceTable.Type of={UNION} />
          </ReferenceTable.Cell>
          <ReferenceTable.Cell label="Default">
            <ReferenceTable.None />
          </ReferenceTable.Cell>
        </ReferenceTable.Row>
      </ReferenceTable.Group>
    </ReferenceTable.Root>
  );
}

const box = (element: Element) => element.getBoundingClientRect();

describe("ReferenceTable", () => {
  it("is a table named by its caption, with column heads and a row head for each entry", () => {
    const host = mount(<Props />);
    expect(find(host, "caption").textContent).toBe("Props of Toc");
    expect([...host.querySelectorAll("thead th")].map((th) => th.textContent)).toEqual([
      "Prop",
      "Type",
      "Default",
      "Description",
    ]);
    expect(host.querySelectorAll("tbody th[scope=row]")).toHaveLength(2);
    expect(find(host, "th[scope=colgroup]").textContent).toBe("Toc.Root");
  });

  it("lines up every row's cells on the table's columns, a short default on one line", async () => {
    await page.viewport(1280, 800);
    const host = mount(<Props />);
    const [first, second] = [...host.querySelectorAll("tbody tr:not(:first-child)")];
    const lefts = (row: Element) =>
      [...row.querySelectorAll("th, td[data-label]")].map((c) => box(c).left);
    expect(lefts(first!)).toEqual(lefts(second!));
    expect(lefts(first!)[1]! - lefts(first!)[0]!).toBe(216);
    const fallback = find(host, "td:nth-child(3) code");
    expect(box(fallback).height).toBeLessThan(
      Number.parseFloat(getComputedStyle(fallback).fontSize) * 2,
    );
    expect(box(find(host, "td:not([data-label])")).width).toBeGreaterThan(600);
  });

  it("sets a long union one member to a line, and reads an empty cell as None", () => {
    expect(membersOf(UNION)).toEqual([
      "'primary'",
      "'secondary'",
      "'ghost'",
      "Record<'a' | 'b', number>",
    ]);
    const host = mount(<Props />);
    const type = [...host.querySelectorAll("tbody tr:last-child code")][0]!;
    expect(type.children).toHaveLength(4);
    expect(find(host, "tbody tr:last-child td:nth-child(3)").textContent).toBe("—None");
  });

  it("stacks each row on a phone, every value after its column's name", async () => {
    await page.viewport(390, 844);
    const host = mount(<Props />);
    expect(getComputedStyle(find(host, "thead")).display).toBe("none");
    const cell = find(host, "tbody tr:nth-child(2) td");
    expect(getComputedStyle(cell, "::before").content).toBe('"Type"');
  });

  it.each(THEME_MODES)("reads at AA contrast in $label", ({ name, mode }) => {
    const host = mount(
      <Theme name={name} mode={mode}>
        <Props />
      </Theme>,
    );
    expectAaContrast(find(host, "table"), `a reference table in ${name}, ${mode}`);
  });
});
