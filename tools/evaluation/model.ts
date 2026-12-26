// The provider of an agent's model. Its key never enters the agent's container: the registry beside it
// passes the agent's calls on, and puts the key in them.

import { existsSync, readFileSync } from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import { request as overHttp } from "node:http";
import { request as overTls } from "node:https";
import { join } from "node:path";

/** Where the agent sends its calls, on the registry's address. */
export const MODEL_PATH = "/model/";
const BAD_GATEWAY = 502;

/** What an agent's folder says of its model, in `agent.json`. */
export interface Model {
  readonly address: string;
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

/** Passes one call on to `model` with its key, and its answer back as it comes. */
export function passOn(model: Model, call: IncomingMessage, answer: ServerResponse): void {
  const to = new URL((call.url ?? "").slice(MODEL_PATH.length), `${model.address}/`);
  const { host: _, ...headers } = call.headers;
  if (to.origin !== new URL(model.address).origin) {
    answer.writeHead(BAD_GATEWAY).end();
    return;
  }
  const send = to.protocol === "https:" ? overTls : overHttp;
  const sent = send(to, {
    method: call.method ?? "GET",
    headers: { ...headers, [model.header]: process.env[model.key] },
  });
  sent.on("response", (given) => {
    answer.writeHead(given.statusCode ?? BAD_GATEWAY, given.headers);
    given.pipe(answer);
  });
  sent.on("error", () => {
    if (answer.headersSent) answer.destroy();
    else answer.writeHead(BAD_GATEWAY).end();
  });
  call.pipe(sent);
}
