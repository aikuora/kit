// The screens the tests draw, as the platform sends them: an answer with its whole text and, beside
// it, the message that draws it.

import type { SessionEventKind } from "../src/index.ts";

type Answer = Extract<SessionEventKind, { type: "answer" }>;
type Component = Record<string, unknown>;

export interface Drawn {
  readonly text: string;
  readonly components: readonly Component[];
}

const root = (children: string[], title?: string): Component => ({
  id: "root",
  component: "group",
  ...(title === undefined ? {} : { title }),
  children,
});
const value = (id: string, label: string, datum: unknown): Component => ({
  id,
  component: "value",
  label,
  value: datum,
});

/** A table of two tickets. */
export const TABLE: Drawn = {
  text: "Tickets (2)\n1. id: 42; late: true; days: 3\n2. id: 43; late: false; days: 0.5",
  components: [
    root(["n1"]),
    {
      id: "n1",
      component: "collection",
      title: "Tickets",
      columns: ["id", "late", "days"],
      children: ["n2", "n6"],
    },
    { id: "n2", component: "record", children: ["n3", "n4", "n5"] },
    value("n3", "id", "42"),
    value("n4", "late", true),
    value("n5", "days", 3),
    { id: "n6", component: "record", children: ["n7", "n8", "n9"] },
    value("n7", "id", "43"),
    value("n8", "late", false),
    value("n9", "days", 0.5),
  ],
};

/** A person's record, under the screen's title, with a datum that is not there. */
export const RECORD: Drawn = {
  text: "Today\nAna\nemail: ana@shop.example\nphone: \nPrefers mail.",
  components: [
    root(["n1"], "Today"),
    { id: "n1", component: "record", title: "Ana", children: ["n2", "n3", "n4"] },
    value("n2", "email", "ana@shop.example"),
    value("n3", "phone", null),
    { id: "n4", component: "text", text: "Prefers mail." },
  ],
};

/** A component the project declares. */
export const TICKET: Drawn = {
  text: 'ticket:\nid: 42\ntags: ["late",3]',
  components: [
    root(["n1"]),
    { id: "n1", component: "ticket", data: { id: "42", tags: ["late", 3] } },
  ],
};

/** The answer that is the screen `drawn`. */
export function screen(drawn: Drawn): Answer & { tree: NonNullable<Answer["tree"]> } {
  const id = "5f0c7a3e-2b1d-4e8f-9a6c-3d2e1f0a9b8c";
  const catalogId = "urn:aikuora:catalog:9e8d7c6b-5a49-4382-a716-f5e4d3c2b1a0:assistant";
  const surface = { surfaceId: id, catalogId, components: drawn.components };
  const message = { version: "1.0", createSurface: surface };
  return {
    type: "answer",
    text: drawn.text,
    finish: "tool_calls",
    tree: { id, version: 1, message, tool_call_id: "t1/a1/c1" },
  };
}
