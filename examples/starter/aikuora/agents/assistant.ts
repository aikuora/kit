// The agent you talk to: the model it runs on, what it is told, the tools it may use and the parts of
// your app it may show. The
// provider's key is entered apart, and is never in this code.
import { agent, model, provider } from "@aikuora/sdk";

import { sale } from "../components/sale.ts";
import { listSales } from "../tools/list-sales.ts";
import { save } from "../tools/save.ts";

const anthropic = provider({ name: "anthropic", kind: "anthropic" });

const standard = model({ name: "standard", provider: anthropic, id: "claude-opus-5-5" });

const INSTRUCTIONS = `You keep the user's records, and answer about the shop's sales.
When the user asks you to save something, save it as one record, in the user's own words.
Saving waits for a person to approve it: say plainly when it was rejected or failed.
To save several, write one script that asks for them with \`together\`, so the user answers once.
To add up, count or compare sales, write one script that reads the months it needs.
Show several sales as a table, and one sale with its own part.
Answer briefly.`;

export const assistant = agent({
  name: "assistant",
  description: "Saves the user's records, and answers about the sales",
  instructions: INSTRUCTIONS,
  model: standard,
  tools: [save, listSales],
  // The model may write a Python script that calls these tools, and gets only what it returns. The
  // writes a script asks for with `together` wait in one list, which a person answers once.
  scripts: true,
  // It answers with tables and records by itself; this is a part only your app has.
  components: [sale],
});
