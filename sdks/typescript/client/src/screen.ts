// `<Screen>`: an answer as the app shows it. The tree of an answer that is a screen takes the place
// of its text, and never goes beside it: a table, a record, or the app's own component. An answer
// with no tree, or with one that cannot be read whole, is its text. Every datum reaches the page as
// text, and nothing has a style.

import { Fragment, createElement, useMemo } from "react";
import type { ComponentType, ReactElement, ReactNode } from "react";

import { screenOf } from "./message.ts";
import type { ScreenPart, ScreenValue } from "./message.ts";

export type { ScreenValue } from "./message.ts";

/** An answer, as a session's event has it. */
export interface ScreenAnswer {
  /** The whole answer as text, also when it is a screen. */
  readonly text: string;
  /** The screen it is, when it is one. */
  readonly tree?: { readonly message: unknown } | null | undefined;
}

/** What the app's component for a text gets. */
export interface ScreenTextProps {
  readonly text: string;
}

/** What the app's component for a datum gets. */
export interface ScreenValueProps {
  readonly label: string;
  readonly value: ScreenValue;
}

/** What the app's components for a group and for a record get: what each holds, already drawn. */
export interface ScreenHolderProps {
  readonly title: string | undefined;
  readonly children?: ReactNode;
}

/** What the app's component for a collection gets: each row has one value for each column. */
export interface ScreenCollectionProps {
  readonly title: string | undefined;
  readonly columns: readonly string[];
  readonly rows: readonly (readonly ScreenValue[])[];
}

/** The app's component for each kind of part; a kind it leaves out is drawn in plain HTML. */
export interface ScreenKinds {
  readonly text?: ComponentType<ScreenTextProps>;
  readonly value?: ComponentType<ScreenValueProps>;
  readonly group?: ComponentType<ScreenHolderProps>;
  readonly record?: ComponentType<ScreenHolderProps>;
  readonly collection?: ComponentType<ScreenCollectionProps>;
}

/**
 * The app's component for each one its agents declare, by its name. Each gets `data`, which the
 * platform checked against the schema it was declared with, and may say the type it expects there.
 */
export type ScreenComponents = Readonly<Record<string, ComponentType<{ readonly data: never }>>>;

export interface ScreenProps {
  readonly answer: ScreenAnswer;
  readonly components?: ScreenComponents;
  readonly kinds?: ScreenKinds;
}

type Look = Pick<ScreenProps, "components"> & { readonly kinds: ScreenKinds };
type Values = readonly Extract<ScreenPart, { kind: "value" }>[];

/** A datum as a person reads it: a text as it is, nothing for null, and anything else as JSON. */
function said(value: unknown): string {
  if (value === null) return "";
  return typeof value === "string" ? value : JSON.stringify(value);
}

/** A text in one paragraph, each line of it on its own. */
function PlainText({ text }: ScreenTextProps): ReactElement {
  const lines = text.split("\n").map((line, at) => {
    return createElement(Fragment, { key: at }, at === 0 ? null : createElement("br"), line);
  });
  return createElement("p", null, lines);
}

function PlainRecord({ title, children }: ScreenHolderProps): ReactElement {
  const caption = title === undefined ? null : createElement("figcaption", null, title);
  return createElement("figure", null, caption, children);
}

function PlainGroup({ title, children }: ScreenHolderProps): ReactElement {
  const heading = title === undefined ? null : createElement("p", null, title);
  return createElement("section", null, heading, children);
}

function PlainCollection({ title, columns, rows }: ScreenCollectionProps): ReactElement {
  const cells = (tag: "th" | "td", row: readonly unknown[], scope?: "col") =>
    row.map((each, at) => createElement(tag, { key: at, scope }, said(each)));
  return createElement(
    "table",
    null,
    title === undefined ? null : createElement("caption", null, title),
    createElement("thead", null, createElement("tr", null, cells("th", columns, "col"))),
    createElement(
      "tbody",
      null,
      rows.map((row, at) => createElement("tr", { key: at }, cells("td", row))),
    ),
  );
}

/** Values one after another: each with the app's component, or all in one list of names and data. */
function drawValues(values: Values, { value: own }: ScreenKinds): ReactElement {
  const key = values[0]?.id;
  if (own !== undefined) {
    const drawn = values.map(({ id, label, value }) =>
      createElement(own, { key: id, label, value }),
    );
    return createElement(Fragment, { key }, drawn);
  }
  const pairs = values.map(({ id, label, value }) =>
    createElement(
      "div",
      { key: id },
      createElement("dt", null, label),
      createElement("dd", null, said(value)),
    ),
  );
  return createElement("dl", { key }, pairs);
}

/** Each part in its order, the values that follow one another drawn together. */
function drawAll(parts: readonly ScreenPart[], look: Look): ReactElement[] {
  const drawn: ReactElement[] = [];
  let values: Extract<ScreenPart, { kind: "value" }>[] = [];
  const close = () => {
    if (values.length > 0) drawn.push(drawValues(values, look.kinds));
    values = [];
  };
  for (const part of parts) {
    if (part.kind === "value") {
      values.push(part);
    } else {
      close();
      drawn.push(draw(part, look));
    }
  }
  close();
  return drawn;
}

/** The builder's component with the app's own of its name; with none, a record of its data. */
function drawOwn(part: Extract<ScreenPart, { kind: "component" }>, look: Look): ReactElement {
  const { id, name, data } = part;
  const { components = {} } = look;
  const own = Object.hasOwn(components, name) ? components[name] : undefined;
  if (own !== undefined) {
    // What it takes is the app's to say: the platform checked this data against its declaration.
    return createElement(own, { key: id, data: data as never });
  }
  const parts = Object.entries(data).map(([label, value], at): ScreenPart => {
    return { kind: "value", id: `${id}-${at}`, label, value: said(value) };
  });
  return draw({ kind: "record", id, title: name, parts }, look);
}

/** A group or a record with the app's component for it, or in plain HTML. */
function drawHolder(
  part: Extract<ScreenPart, { parts: readonly ScreenPart[] }>,
  look: Look,
): ReactElement {
  const { id, kind, title, parts } = part;
  const holder = look.kinds[kind] ?? (kind === "group" ? PlainGroup : PlainRecord);
  return createElement(holder, { key: id, title }, drawAll(parts, look));
}

function draw(part: ScreenPart, look: Look): ReactElement {
  const { kinds } = look;
  const key = part.id;
  switch (part.kind) {
    case "text":
      return createElement(kinds.text ?? PlainText, { key, text: part.text });
    case "value":
      return drawValues([part], kinds);
    case "group":
    case "record":
      return drawHolder(part, look);
    case "collection": {
      const { title, columns, rows } = part;
      return createElement(kinds.collection ?? PlainCollection, { key, title, columns, rows });
    }
    case "component":
      return drawOwn(part, look);
  }
}

/** Draws `answer`: the screen it is, with the app's `components` and `kinds`, or else its text. */
export function Screen({ answer, components, kinds = {} }: ScreenProps): ReactElement {
  const message = answer.tree?.message;
  const screen = useMemo(() => screenOf(message), [message]);
  const look = components === undefined ? { kinds } : { kinds, components };
  return screen === undefined
    ? createElement(kinds.text ?? PlainText, { text: answer.text })
    : draw(screen, look);
}
