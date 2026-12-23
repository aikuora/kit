/** One thing a check rejects, at a line of a file of the judged repository (0 for the whole file). */
export interface Violation {
  path: string;
  line: number;
  rule: string;
  message: string;
}

/** A check that cannot run: a missing tool, an unreadable file, a tool that failed on its own. */
export class CheckError extends Error {
  override name = "CheckError";
}

/** The line every check prints per violation: `path:line: rule: message`. */
export function formatViolation({ path, line, rule, message }: Violation): string {
  return `${path}:${line}: ${rule}: ${message}`;
}
