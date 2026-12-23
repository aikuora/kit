// The deploy end-to-end test's project, with one tool, `add_note`.
import { project } from "@aikuora/sdk";

import { addNote } from "./tools/add-note.ts";

export default project({ tools: [addNote] });
