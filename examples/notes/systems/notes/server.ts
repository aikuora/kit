// The notes API the connector `notes` calls, for trying the project on one machine: it keeps the
// notes in memory, so they are gone when it stops, and answers only a request that carries its key,
// `NOTES_API_KEY`. `POST /notes` with `{"text": ...}` keeps a note, and `GET /notes` lists them.

import { createServer } from "node:http";
import type { IncomingMessage, ServerResponse } from "node:http";

interface Note {
  id: number;
  text: string;
  received_at: string;
}

const NOTES = "/notes";
const BODY_MAX_BYTES = 64 * 1024;
const DEFAULT_PORT = 8081;
/** Only this machine reaches the API unless `HOST` says otherwise. */
const DEFAULT_HOST = "127.0.0.1";

const notes: Note[] = [];

function setting(name: string): string | undefined {
  return process.env[name]?.trim() || undefined;
}

function answer(response: ServerResponse, status: number, body: unknown): void {
  response.writeHead(status, { "content-type": "application/json" });
  response.end(JSON.stringify(body));
}

/** The request's body, or `undefined` when it is larger than the API takes. */
async function read(request: IncomingMessage): Promise<string | undefined> {
  const chunks: Buffer[] = [];
  let bytes = 0;
  for await (const chunk of request) {
    const piece = Buffer.from(chunk);
    bytes += piece.length;
    if (bytes > BODY_MAX_BYTES) return undefined;
    chunks.push(piece);
  }
  return Buffer.concat(chunks).toString();
}

/** The `text` of a JSON body, or `undefined` when the body is not `{"text": string}`. */
function textOf(body: string): string | undefined {
  let parsed: unknown;
  try {
    parsed = JSON.parse(body);
  } catch {
    return undefined;
  }
  if (typeof parsed !== "object" || parsed === null || !("text" in parsed)) return undefined;
  return typeof parsed.text === "string" ? parsed.text : undefined;
}

async function create(request: IncomingMessage, response: ServerResponse): Promise<void> {
  const body = await read(request);
  if (body === undefined) {
    // The rest of the body is never read, so the connection cannot carry another request.
    response.setHeader("connection", "close");
    answer(response, 413, { error: "the body is too large" });
    return;
  }
  const text = textOf(body);
  if (text === undefined) {
    answer(response, 400, { error: 'the body must be {"text": string}' });
    return;
  }
  const note = { id: notes.length + 1, text, received_at: new Date().toISOString() };
  notes.push(note);
  answer(response, 201, note);
}

async function route(
  key: string,
  request: IncomingMessage,
  response: ServerResponse,
): Promise<void> {
  if (request.url !== NOTES) {
    answer(response, 404, { error: "not found" });
  } else if (request.headers.authorization !== `Bearer ${key}`) {
    answer(response, 401, { error: "the key is missing or wrong" });
  } else if (request.method === "GET") {
    answer(response, 200, notes);
  } else if (request.method === "POST") {
    await create(request, response);
  } else {
    answer(response, 405, { error: "method not allowed" });
  }
}

const key = setting("NOTES_API_KEY");
if (key === undefined) {
  process.stderr.write("NOTES_API_KEY is not set: the key a request must carry\n");
  process.exit(1);
}

const server = createServer((request, response) => {
  route(key, request, response).catch(() => {
    if (response.headersSent) response.end();
    else answer(response, 500, { error: "internal error" });
  });
});

server.listen(Number(setting("PORT") ?? DEFAULT_PORT), setting("HOST") ?? DEFAULT_HOST, () => {
  const address = server.address();
  if (typeof address === "object" && address !== null) {
    process.stdout.write(`The notes API listens on ${address.address}:${address.port}\n`);
  }
});
