// Components in the manifest: found through the agents that show them, once, with their data as the
// JSON Schema the platform checks; one that cannot be written so refused with why.

import { describe, expect, test } from "vite-plus/test";
import { z } from "zod/mini";
import type { ZodMiniObject } from "zod/mini";

import { agent } from "../src/agent.ts";
import type { Component } from "../src/component.ts";
import { component } from "../src/component.ts";
import { manifestOf, project } from "../src/project.ts";
import { addNote, note, standard } from "./notes.ts";

function showing(name: string, components?: readonly Component[]) {
  const fields = { name, description: "Shows notes.", instructions: "Show them." };
  const base = { ...fields, model: standard, tools: [addNote] };
  return agent(components === undefined ? base : { ...base, components });
}

function manifest(...agents: ReturnType<typeof showing>[]) {
  return manifestOf(project({ tools: [addNote], agents }));
}

function dataOf(data: ZodMiniObject): unknown {
  const written = manifest(showing("one", [component({ ...note, data })]));
  return written.components?.[0]?.data;
}

/** The schema of a component whose one field is `field`. */
function fieldOf(field: ZodMiniObject["shape"][string]): unknown {
  return dataOf(z.object({ field }));
}

describe("manifestOf with components", () => {
  test("writes each component once, however many agents show it", () => {
    const written = manifest(showing("one", [note]), showing("two", [note]), showing("three"));
    expect(written.components).toEqual([
      {
        name: "note",
        description: "One of the user's notes.",
        data: {
          $schema: "https://json-schema.org/draft/2020-12/schema",
          type: "object",
          properties: { text: { type: "string" } },
          required: ["text"],
          additionalProperties: false,
        },
      },
    ]);
    expect(written.agents?.map((each) => each.components)).toEqual([["note"], ["note"], undefined]);
  });

  test("writes nothing of components when no agent shows one, as every engine accepts it", () => {
    for (const written of [manifest(showing("one")), manifest(showing("one", []))]) {
      expect(written).not.toHaveProperty("components");
      expect(written.agents?.[0]).not.toHaveProperty("components");
    }
  });

  test("refuses two components with one name", () => {
    const again = component({ ...note, description: "Another." });
    expect(() => manifest(showing("one", [note]), showing("two", [again]))).toThrow(
      "two components are named note",
    );
  });

  test("closes every object and every tuple, and asks for a field with a default", () => {
    const place = z.tuple([z.number(), z.number()]);
    const inner = z.optional(z.object({ place }));
    expect(dataOf(z.object({ inner, state: z._default(z.string(), "open") }))).toMatchObject({
      properties: {
        inner: { additionalProperties: false, properties: { place: { items: false } } },
      },
      required: ["state"],
      additionalProperties: false,
    });
  });

  test("leaves out only the patterns of zod's own that look ahead, beside their format", () => {
    expect(fieldOf(z.hostname())).toMatchObject({
      properties: { field: { type: "string", format: "hostname" } },
    });
    for (const field of [z.hostname(), z.iso.duration()]) {
      expect(JSON.stringify(fieldOf(field))).not.toContain("pattern");
    }
    expect(JSON.stringify(fieldOf(z.email()))).toContain("pattern");
    expect(fieldOf(z.string().check(z.regex(/^(?=a)/)))).toMatchObject({
      properties: { field: { pattern: "^(?=a)" } },
    });
  });

  test("refuses, naming the component, data that JSON Schema cannot say", () => {
    const why = "the data of note cannot be written as JSON Schema";
    expect(() => fieldOf(z.date())).toThrow(why);
    const tree: ZodMiniObject = z.object({
      get child() {
        return z.optional(tree);
      },
    });
    expect(() => dataOf(tree)).toThrow(why);
  });

  test("a reference to anything undeclared does not type-check", () => {
    // @ts-expect-error -- a component is referred to by its declared object, never by its name.
    showing("named", ["note"]);
    // @ts-expect-error -- a component's data is an object with named fields.
    component({ ...note, data: z.string() });
  });
});
