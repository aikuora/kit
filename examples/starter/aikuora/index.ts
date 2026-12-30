// The project's entry, its package.json `main`: the tools and the agents it deploys. A connector
// is deployed when a listed tool uses it.
import { project } from "@aikuora/sdk";

import { assistant } from "./agents/assistant.ts";
import { listSales } from "./tools/list-sales.ts";
import { save } from "./tools/save.ts";

export default project({ tools: [save, listSales], agents: [assistant] });
