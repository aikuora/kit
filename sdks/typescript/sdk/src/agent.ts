// What an agent declares: what it is for, its instructions, the model it runs on, the tools it may
// use and the components it may show, each by object, so a reference to anything undeclared does not type-check.

import { componentManifest } from "./component.ts";
import type { Component } from "./component.ts";
import type {
  Agent as AgentManifest,
  Component as ComponentManifest,
  Model as ModelManifest,
  Provider as ProviderManifest,
} from "./generated/project.ts";
import type { Model } from "./model.ts";
import { once } from "./names.ts";
import type { Provider } from "./provider.ts";
import type { Tool } from "./tool.ts";

/** An agent as the builder writes it. */
export interface AgentDeclaration {
  readonly name: string;
  readonly description: string;
  readonly instructions: string;
  readonly model: Model;
  readonly tools: readonly Tool[];
  /** Whether the model may write Python scripts that call those tools; it may not by default. */
  readonly scripts?: boolean;
  /** The app's own parts it may show; with none, it still answers with tables and records. */
  readonly components?: readonly Component[];
}

/** A declared agent, ready to be listed in a project. */
export interface Agent {
  readonly name: string;
  readonly description: string;
  readonly instructions: string;
  readonly model: Model;
  readonly tools: readonly Tool[];
  readonly scripts: boolean | undefined;
  readonly components: readonly Component[] | undefined;
}

/** Declares an agent. Its fields are read only when the platform asks for the manifest. */
export function agent(declaration: AgentDeclaration): Agent {
  return Object.freeze({
    get name() {
      return declaration.name;
    },
    get description() {
      return declaration.description;
    },
    get instructions() {
      return declaration.instructions;
    },
    get model() {
      return declaration.model;
    },
    get tools() {
      return declaration.tools;
    },
    get scripts() {
      return declaration.scripts;
    },
    get components() {
      return declaration.components;
    },
  });
}

/** The agents of a project with the models they run on, those models' providers and the components
 * they show, if any does, since an engine that knows no components refuses a version that names them. */
export interface Agents {
  readonly providers: ProviderManifest[];
  readonly models: ModelManifest[];
  readonly agents: AgentManifest[];
  readonly components?: ComponentManifest[];
}

/**
 * The manifest's agents, its models and components found through them and its providers found through
 * those, each declaration once however many refer to it. Two models, providers or agents with one
 * name, and a tool the project does not list, are written as they are, since a component's manifest cannot fail with a reason:
 * the platform refuses the version, naming them. A tool offered in place of a listed one of its
 * name, and a second component of one name, are refused here, since an agent's manifest names them
 * only and could not show the two apart.
 */
export function agentsManifest(
  declared: readonly Agent[],
  listed: ReadonlyMap<string, Tool>,
): Agents {
  const models: Model[] = [];
  const providers: Provider[] = [];
  const components = new Map<string, Component>();
  const agents = declared.map((each) => {
    const used = each.model;
    if (!models.includes(used)) models.push(used);
    if (!providers.includes(used.provider)) providers.push(used.provider);
    const tools = each.tools.map((offered) => {
      const known = listed.get(offered.name);
      if (known !== undefined && known !== offered) {
        throw `two tools are named ${offered.name}`;
      }
      return offered.name;
    });
    const { name, description, instructions, scripts } = each;
    const shown = (each.components ?? []).map((shows) => {
      once(components, "components", shows);
      return shows.name;
    });
    const manifest = { name, description, instructions, model: used.name, tools };
    return {
      ...manifest,
      ...(scripts === undefined ? {} : { scripts }),
      ...(shown.length === 0 ? {} : { components: shown }),
    };
  });
  return {
    providers: providers.map((each) => ({ name: each.name, kind: each.kind })),
    models: models.map(modelManifest),
    agents,
    ...(components.size === 0
      ? {}
      : { components: [...components.values()].map(componentManifest) }),
  };
}

function modelManifest(declared: Model): ModelManifest {
  const manifest: ModelManifest = {
    name: declared.name,
    provider: declared.provider.name,
    id: declared.id,
  };
  const { reasoning, output } = declared;
  return {
    ...manifest,
    ...(reasoning === undefined ? {} : { reasoning }),
    ...(output === undefined ? {} : { output }),
  };
}
