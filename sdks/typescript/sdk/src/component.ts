// What a component declares: a part of a screen that the builder's own app draws, with what it is
// for, by which a model chooses it, and its data, which the platform checks before any app gets it.

import { regexes, toJSONSchema } from "zod/mini";
import type { ZodMiniObject } from "zod/mini";

import type { Component as ComponentManifest } from "./generated/project.ts";

/** A component as the builder writes it. */
export interface ComponentDeclaration<D extends ZodMiniObject = ZodMiniObject> {
  readonly name: string;
  readonly description: string;
  readonly data: D;
}

/** A declared component, ready to be listed in the agents that show it. */
export interface Component<D extends ZodMiniObject = ZodMiniObject> {
  readonly name: string;
  readonly description: string;
  /** The schema its data is checked against, which the manifest writes as JSON Schema. */
  readonly data: D;
}

/** Declares a component. Its fields are read only when the platform asks for the manifest. */
export function component<D extends ZodMiniObject>(
  declaration: ComponentDeclaration<D>,
): Component<D> {
  return Object.freeze({
    get name() {
      return declaration.name;
    },
    get description() {
      return declaration.description;
    },
    get data() {
      return declaration.data;
    },
  });
}

/** The patterns zod writes of its own that look ahead, which the platform refuses, by the format
 * beside each, which the platform checks. */
const LOOK_AHEAD: { readonly [format: string]: string } = {
  duration: regexes.duration.source,
  hostname: regexes.hostname.source,
};

/**
 * A component with its data as the JSON Schema the platform checks: as it reaches the app, so a
 * field with a default is always there, since nothing between the model and the app fills it.
 */
export function componentManifest(declared: Component): ComponentManifest {
  const { name, description } = declared;
  try {
    const data = toJSONSchema(declared.data, {
      io: "output",
      cycles: "throw",
      override: ({ jsonSchema }) => {
        const { format, pattern } = jsonSchema;
        if (format !== undefined && pattern !== undefined && LOOK_AHEAD[format] === pattern) {
          delete jsonSchema.pattern;
        }
      },
    });
    return { name, description, data };
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw `the data of ${name} cannot be written as JSON Schema: ${reason}`;
  }
}
