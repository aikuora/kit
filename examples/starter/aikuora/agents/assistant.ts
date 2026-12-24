// The agent you talk to: the model it runs on, what it is told, and the tools it may use. The
// provider's key is entered apart, and is never in this code.
import { agent, model, provider } from "@aikuora/sdk";

import { save } from "../tools/save.ts";

const anthropic = provider({ name: "anthropic", kind: "anthropic" });

const standard = model({ name: "standard", provider: anthropic, id: "claude-opus-5-5" });

const INSTRUCTIONS = `You keep the user's records.
When the user asks you to save something, save it as one record, in the user's own words.
Saving waits for a person to approve it: say plainly when it was rejected or failed.
Answer briefly.`;

export const assistant = agent({
  name: "assistant",
  description: "Saves the user's records",
  instructions: INSTRUCTIONS,
  model: standard,
  tools: [save],
});
