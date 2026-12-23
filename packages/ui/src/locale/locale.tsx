import { createContext, use, useMemo } from "react";
import type { ReactElement, ReactNode } from "react";

/**
 * The person a page speaks to, as the package says what it says in their language: their
 * `language`, a BCP 47 tag such as `es` or `es-CL`, which picks the words and how digits are
 * grouped.
 */
export interface LocaleValue {
  language: string;
}

export type LocaleProps = LocaleValue & {
  children: ReactNode;
};

const Context = createContext<LocaleValue | undefined>(undefined);

/**
 * The language of everything under it that the package says in the person's
 * language, such as a chart's figures, with no prop on each. A page places it once, at its root; one
 * inside another wins over it. It draws nothing of its own.
 *
 * Decision: a component outside every locale throws instead of falling back to the runtime's
 * language, because a page rendered on a server would then say it in the server's and hydrate in
 * the browser's, and the person would read a language nobody chose for them.
 */
export function Locale({ language, children }: LocaleProps): ReactElement {
  const value = useMemo(() => ({ language }), [language]);
  return <Context value={value}>{children}</Context>;
}

/**
 * The locale around a component that says something in the person's language, which throws
 * outside every `Locale`.
 */
export function useLocale(): LocaleValue {
  const locale = use(Context);
  if (locale === undefined) {
    throw new Error(
      "A component in the person's language is drawn only inside a Locale, placed once at the root of its page.",
    );
  }
  return locale;
}
