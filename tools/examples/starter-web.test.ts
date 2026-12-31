// The starter's web app: its page draws each answer as a table, a record or the app's own part, in the
// place of its text, and any text as only text. Its sign-in is the guide's, word for word.
import { readFileSync } from "node:fs";

import { describe, expect, it } from "vite-plus/test";

import type { TreeNode } from "../../sdks/typescript/client/src/index.ts";
import { page } from "../../examples/starter/apps/web/page.ts";
import type { Line, Person } from "../../examples/starter/apps/web/person.ts";

const MARKUP = "<img src=x onerror=alert(1)>";
const SALE = { id: 7, day: "2026-03-02", product: "Lamp", city: "Lima", units: 2, cents: 4990 };

/** The page of a person whose conversation is `lines`, with nothing else of theirs. */
function drawn(lines: readonly Line[], waiting?: Person["waiting"]): string {
  const person: Pick<Person, "lines" | "waiting"> = { lines: [...lines], waiting };
  return page(person as Person);
}

/** The agent's answer that is a screen of `components`, whose text is `text`. */
function screen(text: string, ...components: Record<string, unknown>[]): Line {
  const children = components.slice(0, 1).map(({ id }) => id);
  const root = { id: "root", component: "group", children };
  const surface = { surfaceId: "s", catalogId: "c", components: [root, ...components] };
  return {
    by: "agent",
    answer: { text, tree: { message: { version: "1.0", createSurface: surface } } },
  };
}

describe("the starter's page", () => {
  it("draws a sale with the app's own part, in the place of its text", () => {
    const html = drawn([screen("sale:\nid: 7", { id: "n1", component: "sale", data: SALE })]);
    expect(html).toContain('<article class="sale"><strong>Lamp</strong>');
    expect(html).toContain('<span class="price">49.90</span>');
    expect(html).toContain("2 sold in Lima on 2026-03-02");
    expect(html).not.toContain("sale:");
  });

  it("draws several as a table", () => {
    const html = drawn([
      screen(
        "(1)\n1. city: Lima",
        { id: "n1", component: "collection", columns: ["city"], children: ["n2"] },
        { id: "n2", component: "record", children: ["n3"] },
        { id: "n3", component: "value", label: "city", value: "Lima" },
      ),
    ]);
    expect(html).toContain("<td>Lima</td>");
    expect(html).not.toContain("1. city");
  });

  it("draws anyone's words as words", () => {
    const html = drawn([
      { by: "person", text: MARKUP },
      { by: "agent", answer: { text: MARKUP } },
      { by: "app", text: MARKUP },
    ]);
    expect(html).not.toContain("<img");
    expect(html.split("&lt;img").length - 1).toBe(3);
  });

  it("asks for a write with its exact effect, its version and both answers, and for nothing else", () => {
    const children = [
      { kind: "fact", id: "f", name: "text", in: "body", value: "hello\u202E" },
      { kind: "action", id: "yes", action: "approve" },
      { kind: "action", id: "no", action: "reject" },
    ] satisfies TreeNode[];
    const effect = { tool: "save", connector: "records", host: "records.example" };
    const call = { ...effect, method: "POST", path: "/records", write: true };
    const root = { kind: "effect" as const, id: "e", ...call, children: [...children] };
    const html = drawn([], { approval: "a", tree: { id: "t", version: 3, root } });
    expect(html).toContain("POST https://records.example/records");
    expect(html).toContain("&quot;hello\\u{202e}&quot;");
    expect(html).toContain('name="version" value="3"');
    const buttons = [...html.matchAll(/<button([^>]*)>(\w+)<\/button>/g)];
    expect(
      buttons.map(([, asks, words]) => [/ value="(\w+)"/.exec(asks ?? "")?.[1], words]),
    ).toEqual([
      ["yes", "Approve"],
      ["no", "Reject"],
    ]);
    expect(html).not.toContain('action="/say"');
  });

  it("asks once for a list, with a box for each write", () => {
    const writes = ["one", "two"].map((value) => ({
      kind: "effect" as const,
      id: `write-${value}`,
      tool: "save",
      connector: "records",
      host: "records.example",
      method: "POST",
      path: "/records",
      write: true,
      children: [{ kind: "fact" as const, id: `fact-${value}`, name: "text", in: "body", value }],
    }));
    const children = [
      ...writes,
      { kind: "action", id: "yes", action: "approve" },
      { kind: "action", id: "no", action: "reject" },
    ] as TreeNode[];
    const list = { kind: "list" as const, id: "l", number: 2, of: 3, count: 2, total_count: 102 };
    const tree = { id: "t", version: 1, root: { ...list, children } };
    const html = drawn([], { approval: "a", tree });
    expect(html).toContain("2 writes wait for you");
    expect(html).toContain("List 2 of 3. They hold 102 in all.");
    const boxes = [...html.matchAll(/<input type="checkbox"[^>]*>/g)].map(([box]) => box);
    expect(boxes.map((box) => / value="([^"]+)"/.exec(box)?.[1])).toEqual(
      writes.map(({ id }) => id),
    );
    expect(boxes.every((box) => box.includes('name="leaves"') && box.includes("checked"))).toBe(
      true,
    );
    expect(html.match(/<button/g)).toHaveLength(2);
    // A list the page cannot draw whole offers no answer.
    const short = { ...tree, root: { ...tree.root, count: 3 } };
    expect(drawn([], { approval: "a", tree: short })).not.toContain("<button");
  });

  it("signs in as the guide's page says", () => {
    const read = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");
    const [, guide] =
      /```ts\n\/\/ sign-in\.ts\n([\s\S]*?)```/.exec(read("sdks/typescript/client/docs/app.md")) ??
      [];
    expect(guide).toBeDefined();
    expect(read("examples/starter/apps/web/sign-in.ts")).toContain(guide);
  });
});
