// A part of your app that the agent may show: one sale. `apps/web/page.ts` draws it, and the engine
// checks its data before the app gets it. An app with no part of this name draws a plain record.
import { component } from "@aikuora/sdk";
import { z } from "zod/mini";

export const sale = component({
  name: "sale",
  description:
    "One sale of the shop. Use it to talk about one sale in particular, never for several.",
  data: z.object({
    id: z.number(),
    day: z.iso.date(),
    product: z.string(),
    city: z.string(),
    units: z.number(),
    cents: z.number(),
  }),
});
