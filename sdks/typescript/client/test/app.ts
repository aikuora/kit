// What the guide's app runs against, each on a free port of this machine: a stand-in provider, which
// signs one person in by the code flow, and a stand-in platform, whose agent asks for one write and
// says how it ended. It keeps what it was sent, so a test sees which answer reached it.

import { createHash } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";

import { PROJECT, SESSION, SESSIONS, json, kept, platform, streaming } from "./platform.ts";
import type { InterfaceTree } from "../src/react.ts";
import { addNote } from "./trees.ts";

export const APPROVAL = "9d8e1b52-3f0a-4c6b-a1e7-7f2d5c3b9e10";
export const SETTINGS = {
  AIKUORA_PROJECT: PROJECT,
  AIKUORA_CLIENT_ID: "calendar-web",
  AIKUORA_CLIENT_SECRET: "secret-at-the-provider",
  AIKUORA_APP_SECRET: "secret-of-the-app",
};

const HOUR = 3600;
/** What the write sends: a text that ends with a character no one sees, which turns what follows it. */
const TEXT = "Demo\u202E";

function encoded(value: unknown): string {
  return Buffer.from(JSON.stringify(value)).toString("base64url");
}

/** The pair in a request's HTTP Basic. */
function pairOf(authorization: string | undefined): string {
  return Buffer.from((authorization ?? "").replace("Basic ", ""), "base64").toString();
}

/**
 * A provider that signs in whoever the browser sends; its ID tokens last `lifetime` seconds, and it
 * renews none once `over`.
 */
export async function standInProvider(
  lifetime = HOUR,
): Promise<{ issuer: string; renewed: number; over: boolean }> {
  const asked = new Map<string, { nonce: string; challenge: string }>();
  const provider = { issuer: "", renewed: 0, over: false };
  const tokens = (nonce?: string) => {
    const now = Math.floor(Date.now() / 1000);
    const claims = {
      iss: provider.issuer,
      sub: "someone",
      aud: SETTINGS.AIKUORA_CLIENT_ID,
      iat: now,
    };
    const body = encoded({ ...claims, exp: now + lifetime, ...(nonce ? { nonce } : {}) });
    const signed = `${encoded({ alg: "RS256" })}.${body}.${encoded("signature")}`;
    const access = { access_token: "of-the-provider", token_type: "Bearer" };
    return { ...access, id_token: signed, refresh_token: "renews" };
  };
  const trade = (request: IncomingMessage, response: ServerResponse, form: URLSearchParams) => {
    const { AIKUORA_CLIENT_ID: id, AIKUORA_CLIENT_SECRET: secret } = SETTINGS;
    if (decodeURIComponent(pairOf(request.headers.authorization)) !== `${id}:${secret}`) {
      return json(response, 401, { error: "invalid_client" });
    }
    if (form.get("grant_type") === "refresh_token") {
      if (provider.over) return json(response, 400, { error: "invalid_grant" });
      provider.renewed += 1;
      return json(response, 200, tokens());
    }
    const verifier = createHash("sha256").update(form.get("code_verifier") ?? "");
    const from = asked.get(form.get("code") ?? "");
    if (from === undefined || verifier.digest("base64url") !== from.challenge) {
      return json(response, 400, { error: "invalid_grant" });
    }
    return json(response, 200, tokens(from.nonce));
  };
  provider.issuer = await platform((request, response, text) => {
    const { pathname, searchParams } = new URL(request.url ?? "", provider.issuer);
    if (pathname === "/.well-known/openid-configuration") {
      return json(response, 200, {
        issuer: provider.issuer,
        authorization_endpoint: `${provider.issuer}/authorize`,
        token_endpoint: `${provider.issuer}/token`,
        jwks_uri: `${provider.issuer}/keys`,
        id_token_signing_alg_values_supported: ["RS256"],
      });
    }
    if (pathname === "/authorize") {
      const read = (name: string) => searchParams.get(name) ?? "";
      asked.set("code", { nonce: read("nonce"), challenge: read("code_challenge") });
      const back = `${read("redirect_uri")}?code=code&state=${read("state")}`;
      return void response.writeHead(302, { location: back }).end();
    }
    return trade(request, response, new URLSearchParams(text));
  });
  return provider;
}

/** The id of the approval shown in the tree at `at`, `APPROVAL` for the first. */
function approvalAt(at: number): string {
  return at === 0 ? APPROVAL : `${APPROVAL.slice(0, -1)}${at}`;
}

/** The script that asks for the write, when one does. */
export const SCRIPT = 'day = "<b>Friday</b>"\nadd_note(text=day)';

/**
 * What the platform kept of the session: a write that waits, asked for by a tool call or by a script,
 * and, once it `ended`, what followed.
 */
function eventsOf(
  ended: string | undefined,
  scripts: boolean,
  trees: readonly InterfaceTree[],
): Record<string, unknown>[] {
  const call = { tool_call_id: "t1/a1/c1" };
  const before = [
    { type: "message", id: SESSION, text: "Add the demo" },
    ...(scripts ? [{ type: "script", ...call, text: SCRIPT }] : []),
    ...trees.map((tree, at) => ({
      type: "tool_waiting",
      ...call,
      approval_id: approvalAt(at),
      tree,
    })),
  ];
  if (ended === undefined) return before;
  const approved = ended === "approved";
  const result = approved
    ? { state: "succeeded", output: {} }
    : { state: "failed", error: { code: ended, parameters: {} } };
  const text = approved ? "Added <b>it</b>." : "I did not add it.";
  return [
    ...before,
    { type: scripts ? "script_ended" : "tool_result", ...call, ...result },
    { type: "answer", text, finish: "stop" },
    { type: "turn_ended", reason: "answered" },
  ];
}

type Route = (response: ServerResponse, text: string, request: IncomingMessage) => void;

/** What the stand-in platform was answered, and whether every answer comes late. */
interface Stood {
  address: string;
  readonly answers: unknown[];
  expired: boolean;
}

/** The routes of the approvals shown in `trees`, and how what asked for them `ended`, once it did. */
function approvalsOf(trees: readonly InterfaceTree[], stood: Stood) {
  const states = trees.map(() => "pending");
  const routes: Record<string, Route> = {};
  const read = (response: ServerResponse, at: number) =>
    json(response, 200, { id: approvalAt(at), state: states[at], tree: trees[at] });
  const answer = (response: ServerResponse, text: string, at: number) => {
    if (stood.expired) states[at] = "expired";
    if (states[at] !== "pending") {
      return json(response, 409, { error: `the approval is ${states[at]}` });
    }
    const given = JSON.parse(text) as { node: string };
    stood.answers.push(given);
    states[at] = given.node === "approve" ? "approved" : "rejected";
    if (given.node === "reject") {
      states.forEach((state, each) => (states[each] = state === "pending" ? "cancelled" : state));
    }
    return read(response, at);
  };
  trees.forEach((_, at) => {
    const path = `/v1/projects/${PROJECT}/approvals/${approvalAt(at)}`;
    routes[path] = (response) => read(response, at);
    routes[`${path}/answer`] = (response, text) => answer(response, text, at);
  });
  const ended = (): string | undefined =>
    states.includes("pending")
      ? undefined
      : (states.find((state) => state !== "approved") ?? "approved");
  return { routes, ended };
}

/**
 * The platform of a project whose agent asks for one write, and the answers it was given; its tokens
 * last `lifetime` seconds, and with `scripts` it asks from a script. It is shown in `trees`, one approval
 * each, and a no to one cancels those that still wait. Once
 * `expired`, it refuses any answer.
 */
export async function standInPlatform(
  lifetime = HOUR,
  scripts = false,
  trees: readonly InterfaceTree[] = [addNote(TEXT)],
): Promise<Stood> {
  const stood: Stood = { address: "", answers: [], expired: false };
  const project = `/v1/projects/${PROJECT}`;
  const waiting = approvalsOf(trees, stood);
  const token: Route = (response, _, { headers }) => {
    const { AIKUORA_CLIENT_ID: id, AIKUORA_APP_SECRET: secret } = SETTINGS;
    if (pairOf(headers.authorization) !== `${id}:${secret}`) {
      return json(response, 401, { error: "invalid_client" });
    }
    return json(response, 200, {
      access_token: "of-the-platform",
      issued_token_type: "urn:ietf:params:oauth:token-type:access_token",
      token_type: "Bearer",
      expires_in: lifetime,
    });
  };
  const routes: Record<string, Route> = {
    [SESSIONS]: (response, text) => {
      const { agent } = JSON.parse(text) as { agent: string };
      json(response, agent === "planner" ? 201 : 404, { id: SESSION });
    },
    [`${SESSIONS}/${SESSION}/messages`]: (response) => json(response, 202, { seq: 1 }),
  };
  Object.assign(routes, waiting.routes);
  const stream: Route = (response, _, { headers }) => {
    streaming(response);
    const seen = Number(headers["last-event-id"]);
    eventsOf(waiting.ended(), scripts, trees).forEach(
      (event, at) => at >= seen && response.write(kept(at + 1, event)),
    );
  };
  stood.address = await platform((request, response, text) => {
    const { url = "", headers } = request;
    if (url === `${project}/token`) return token(response, text, request);
    if (headers.authorization !== "Bearer of-the-platform") return json(response, 401, {});
    return (routes[url] ?? stream)(response, text, request);
  });
  return stood;
}
