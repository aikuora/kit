// GitHub's API. The project admin enters the bearer credential through a governance client; no
// tool ever sees it.
import { connector } from "@aikuora/sdk";

export const github = connector({
  name: "github",
  host: "api.github.com",
  credential: { kind: "bearer" },
  endpoints: {
    user: { method: "GET", path: "/user", effect: "read" },
  },
});
