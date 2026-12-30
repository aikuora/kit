// The client's types and requests, generated from the platform API that conductor writes from its
// own code, so the two cannot differ; only the token, tool-call, approval and session routes an app
// uses, and the schemas they read and write, including the live text a stream carries.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { defineConfig } from "orval";

const MUTATORS = "src/fetch.ts";
const PLATFORM = new URL("../../../contracts/engine/platform.openapi.json", import.meta.url);
const SEALED = fileURLToPath(
  new URL("../../../contracts/engine/sealed.schema.json", import.meta.url),
);
/** How the platform API refers to the sealed credential's format, which the engine publishes beside
 * it in a folder named `external`; the copy of that format sits beside the API's copy instead. */
const SEALED_AS_PUBLISHED = '"../external/sealed.schema.json"';

export default defineConfig({
  platform: {
    input: {
      target: JSON.parse(
        readFileSync(PLATFORM, "utf8").replaceAll(SEALED_AS_PUBLISHED, JSON.stringify(SEALED)),
      ),
      parserOptions: { externalRefs: { allow: [SEALED] } },
      filters: {
        operationIds: [
          "exchangeToken",
          "revokeToken",
          "requestToolCall",
          "readToolCall",
          "readApproval",
          "answerApproval",
          "openSession",
          "sendMessage",
          "streamSession",
        ],
        schemas: [
          "TokenRequest",
          "IssuedToken",
          "RevokeRequest",
          "TokenError",
          "ToolCallRequest",
          "ToolCallAccepted",
          "ToolCall",
          "Approval",
          "AnswerRequest",
          "SessionRequest",
          "SessionCreated",
          "MessageRequest",
          "MessageAccepted",
          "SessionEvent",
          "SessionEventKind",
          "AnswerTree",
          "InterfaceTree",
          "TreeNode",
          "TreeTravel",
          "TreeAction",
          "ToolFailure",
          "LiveText",
          "Error",
        ],
      },
    },
    output: {
      target: "src/generated/platform.ts",
      client: "fetch",
      mode: "single",
      override: {
        mutator: { path: MUTATORS, name: "platformFetch", extension: ".ts" },
        // The stream's reader takes the raw answer, which it reads as it arrives.
        operations: {
          streamSession: { mutator: { path: MUTATORS, name: "platformStream", extension: ".ts" } },
        },
      },
    },
  },
});
