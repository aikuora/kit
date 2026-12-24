// The system your tools call: its address and the calls they may make to it. This one does not
// exist: `.example` is a name nobody can register, so nothing here reaches a real system. Point
// `host` at your own when you have one. Its key is entered apart, and no tool ever sees it.
import { connector } from "@aikuora/sdk";

export const records = connector({
  name: "records",
  host: "records.example",
  credential: { kind: "bearer" },
  endpoints: {
    // A write waits for a person's approval, who sees its facts: here, the exact text it sends.
    create: { method: "POST", path: "/records", effect: "write", facts: { text: { in: "body" } } },
  },
});
