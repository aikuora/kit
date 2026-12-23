/** Splits a type at each `|` between its members, outside any brackets. */
export function membersOf(type: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let start = 0;
  for (let index = 0; index < type.length; index += 1) {
    const char = type[index] ?? "";
    const arrow = char === ">" && type[index - 1] === "=";
    depth += "<({[".includes(char) ? 1 : ">)}]".includes(char) && !arrow ? -1 : 0;
    if (depth === 0 && type.startsWith(" | ", index)) {
      out.push(type.slice(start, index));
      start = index + 3;
    }
  }
  return [...out, type.slice(start)];
}
