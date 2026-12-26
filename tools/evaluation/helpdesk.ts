// The request's helpdesk: it answers as the request says, and remembers each ticket it was asked to
// open, so what a project really sent is read here and not from what the project says.

import { createServer } from "node:http";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";

const CREATED = 201;

export class Helpdesk {
  /** The body of each write received, as it came. */
  readonly writes: unknown[] = [];
  readonly #server: Server;

  private constructor() {
    this.#server = createServer((request, response) => {
      let text = "";
      request.setEncoding("utf8").on("data", (chunk: string) => {
        text += chunk;
      });
      request.on("end", () => {
        response.setHeader("content-type", "application/json");
        if (request.method === "GET") return response.end(JSON.stringify(this.writes));
        const known = request.method === "POST" && request.url === "/tickets";
        this.writes.push(known ? read(text) : `${request.method} ${request.url} ${text}`);
        response.writeHead(known ? CREATED : 404).end(text);
      });
    });
  }

  /** Listens on every address of this machine, since a container reaches it by another than this one. */
  static async open(): Promise<Helpdesk> {
    const helpdesk = new Helpdesk();
    helpdesk.#server.listen(0, "0.0.0.0");
    await new Promise((ready) => helpdesk.#server.once("listening", ready));
    return helpdesk;
  }

  get address(): string {
    return `http://localhost:${(this.#server.address() as AddressInfo).port}`;
  }

  close(): void {
    this.#server.close();
    this.#server.closeAllConnections();
  }
}

/** A body as JSON, or as the text it is. */
function read(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}
