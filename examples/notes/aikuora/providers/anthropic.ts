// The model provider the agent runs on: Anthropic's Messages API, at its own address. A project
// admin enters its key through a governance client; the project never holds it.
import { provider } from "@aikuora/sdk";

export const anthropic = provider({ name: "anthropic", kind: "anthropic" });
