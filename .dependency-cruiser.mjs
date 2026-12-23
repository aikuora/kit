// The module boundaries of every package in packages/, checked by dependency-cruiser over each
// package's src/.
// A rule here fails the `boundaries` task with the rule's name and the import that broke it.
const COMPONENTS = "^packages/ui/src/components/";
const SHELL = "^packages/sites/src/shell/";

/** @type {import('dependency-cruiser').IConfiguration} */
export default {
  forbidden: [
    {
      name: "no-circular",
      comment: "A cycle makes two modules one; split what both need into a third.",
      severity: "error",
      from: {},
      to: { circular: true },
    },
    {
      name: "knows-nothing-about-the-engine",
      comment:
        "A package in packages/ knows nothing about the engine: it never imports the engine's SDKs, @aikuora/sdk and @aikuora/client, whether the import keeps its bare name or resolves to their folders in sdks/.",
      severity: "error",
      from: { path: "^packages/[^/]+/src/" },
      to: { path: ["(^|/)@aikuora/(sdk|client)(/|$)", "^sdks/[^/]+/(sdk|client)/"] },
    },
    {
      name: "component-through-its-index",
      comment: "A component reaches another only through that component's index.ts.",
      severity: "error",
      from: { path: `${COMPONENTS}([^/]+)/` },
      to: {
        path: `${COMPONENTS}[^/]+/`,
        pathNot: [`${COMPONENTS}$1/`, `${COMPONENTS}[^/]+/index\\.ts$`],
      },
    },
    {
      name: "shell-is-plain-react",
      comment:
        "@aikuora/sites' shell imports only React, @aikuora/ui and its own files, so any site's framework can use it: never TanStack, another framework or the docs entry, the one part built on TanStack Start.",
      severity: "error",
      from: { path: SHELL, pathNot: ["\\.test\\.tsx?$"] },
      to: {
        pathNot: [
          SHELL,
          "^packages/ui/",
          // pnpm's store holds each package at `node_modules/.pnpm/<name>@<version>/node_modules/<name>/`.
          "(^|/)node_modules/(react|react-dom|@types/react|@types/react-dom|@aikuora/ui)/",
          // @aikuora/ui resolves to its built files: before they exist, in a clean clone or while a
          // build rewrites them, the import keeps its bare name.
          "^@aikuora/ui(/|$)",
        ],
      },
    },
    {
      name: "ships-no-devtool",
      comment: "Code a package ships imports only its dependencies and peer dependencies.",
      severity: "error",
      from: {
        path: "^packages/[^/]+/src/",
        pathNot: ["\\.test\\.tsx?$", "^packages/[^/]+/src/testing/"],
      },
      // A peer dependency is also a dev dependency, so the package can be tested against it.
      to: { dependencyTypes: ["npm-dev"], dependencyTypesNot: ["npm-peer", "npm"] },
    },
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: "tsconfig.json" },
    enhancedResolveOptions: {
      exportsFields: ["exports"],
      conditionNames: ["import", "types", "default"],
    },
  },
};
