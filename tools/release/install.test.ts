import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vite-plus/test";

import { cuts, Machine, script } from "./github.ts";

const INSTALL = script("install.sh");
const NEWEST = "releases?per_page=100&page=1";

let machine: Machine;

beforeEach(() => {
  machine = new Machine();
});

afterEach(() => {
  machine.remove();
});

function nothingChanged(): void {
  expect(readdirSync(machine.home)).toEqual(["project"]);
  expect(readdirSync(machine.project)).toEqual([]);
}

describe("install.sh", () => {
  it("installs the command and writes nothing in the folder", () => {
    machine.releases([{ tag: "cli-v0.2.0" }]);
    machine.installer("0.2.0");
    expect(machine.pipe(INSTALL).status).toBe(0);
    expect(machine.installed()).toBe("aikuora 0.2.0");
    expect(readdirSync(machine.project)).toEqual([]);
  });

  it("passes over newer releases of other packages, drafts and prereleases", () => {
    machine.releases([
      { tag: "ui-v9.0.0" },
      { tag: "cli-v0.5.0", draft: true },
      { tag: "cli-v0.4.0", prerelease: true },
      { tag: "cli-v0.4.0-rc.1" },
      { tag: "cli-v0.3.0", notes: 'It says "tag_name": "cli-v8.0.0", "draft": false.' },
      { tag: "cli-v0.2.0" },
    ]);
    machine.installer("0.3.0");
    expect(machine.pipe(INSTALL).status).toBe(0);
    expect(machine.installed()).toBe("aikuora 0.3.0");
  });

  it("takes the highest version, by its numbers", () => {
    machine.releases([{ tag: "cli-v0.9.1" }, { tag: "cli-v0.10.0" }, { tag: "cli-v0.9.0" }]);
    machine.installer("0.10.0");
    machine.pipe(INSTALL);
    expect(machine.installed()).toBe("aikuora 0.10.0");
  });

  it("looks in the next page when the first has only other packages", () => {
    machine.releases([{ tag: "ui-v0.4.0" }]);
    machine.releases([{ tag: "cli-v0.2.0" }], 2);
    machine.installer("0.2.0");
    machine.pipe(INSTALL);
    expect(machine.installed()).toBe("aikuora 0.2.0");
  });

  it("leaves the newer one when it runs again", () => {
    for (const version of ["0.2.0", "0.3.0"]) {
      machine.releases([{ tag: `cli-v${version}` }]);
      machine.installer(version);
      expect(machine.pipe(INSTALL).status).toBe(0);
    }
    expect(machine.installed()).toBe("aikuora 0.3.0");
  });

  it("changes nothing when only drafts and other packages are there", () => {
    machine.releases([{ tag: "ui-v0.4.0" }, { tag: "cli-v0.5.0", draft: true }]);
    machine.releases([], 2);
    const { status, stderr } = machine.pipe(INSTALL);
    expect(status).toBe(1);
    expect(stderr).toContain("no published release");
    nothingChanged();
  });

  it("says there is no network", () => {
    machine.disconnect();
    const { status, stderr } = machine.pipe(INSTALL);
    expect(status).toBe(1);
    expect(stderr).toContain("Check your network");
    nothingChanged();
  });

  it.each(["403", "429"])("says GitHub's limit was reached on a %s", (code) => {
    machine.answer(`api.github.com/repos/aikuora/kit/${NEWEST}`, "", code);
    const { status, stderr } = machine.pipe(INSTALL);
    expect(status).toBe(1);
    expect(stderr).toContain("Try again in an hour");
    nothingChanged();
  });

  it("does not run an installer that arrived in half", () => {
    machine.releases([{ tag: "cli-v0.2.0" }]);
    const installer = `touch "$HOME/ran"\n${"# the rest\n".repeat(50)}`;
    const address = "github.com/aikuora/kit/releases/download/cli-v0.2.0/aikuora-installer.sh";
    machine.answer(address, installer, "cut");
    const { status, stderr } = machine.pipe(INSTALL);
    expect(status).toBe(1);
    expect(stderr).toContain("the download was cut");
    nothingChanged();
  });

  it("fails when the installer does", () => {
    machine.releases([{ tag: "cli-v0.2.0" }]);
    const address = "github.com/aikuora/kit/releases/download/cli-v0.2.0/aikuora-installer.sh";
    machine.answer(address, "echo checksum mismatch >&2; exit 1");
    const { status, stderr } = machine.pipe(INSTALL);
    expect(status).toBe(1);
    expect(stderr).toContain("checksum mismatch");
  });

  describe("on a machine without sha256sum", () => {
    const basics = "sh mktemp rm mkdir chmod cat tr sed awk sort tail head wc".split(" ");
    const address = "github.com/aikuora/kit/releases/download/cli-v0.2.0/aikuora-installer.sh";

    beforeEach(() => {
      machine.releases([{ tag: "cli-v0.2.0" }]);
      machine.answer(address, 'printf abc > "$HOME/abc"; sha256sum -b "$HOME/abc" > "$HOME/sum"');
    });

    it("gives the installer one made of shasum", () => {
      const path = machine.programs([...basics, "shasum"]);
      expect(machine.pipe(INSTALL, machine.project, path).status).toBe(0);
      const sum = createHash("sha256").update("abc").digest("hex");
      expect(readFileSync(join(machine.home, "sum"), "utf8")).toContain(sum);
    });

    it("changes nothing when it has no shasum either", () => {
      const { status, stderr } = machine.pipe(INSTALL, machine.project, machine.programs(basics));
      expect(status).toBe(1);
      expect(stderr).toContain("sha256sum or shasum");
      nothingChanged();
    });
  });

  it("does nothing when its own download is cut at any line", () => {
    machine.releases([{ tag: "cli-v0.2.0" }]);
    machine.installer("0.2.0");
    for (const half of cuts(INSTALL)) {
      machine.pipe(half);
    }
    nothingChanged();
  });
});
