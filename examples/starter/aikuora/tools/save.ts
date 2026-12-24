// What the agent can do: take `{"text": ...}` and ask the records system to keep it. Your code
// makes the call, and it leaves only once a person approved that exact text.
import { tool } from "@aikuora/sdk";
import { z } from "zod/mini";

import { records } from "../connectors/records.ts";

const CREATED = 201;

export const save = tool({
  name: "save",
  description: "Saves a record with the given text",
  input: z.object({ text: z.string().check(z.minLength(1)) }),
  uses: [records.create],
  run: async ({ text }, call) => {
    const answer = call(records.create, { body: { text } });
    if (answer.status !== CREATED) {
      throw `the records system answered ${answer.status}`;
    }
    return { saved: text };
  },
});
