// `<Screen>`: a table, a record and a component drawn with their exact data and nothing to press; the
// app's own look for each; the text, whole, for an answer with no screen or with one it cannot read
// whole; and what a person sees while a session runs and once it is opened again.

import { readFileSync } from "node:fs";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, test } from "vite-plus/test";

import type { SessionEventKind } from "../src/index.ts";
import { Screen } from "../src/react.ts";
import type { ScreenAnswer, ScreenProps } from "../src/react.ts";
import { SESSION, closePlatforms, connect, kept, piece, platform, streaming } from "./platform.ts";
import { RECORD, TABLE, TICKET, screen } from "./screens.ts";
import type { Drawn } from "./screens.ts";

const MARKUP = '<img src="x" onerror="alert(1)">';

afterEach(closePlatforms);

function drawn(answer: ScreenAnswer, look: Omit<ScreenProps, "answer"> = {}): string {
  return renderToStaticMarkup(createElement(Screen, { answer, ...look }));
}

/** `drawn` with its component `at` changed. */
function changed(from: Drawn, at: number, change: Record<string, unknown>): Drawn {
  const components = from.components.map((each, index) =>
    index === at ? { ...each, ...change } : each,
  );
  return { ...from, components };
}

const TABLE_DRAWN =
  "<section><table><caption>Tickets</caption>" +
  '<thead><tr><th scope="col">id</th><th scope="col">late</th><th scope="col">days</th></tr></thead>' +
  "<tbody><tr><td>42</td><td>true</td><td>3</td></tr>" +
  "<tr><td>43</td><td>false</td><td>0.5</td></tr></tbody></table></section>";

describe("Screen with nothing of the app's", () => {
  test("draws a collection as a table, in the place of its text", () => {
    expect(drawn(screen(TABLE))).toBe(TABLE_DRAWN);
  });

  test("draws a record as a list of names and data, with its title", () => {
    expect(drawn(screen(RECORD))).toBe(
      "<section><p>Today</p><figure><figcaption>Ana</figcaption>" +
        "<dl><div><dt>email</dt><dd>ana@shop.example</dd></div>" +
        "<div><dt>phone</dt><dd></dd></div></dl><p>Prefers mail.</p></figure></section>",
    );
  });

  test("draws a component the app does not have as a record of all its data", () => {
    expect(drawn(screen(TICKET))).toBe(
      "<section><figure><figcaption>ticket</figcaption><dl><div><dt>id</dt><dd>42</dd></div>" +
        "<div><dt>tags</dt><dd>[&quot;late&quot;,3]</dd></div></dl></figure></section>",
    );
  });

  test("draws an answer with no screen as its text, line by line", () => {
    expect(drawn({ text: "Two:\none & two" })).toBe("<p>Two:<br/>one &amp; two</p>");
    expect(drawn({ text: "Hello", tree: null })).toBe("<p>Hello</p>");
  });

  test("draws what the platform's contract shows as an answer", () => {
    const contract = new URL("../../../../contracts/engine/platform.openapi.json", import.meta.url);
    const { components } = JSON.parse(readFileSync(contract, "utf8"));
    const examples: SessionEventKind[] = components.schemas.SessionEventKind.examples;
    const [answer] = examples.flatMap((each) => (each.type === "answer" && each.tree ? each : []));
    expect(answer).toBeDefined();
    expect(answer && drawn(answer)).toBe("<section><p>Three notes.</p></section>");
  });

  test("draws code in any datum as words", () => {
    const table = changed(TABLE, 3, { value: MARKUP });
    const ticket = { id: "n1", component: "ticket", data: { [MARKUP]: { url: "javascript:x" } } };
    const own = { ...TICKET, components: [...TICKET.components.slice(0, 1), ticket] };
    for (const each of [screen(table), screen(own), { text: MARKUP }]) {
      expect(drawn(each)).not.toMatch(/<(img|a|script)/);
      expect(drawn(each)).toContain("&lt;img src=");
    }
  });
});

describe("Screen with the app's own look", () => {
  test("draws a component with the app's of its name, which gets its data", () => {
    const ticket = ({ data }: { readonly data: { readonly id: string } }) =>
      createElement("b", null, data.id);
    expect(drawn(screen(TICKET), { components: { ticket } })).toBe("<section><b>42</b></section>");
  });

  test("takes no component of the app's from what every object has", () => {
    const inherited = changed(TICKET, 1, { component: "constructor" });
    expect(drawn(screen(inherited), { components: {} })).toContain(
      "<figcaption>constructor</figcaption>",
    );
  });

  test("draws each kind with the app's, and in plain HTML those it leaves out", () => {
    const kinds: ScreenProps["kinds"] = {
      value: ({ label, value }) => createElement("i", null, `${label}=${String(value)}`),
      record: ({ title, children }) => createElement("article", { title }, children),
      text: ({ text }) => createElement("q", null, text),
    };
    expect(drawn(screen(RECORD), { kinds })).toBe(
      '<section><p>Today</p><article title="Ana"><i>email=ana@shop.example</i><i>phone=null</i>' +
        "<q>Prefers mail.</q></article></section>",
    );
    expect(drawn({ text: "a\nb" }, { kinds })).toBe("<q>a\nb</q>");
    const collection = ({ rows }: { readonly rows: readonly (readonly unknown[])[] }) =>
      createElement("ol", null, JSON.stringify(rows));
    expect(drawn(screen(TABLE), { kinds: { collection } })).toContain(
      "<ol>[[&quot;42&quot;,true,3]",
    );
  });
});

/** A screen this version cannot read whole, by why. */
const UNREADABLE: Record<string, Drawn> = {
  "a kind of a later platform": changed(TICKET, 1, { component: "action" }),
  "a component with no data": changed(TICKET, 1, { data: undefined }),
  "a field it does not know": changed(TABLE, 9, { unit: "days" }),
  "a part that is not there": { ...TABLE, components: TABLE.components.slice(0, -1) },
  "a part nothing holds": {
    ...TABLE,
    components: [...TABLE.components, { id: "n10", component: "text", text: "lost" }],
  },
  "a part held twice": changed(TABLE, 0, { children: ["n1", "n1"] }),
  "a part that holds itself": changed(RECORD, 1, { children: ["n1"] }),
  "two parts with one id": changed(TABLE, 4, { id: "n3" }),
  "a row in another order": changed(TABLE, 2, { children: ["n4", "n3", "n5"] }),
  "a row that is no record": changed(TABLE, 1, { children: ["n2", "n6", "n3"] }),
  "a number whose digits JSON changes": changed(TABLE, 5, { value: 2 ** 53 }),
  "such a number in a component": changed(TICKET, 1, { data: { id: { at: [2 ** 60] } } }),
  "a value that is a list": changed(TABLE, 5, { value: [3] }),
};

describe("Screen with a message it cannot read whole", () => {
  test.each(Object.entries(UNREADABLE))("draws the text, with %s", (_, wrong) => {
    expect(drawn(screen(wrong))).toBe(drawn({ text: wrong.text }));
  });

  test("draws the text of another version of the format, or of another message", () => {
    const { tree, text } = screen(TABLE);
    const messages: unknown[] = [
      { ...tree.message, version: "2.0" },
      { ...tree.message, updateComponents: {} },
      { version: "1.0", deleteSurface: {} },
      { version: "1.0", createSurface: { surfaceId: "s", components: TABLE.components } },
      "createSurface",
      null,
    ];
    for (const message of messages) {
      expect(drawn({ text, tree: { message } })).toBe(drawn({ text }));
    }
  });
});

/** What the platform kept of a session: a table with words before it and after it. */
const EVENTS: readonly SessionEventKind[] = [
  { type: "message", id: SESSION, text: "My tickets?" },
  { type: "answer", text: "Let me look.", finish: "tool_calls" },
  screen(TABLE),
  { type: "answer", text: "One is late.", finish: "stop" },
  { type: "turn_ended", reason: "answered" },
];

/** Every page a person sees of a session, one for each thing the stream gives, as an app shows it:
 * the words being written, until the whole answer takes their place. */
async function seen(live: boolean, show: (answer: ScreenAnswer) => string): Promise<string[]> {
  const address = await platform((_, response) => {
    streaming(response);
    EVENTS.forEach((event, at) => {
      if (live && event.type === "answer" && !event.tree) {
        for (const word of event.text.split(/(?<= )/)) response.write(piece(`t1/a${at}/1`, word));
      }
      response.write(kept(at + 1, event));
    });
  });
  const answers: ScreenAnswer[] = [];
  let writing = "";
  const pages: string[] = [];
  for await (const each of connect(address).stream(SESSION)) {
    if (each.type === "text") {
      writing += each.piece.text;
    } else if (each.event.event.type === "answer") {
      answers.push(each.event.event);
      writing = "";
    } else if (each.event.event.type === "turn_ended") {
      return pages;
    }
    pages.push([...answers.map(show), writing].join(""));
  }
  return pages;
}

const times = (page: string, words: string) => page.split(words).length - 1;

describe("what a person sees of a session with a screen", () => {
  test("an app that only updates the package shows the text, once, live and opened again", async () => {
    const asText = ({ text }: ScreenAnswer) => `${text}\n`;
    const live = await seen(true, asText);
    expect(live.at(-1)).toBe(`Let me look.\n${TABLE.text}\nOne is late.\n`);
    expect(live.some((page) => times(page, "Tickets") > 1)).toBe(false);
    expect((await seen(false, asText)).at(-1)).toBe(live.at(-1));
  });

  test("an app that draws shows the table, once and never as text first", async () => {
    const live = await seen(true, (answer) => drawn(answer));
    const withTable = live.filter((page) => page.includes("Tickets"));
    expect(live.length).toBeGreaterThan(withTable.length);
    expect(withTable.every((page) => times(page, TABLE_DRAWN) === 1)).toBe(true);
    expect(withTable.every((page) => times(page, "Tickets") === 1)).toBe(true);
    expect((await seen(false, (answer) => drawn(answer))).at(-1)).toBe(live.at(-1));
  });
});
