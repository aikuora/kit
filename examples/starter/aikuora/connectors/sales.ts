// A second system, that your tools only read: a shop's sales. While you try the project, the small
// server in `systems/sales/` answers it. Point `host` at your own when you have one.
import { connector } from "@aikuora/sdk";

export const sales = connector({
  name: "sales",
  host: "sales.example",
  credential: { kind: "bearer" },
  endpoints: {
    // A read waits for no one.
    list: { method: "GET", path: "/sales", effect: "read" },
  },
});
