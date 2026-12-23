// A project with one tool, bundled by the build's test.
import { project } from "@aikuora/sdk";

import { addNote } from "./tools/add-note.ts";

export default project({ tools: [addNote] });
