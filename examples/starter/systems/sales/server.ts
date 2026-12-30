// The sales API the connector `sales` calls, for trying the project on one machine: `GET /sales` lists
// every sale, only to a request that carries its key. `aikuora dev` starts it and gives it the key and
// where to listen.

import { createServer } from "node:http";
import type { IncomingMessage } from "node:http";

import { SALES } from "./sales.ts";

const { HOST, PORT, SALES_API_KEY: key } = process.env;
if (HOST === undefined || PORT === undefined || !key) {
  throw new Error("HOST, PORT and SALES_API_KEY must be set, as `aikuora dev` sets them");
}

/** What a request gets: its status, and its body as JSON. */
function answerTo({ url, method, headers }: IncomingMessage): [number, unknown] {
  if (headers.authorization !== `Bearer ${key}`) return [401, { error: "wrong key" }];
  return method === "GET" && url === "/sales" ? [200, SALES] : [404, { error: "not found" }];
}

const server = createServer((request, response) => {
  const [status, body] = answerTo(request);
  response.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify(body));
});
server.listen(Number(PORT), HOST, () => console.log("The sales API is up", server.address()));
