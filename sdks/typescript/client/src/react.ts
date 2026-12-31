// `@aikuora/client/react`: `<Screen>`, which draws an answer (`screen.ts`), and `<Tree>`, which draws
// an interface tree the platform gave the app, each node with the
// app's own component for its kind, so the app chooses the whole look and the tree only says what
// is shown. Every value reaches those components as data, which React draws as text, never as
// markup, and an action's component answers through `onAct` with its node and the tree's version.

import { createElement, useState } from "react";
import type { ComponentType, ReactElement, ReactNode } from "react";

import { isWholeList } from "./list.ts";

export { Screen } from "./screen.ts";
export type {
  ScreenAnswer,
  ScreenCollectionProps,
  ScreenComponents,
  ScreenHolderProps,
  ScreenKinds,
  ScreenProps,
  ScreenTextProps,
  ScreenValue,
  ScreenValueProps,
} from "./screen.ts";

interface Node {
  readonly id: string;
  readonly children?: readonly TreeNode[];
}

/** The call a tool asks to make: its tool, the connector and host it reaches, and its request. */
export interface EffectNode extends Node {
  readonly kind: "effect";
  readonly tool: string;
  readonly connector: string;
  readonly host: string;
  readonly method: string;
  readonly path: string;
  /** Whether it changes something outside, rather than only reading. */
  readonly write: boolean;
}

/**
 * A value the call sends, by its name, where it travels, and its value as it will leave: any JSON
 * value, as the platform API's contract has it, so a tree `@aikuora/client` read is drawn as
 * it is.
 */
export interface FactNode extends Node {
  readonly kind: "fact";
  readonly name: string;
  readonly in: "body" | "query" | "path";
  readonly value: unknown;
}

/** A text the project's developers wrote. */
export interface TextNode extends Node {
  readonly kind: "text";
  readonly text: string;
}

/** An answer the person may give. */
export interface ActionNode extends Node {
  readonly kind: "action";
  readonly action: "approve" | "reject";
}

/**
 * Several calls answered together: which list it is and of how many, how many calls it holds and how
 * many all of them hold. Its children are the tool's description, each call and both answers.
 */
export interface ListNode extends Node {
  readonly kind: "list";
  readonly number: number;
  readonly of: number;
  readonly count: number;
  readonly total_count: number;
}

export type TreeNode = ListNode | EffectNode | FactNode | TextNode | ActionNode;

/** A tree as the platform shows it: answering names one of its actions and its version. */
export interface InterfaceTree {
  readonly id: string;
  readonly version: number;
  readonly root: TreeNode;
}

/** What each of the app's components gets: its node, and its children already drawn. */
export interface NodeProps<N extends TreeNode> {
  readonly node: N;
  readonly children: ReactNode;
}

/** Whether a call of a list leaves if the person approves, as a checkbox shows it. */
export interface Choice {
  readonly checked: boolean;
  /** Takes the call out of the list, or puts it back. */
  readonly toggle: () => void;
}

export interface EffectProps extends NodeProps<EffectNode> {
  /** Only for a call of a list; a call alone has none. */
  readonly choice?: Choice;
}

export interface ListProps extends NodeProps<ListNode> {
  /** How many of its calls leave if the person approves, without those taken out. */
  readonly leaving: number;
}

export interface FactProps extends NodeProps<FactNode> {
  /** The value as JSON text, as it will leave: `"hello"` for a string, `180` for a number. */
  readonly json: string;
}

export interface ActionProps extends NodeProps<ActionNode> {
  /** Answers with this action, naming the version of the tree it was shown in. */
  readonly act: () => void;
}

/** The app's component for each kind of node. */
export interface TreeComponents {
  /** Without it, no list of calls is drawn, so none can be approved. */
  readonly list?: ComponentType<ListProps>;
  readonly effect: ComponentType<EffectProps>;
  readonly fact: ComponentType<FactProps>;
  readonly text: ComponentType<NodeProps<TextNode>>;
  readonly action: ComponentType<ActionProps>;
}

export interface TreeProps {
  readonly tree: InterfaceTree;
  readonly components: TreeComponents;
  /** What `approvals.answer` needs; `takenOut` only for a list, the ids of the calls taken out. */
  readonly onAct: (node: ActionNode, version: number, takenOut?: readonly string[]) => void;
}

const KINDS: ReadonlySet<string> = new Set<TreeNode["kind"]>(["effect", "fact", "text", "action"]);

/** Whether every node is of a kind this package draws inside another, so none would be left out. */
function drawable(node: TreeNode): boolean {
  return KINDS.has(node.kind) && (node.children ?? []).every(drawable);
}

/** What the person took out of the list shown, and how one more is. */
interface Taken {
  readonly out: readonly string[];
  readonly toggle: (id: string) => void;
}

/** What the component of a call gets when the call is of a list. */
function choiceOf({ id }: EffectNode, taken?: Taken): Pick<EffectProps, "choice"> {
  return taken === undefined
    ? {}
    : { choice: { checked: !taken.out.includes(id), toggle: () => taken.toggle(id) } };
}

function draw(node: TreeNode, props: TreeProps, taken?: Taken): ReactElement | null {
  const { components, tree, onAct } = props;
  const drawn = (node.children ?? []).map((child) => draw(child, props));
  const base = { key: node.id, children: drawn.length > 0 ? drawn : null };
  switch (node.kind) {
    // Only a root is one, which `drawList` draws.
    case "list":
      return null;
    case "effect":
      return createElement(components.effect, { ...base, node, ...choiceOf(node, taken) });
    case "fact":
      return createElement(components.fact, { ...base, node, json: JSON.stringify(node.value) });
    case "text":
      return createElement(components.text, { ...base, node });
    case "action": {
      // Only the answer to a list says what was taken out.
      const out = taken === undefined ? [] : [taken.out];
      const act = () => onAct(node, tree.version, ...out);
      return createElement(components.action, { ...base, node, act });
    }
  }
}

/** The list `node`; none without the app's component for it, or when it is not whole. */
function drawList(node: ListNode, props: TreeProps, taken: Taken): ReactElement | null {
  const { list } = props.components;
  const children = node.children ?? [];
  if (list === undefined || !isWholeList(node.count, children) || !children.every(drawable)) {
    return null;
  }
  const base = { children: children.map((child) => draw(child, props, taken)) };
  return createElement(list, { ...base, node, leaving: node.count - taken.out.length });
}

/** What the person took out of `tree`, forgotten when another tree, or another version, is shown. */
function useTaken({ id, version }: InterfaceTree): Taken {
  const shown = `${id} ${version}`;
  const [kept, keep] = useState<{ readonly of: string; readonly out: readonly string[] }>({
    of: shown,
    out: [],
  });
  return {
    out: kept.of === shown ? kept.out : [],
    toggle: (call) =>
      keep((before) => {
        const out = before.of === shown ? before.out : [];
        const left = out.filter((each) => each !== call);
        return { of: shown, out: left.length < out.length ? left : [...out, call] };
      }),
  };
}

/**
 * Draws `tree` with the app's `components`, adding no element or style of its own. A tree holding
 * a node of a kind this version does not know, or a list the app has no component for, is not drawn
 * at all, so no answer is offered for an effect shown in part. In a list, each call has a `choice`,
 * and the answer says which were taken out.
 */
export function Tree(props: TreeProps): ReactElement | null {
  const taken = useTaken(props.tree);
  const { root } = props.tree;
  if (root.kind === "list") {
    return drawList(root, props, taken);
  }
  return drawable(root) ? draw(root, props) : null;
}
