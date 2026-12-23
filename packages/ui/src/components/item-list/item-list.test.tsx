import { afterEach, describe, expect, it } from "vite-plus/test";
import { page } from "vite-plus/test/browser";

import { expectAaContrast, focusRingOf, tabTo } from "../../testing/accessibility.ts";
import { mount, unmountAll } from "../../testing/mount.tsx";
import { find } from "../../testing/read.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { Theme } from "../../theme/index.ts";
import { Button } from "../button/index.ts";
import { ItemList } from "./index.ts";

afterEach(unmountAll);

const ID = "284466190312-q8v2k1m4t7r0n3c6.apps.googleusercontent.com";

function list() {
  return (
    <ItemList.Root style={{ width: "560px" }}>
      <ItemList.Item>
        <ItemList.Mark>
          <svg />
        </ItemList.Mark>
        <ItemList.Content>
          <ItemList.Name mono>{ID}</ItemList.Name>
          <ItemList.Detail>Added by you, Dec 19 at 10:05</ItemList.Detail>
        </ItemList.Content>
        <ItemList.Action>
          <Button.Root variant="ghost" size="sm" aria-label={`Remove ${ID}`}>
            Remove
          </Button.Root>
        </ItemList.Action>
      </ItemList.Item>
      <ItemList.Item>
        <ItemList.Mark look="raised" shape="round">
          C
        </ItemList.Mark>
        <ItemList.Content>
          <ItemList.Name>create_event</ItemList.Name>
          <ItemList.Detail>Sends title, start, attendees.</ItemList.Detail>
        </ItemList.Content>
        <ItemList.Action>Blocked</ItemList.Action>
      </ItemList.Item>
    </ItemList.Root>
  );
}

const box = (element: Element) => element.getBoundingClientRect();

describe("ItemList", () => {
  it("is a list of rows parted by the rule, each mark hidden from a screen reader", () => {
    const host = mount(
      <Theme name="aikuora" mode="dark">
        {list()}
      </Theme>,
    );
    const rows = host.querySelectorAll("ul > li");
    expect(rows).toHaveLength(2);
    const rule = (row: Element) => {
      const style = getComputedStyle(row);
      return [style.borderBottomWidth, style.borderBottomStyle];
    };
    expect(rule(rows[0]!)).toEqual(["1px", "solid"]);
    expect(rule(rows[1]!)[0]).toBe("0px");
    const marks = host.querySelectorAll("li > span");
    expect([...marks].map((mark) => mark.getAttribute("aria-hidden"))).toEqual(["true", "true"]);
  });

  it("says it is a list even without bullets, which Safari would not count rows of otherwise", () => {
    const host = mount(list());
    const root = find(host, "ul");
    expect(getComputedStyle(root).listStyleType).toBe("none");
    expect(root.getAttribute("role")).toBe("list");
  });

  it("sets an identifier in the code font and a name in the medium weight", () => {
    const host = mount(list());
    const [id, name] = [...host.querySelectorAll("li > div > span:first-child")];
    expect(getComputedStyle(id!).fontFamily).not.toBe(getComputedStyle(name!).fontFamily);
    expect(Number(getComputedStyle(name!).fontWeight)).toBeGreaterThan(
      Number(getComputedStyle(id!).fontWeight),
    );
  });

  it("sets the mark, the words and the action in a row, the detail under the name", () => {
    const host = mount(list());
    const row = find(host, "li");
    const [mark, words, action] = [...row.children].map(box);
    expect(words!.left).toBeGreaterThan(mark!.right);
    expect(action!.left).toBeGreaterThan(words!.right);
    const [name, detail] = [...row.querySelectorAll("li > div > span")].map(box);
    expect(detail!.top).toBeGreaterThanOrEqual(name!.bottom);
  });

  it("keeps a long identifier whole on a phone, broken inside its row", async () => {
    await page.viewport(390, 800);
    const host = mount(<div style={{ width: "340px" }}>{list()}</div>);
    const row = find(host, "li");
    expect(row.scrollWidth).toBeLessThanOrEqual(row.clientWidth);
    expect(find(row, "span:not([aria-hidden])").textContent).toBe(ID);
    await page.viewport(1280, 800);
  });

  it("lets the keyboard reach a row's action", async () => {
    const host = mount(list());
    const remove = find(host, "button");
    await tabTo(remove);
    expect(document.activeElement).toBe(remove);
    expect(focusRingOf(remove).drawn).toBe(true);
  });

  it("says why there is no item inside an edge of the rule, its glyph hidden", () => {
    const host = mount(
      <ItemList.Empty icon={<svg />}>No app signs people in at this provider yet.</ItemList.Empty>,
    );
    const empty = find(host, "div");
    expect(getComputedStyle(empty).boxShadow).toContain("inset");
    expect(find(empty, "span").getAttribute("aria-hidden")).toBe("true");
    expect(find(empty, "p").textContent).toBe("No app signs people in at this provider yet.");
  });

  it.each(THEME_MODES)("has its words at AA contrast, with no item too, in $label", (theme) => {
    const host = mount(
      <Theme name={theme.name} mode={theme.mode}>
        {list()}
        <ItemList.Empty icon={<svg />}>No app signs people in here yet.</ItemList.Empty>
      </Theme>,
    );
    expectAaContrast(host, theme.label);
  });
});
