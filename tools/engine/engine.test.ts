import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { afterEach, describe, expect, it } from "vite-plus/test";

const SCRIPT = fileURLToPath(new URL("engine.sh", import.meta.url));
const CONTRACT = '{"openapi": "3.1.0"}\n';
const COPIES = { "platform.openapi.json": CONTRACT };

const roots: string[] = [];

afterEach(() => {
  for (const root of roots.splice(0)) {
    rmSync(root, { recursive: true, force: true });
  }
});

/** A repository holding the script, the given copies and the given files of the checkout. */
function repository(copies: Record<string, string>, pinned: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), "engine-test-"));
  roots.push(root);
  mkdirSync(join(root, "tools/engine"), { recursive: true });
  copyFileSync(SCRIPT, join(root, "tools/engine/engine.sh"));
  write(join(root, "contracts/engine"), copies);
  write(join(root, "target/engine/contracts/external"), pinned);
  return root;
}

function write(folder: string, files: Record<string, string>): void {
  mkdirSync(folder, { recursive: true });
  for (const [name, text] of Object.entries(files)) {
    writeFileSync(join(folder, name), text);
  }
}

function contracts(root: string): { status: number | null; stderr: string } {
  return spawnSync("sh", [join(root, "tools/engine/engine.sh"), "contracts"], {
    encoding: "utf8",
  });
}

describe("engine.sh contracts", () => {
  it("passes copies equal to the checkout's files", () => {
    const root = repository(COPIES, { ...COPIES, "deploy.openapi.json": CONTRACT });
    expect(contracts(root).status).toBe(0);
  });

  it("fails on one changed byte, naming the copy", () => {
    const changed = { "platform.openapi.json": CONTRACT.replace("3.1.0", "3.1.1") };
    const result = contracts(repository(changed, COPIES));
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("contracts/engine/platform.openapi.json: differs");
  });

  it("compares the Compose file with the one the engine runs from, and not the release's list", () => {
    const copies = { ...COPIES, "compose.yaml": "services: {}\n", "images.json": "{}\n" };
    const root = repository(copies, COPIES);
    expect(contracts(root).stderr).toContain("contracts/engine/compose.yaml: the engine at");
    write(join(root, "target/engine/deploy/dev"), { "compose.yaml": copies["compose.yaml"] });
    expect(contracts(root).status).toBe(0);
  });

  it("fails on a copy of a file the checkout lacks", () => {
    const result = contracts(repository({ "sealed.schema.json": CONTRACT }, COPIES));
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("contracts/engine/sealed.schema.json: the engine at");
  });

  it("fails with no copy at all", () => {
    const result = contracts(repository({}, COPIES));
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("contracts/engine holds no copy");
  });

  it("fails before the checkout exists", () => {
    const root = repository(COPIES, {});
    rmSync(join(root, "target"), { recursive: true });
    const result = contracts(root);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("target/engine holds no contracts");
  });
});
