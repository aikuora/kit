import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { extname, join, normalize } from "node:path";

/** The path the documentation is served under, as it is on the site that hosts it. */
export const BASE = "/ui/";

const TYPES: Record<string, string> = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
};

function fileFor(root: string, pathname: string): string | null {
  const file = normalize(join(root, decodeURIComponent(pathname.slice(BASE.length))));
  const candidates = [file, join(file, "index.html")];
  const found = candidates.find(
    (candidate) => existsSync(candidate) && statSync(candidate).isFile(),
  );
  return file.startsWith(root) && found !== undefined ? found : null;
}

export interface Served {
  origin: string;
  /** Every path that was asked for outside `BASE`, where a host serving the site under it has nothing. */
  outside: string[];
  close: () => Promise<void>;
}

/** Serves the static build of the documentation under `/ui/` on a port of its own. */
export async function serve(root: string): Promise<Served> {
  const outside: string[] = [];
  const server = createServer((request, response) => {
    const { pathname } = new URL(request.url ?? "/", "http://localhost");
    const file = pathname.startsWith(BASE) ? fileFor(root, pathname) : null;
    if (file === null) {
      if (!pathname.startsWith(BASE)) {
        outside.push(pathname);
      }
      response.writeHead(404).end("not found");
      return;
    }
    response.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" });
    createReadStream(file).pipe(response);
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  const { port } = server.address() as AddressInfo;
  return {
    origin: `http://127.0.0.1:${port}`,
    outside,
    close: () => new Promise((done) => server.close(() => done())),
  };
}
