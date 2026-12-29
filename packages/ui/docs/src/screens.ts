import type { ReactElement } from "react";

import * as account from "../account-pages/examples.tsx";
import type { ExampleOf } from "./example.tsx";

/** A screen the site shows whole, with nothing around it. */
export interface Screen {
  /** Its path under `/screens/`. */
  name: string;
  title: string;
  description: string;
  Screen: ExampleOf;
}

/** An example carries its source, which the build gives it. */
const shown = (example: () => ReactElement) => example as ExampleOf;

export const SCREENS: readonly Screen[] = [
  {
    name: "sign-up",
    title: "Sign up",
    description: "A page where a person creates an account.",
    Screen: shown(account.SignUp),
  },
  {
    name: "second-factor",
    title: "Second factor",
    description: "A page where a person chooses a second factor.",
    Screen: shown(account.SecondFactor),
  },
  {
    name: "authenticator-app",
    title: "Authenticator app",
    description: "A page where a person sets up an authenticator app.",
    Screen: shown(account.AuthenticatorApp),
  },
  {
    name: "recovery-codes",
    title: "Recovery codes",
    description: "A page that gives a person their recovery codes, once.",
    Screen: shown(account.RecoveryCodes),
  },
  {
    name: "open-session",
    title: "Open session",
    description: "A page with a person's account and their open sessions.",
    Screen: shown(account.OpenSession),
  },
];

export function screenOf(name: string): Screen | undefined {
  return SCREENS.find((screen) => screen.name === name);
}
