// @vitest-environment happy-dom
// A list of calls drawn by `<Tree>` as a person uses it: every call shown, taken out and put back, the
// answer naming those taken out, and nothing drawn of a list the app has no component for.

import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { beforeAll, describe, expect, test } from "vite-plus/test";

import { Tree } from "../src/react.ts";
import type { InterfaceTree, TreeComponents } from "../src/react.ts";
import { addNote, noteList } from "./trees.ts";

type Answer = [string, number, readonly string[] | undefined];

beforeAll(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
});

/** A page with `tree`, whose calls and buttons are pressed by their ids. */
function page(tree: InterfaceTree, look: Partial<TreeComponents> = {}) {
  const pressed = new Map<string, () => void>();
  const answers: Answer[] = [];
  const components: TreeComponents = {
    list: ({ node, leaving, children }) =>
      createElement("ul", null, `${node.number}/${node.of} ${leaving}/${node.count} `, children),
    effect: ({ node, choice, children }) => {
      if (choice) pressed.set(node.id, choice.toggle);
      return createElement("li", null, choice?.checked ? "[x]" : "[ ]", children);
    },
    fact: ({ json }) => json,
    text: ({ node }) => node.text,
    action: ({ node, act: answer }) => {
      pressed.set(node.id, answer);
      return createElement("button", null, node.action);
    },
    ...look,
  };
  const holder = document.createElement("div");
  const root = createRoot(holder);
  const onAct = (node: { id: string }, version: number, takenOut?: readonly string[]) =>
    answers.push([node.id, version, takenOut]);
  const show = (each: InterfaceTree) =>
    act(() => root.render(createElement(Tree, { tree: each, components, onAct })));
  show(tree);
  const press = (id: string) => act(() => pressed.get(id)?.());
  return { holder, answers, show, press };
}

describe("Tree of a list of calls", () => {
  test("a call taken out stays shown, and is named in the answer until it is put back", () => {
    const { holder, answers, press } = page(noteList("one", "two", "three"));
    expect(holder.textContent).toContain("2/3 3/3");
    expect(holder.textContent).toContain('[x]"two"');
    press("approve");
    press("write-2");
    press("write-3");
    expect(holder.textContent).toContain("2/3 1/3");
    expect(holder.textContent).toContain('[ ]"two"');
    press("write-3");
    press("approve");
    press("reject");
    expect(answers).toEqual([
      ["approve", 1, []],
      ["approve", 1, ["write-2"]],
      ["reject", 1, ["write-2"]],
    ]);
  });

  test("what was taken out of one version is not taken out of another", () => {
    const tree = noteList("one", "two");
    const { holder, press, show } = page(tree);
    press("write-1");
    show({ ...tree, version: 2 });
    expect(holder.textContent).toContain("2/2");
  });

  test("is not drawn at all without the app's component for it, or when it is not whole", () => {
    const tree = noteList("one", "two");
    const seen = (root: InterfaceTree["root"], look = {}) =>
      page({ ...tree, root }, look).holder.innerHTML;
    expect(seen(tree.root)).not.toBe("");
    expect(seen(tree.root, { list: undefined })).toBe("");
    expect(seen({ ...tree.root, children: noteList("one").root.children ?? [] })).toBe("");
    expect(seen({ ...addNote("x").root, children: [tree.root] })).toBe("");
  });

  test("a call alone has no choice, and its answer names none taken out", () => {
    const { holder, answers, press } = page(addNote("hello"));
    expect(holder.textContent).toContain("[ ]");
    press("approve");
    expect(answers).toEqual([["approve", 3, undefined]]);
  });
});
