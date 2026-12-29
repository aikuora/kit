import { createContext } from "react";

/** Where copying the secret stands: not tried, done, or refused by the browser. */
export type Copying = "ready" | "copied" | "failed";

/** What the parts share: the secret, or several, as one text too, and whether it was copied. */
export interface Shown {
  value: string | readonly string[];
  text: string;
  layout: "stack" | "row";
  copying: Copying;
  /** Puts the text on the clipboard, and answers whether the browser took it. */
  copy: () => Promise<boolean>;
}

export const SecretContext = createContext<Shown>({
  value: "",
  text: "",
  layout: "stack",
  copying: "ready",
  copy: () => Promise.resolve(false),
});
