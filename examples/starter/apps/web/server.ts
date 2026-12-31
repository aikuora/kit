// The app's server: it signs people in, draws their page and takes what they send. It keeps every
// secret, and everything in memory, so it forgets it when it stops.
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import type { IncomingMessage, ServerResponse } from "node:http";

import { mustSignIn, Person } from "./person.ts";
import { page } from "./page.ts";
import { ADDRESS, endSignIn, setting, startSignIn } from "./sign-in.ts";
import type { Pending } from "./sign-in.ts";

// `aikuora dev` looks for the app here. An app you start yourself has no HOST.
const HOST = process.env["HOST"] ?? "localhost";
const LONGEST_FORM = 64 * 1024;
const STYLE = readFileSync(new URL("style.css", import.meta.url));
const POLICY = "default-src 'none'; style-src 'self'; frame-ancestors 'none'";
const signIns = new Map<string, Pending>();
const people = new Map<string, Person>();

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

/** What came, and where to answer it. */
interface Visit {
  readonly url: URL;
  readonly request: IncomingMessage;
  readonly response: ServerResponse;
}

function show({ request, response }: Visit): void {
  response.setHeader("content-type", "text/html; charset=utf-8");
  response.setHeader("content-security-policy", POLICY);
  response.end(page(people.get(idOf(request))));
}

function style({ response }: Visit): void {
  response.setHeader("content-type", "text/css; charset=utf-8");
  response.end(STYLE);
}

async function signIn({ response }: Visit): Promise<void> {
  const { url, pending } = await startSignIn();
  const id = randomUUID();
  signIns.set(id, pending);
  go(response, url, id);
}

async function comeBack({ url, request, response }: Visit): Promise<void> {
  const pending = signIns.get(idOf(request));
  signIns.delete(idOf(request));
  if (pending === undefined) return go(response, "/");
  const id = randomUUID();
  people.set(id, new Person(await endSignIn(url, pending)));
  go(response, "/", id);
}

async function say({ request, response }: Visit): Promise<void> {
  const form = await formOf(request);
  await people.get(idOf(request))?.say(form.get("text") ?? "");
  go(response, "/");
}

async function answer({ request, response }: Visit): Promise<void> {
  const form = await formOf(request);
  const [approval, button] = [form.get("approval") ?? "", form.get("button") ?? ""];
  const version = Number(form.get("version"));
  await people.get(idOf(request))?.answer(approval, button, version, form.getAll("leaves"));
  go(response, "/");
}

const ROUTES = new Map<string, (visit: Visit) => void | Promise<void>>([
  ["GET /", show],
  ["GET /style.css", style],
  ["GET /sign-in", signIn],
  ["GET /callback", comeBack],
  ["POST /say", say],
  ["POST /answer", answer],
]);

async function handle(request: IncomingMessage, response: ServerResponse): Promise<void> {
  const url = new URL(request.url ?? "/", ADDRESS);
  const route = ROUTES.get(`${request.method} ${url.pathname}`);
  if (route === undefined) return void response.writeHead(404).end("not found");
  await route({ url, request, response });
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
