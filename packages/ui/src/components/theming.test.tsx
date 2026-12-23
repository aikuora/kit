import { afterEach, describe, expect, it } from "vite-plus/test";

import { mount, unmountAll } from "../testing/mount.tsx";
import { find } from "../testing/read.ts";
import { Theme } from "../theme/index.ts";
import { ApprovalCard } from "./approval-card/index.ts";
import { Button } from "./button/index.ts";
import { ChatMessage } from "./chat-message/index.ts";
import { Facts } from "./facts/index.ts";
import { ItemList } from "./item-list/index.ts";
import { Pill } from "./pill/index.ts";

afterEach(unmountAll);

function drawn(
  theme: { name: string; mode: "dark" | "light" } | null,
  tokens?: Record<string, string>,
) {
  const approve = (
    <>
      <Button.Root variant="primary">Approve</Button.Root>
      <Pill.Root status="success">Reviewed</Pill.Root>
      <Facts.Root>
        <Facts.Item>
          <Facts.Label>Writes to</Facts.Label>
          <Facts.Value mono>/srv/notes</Facts.Value>
        </Facts.Item>
      </Facts.Root>
    </>
  );
  const host = mount(
    theme === null && tokens === undefined ? (
      approve
    ) : (
      <Theme {...theme} tokens={tokens}>
        {approve}
      </Theme>
    ),
  );
  return {
    button: getComputedStyle(find(host, "button")),
    pill: getComputedStyle(find(host, "span")),
    value: getComputedStyle(find(host, "dd")),
  };
}

describe("a component's look comes from the theme", () => {
  it("draws differently with no theme and with Aikuora's", () => {
    const neutral = drawn(null);
    const aikuora = drawn({ name: "aikuora", mode: "dark" });
    expect(neutral.button.backgroundColor).not.toBe(aikuora.button.backgroundColor);
    expect(neutral.button.fontFamily).not.toBe(aikuora.button.fontFamily);
    expect(neutral.button.borderTopLeftRadius).not.toBe(aikuora.button.borderTopLeftRadius);
    expect(neutral.value.fontFamily).not.toBe(aikuora.value.fontFamily);
  });

  it.each([
    {
      kind: "color",
      token: "--ui-accent",
      value: "rgb(11, 22, 33)",
      read: (s: CSSStyleDeclaration) => s.backgroundColor,
      expected: "rgb(11, 22, 33)",
    },
    {
      kind: "font",
      token: "--ui-font-ui",
      value: '"Overridden", serif',
      read: (s: CSSStyleDeclaration) => s.fontFamily,
      expected: "Overridden, serif",
    },
    {
      kind: "spacing",
      token: "--ui-space-4",
      value: "37px",
      read: (s: CSSStyleDeclaration) => s.paddingLeft,
      expected: "37px",
    },
    {
      kind: "radius",
      token: "--ui-radius-sm",
      value: "23px",
      read: (s: CSSStyleDeclaration) => s.borderTopLeftRadius,
      expected: "23px",
    },
  ])(
    "changes what a button draws when one $kind token is overridden",
    ({ token, value, read, expected }) => {
      const { button } = drawn({ name: "aikuora", mode: "dark" }, { [token]: value });
      expect(read(button)).toBe(expected);
    },
  );

  it("changes a pill's and a fact's fonts and colors when their tokens are overridden", () => {
    const { pill, value } = drawn(
      { name: "aikuora", mode: "dark" },
      { "--ui-font-code": '"Mono Overridden", monospace', "--ui-surface-2": "rgb(44, 55, 66)" },
    );
    expect(pill.backgroundColor).toBe("rgb(44, 55, 66)");
    expect(value.fontFamily).toBe('"Mono Overridden", monospace');
  });

  it("changes a conversation's bubble, and an approval's card and well, when overridden", () => {
    const host = mount(
      <Theme
        name="aikuora"
        mode="dark"
        tokens={{
          "--ui-surface-2": "rgb(44, 55, 66)",
          "--ui-surface-1": "rgb(12, 34, 56)",
          "--ui-surface-sunk": "rgb(65, 43, 21)",
          "--ui-radius-lg": "19px",
        }}
      >
        <ChatMessage.Root>
          <ChatMessage.Text>Book the design review</ChatMessage.Text>
        </ChatMessage.Root>
        <ApprovalCard.Root>
          <ApprovalCard.Value name="title">{'"Design review"'}</ApprovalCard.Value>
        </ApprovalCard.Root>
      </Theme>,
    );
    const bubble = getComputedStyle(find(host, "p"));
    expect([bubble.backgroundColor, bubble.borderTopLeftRadius]).toEqual([
      "rgb(44, 55, 66)",
      "19px",
    ]);
    expect(getComputedStyle(find(host, "article")).backgroundColor).toBe("rgb(12, 34, 56)");
    expect(getComputedStyle(find(host, "article dl")).backgroundColor).toBe("rgb(65, 43, 21)");
  });

  it("changes a list's identifier and its rule when their tokens are overridden", () => {
    const host = mount(
      <Theme
        name="aikuora"
        mode="dark"
        tokens={{ "--ui-font-code": '"Mono Overridden", monospace', "--ui-rule": "rgb(7, 8, 9)" }}
      >
        <ItemList.Root>
          <ItemList.Item>
            <ItemList.Name mono>web-app</ItemList.Name>
          </ItemList.Item>
          <ItemList.Item>
            <ItemList.Name mono>mobile-app</ItemList.Name>
          </ItemList.Item>
        </ItemList.Root>
      </Theme>,
    );
    expect(getComputedStyle(find(host, "li > span")).fontFamily).toBe(
      '"Mono Overridden", monospace',
    );
    expect(getComputedStyle(find(host, "li")).borderBottomColor).toBe("rgb(7, 8, 9)");
  });
});
