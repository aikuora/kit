import { spawnSync } from "node:child_process";

import { readRepoFile, repoFiles } from "./sources.ts";
import { CheckError, type Violation } from "./violation.ts";

export const RULE = "licenses";

/** The licenses a library may carry to ship inside a published package, as the standards list them. */
const ALLOWED = new Set([
  "MIT",
  "MIT-0",
  "Apache-2.0",
  "Apache-2.0 WITH LLVM-exception",
  "BSD-2-Clause",
  "BSD-3-Clause",
  "ISC",
  "0BSD",
  "Zlib",
  "Unicode-3.0",
  "CC0-1.0",
  "BSL-1.0",
  "Unlicense",
  "MPL-2.0",
]);

/**
 * Font files a package ships as data, never linked into code, under the SIL Open Font License, which
 * the list above does not name; only these packages, under only that license, may carry it.
 */
const FONT_LICENSE = "OFL-1.1";
const FONT_PACKAGES = new Set(["@fontsource-variable/hanken-grotesk", "@fontsource/fragment-mono"]);

/** A dependency as `pnpm licenses list --json` reports it, grouped under its license. */
interface Reported {
  name: string;
  versions: string[];
}
export type LicenseReport = Record<string, Reported[]>;

/**
 * Whether an SPDX expression lets the library ship: one alternative of an `OR` whose every part of
 * an `AND` is allowed.
 */
export function isAllowed(expression: string): boolean {
  const plain = expression.replaceAll(/[()]/g, "").trim();
  return plain
    .split(/\s+OR\s+/)
    .some((alternative) =>
      alternative.split(/\s+AND\s+/).every((part) => ALLOWED.has(part.trim())),
    );
}

/** Every production dependency of a published package whose license is outside the list. */
export function judgeLicenses(manifest: string, report: LicenseReport): Violation[] {
  return Object.entries(report)
    .flatMap(([license, dependencies]) =>
      isAllowed(license) ? [] : dependencies.map((dependency) => [license, dependency] as const),
    )
    .filter(([license, dependency]) => !isFont(license, dependency.name))
    .map(([license, dependency]) => ({
      path: manifest,
      line: 0,
      rule: RULE,
      message: `${dependency.name}@${dependency.versions.join(", ")} carries ${license}, outside the allowed licenses`,
    }));
}

function isFont(license: string, name: string): boolean {
  return license === FONT_LICENSE && FONT_PACKAGES.has(name);
}

/**
 * Where the repository's npm packages keep their manifests: `packages/<name>/` and
 * `sdks/<language>/<name>/`.
 */
const PACKAGE_MANIFEST = /^(packages\/[^/]+|sdks\/[^/]+\/[^/]+)\/package\.json$/;

/** Whether `path` is the manifest of one of the repository's npm packages, published or private. */
export function isPackageManifest(path: string): boolean {
  return PACKAGE_MANIFEST.test(path);
}

/** The manifests of the packages the repository publishes: those not marked private. */
function publishedManifests(root: string): { manifest: string; name: string }[] {
  return repoFiles(root)
    .filter((path) => isPackageManifest(path))
    .flatMap((manifest) => {
      const parsed: unknown = JSON.parse(readRepoFile(root, manifest));
      if (typeof parsed !== "object" || parsed === null || !("name" in parsed)) {
        throw new CheckError(`${manifest} has no name`);
      }
      const isPrivate = "private" in parsed && parsed.private === true;
      return isPrivate ? [] : [{ manifest, name: String(parsed.name) }];
    });
}

function licenseReport(root: string, name: string): LicenseReport {
  const listed = spawnSync("pnpm", ["--filter", name, "licenses", "list", "--prod", "--json"], {
    cwd: root,
    encoding: "utf8",
  });
  if (listed.status !== 0) {
    throw new CheckError(`pnpm cannot list the licenses of ${name}: ${listed.stderr.trim()}`);
  }
  return toReport(JSON.parse(listed.stdout), name);
}

/** pnpm's `--json` output, checked: a license names a list of dependencies with their versions. */
export function toReport(value: unknown, name: string): LicenseReport {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new CheckError(`pnpm's license list of ${name} is not an object`);
  }
  return Object.fromEntries(
    Object.entries(value).map(([license, dependencies]) => {
      if (!Array.isArray(dependencies) || !dependencies.every(isReported)) {
        throw new CheckError(`pnpm's license list of ${name} has an unexpected ${license} entry`);
      }
      return [license, dependencies];
    }),
  );
}

function isReported(value: unknown): value is Reported {
  return (
    typeof value === "object" &&
    value !== null &&
    "name" in value &&
    typeof value.name === "string" &&
    "versions" in value &&
    Array.isArray(value.versions) &&
    value.versions.every((version: unknown) => typeof version === "string")
  );
}

export function run(root: string): Violation[] {
  return publishedManifests(root).flatMap(({ manifest, name }) =>
    judgeLicenses(manifest, licenseReport(root, name)),
  );
}
