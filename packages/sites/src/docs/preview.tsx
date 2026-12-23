import { Button, Menu, Swatch, Theme } from "@aikuora/ui";
import type { TokenOverrides } from "@aikuora/ui";
import { createContext, use, useCallback, useEffect, useMemo, useState } from "react";
import type { ReactElement, ReactNode } from "react";

/** A theme the examples can draw in. */
export interface PreviewTheme {
  value: string;
  label: string;
}

/** An accent the examples can draw with: the tokens it sets over the theme's. */
export interface PreviewAccent {
  value: string;
  label: string;
  tokens: TokenOverrides;
}

export interface PreviewOptions {
  themes: readonly PreviewTheme[];
  accents: readonly PreviewAccent[];
  /** Where the visitor's choice is kept; never a key another site of the browser writes. */
  storageKey?: string;
}

/** What every example draws in: the theme and the accent chosen in the header. */
export interface Preview {
  theme: string;
  accent: string;
  tokens: TokenOverrides;
}

/** The first draw, in the prerendered page and the browser alike: Aikuora's theme, its own accent. */
const FIRST: Preview = { theme: "aikuora", accent: "", tokens: {} };
const STORAGE_KEY = "aikuora-docs-preview";

const PreviewContext = createContext<Preview>(FIRST);

/** The theme and the accent the header's selector chose for every example of the site. */
export function usePreview(): Preview {
  return use(PreviewContext);
}

interface Choice {
  theme: string;
  accent: string;
}

function readSaved(key: string, options: PreviewOptions): Choice | null {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? "null") as Partial<Choice> | null;
    const theme = options.themes.find((item) => item.value === saved?.theme)?.value;
    const accent = options.accents.find((item) => item.value === saved?.accent)?.value ?? "";
    return theme === undefined ? null : { theme, accent };
  } catch {
    return null;
  }
}

function save(key: string, choice: Choice): void {
  try {
    localStorage.setItem(key, JSON.stringify(choice));
  } catch {
    // The choice still holds for this visit, which is all a refused storage allows.
  }
}

/**
 * The choice of the theme and the accent for the whole site, kept between visits. The first draw
 * is the default, and the saved choice replaces it once the page is alive.
 */
export function usePreviewChoice(
  options: PreviewOptions,
): [Preview, (choice: Partial<Choice>) => void] {
  const key = options.storageKey ?? STORAGE_KEY;
  const [choice, setChoice] = useState<Choice>({ theme: FIRST.theme, accent: FIRST.accent });
  useEffect(() => {
    const saved = readSaved(key, options);
    if (saved !== null) {
      setChoice(saved);
    }
  }, [key, options]);
  const choose = useCallback(
    (next: Partial<Choice>) =>
      setChoice((current) => {
        const chosen = { ...current, ...next };
        save(key, chosen);
        return chosen;
      }),
    [key],
  );
  const preview = useMemo(() => {
    const tokens = options.accents.find((item) => item.value === choice.accent)?.tokens ?? {};
    return { ...choice, tokens };
  }, [choice, options]);
  return [preview, choose];
}

export function PreviewProvider({
  preview,
  children,
}: {
  preview: Preview;
  children?: ReactNode;
}): ReactElement {
  return <PreviewContext value={preview}>{children}</PreviewContext>;
}

/** The accent a choice draws with, as a dot: in the theme chosen, so its own accent shows true. */
function Dot({ theme, tokens }: { theme: string; tokens: TokenOverrides }): ReactElement {
  return (
    <Theme name={theme} tokens={tokens} render={<span />} className="sk:contents">
      <Swatch.Root />
    </Theme>
  );
}

/**
 * The header's selector of the theme and the accent every example draws in: a button with the
 * accent's dot and the theme's name (the dot alone on a narrow screen), opening a menu of both.
 */
export function PreviewMenu({
  options,
  preview,
  onChoose,
}: {
  options: PreviewOptions;
  preview: Preview;
  onChoose: (choice: Partial<Choice>) => void;
}): ReactElement {
  const theme = options.themes.find((item) => item.value === preview.theme);
  const accent = options.accents.find((item) => item.value === preview.accent);
  return (
    <Menu.Root>
      <Menu.Trigger
        title="Theme and accent of the examples"
        render={<Button.Root variant="secondary" size="sm" />}
        className="sk:md:w-[9.5rem] sk:md:justify-start"
      >
        <Dot theme={preview.theme} tokens={preview.tokens} />
        <span className="sk:sr-only">Theme and accent: </span>
        <span className="sk:max-md:sr-only">{theme?.label ?? preview.theme}</span>
        <span className="sk:sr-only">, {accent?.label ?? "Theme's own"}</span>
        <Menu.TriggerIcon className="sk:max-md:hidden" />
      </Menu.Trigger>
      <Menu.Popup className="sk:w-60">
        <Menu.Group>
          <Menu.GroupLabel>Theme</Menu.GroupLabel>
          <Menu.RadioGroup
            value={preview.theme}
            onValueChange={(value: string) => onChoose({ theme: value })}
          >
            {options.themes.map((item) => (
              <Menu.RadioItem key={item.value} value={item.value}>
                {item.label}
              </Menu.RadioItem>
            ))}
          </Menu.RadioGroup>
        </Menu.Group>
        <Menu.Separator />
        <Menu.Group>
          <Menu.GroupLabel>Accent</Menu.GroupLabel>
          <Menu.RadioGroup
            value={preview.accent}
            onValueChange={(value: string) => onChoose({ accent: value })}
          >
            {options.accents.map((item) => (
              <Menu.RadioItem key={item.value} value={item.value}>
                <Dot theme={preview.theme} tokens={item.tokens} />
                {item.label}
              </Menu.RadioItem>
            ))}
          </Menu.RadioGroup>
        </Menu.Group>
      </Menu.Popup>
    </Menu.Root>
  );
}
