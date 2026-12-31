// One person who signed in, with their conversation: it talks to the agent as them, and keeps what they
// should see.
import { AnswerRefused, client, exchange, PlatformError, TokenRefused } from "@aikuora/client";
import type { ApprovalState, InterfaceTree, PlatformToken, SessionEvent } from "@aikuora/client";
import type { ScreenAnswer } from "@aikuora/client/react";
import { ResponseBodyError } from "oauth4webapi";

import { renew, setting, SignInOver } from "./sign-in.ts";
import type { Proof } from "./sign-in.ts";

/** The agent's name in your project. */
const AGENT = "assistant";
const MINUTE = 60_000;
const where = { platform: setting("AIKUORA_PLATFORM"), project: setting("AIKUORA_PROJECT") };
const app = { clientId: setting("AIKUORA_CLIENT_ID"), secret: setting("AIKUORA_APP_SECRET") };

/** A write that waits for the person, or a list of them, and the exact effect to show them. */
export interface Waiting {
  readonly approval: string;
  readonly tree: InterfaceTree;
}

/** The writes of a list the person took out. A write alone has none to take out. */
function takenOut({ root }: InterfaceTree, leaves: readonly string[]): string[] | undefined {
  if (root.kind !== "list") return undefined;
  const writes = root.children.filter(({ kind }) => kind === "effect").map(({ id }) => id);
  return writes.filter((id) => !leaves.includes(id));
}

/** Whether the sign-in is over, so only a new one helps. */
export function mustSignIn(error: unknown): boolean {
  if (error instanceof TokenRefused || error instanceof ResponseBodyError) {
    return error.error === "invalid_grant";
  }
  if (error instanceof PlatformError) return error.status === 401;
  return error instanceof SignInOver;
}

/** One thing of the conversation: what the person wrote, what the agent answered, or a notice. */
export type Line =
  | { readonly by: "person" | "app"; readonly text: string }
  | { readonly by: "agent"; readonly answer: ScreenAnswer };

export class Person {
  readonly lines: Line[] = [];
  waiting: Waiting | undefined;
  readonly #aikuora = client({ ...where, token: () => this.#currentToken() });
  #proof: Proof;
  #token: PlatformToken | undefined;
  #session: string | undefined;
  #lastSeen = 0;

  constructor(proof: Proof) {
    this.#proof = proof;
  }

  /** Sends a message, and waits until the agent answers or asks for an approval. */
  async say(text: string): Promise<void> {
    this.#session ??= await this.#aikuora.sessions.open(AGENT);
    await this.#aikuora.send(this.#session, text);
    this.lines.push({ by: "person", text });
    await this.#follow(this.#session);
  }

  /** Answers with the button the person pressed. Of a list, `leaves` are the writes left in it. */
  async answer(
    approval: string,
    button: string,
    version: number,
    leaves: readonly string[],
  ): Promise<void> {
    const waiting = this.waiting;
    if (waiting?.approval !== approval || this.#session === undefined) return;
    // So a second press of the button does nothing.
    this.waiting = undefined;
    try {
      const out = takenOut(waiting.tree, leaves);
      await this.#aikuora.approvals.answer(approval, button, version, out);
    } catch (error) {
      this.waiting = waiting;
      if (!(error instanceof AnswerRefused)) throw error;
      // It may have expired.
      const state = await this.#show(approval);
      if (state === "pending") return;
      this.#note(`Your answer came late. What waited is ${state}.`);
    }
    await this.#follow(this.#session);
  }

  /** Shows what waits, if it still does, and says how it stands. */
  async #show(approval: string): Promise<ApprovalState> {
    const { state, tree } = await this.#aikuora.approvals.read(approval);
    this.waiting = state === "pending" ? { approval, tree } : undefined;
    return state;
  }

  /** Reads what happens, from the last thing seen. */
  async #follow(session: string): Promise<void> {
    for await (const streamed of this.#aikuora.stream(session, this.#lastSeen)) {
      if (streamed.type === "text") continue;
      this.#lastSeen = streamed.event.seq;
      if (await this.#keep(streamed.event.event)) return;
    }
  }

  #note(text: string): void {
    this.lines.push({ by: "app", text });
  }

  /** Keeps what the person should see. True when there is nothing more to wait for. */
  async #keep(event: SessionEvent["event"]): Promise<boolean> {
    switch (event.type) {
      case "answer":
        if (event.text !== "") this.lines.push({ by: "agent", answer: event });
        return false;
      case "tool_waiting":
        this.waiting = { approval: event.approval_id, tree: event.tree };
        // After a no to one list, the lists that came with it no longer wait.
        return (await this.#show(event.approval_id)) === "pending";
      case "script":
        this.#note(`The agent wrote a script:\n${event.text}`);
        return false;
      case "turn_ended":
        if (event.reason !== "answered") this.#note(`The agent stopped: ${event.reason}`);
        return true;
      default:
        if ("state" in event && event.state === "failed") {
          this.#note(`Not done: ${event.error?.code}`);
        }
        return false;
    }
  }

  /** A token that is good for at least a minute. The client asks for it before each call. */
  async #currentToken(): Promise<string> {
    const soon = Date.now() + MINUTE;
    if (this.#token !== undefined && this.#token.expiresAt.getTime() > soon) {
      return this.#token.token;
    }
    if (this.#proof.expiresAt < soon) this.#proof = await renew(this.#proof);
    this.#token = await exchange({ ...where, app, idToken: this.#proof.idToken });
    return this.#token.token;
  }
}
