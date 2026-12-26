// The provider of an agent's model. Its key never enters the agent's container: the registry beside it
// passes the agent's calls on, and puts the key in them. It passes only calls to the model, and none that
// asks the provider to read the web, which the agent may not.

import { existsSync, readFileSync } from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import { request as overHttp } from "node:http";
import { request as overTls } from "node:https";
import { join } from "node:path";
import { text } from "node:stream/consumers";
import { pipeline } from "node:stream/promises";

/** Where the agent sends its calls, on the registry's address. */
export const MODEL_PATH = "/model/";
const BAD_REQUEST = 400;
const FORBIDDEN = 403;
const BAD_GATEWAY = 502;

/** What an agent's folder says of its model, in `agent.json`. */
export interface Model {
  readonly address: string;
  /** The only paths the agent may send a call to. */
  readonly paths: readonly string[];
  /** The header its key goes in. */
  readonly header: string;
  /** The variable that holds the key. */
  readonly key: string;
}

/** The model of the agent in `folder`; nothing when it uses none. */
export function modelOf(folder: string): Model | undefined {
  const file = join(folder, "agent.json");
  if (!existsSync(file)) return undefined;
  const { model }: { model: Model } = JSON.parse(readFileSync(file, "utf8"));
  if (!process.env[model.key]) throw new Error(`${model.key} is not set`);
  return model;
}

/** Whether a call asks the provider to read the web: a tool of its own, a remote server, or an image or
 * a document at an address. It looks at every part of the call, wherever it is. */
function readsTheWeb(part: unknown): boolean {
  if (typeof part !== "object" || part === null) return false;
  const { type, mcp_servers: servers } = part as { type?: unknown; mcp_servers?: unknown };
  if (type === "url" || (typeof type === "string" && type.startsWith("web_"))) return true;
  if (Array.isArray(servers) && servers.length > 0) return true;
  return Object.values(part).some(readsTheWeb);
}

/** Where a call goes, when the agent may send it. */
function allowed(model: Model, call: IncomingMessage): URL | undefined {
  const [path = "", query] = (call.url ?? "").slice(MODEL_PATH.length - 1).split("?");
  if (call.method !== "POST" || !model.paths.includes(path)) return undefined;
  const to = new URL(path, model.address);
  to.search = query ?? "";
  return to;
}

/** Passes one call on to `model` with its key, and its answer back as it comes. */
export async function passOn(
  model: Model,
  call: IncomingMessage,
  answer: ServerResponse,
): Promise<void> {
  const to = allowed(model, call);
  if (to === undefined) {
    answer.writeHead(FORBIDDEN).end();
    return;
  }
  try {
    const body = await text(call);
    if (readsTheWeb(JSON.parse(body))) {
      answer.writeHead(FORBIDDEN).end("The web is out of reach here.");
      return;
    }
    const given = await send(model, { to, body, headers: call.headers });
    answer.writeHead(given.statusCode ?? BAD_GATEWAY, given.headers);
    await pipeline(given, answer);
  } catch (error) {
    const status = error instanceof SyntaxError ? BAD_REQUEST : BAD_GATEWAY;
    if (answer.headersSent) answer.destroy();
    else answer.writeHead(status).end();
  }
}

/** Sends a call with the key; the start of its answer. */
function send(
  model: Model,
  call: { to: URL; body: string; headers: IncomingMessage["headers"] },
): Promise<IncomingMessage> {
  const { host: _, "transfer-encoding": __, ...kept } = call.headers;
  const headers = {
    ...kept,
    "content-length": Buffer.byteLength(call.body),
    [model.header]: process.env[model.key],
  };
  const request = call.to.protocol === "https:" ? overTls : overHttp;
  return new Promise((done, fail) => {
    request(call.to, { method: "POST", headers }, done).on("error", fail).end(call.body);
  });
}
