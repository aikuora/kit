import { expect, it } from "vite-plus/test";

import { Helpdesk } from "./helpdesk.ts";

it("remembers each write as it came, and any that the request does not name", async () => {
  const helpdesk = await Helpdesk.open();
  const send = (method: string, path: string, body: string) =>
    fetch(`${helpdesk.address}${path}`, { method, body });
  const ticket = { subject: "The lift is stuck", urgency: "right away" };
  const opened = await send("POST", "/tickets", JSON.stringify(ticket));
  expect([opened.status, await opened.json()]).toEqual([201, ticket]);
  expect((await send("DELETE", "/tickets/1", "")).status).toBe(404);
  await send("POST", "/tickets", "not JSON");
  expect(helpdesk.writes).toEqual([ticket, "DELETE /tickets/1 ", "not JSON"]);
  expect(await (await fetch(`${helpdesk.address}/tickets`)).json()).toHaveLength(3);
  helpdesk.close();
});
