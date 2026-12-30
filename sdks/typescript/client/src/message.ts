// The A2UI 1.0 message of a screen, read into the parts it draws. It reads only what the platform
// sends today: one `createSurface`, whose components hang from the one named `root`. Anything else,
// one part or one field it does not know included, makes the whole message unreadable, so an app
// shows the answer's text and never a screen with something missing.

import { isFields } from "./events.ts";

/** What a datum of a screen may be. */
export type ScreenValue = string | number | boolean | null;

export type ScreenPart =
  | { readonly kind: "text"; readonly id: string; readonly text: string }
  | {
      readonly kind: "value";
      readonly id: string;
      readonly label: string;
      readonly value: ScreenValue;
    }
  | {
      readonly kind: "group" | "record";
      readonly id: string;
      readonly title: string | undefined;
      readonly parts: readonly ScreenPart[];
    }
  | {
      readonly kind: "collection";
      readonly id: string;
      readonly title: string | undefined;
      readonly columns: readonly string[];
      readonly rows: readonly (readonly ScreenValue[])[];
    }
  | {
      readonly kind: "component";
      readonly id: string;
      readonly name: string;
      readonly data: Readonly<Record<string, unknown>>;
    };

type Fields = Record<string, unknown>;
type PartOf<K extends ScreenPart["kind"]> = Extract<ScreenPart, { kind: K }>;

const VERSION = "1.0";
const ROOT = "root";
/** The kinds a later platform may send, which this version draws none of. */
const LATER: ReadonlySet<string> = new Set(["field", "action", "media", "component"]);

/** Whether `fields` has each field of `needed` and no other than those of `allowed`. */
function has(fields: Fields, needed: readonly string[], allowed: readonly string[] = []): boolean {
  const known = [...needed, ...allowed];
  return (
    needed.every((name) => Object.hasOwn(fields, name)) &&
    Object.keys(fields).every((name) => known.includes(name))
  );
}

/** Whether a number is still the one that was sent: past 2^53, reading JSON changes its digits. */
function isExact(value: number): boolean {
  return Number.isSafeInteger(value) || !Number.isInteger(value);
}

function isValue(value: unknown): value is ScreenValue {
  return typeof value === "number"
    ? isExact(value)
    : value === null || typeof value === "string" || typeof value === "boolean";
}

/** Whether every datum of a component's data is as it was sent. */
function isData(value: unknown): boolean {
  if (isValue(value)) return true;
  if (typeof value !== "object" || value === null) return false;
  return Object.values(value).every(isData);
}

function isTexts(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((each) => typeof each === "string");
}

function isTitle(value: unknown): value is string | undefined {
  return value === undefined || typeof value === "string";
}

/** The components of a message still to be drawn, each taken once, so none is drawn twice. */
class Parts {
  readonly #left: Map<string, Fields>;

  constructor(components: readonly Fields[]) {
    this.#left = new Map(components.map((each) => [String(each["id"]), each]));
  }

  /** Whether every component was drawn. */
  get done(): boolean {
    return this.#left.size === 0;
  }

  /** The part whose component is `id`, with those it holds; `undefined` when one is unknown. */
  take(id: string): ScreenPart | undefined {
    const fields = this.#left.get(id);
    this.#left.delete(id);
    if (fields === undefined) return undefined;
    const kind = fields["component"];
    if (typeof kind !== "string" || LATER.has(kind)) return undefined;
    switch (kind) {
      case "text":
        return textOf(id, fields);
      case "value":
        return valueOf(id, fields);
      case "group":
      case "record":
        return this.#titled(kind, id, fields);
      case "collection":
        return this.#collection(id, fields);
      default:
        return ownOf(kind, id, fields);
    }
  }

  #all(ids: readonly string[]): ScreenPart[] | undefined {
    const parts: ScreenPart[] = [];
    for (const id of ids) {
      const part = this.take(id);
      if (part === undefined) return undefined;
      parts.push(part);
    }
    return parts;
  }

  #titled(
    kind: "group" | "record",
    id: string,
    fields: Fields,
  ): PartOf<"group" | "record"> | undefined {
    const { title, children } = fields;
    if (!has(fields, ["id", "component", "children"], ["title"])) return undefined;
    if (!isTitle(title) || !isTexts(children)) return undefined;
    const parts = this.#all(children);
    return parts === undefined ? undefined : { kind, id, title, parts };
  }

  /** A collection, whose rows are records with one value for each column, in their order. */
  #collection(id: string, fields: Fields): PartOf<"collection"> | undefined {
    const { title, columns, children } = fields;
    if (!has(fields, ["id", "component", "columns", "children"], ["title"])) return undefined;
    if (!isTitle(title) || !isTexts(columns) || !isTexts(children)) return undefined;
    const records = this.#all(children);
    if (records === undefined) return undefined;
    const rows: ScreenValue[][] = [];
    for (const record of records) {
      const cells = record.kind === "record" ? cellsOf(record.parts, columns) : undefined;
      if (cells === undefined) return undefined;
      rows.push(cells);
    }
    return { kind: "collection", id, title, columns, rows };
  }
}

function cellsOf(
  parts: readonly ScreenPart[],
  columns: readonly string[],
): ScreenValue[] | undefined {
  const cells = parts.flatMap((part, at) =>
    part.kind === "value" && part.label === columns[at] ? [part.value] : [],
  );
  return cells.length === columns.length && parts.length === columns.length ? cells : undefined;
}

function textOf(id: string, fields: Fields): PartOf<"text"> | undefined {
  const { text } = fields;
  return has(fields, ["id", "component", "text"]) && typeof text === "string"
    ? { kind: "text", id, text }
    : undefined;
}

function valueOf(id: string, fields: Fields): PartOf<"value"> | undefined {
  const { label, value } = fields;
  if (!has(fields, ["id", "component", "label", "value"])) return undefined;
  return typeof label === "string" && isValue(value)
    ? { kind: "value", id, label, value }
    : undefined;
}

function ownOf(name: string, id: string, fields: Fields): PartOf<"component"> | undefined {
  const { data } = fields;
  return has(fields, ["id", "component", "data"]) && isFields(data) && isData(data)
    ? { kind: "component", id, name, data }
    : undefined;
}

function isComponents(value: unknown): value is Fields[] {
  if (!Array.isArray(value)) return false;
  if (!value.every((each) => isFields(each) && typeof each["id"] === "string")) return false;
  return new Set(value.map((each: Fields) => each["id"])).size === value.length;
}

/** The screen `message` draws, its first part holding the rest; `undefined` when it cannot be read
 * whole. */
export function screenOf(message: unknown): ScreenPart | undefined {
  if (!isFields(message) || !has(message, ["version", "createSurface"])) return undefined;
  const { version, createSurface: surface } = message;
  if (version !== VERSION || !isFields(surface)) return undefined;
  const { components } = surface;
  if (!has(surface, ["surfaceId", "catalogId", "components"]) || !isComponents(components)) {
    return undefined;
  }
  const parts = new Parts(components);
  const root = parts.take(ROOT);
  return parts.done ? root : undefined;
}
