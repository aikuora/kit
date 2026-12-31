# How does my app talk to an agent?

Your app signs a person in. Then it talks to your agent as that person, and shows them each write
before it is sent. The package `@aikuora/client` does the talking.

This page builds a small web app for the calendar agent. It has one page, one box to write in, and
two buttons: Approve and Reject.

**Your app needs a server of its own.** The server keeps the app's secrets. The browser never gets
one.

## 1. Get the app's settings

Put the app in `apps/web/`, next to `aikuora/`. It needs a `package.json` with a `dev` script.

```json package.json
{
  "name": "calendar-web",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "node server.ts"
  },
  "dependencies": {
    "@aikuora/client": "^0",
    "oauth4webapi": "3.8.9"
  },
  "engines": {
    "node": ">=22.18.0"
  }
}
```

`aikuora dev` starts the apps it finds in `apps/`, and gives each one its settings:

| Setting                                      | What it is                                               |
| -------------------------------------------- | -------------------------------------------------------- |
| `AIKUORA_PLATFORM`                           | Where Aikuora is                                         |
| `AIKUORA_PROJECT`                            | Your project's id                                        |
| `AIKUORA_ISSUER`                             | Where people sign in                                     |
| `AIKUORA_CLIENT_ID`, `AIKUORA_CLIENT_SECRET` | Who your app is, for the sign-in                         |
| `AIKUORA_APP_SECRET`                         | What proves to Aikuora that the call comes from your app |
| `PORT`                                       | The port to listen on                                    |
| `HOST`                                       | The address to listen on. `aikuora dev` looks for it there |

Read them from the environment, as below. Never write one in the code, and never send one to the
browser.

## 2. Sign the person in

The sign-in is standard: OpenID Connect. Use a known library for it, never your own code. This file
uses `oauth4webapi`.

```ts
// sign-in.ts
import * as oauth from "oauth4webapi";

/** One of the settings `aikuora dev` gives the app. */
export function setting(name: string): string {
  const value = process.env[name];
  if (value === undefined || value === "") throw new Error(`${name} is not set`);
  return value;
}

/** Where a browser finds this app. Once it is hosted, put its https address here. */
export const ADDRESS = `http://localhost:${setting("PORT")}`;

const CALLBACK = `${ADDRESS}/callback`;
const SECOND = 1000;
const issuer = new URL(setting("AIKUORA_ISSUER"));
const app = { client_id: setting("AIKUORA_CLIENT_ID") };
const secret = oauth.ClientSecretBasic(setting("AIKUORA_CLIENT_SECRET"));
// Plain http is only for a sign-in on this computer.
const options = {
  [oauth.allowInsecureRequests]: ["localhost", "127.0.0.1"].includes(issuer.hostname),
};

/** What the app remembers while the person is away signing in. */
export interface Pending {
  readonly state: string;
  readonly nonce: string;
  readonly verifier: string;
}

/** Proof of who the person is, until when it is good, and what renews it. */
export interface Proof {
  readonly idToken: string;
  readonly expiresAt: number;
  readonly refreshToken: string;
}

async function provider(): Promise<oauth.AuthorizationServer> {
  return oauth.processDiscoveryResponse(issuer, await oauth.discoveryRequest(issuer, options));
}

function proofOf(answer: oauth.TokenEndpointResponse, kept = ""): Proof {
  const claims = oauth.getValidatedIdTokenClaims(answer);
  if (claims === undefined || answer.id_token === undefined) throw new Error("no ID token came");
  const refreshToken = answer.refresh_token ?? kept;
  return { idToken: answer.id_token, expiresAt: claims.exp * SECOND, refreshToken };
}

/** Where to send the browser, and what to remember until it comes back. */
export async function startSignIn(): Promise<{ url: string; pending: Pending }> {
  const pending = {
    state: oauth.generateRandomState(),
    nonce: oauth.generateRandomNonce(),
    verifier: oauth.generateRandomCodeVerifier(),
  };
  const url = new URL((await provider()).authorization_endpoint ?? "");
  url.search = new URLSearchParams({
    client_id: app.client_id,
    redirect_uri: CALLBACK,
    response_type: "code",
    scope: "openid email offline_access",
    state: pending.state,
    nonce: pending.nonce,
    code_challenge: await oauth.calculatePKCECodeChallenge(pending.verifier),
    code_challenge_method: "S256",
  }).toString();
  return { url: url.href, pending };
}

/** Who signed in, once the browser is back at `/callback`. */
export async function endSignIn(url: URL, pending: Pending): Promise<Proof> {
  const server = await provider();
  const { state, nonce, verifier } = pending;
  const code = oauth.validateAuthResponse(server, app, url, state);
  const grant = oauth.authorizationCodeGrantRequest;
  const answer = await grant(server, app, secret, code, CALLBACK, verifier, options);
  const checks = { expectedNonce: nonce, requireIdToken: true };
  return proofOf(await oauth.processAuthorizationCodeResponse(server, app, answer, checks));
}

/** The sign-in cannot be renewed, so the person has to sign in again. */
export class SignInOver extends Error {}

/** A new proof of the same person, with no new sign-in. It fails once the sign-in is over. */
export async function renew({ refreshToken }: Proof): Promise<Proof> {
  // Some providers give nothing to renew with.
  if (refreshToken === "") throw new SignInOver();
  const server = await provider();
  const answer = await oauth.refreshTokenGrantRequest(server, app, secret, refreshToken, options);
  return proofOf(await oauth.processRefreshTokenResponse(server, app, answer), refreshToken);
}
```

The address of the sign-in's return is always your app's address and `/callback`.

## 3. Talk to the agent as that person

This file uses `@aikuora/client`. One `Person` is one person who signed in, with their conversation.

```ts
// person.ts
import { AnswerRefused, client, exchange, PlatformError, TokenRefused } from "@aikuora/client";
import type { ApprovalState, InterfaceTree, PlatformToken, SessionEvent } from "@aikuora/client";
import { ResponseBodyError } from "oauth4webapi";

import { renew, setting, SignInOver } from "./sign-in.ts";
import type { Proof } from "./sign-in.ts";

/** The agent's name in your project. */
const AGENT = "planner";
const MINUTE = 60_000;
const where = { platform: setting("AIKUORA_PLATFORM"), project: setting("AIKUORA_PROJECT") };
const app = { clientId: setting("AIKUORA_CLIENT_ID"), secret: setting("AIKUORA_APP_SECRET") };

/** A write that waits for the person, and the exact effect to show them. */
export interface Waiting {
  readonly approval: string;
  readonly tree: InterfaceTree;
}

/** The calls of a list the person took out. A write alone has none to take out. */
function takenOut({ root }: InterfaceTree, leaves: readonly string[]): string[] | undefined {
  if (root.kind !== "list") return undefined;
  const calls = root.children.filter(({ kind }) => kind === "effect").map(({ id }) => id);
  return calls.filter((id) => !leaves.includes(id));
}

/** Whether the sign-in is over, so only a new one helps. */
export function mustSignIn(error: unknown): boolean {
  if (error instanceof TokenRefused || error instanceof ResponseBodyError) {
    return error.error === "invalid_grant";
  }
  if (error instanceof PlatformError) return error.status === 401;
  return error instanceof SignInOver;
}

export class Person {
  readonly lines: string[] = [];
  waiting: Waiting | undefined;
  readonly #aikuora = client({ ...where, token: () => this.#currentToken() });
  #proof: Proof;
  #token: PlatformToken | undefined;
  #session: string | undefined;
  #lastSeen = 0;

  constructor(proof: Proof) {
    this.#proof = proof;
  }

  /** Sends a message, and waits until the agent answers or asks for an approval. */
  async say(text: string): Promise<void> {
    this.#session ??= await this.#aikuora.sessions.open(AGENT);
    await this.#aikuora.send(this.#session, text);
    this.lines.push(`You: ${text}`);
    await this.#follow(this.#session);
  }

  /** Answers with the button the person pressed. Of a list, `leaves` are the calls left in it. */
  async answer(
    approval: string,
    button: string,
    version: number,
    leaves: readonly string[],
  ): Promise<void> {
    const waiting = this.waiting;
    if (waiting?.approval !== approval || this.#session === undefined) return;
    // So a second press of the button does nothing.
    this.waiting = undefined;
    try {
      await this.#aikuora.approvals.answer(
        approval,
        button,
        version,
        takenOut(waiting.tree, leaves),
      );
    } catch (error) {
      this.waiting = waiting;
      if (!(error instanceof AnswerRefused)) throw error;
      // It may have expired.
      const state = await this.#show(approval);
      if (state === "pending") return;
      this.lines.push(`Your answer came late. The write is ${state}.`);
    }
    await this.#follow(this.#session);
  }

  /** Shows an approval if it still waits, and says how it stands. */
  async #show(approval: string): Promise<ApprovalState> {
    const { state, tree } = await this.#aikuora.approvals.read(approval);
    this.waiting = state === "pending" ? { approval, tree } : undefined;
    return state;
  }

  /** Reads what happens, from the last thing seen. */
  async #follow(session: string): Promise<void> {
    for await (const streamed of this.#aikuora.stream(session, this.#lastSeen)) {
      if (streamed.type === "text") continue;
      this.#lastSeen = streamed.event.seq;
      if (await this.#keep(streamed.event.event)) return;
    }
  }

  /** Keeps what the person should see. True when there is nothing more to wait for. */
  async #keep(event: SessionEvent["event"]): Promise<boolean> {
    switch (event.type) {
      case "answer":
        if (event.text !== "") this.lines.push(`Agent: ${event.text}`);
        return false;
      case "tool_waiting":
        this.waiting = { approval: event.approval_id, tree: event.tree };
        // After a no to one list, the lists that came with it no longer wait.
        return (await this.#show(event.approval_id)) === "pending";
      case "script":
        this.lines.push(`The agent wrote a script:\n${event.text}`);
        return false;
      case "tool_result":
      case "script_ended":
        if (event.state === "failed") this.lines.push(`Not done: ${event.error?.code}`);
        return false;
      case "turn_ended":
        if (event.reason !== "answered") this.lines.push(`The agent stopped: ${event.reason}`);
        return true;
      default:
        return false;
    }
  }

  /** A token that is good for at least a minute. The client asks for it before each call. */
  async #currentToken(): Promise<string> {
    const soon = Date.now() + MINUTE;
    if (this.#token !== undefined && this.#token.expiresAt.getTime() > soon) {
      return this.#token.token;
    }
    if (this.#proof.expiresAt < soon) this.#proof = await renew(this.#proof);
    this.#token = await exchange({ ...where, app, idToken: this.#proof.idToken });
    return this.#token.token;
  }
}
```

- **`exchange`** trades the proof of the sign-in for a token of Aikuora. It lasts a few minutes, so
  `#currentToken` gets a new one in time.
- **`client`** makes the object that talks to Aikuora, as one person.
- **`sessions.open`** starts a conversation with an agent, by its name in your project.
- **`send`** sends a message. **`stream`** gives what happens next, one event at a time.
- **`tool_waiting`** is the event of a write that waits. Its `tree` says exactly what will be sent.
- **`script`** is the event of a script the agent wrote, with its `text`. The person may read it.
  `script_ended` says how it ended, as `tool_result` does for a tool. Only an agent with `scripts` writes
  one.
- **`approvals.answer`** sends the person's answer. It names the button and the version they saw.
- **`approvals.read`** says how a write stands. The app asks before it shows one, since a no to a
  list cancels those that came with it, and again when an answer is refused.

## 4. Show the page

The server draws the page and takes what the person sends.

```ts
// server.ts
import { randomUUID } from "node:crypto";
import { createServer } from "node:http";
import type { IncomingMessage, ServerResponse } from "node:http";

import type { TreeNode } from "@aikuora/client";

import { mustSignIn, Person } from "./person.ts";
import type { Waiting } from "./person.ts";
import { ADDRESS, endSignIn, setting, startSignIn } from "./sign-in.ts";
import type { Pending } from "./sign-in.ts";

// `aikuora dev` looks for the app here. An app you start yourself has no HOST.
const HOST = process.env["HOST"] ?? "localhost";
const LONGEST_FORM = 64 * 1024;
const signIns = new Map<string, Pending>();
const people = new Map<string, Person>();

/** Text from anyone, made safe to put in a page. */
function safe(text: string): string {
  return text.replace(/[&<>"']/g, (character) => `&#${character.charCodeAt(0)};`);
}

/** A value as it will be sent. Characters that cannot be seen are written out. */
function shown(value: unknown): string {
  return JSON.stringify(value).replace(/\p{Cf}/gu, (hidden) => {
    return `\\u{${hidden.codePointAt(0)?.toString(16)}}`;
  });
}

/** One part of what waits. In a list, each call has a box that leaves it out. */
function draw(node: TreeNode, listed = false): string {
  switch (node.kind) {
    case "list": {
      const which = `List ${node.number} of ${node.of}: ${node.count} of ${node.total_count} calls`;
      return `<h2>${which}</h2>${node.children.map((child) => draw(child, true)).join("")}`;
    }
    case "effect": {
      const sent = `${node.method} https://${node.host}${node.path}`;
      const box = `<label><input type="checkbox" name="leaves" value="${safe(node.id)}" checked> Send it</label>`;
      const parts = node.children.map((child) => draw(child)).join("");
      return `<h2>${safe(node.tool)} wants to send</h2>${listed ? box : ""}<p>${safe(sent)}</p>${parts}`;
    }
    case "fact":
      return `<p>${safe(node.name)}:</p><pre>${safe(shown(node.value))}</pre>`;
    case "text":
      return `<p>${safe(node.text)}</p>`;
    case "action":
      return `<button name="button" value="${safe(node.id)}">${node.action === "approve" ? "Approve" : "Reject"}</button>`;
  }
}

function drawWaiting({ approval, tree }: Waiting): string {
  return `<form method="post" action="/answer">
<input type="hidden" name="approval" value="${safe(approval)}">
<input type="hidden" name="version" value="${tree.version}">
${draw(tree.root)}</form>`;
}

const MESSAGE = `<form method="post" action="/say">
<label>Message <input name="text" required></label> <button>Send</button></form>`;

/** One line of the conversation. A text of many lines, such as a script, keeps them. */
function drawLine(line: string): string {
  return line.includes("\n") ? `<pre>${safe(line)}</pre>` : `<p>${safe(line)}</p>`;
}

function page(person: Person | undefined): string {
  if (person === undefined) return `<a href="/sign-in">Sign in</a>`;
  const lines = person.lines.map(drawLine).join("");
  return lines + (person.waiting === undefined ? MESSAGE : drawWaiting(person.waiting));
}

function idOf(request: IncomingMessage): string {
  return /(?:^|; )app=([^;]+)/.exec(request.headers.cookie ?? "")?.[1] ?? "";
}

// A browser keeps a Secure cookie only from https. On this computer the app has none.
const COOKIE = `HttpOnly; SameSite=Lax; Path=/${ADDRESS.startsWith("https:") ? "; Secure" : ""}`;

/** Sends the browser to `location`, with a new id when there is one to keep. */
function go(response: ServerResponse, location: string, id?: string): void {
  if (id !== undefined) {
    response.setHeader("set-cookie", `app=${id}; ${COOKIE}`);
  }
  response.writeHead(303, { location }).end();
}

/** The form this app's own page sent. Another site's page is refused. */
async function formOf(request: IncomingMessage): Promise<URLSearchParams> {
  if (request.headers.origin !== ADDRESS) throw new Error("the form came from another site");
  let text = "";
  for await (const chunk of request) {
    text += String(chunk);
    if (text.length > LONGEST_FORM) throw new Error("the form is too long");
  }
  return new URLSearchParams(text);
}

async function comeBack(request: IncomingMessage, response: ServerResponse, url: URL) {
  const pending = signIns.get(idOf(request));
  signIns.delete(idOf(request));
  if (pending === undefined) return go(response, "/");
  const id = randomUUID();
  people.set(id, new Person(await endSignIn(url, pending)));
  go(response, "/", id);
}

async function handle(request: IncomingMessage, response: ServerResponse): Promise<void> {
  const url = new URL(request.url ?? "/", ADDRESS);
  const person = people.get(idOf(request));
  switch (`${request.method} ${url.pathname}`) {
    case "GET /":
      response.setHeader("content-type", "text/html; charset=utf-8");
      response.setHeader("content-security-policy", "default-src 'none'; frame-ancestors 'none'");
      response.end(`<!doctype html><title>Calendar</title><main>${page(person)}</main>`);
      return;
    case "GET /sign-in": {
      const { url: signIn, pending } = await startSignIn();
      const id = randomUUID();
      signIns.set(id, pending);
      return go(response, signIn, id);
    }
    case "GET /callback":
      return comeBack(request, response, url);
    case "POST /say": {
      const form = await formOf(request);
      await person?.say(form.get("text") ?? "");
      return go(response, "/");
    }
    case "POST /answer": {
      const form = await formOf(request);
      const [approval, button] = [form.get("approval") ?? "", form.get("button") ?? ""];
      const version = Number(form.get("version"));
      await person?.answer(approval, button, version, form.getAll("leaves"));
      return go(response, "/");
    }
    default:
      response.writeHead(404).end("not found");
  }
}

createServer((request, response) => {
  handle(request, response).catch((error: unknown) => {
    if (mustSignIn(error)) {
      people.delete(idOf(request));
      return go(response, "/sign-in");
    }
    console.error(error);
    if (!response.headersSent) response.writeHead(500);
    response.end("Something failed. Look at the app's terminal.");
  });
}).listen(Number(setting("PORT")), HOST, () => console.log(`The app is at ${ADDRESS}`));
```

Run `aikuora dev` and open the address it prints. Sign in, and ask for an event. The page shows the
write, with its two buttons. Nothing is sent until the person presses Approve.

**Many writes at once are one list.** A script can ask for many calls together. The page shows each one
with a box, and the person answers once. The calls without a mark are not sent. A list holds up to 50
calls, so more come in more lists, one after another, and each says how many calls all of them have. If the
person says no, the script ends, and the lists that still wait are cancelled.

**The person who asked answers.** Your server never approves for them, and never on its own.

This app keeps everything in memory, so it forgets it when it stops. It also waits for the whole
answer. To show the words as they come, use the `text` pieces that `stream` gives. `aikuora init -T
notes` copies a complete app that does both.

## Show a write with React

If your page uses React, `Tree` draws the write with components of yours.

```tsx
// approval.tsx
import { Tree } from "@aikuora/client/react";
import type { InterfaceTree, TreeComponents } from "@aikuora/client/react";

const components: TreeComponents = {
  list: ({ node, leaving, children }) => (
    <section>
      <h2>
        List {node.number} of {node.of}: {node.count} of {node.total_count} calls
      </h2>
      <p>{leaving} will be sent</p>
      {children}
    </section>
  ),
  effect: ({ node, choice, children }) => (
    <section>
      <h2>{node.tool} wants to send</h2>
      {choice && (
        <label>
          <input type="checkbox" checked={choice.checked} onChange={choice.toggle} /> Send it
        </label>
      )}
      <p>
        {node.method} {node.host}
        {node.path}
      </p>
      {children}
    </section>
  ),
  fact: ({ node, json }) => (
    <>
      <p>{node.name}:</p>
      <pre>{json}</pre>
    </>
  ),
  text: ({ node }) => <p>{node.text}</p>,
  action: ({ node, act }) => (
    <button type="button" onClick={act}>
      {node.action === "approve" ? "Approve" : "Reject"}
    </button>
  ),
};

interface Props {
  readonly tree: InterfaceTree;
  readonly onAnswer: (button: string, version: number, takenOut?: readonly string[]) => void;
}

/** What waits, a write or a list of them. `onAnswer` gets what `approvals.answer` needs. */
export function Approval({ tree, onAnswer }: Props) {
  return (
    <Tree
      tree={tree}
      components={components}
      onAct={(node, version, takenOut) => onAnswer(node.id, version, takenOut)}
    />
  );
}
```

- **`list`** draws many writes that are answered once. Without it, `Tree` draws no list, so nobody
  approves one.
- **`choice`** comes only with a write of a list. `checked` says whether it will be sent, and `toggle`
  changes that.
- **`takenOut`** has the ids of the writes taken out. Pass it on to `approvals.answer`: a list is not
  approved without it.

If the tree has a part this version does not know, `Tree` draws nothing. So a person never approves
something they saw only in part.

## Show a table instead of its text

An agent can answer with a table, a record, or a part of your app. Such an answer has a `tree` beside
its `text`. **The text is always the whole answer,** so an app that shows only the text, as the one
above does, misses nothing.

If your page uses React, `Screen` draws the tree in place of the text.

```tsx
// answer.tsx
import { Screen } from "@aikuora/client/react";
import type { ScreenAnswer, ScreenComponents } from "@aikuora/client/react";

interface CalendarEvent {
  readonly title: string;
  readonly day: string;
}

/** Your own parts, by the name your project gives each one. */
const components: ScreenComponents = {
  calendar_event: ({ data }: { readonly data: CalendarEvent }) => (
    <article>
      <h2>{data.title}</h2>
      <p>{data.day}</p>
    </article>
  ),
};

/** One answer of the agent. Pass it the `answer` event as it came. */
export function Answer({ answer }: { readonly answer: ScreenAnswer }) {
  return <Screen answer={answer} components={components} />;
}
```

- **Use it for every answer.** One with no tree is drawn as its text. So is one with something this
  version does not know. A person never sees half a table.
- **Show one or the other,** never `text` and `Screen` together, or the person reads it twice.
- **`components`** has your own parts. The page about agents says how a project declares one. A part you
  leave out is drawn as a record.
- **`kinds`** changes how the rest looks: `text`, `value`, `group`, `record` and `collection`. Each one
  you leave out is plain HTML with no style.
- **Every value is text.** If your part uses one as a link, check first that it starts with `https:`.

The tree comes whole, in the `answer` event. It never comes in the live `text` pieces. If the agent's
screen was wrong, the app gets `tree_refused` instead, and the agent tries again.

## Other things the client does

**Sign a person out.** Call `revoke` with one of their tokens. All their tokens stop working.

**Call a tool with no agent.** `toolCalls.request` asks for it, and `toolCalls.read` says how it goes.
A write waits for the person here too: `approval_id` names its approval, and `approvals.read` gives
its tree.

**Send a message again.** Make its id first, with `crypto.randomUUID()`, and pass it to `send`. If the
connection breaks, call `send` again with the same id. The agent gets the message once.

## When something fails

| What you catch, or read                       | What to do                                                                                |
| --------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `TokenRefused` with `invalid_client`          | `AIKUORA_CLIENT_ID` or `AIKUORA_APP_SECRET` is wrong. Take both from the settings         |
| `TokenRefused` with `invalid_grant`           | The proof is old, or is not from your project's sign-in. Send the person to sign in again |
| `TokenRefused` with `temporarily_unavailable` | Aikuora cannot reach the sign-in now. Try again in a moment                               |
| `TurnUnderWay`                                | The agent is still working, or a write waits. Wait for `turn_ended`                       |
| `AnswerRefused`                               | Someone answered already, it expired, or a list came without `takenOut`. Read the approval again, and show how it ended |
| `PlatformError` with `status` 401             | The token expired, or the person signed out. Send them to sign in again                   |
| `PlatformError` with `status` 404             | The agent's name is wrong, or this person cannot see it                                   |
| `UnexpectedAnswer`                            | `AIKUORA_PLATFORM` may point to something else. If not, update the client                 |

## Every other name in the package

You rarely need these. They are here so you do not have to guess.

| Name                                                                                               | What it is                                                                                                          |
| -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `Client`, `ClientOptions`, `TokenSource`                                                           | The types of the client, of its options and of what gives it a token                                                |
| `App`, `ExchangeOptions`, `RevokeOptions`, `PlatformToken`, `TokenError`                           | The types around `exchange` and `revoke`                                                                            |
| `Sent`, `Streamed`, `StreamOptions`, `LiveText`, `SessionEvent`, `SessionEventKind`, `ToolFailure`, `AnswerTree` | The types of what `send` and `stream` take and give                                                                 |
| `Approvals`, `Approval`, `ApprovalState`                                                           | The types around approvals                                                                                          |
| `ToolCalls`, `ToolCall`, `ToolCallAccepted`, `ToolCallRequestInput`, `ToolCallState`               | The types around tools you call yourself                                                                            |
| `InterfaceTree`, `TreeNode`, `TreeAction`, `TreeTravel`                                            | The types of the tree of a write                                                                                    |
| `eventFrom`, `approvalFrom`                                                                        | They check an event, or an approval, that your server passed to your page                                           |
| `RECONNECT_MS`, `ANSWER_LIMIT_BYTES`, `TURN_UNDER_WAY`                                             | How long a stream waits to connect again, the largest answer the client reads, and the status behind `TurnUnderWay` |
| `TreeComponents`, `TreeProps`, `NodeProps`, `ListProps`, `EffectProps`, `Choice`, `FactProps`, `ActionProps`                             | In `@aikuora/client/react`: the types of what `Tree` takes, and of what it gives your components                    |
| `ListNode`, `EffectNode`, `FactNode`, `TextNode`, `ActionNode`                                                 | In `@aikuora/client/react`: the type of each part of a tree                                                         |
| `ScreenProps`, `ScreenAnswer`, `ScreenComponents`, `ScreenKinds`, `ScreenTextProps`, `ScreenValueProps`, `ScreenHolderProps`, `ScreenCollectionProps`, `ScreenValue` | In `@aikuora/client/react`: the types of what `Screen` takes, and of what it gives your `kinds` |
