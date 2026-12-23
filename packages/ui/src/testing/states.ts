import { toRgba } from "./colors.ts";

/** Two computed colors are the same color, whatever way the browser wrote them. */
export function sameColor(first: string, second: string): boolean {
  const [a, b] = [toRgba(first), toRgba(second)];
  return a.every((channel, index) => Math.abs(channel - (b[index] ?? 0)) < 1);
}
