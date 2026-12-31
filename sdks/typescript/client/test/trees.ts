// The interface tree the tests draw and read: the approval of the notes tool's write, as the
// platform shows it.

import type { InterfaceTree, TreeNode } from "../src/react.ts";

/** The approval of `add_note({text})`, as the platform shows it. */
export function addNote(text: string, words = "Adds a note with the given text"): InterfaceTree {
  return {
    id: "3f6c1a9e-2b7d-4e15-8a40-6d9b2c7e1f03",
    version: 3,
    root: {
      kind: "effect",
      id: "effect",
      tool: "add_note",
      connector: "notes",
      host: "api.notes.example",
      method: "POST",
      path: "/notes",
      write: true,
      children: [
        { kind: "text", id: "description", text: words },
        { kind: "fact", id: "fact-text", name: "text", in: "body", value: text },
        { kind: "action", id: "approve", action: "approve" },
        { kind: "action", id: "reject", action: "reject" },
      ],
    },
  };
}

/** The list of the calls `add_note({text})`, one for each of `texts`, as the platform shows it. */
export function noteList(...texts: string[]): InterfaceTree {
  const calls = texts.map((text, at): TreeNode => ({
    kind: "effect",
    id: `write-${at + 1}`,
    tool: "add_note",
    connector: "notes",
    host: "api.notes.example",
    method: "POST",
    path: "/notes",
    write: true,
    children: [
      { kind: "fact", id: `write-${at + 1}-fact-text`, name: "text", in: "body", value: text },
    ],
  }));
  return {
    id: "71d0c8c2-6c55-4a0e-9d43-0c1f5b7a9e64",
    version: 1,
    root: {
      kind: "list",
      id: "list",
      number: 2,
      of: 3,
      count: calls.length,
      total_count: 120,
      children: [
        { kind: "text", id: "description", text: "Adds a note with the given text" },
        ...calls,
        { kind: "action", id: "approve", action: "approve" },
        { kind: "action", id: "reject", action: "reject" },
      ],
    },
  };
}
