// The page: the conversation, and what waits for the person, a write or a list of them. React draws it
// on the server, so every text of the agent's or of a person's is only text. `Screen` draws each
// answer: a table, a record, one of the parts below, or its words.
import { createElement as h } from "react";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { Screen, Tree } from "@aikuora/client/react";
import type { ScreenComponents, TreeComponents } from "@aikuora/client/react";

import type { Line, Person, Waiting } from "./person.ts";

/** The data of `aikuora/components/sale.ts`. */
interface Sale {
  readonly id: number;
  readonly day: string;
  readonly product: string;
  readonly city: string;
  readonly units: number;
  readonly cents: number;
}

const CENTS = 100;

function SaleCard({ data }: { readonly data: Sale }): ReactElement {
  const { id, day, product, city, units, cents } = data;
  return h(
    "article",
    { className: "sale" },
    h("strong", null, product),
    h("span", { className: "price" }, (cents / CENTS).toFixed(2)),
    h("span", null, `${units} sold in ${city} on ${day}`),
    h("small", null, `Sale ${id}`),
  );
}

/** The parts of this app that the agent may show, by the name the project gives each. */
const parts: ScreenComponents = { sale: SaleCard };

/** A value as it will be sent. Characters that cannot be seen are written out. */
function shown(json: string): string {
  return json.replace(/\p{Cf}/gu, (hidden) => `\\u{${hidden.codePointAt(0)?.toString(16)}}`);
}

/** How this app draws what waits: a write, or a list of them that is answered once. */
const write: TreeComponents = {
  list: ({ node, children }) =>
    h(
      "section",
      { className: "list" },
      h(
        "h2",
        null,
        node.count === 1 ? "One write waits for you" : `${node.count} writes wait for you`,
      ),
      node.of > 1 &&
        h("p", null, `List ${node.number} of ${node.of}. They hold ${node.total_count} in all.`),
      children,
    ),
  effect: ({ node, choice, children }) =>
    h(
      "section",
      { className: "write" },
      h("h2", null, `${node.tool} wants to send`),
      // Only a write of a list has a box. Without its mark, it is not sent.
      choice &&
        h(
          "label",
          null,
          h("input", { type: "checkbox", name: "leaves", value: node.id, defaultChecked: true }),
          " Send it",
        ),
      h("p", null, `${node.method} https://${node.host}${node.path}`),
      children,
    ),
  fact: ({ node, json }) =>
    h("div", null, h("p", null, `${node.name}:`), h("pre", null, shown(json))),
  text: ({ node }) => h("p", null, node.text),
  action: ({ node }) =>
    h(
      "button",
      { name: "button", value: node.id },
      node.action === "approve" ? "Approve" : "Reject",
    ),
};

/** What waits, in a form: each of its buttons sends the person's answer. */
function Write({ approval, tree }: Waiting): ReactElement {
  return h(
    "form",
    { method: "post", action: "/answer" },
    h("input", { type: "hidden", name: "approval", value: approval }),
    h("input", { type: "hidden", name: "version", value: tree.version }),
    h(Tree, { tree, components: write, onAct: () => undefined }),
  );
}

function Message(): ReactElement {
  return h(
    "form",
    { method: "post", action: "/say", className: "message" },
    h("label", null, "Message ", h("input", { name: "text", required: true, autoFocus: true })),
    h("button", null, "Send"),
  );
}

function Said({ line }: { readonly line: Line }): ReactElement {
  if (line.by === "agent") {
    return h("li", { className: "agent" }, h(Screen, { answer: line.answer, components: parts }));
  }
  return h("li", { className: line.by }, line.text);
}

function Conversation({ person }: { readonly person: Person }): ReactElement {
  const { lines, waiting } = person;
  return h(
    "main",
    null,
    h(
      "ol",
      null,
      lines.map((line, at) => h(Said, { key: at, line })),
    ),
    waiting === undefined ? h(Message) : h(Write, waiting),
  );
}

/** The page for `person`, or the way in for who has not signed in. */
export function page(person: Person | undefined): string {
  const signIn = h("main", null, h("a", { href: "/sign-in" }, "Sign in"));
  const drawn = renderToStaticMarkup(
    h(
      "html",
      { lang: "en" },
      h(
        "head",
        null,
        h("title", null, "Records"),
        h("meta", { name: "viewport", content: "width=device-width" }),
        h("link", { rel: "stylesheet", href: "/style.css" }),
      ),
      h("body", null, person === undefined ? signIn : h(Conversation, { person })),
    ),
  );
  return `<!doctype html>${drawn}`;
}
