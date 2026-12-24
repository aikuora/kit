// A small npm registry that only reads: it serves the packages in the folder it is given, one version
// each, so an agent installs this commit's packages with the usual command. It runs in a container,
// with Node alone.

import { existsSync, readFileSync, readdirSync } from "node:fs";
import { createServer } from "node:http";
import { basename, join } from "node:path";

import type { Packed } from "./packages.ts";

const [folder = "", port = ""] = process.argv.slice(2);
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

createServer((request, response) => {
  const path = decodeURIComponent((request.url ?? "").split("?")[0] ?? "").slice(1);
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
}).listen(Number(port));
