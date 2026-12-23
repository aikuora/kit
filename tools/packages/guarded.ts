import { isTest, readRepoFile, repoFiles } from "./sources.ts";

/** The code a package ships under `src/`, which the theme's rules guard. */
const GUARDED_SOURCE = /^packages\/ui\/src\//;

/** Where the themes live: the one place a literal color or a brand may be. */
export const THEMES_FOLDER = /^packages\/ui\/src\/themes\//;

const TEXT_EXTENSIONS = [
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".css",
  ".json",
  ".svg",
  ".md",
  ".mdx",
  ".html",
];

/** Every text file the package ships under `src/`, with its text; tests are not shipped. */
export function guardedFiles(root: string): { path: string; text: string }[] {
  return repoFiles(root)
    .filter((path) => GUARDED_SOURCE.test(path) && !isTest(path))
    .filter((path) => TEXT_EXTENSIONS.some((extension) => path.endsWith(extension)))
    .map((path) => ({ path, text: readRepoFile(root, path) }));
}

/** Every file under `src/`, text or not, for what its path says. */
export function guardedPaths(root: string): string[] {
  return repoFiles(root).filter((path) => GUARDED_SOURCE.test(path));
}
