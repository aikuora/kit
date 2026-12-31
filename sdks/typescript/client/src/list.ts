// What makes a list of calls whole, for what reads one and for what draws it.

interface Part {
  readonly kind: string;
  readonly id: string;
}

const PARTS: ReadonlySet<string> = new Set(["text", "effect", "action"]);

/**
 * Whether `children` are the parts of a list that says it holds `count` calls: that many, each with an
 * id of its own, which is what takes it out, and nothing else than texts and answers.
 */
export function isWholeList(count: number, children: readonly Part[]): boolean {
  const calls = children.filter(({ kind }) => kind === "effect");
  const ids = new Set(calls.map(({ id }) => id));
  return (
    calls.length === count && ids.size === count && children.every(({ kind }) => PARTS.has(kind))
  );
}
