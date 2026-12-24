// What the guide's app runs against, each on a free port of this machine: a stand-in provider, which
// signs one person in by the code flow, and a stand-in platform, whose agent asks for one write and
// says how it ended. It keeps what it was sent, so a test sees which answer reached it.

import { createHash } from "node:crypto";

import { PROJECT, SESSION, SESSIONS, json, kept, platform, streaming } from "./platform.ts";
import { addNote } from "./trees.ts";

export const APPROVAL = "9d8e1b52-3f0a-4c6b-a1e7-7f2d5c3b9e10";
export const SETTINGS = {
  AIKUORA_PROJECT: PROJECT,
  AIKUORA_CLIENT_ID: "calendar-web",
  AIKUORA_CLIENT_SECRET: "secret-at-the-provider",
  AIKUORA_APP_SECRET: "secret-of-the-app",
};

const HOUR = 3600;

function encoded(value: unknown): string {
  return Buffer.from(JSON.stringify(value)).toString("base64url");
}

/** The pair in a request's HTTP Basic. */
function pairOf(authorization: string | undefined): string {
  return Buffer.from((authorization ?? "").replace("Basic ", ""), "base64").toString();
}

/** A provider that signs in whoever the browser sends; its ID tokens last `lifetime` seconds. */
export async function standInProvider(
  lifetime = HOUR,
): Promise<{ issuer: string; renewed: number }> {
  const asked = new Map<string, { nonce: string; challenge: string }>();
  const provider = { issuer: "", renewed: 0 };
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
    const form = new URLSearchParams(text);
    const { AIKUORA_CLIENT_ID: id, AIKUORA_CLIENT_SECRET: secret } = SETTINGS;
    if (decodeURIComponent(pairOf(request.headers.authorization)) !== `${id}:${secret}`) {
      return json(response, 401, { error: "invalid_client" });
    }
    if (form.get("grant_type") === "refresh_token") {
      provider.renewed += 1;
      return json(response, 200, tokens());
    }
    const verifier = createHash("sha256").update(form.get("code_verifier") ?? "");
    const from = asked.get(form.get("code") ?? "");
    if (from === undefined || verifier.digest("base64url") !== from.challenge) {
      return json(response, 400, { error: "invalid_grant" });
    }
    return json(response, 200, tokens(from.nonce));
  });
  return provider;
}

/** The platform of a project whose agent asks for one write, and the answers it was given. */
export async function standInPlatform(): Promise<{ address: string; answers: unknown[] }> {
  const answers: unknown[] = [];
  const tree = addNote("Demo");
  const routes = `/v1/projects/${PROJECT}`;
  const before = [
    { type: "message", id: SESSION, text: "Add the demo" },
    { type: "tool_waiting", tool_call_id: "t1/a1/c1", approval_id: APPROVAL, tree },
  ];
  const after = (approved: boolean) => [
    approved
      ? { type: "tool_result", tool_call_id: "t1/a1/c1", state: "succeeded", output: {} }
      : {
          type: "tool_result",
          tool_call_id: "t1/a1/c1",
          state: "failed",
          error: { code: "rejected", parameters: {} },
        },
    { type: "answer", text: approved ? "Added <b>it</b>." : "I did not add it.", finish: "stop" },
    { type: "turn_ended", reason: "answered" },
  ];
  let approved: boolean | undefined;
  const address = await platform((request, response, text) => {
    const { method, url, headers } = request;
    if (url === `${routes}/token`) {
      const { AIKUORA_CLIENT_ID: id, AIKUORA_APP_SECRET: secret } = SETTINGS;
      const known = pairOf(headers.authorization) === `${id}:${secret}`;
      return json(response, known ? 200 : 401, {
        error: "invalid_client",
        access_token: "of-the-platform",
        issued_token_type: "urn:ietf:params:oauth:token-type:access_token",
        token_type: "Bearer",
        expires_in: HOUR,
      });
    }
    if (headers.authorization !== "Bearer of-the-platform") return json(response, 401, {});
    if (url === SESSIONS) {
      const known = (JSON.parse(text) as { agent: string }).agent === "planner";
      return json(response, known ? 201 : 404, { id: SESSION });
    }
    if (url === `${SESSIONS}/${SESSION}/messages`) return json(response, 202, { seq: 1 });
    if (url === `${routes}/approvals/${APPROVAL}/answer` && method === "POST") {
      const answer = JSON.parse(text) as { node: string };
      answers.push(answer);
      approved = answer.node === "approve";
      return json(response, 200, { id: APPROVAL, state: "approved", tree });
    }
    streaming(response);
    const events = approved === undefined ? before : [...before, ...after(approved)];
    const seen = Number(headers["last-event-id"]);
    events.forEach((event, at) => at >= seen && response.write(kept(at + 1, event)));
  });
  return { address, answers };
}
