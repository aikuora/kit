import { describe, expect, it } from "vite-plus/test";

import { isAllowed, isPackageManifest, judgeLicenses, toReport } from "./licenses.ts";
import { CheckError } from "./violation.ts";

describe("isPackageManifest", () => {
  it("takes the manifest of a package in packages/ or of an SDK in sdks/", () => {
    expect(isPackageManifest("packages/ui/package.json")).toBe(true);
    expect(isPackageManifest("sdks/typescript/sdk/package.json")).toBe(true);
    expect(isPackageManifest("sdks/typescript/client/package.json")).toBe(true);
  });

  it("leaves out the root's devtools, a package's docs, an SDK's test fixtures and the examples", () => {
    expect(isPackageManifest("package.json")).toBe(false);
    expect(isPackageManifest("packages/ui/docs/package.json")).toBe(false);
    expect(isPackageManifest("sdks/typescript/sdk/test/fixtures/notes/package.json")).toBe(false);
    expect(isPackageManifest("examples/notes/aikuora/package.json")).toBe(false);
  });
});

describe("isAllowed", () => {
  it("allows a license of the list", () => {
    expect(isAllowed("MIT")).toBe(true);
    expect(isAllowed("Apache-2.0 WITH LLVM-exception")).toBe(true);
  });

  it("refuses a license outside the list", () => {
    expect(isAllowed("GPL-3.0-only")).toBe(false);
    expect(isAllowed("OFL-1.1")).toBe(false);
  });

  it("allows a choice when one alternative is allowed", () => {
    expect(isAllowed("(MIT OR GPL-3.0-only)")).toBe(true);
  });

  it("refuses a combination when one part is outside the list", () => {
    expect(isAllowed("(MIT AND GPL-3.0-only)")).toBe(false);
    expect(isAllowed("MIT AND ISC")).toBe(true);
  });
});

describe("judgeLicenses", () => {
  it("reports each dependency whose license is outside the list, at the package's manifest", () => {
    const violations = judgeLicenses("packages/ui/package.json", {
      MIT: [{ name: "clsx", versions: ["2.1.1"] }],
      "GPL-3.0-only": [{ name: "copyleft", versions: ["1.0.0"] }],
    });
    expect(violations).toEqual([
      {
        path: "packages/ui/package.json",
        line: 0,
        rule: "licenses",
        message: "copyleft@1.0.0 carries GPL-3.0-only, outside the allowed licenses",
      },
    ]);
  });

  it("lets the two font packages carry the font license and no other package", () => {
    const violations = judgeLicenses("packages/ui/package.json", {
      "OFL-1.1": [
        { name: "@fontsource/fragment-mono", versions: ["5.3.1"] },
        { name: "other-font", versions: ["1.0.0"] },
      ],
    });
    expect(violations.map((violation) => violation.message)).toEqual([
      "other-font@1.0.0 carries OFL-1.1, outside the allowed licenses",
    ]);
  });

  it("passes a package with no production dependency", () => {
    expect(judgeLicenses("packages/ui/package.json", {})).toEqual([]);
  });
});

describe("toReport", () => {
  it("keeps pnpm's report as it is", () => {
    const report = { MIT: [{ name: "clsx", versions: ["2.1.1"], license: "MIT" }] };
    expect(toReport(report, "@aikuora/ui")).toEqual(report);
  });

  it("refuses an output that is not pnpm's report", () => {
    expect(() => toReport([], "@aikuora/ui")).toThrow(CheckError);
    expect(() => toReport({ MIT: [{ name: "clsx" }] }, "@aikuora/ui")).toThrow(CheckError);
  });
});
