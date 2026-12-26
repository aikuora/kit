// A small npm registry that only reads: it serves the packages in the folder it is given, one version
// each, so an agent installs this commit's packages with the usual command. It runs in a container,
// with Node alone. It is also the agent's only door out: to npm, and to its model's provider when the
// third argument, JSON, says which one it is.

import { existsSync, readFileSync, readdirSync } from "node:fs";
import { createServer } from "node:http";
import type { IncomingMessage, ServerResponse } from "node:http";
import { connect } from "node:net";
import { basename, join } from "node:path";

import type { Model } from "./model.ts";
import { MODEL_PATH, passOn } from "./model.ts";
import type { Packed } from "./packages.ts";

const TLS_PORT = 443;
/** Where any package that is not in the folder comes from. */
const NPM = "registry.npmjs.org";
const [folder = "", port = "", said] = process.argv.slice(2);
const model: Model | undefined = said === undefined ? undefined : JSON.parse(said);
const packages = readdirSync(folder)
  .filter((file) => file.endsWith(".json"))
  .map((file): Packed => JSON.parse(readFileSync(join(folder, file), "utf8")));

/** What npm asks first of a package: its versions, and where each one is. */
function document(packed: Packed, host: string): unknown {
  const { name, version, manifest, filename, integrity } = packed;
  const dist = { integrity, tarball: `http://${host}/-/${filename}` };
  return {
    name,
    "dist-tags": { latest: version },
    versions: { [version]: { ...manifest, dist } },
  };
}

/** Answers what npm asks of the packages in the folder. */
function serve(request: IncomingMessage, response: ServerResponse): void {
  // npm writes a scope's slash as `%2f`, and nothing else encoded.
  const path = (request.url ?? "").split("?")[0]?.replaceAll(/%2f/gi, "/").slice(1) ?? "";
  const packed = packages.find(({ name }) => name === path);
  if (packed !== undefined) {
    response.setHeader("content-type", "application/json");
    response.end(JSON.stringify(document(packed, request.headers.host ?? "")));
    return;
  }
  const file = join(folder, basename(path));
  if (path.startsWith("-/") && path.endsWith(".tgz") && existsSync(file)) {
    response.end(readFileSync(file));
    return;
  }
  response.writeHead(404).end();
}

const server = createServer((request, response) => {
  if (model !== undefined && request.url?.startsWith(MODEL_PATH)) {
    void passOn(model, request, response);
  } else {
    serve(request, response);
  }
});

// What a client sends to reach a host over TLS through a proxy: `CONNECT host:443`.
server.on("connect", (request, socket, head) => {
  if (request.url !== `${NPM}:${TLS_PORT}`) {
    socket.end("HTTP/1.1 403 Forbidden\r\n\r\n");
    return;
  }
  const outside = connect(TLS_PORT, NPM, () => {
    socket.write("HTTP/1.1 200 Connection Established\r\n\r\n");
    outside.write(head);
    outside.pipe(socket).pipe(outside);
  });
  outside.on("error", () => socket.destroy());
  socket.on("error", () => outside.destroy());
});

server.listen(Number(port));
