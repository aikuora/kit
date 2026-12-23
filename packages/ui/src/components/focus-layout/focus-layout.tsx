import type { ReactElement } from "react";
import type { VariantProps } from "tailwind-variants";

import { CloseGlyph } from "../../primitives/icon/index.ts";
import { usePart } from "../../utils/part.ts";
import type { PartProps } from "../../utils/part.ts";
import * as look from "./focus-layout.variants.ts";

export type RootProps = PartProps<"div">;

/**
 * A page given whole to one task, as a consent screen is: no sections around it, only where the
 * person came from and a way back (`Header`), one column that reads from top to bottom (`Body`),
 * and the decision held at the foot of the screen (`Footer`). Approving, entering a key, signing in.
 */
export function Root({ children, ...rest }: RootProps): ReactElement {
  const slots = look.root();
  return usePart("div", slots.page(), rest, {
    children: (
      <>
        <div aria-hidden="true" className={slots.light()} />
        {children}
      </>
    ),
  });
}

export type HeaderProps = PartProps<"header">;

/** The head of the page: `Back` at its start, `Context` in its middle, `End` at its end. */
export function Header(props: HeaderProps): ReactElement {
  return usePart("header", look.header(), props);
}

export type BackProps = PartProps<"a">;

/**
 * The way back, after a cross: its words, such as "Back to Overview", are left out on a phone,
 * where the cross alone shows, and kept for a screen reader. `render` draws a router's link.
 */
export function Back({ children, ...rest }: BackProps): ReactElement {
  const slots = look.back();
  return usePart("a", slots.root(), rest, {
    children: (
      <>
        <CloseGlyph />
        <span className={slots.words()}>{children}</span>
      </>
    ),
  });
}

export type ContextProps = PartProps<"div">;

/** What the task is about, in the middle of the head: a mark and a few words. */
export function Context(props: ContextProps): ReactElement {
  return usePart("div", look.context(), props);
}

export type EndProps = PartProps<"div">;

/** The end of the head, such as the person who is signed in. */
export function End(props: EndProps): ReactElement {
  return usePart("div", look.end(), props);
}

export type BodyProps = PartProps<"main"> &
  VariantProps<typeof look.body> & {
    /**
     * A wider column, for a task that shows more side by side.
     * @default false
     */
    wide?: boolean;
  };

/** The task's one column, the page's `main`. */
export function Body({ wide = false, ...rest }: BodyProps): ReactElement {
  return usePart("main", look.body({ wide }), rest);
}

export type HeadingProps = PartProps<"div">;

/** The task's heading: its `Eyebrow`, its `Title` and its `Lead`, close together. */
export function Heading(props: HeadingProps): ReactElement {
  return usePart("div", look.heading(), props);
}

export type EyebrowProps = PartProps<"div">;

/** What the task is about, or when it arrived, above its title. */
export function Eyebrow(props: EyebrowProps): ReactElement {
  return usePart("div", look.eyebrow(), props);
}

export type TitleProps = PartProps<"h1">;

/** The question the task asks, the page's one `h1`. */
export function Title(props: TitleProps): ReactElement {
  return usePart("h1", look.title(), props);
}

export type LeadProps = PartProps<"p">;

/** What the question means, in a sentence or two under it. */
export function Lead(props: LeadProps): ReactElement {
  return usePart("p", look.lead(), props);
}

export type SectionProps = PartProps<"section">;

/** A part of what the task shows, under its `SectionTitle`. */
export function Section(props: SectionProps): ReactElement {
  return usePart("section", look.section(), props);
}

export type SectionTitleProps = PartProps<"h2">;

/** A section's name, in small type above it. */
export function SectionTitle(props: SectionTitleProps): ReactElement {
  return usePart("h2", look.sectionTitle(), props);
}

export type FooterProps = PartProps<"div">;

/** The decision, held at the foot of the screen: a `Note` and the `Actions`. */
export function Footer({ children, ...rest }: FooterProps): ReactElement {
  const slots = look.footer();
  return usePart("div", slots.bar(), rest, {
    children: <div className={slots.inner()}>{children}</div>,
  });
}

export type NoteProps = PartProps<"div">;

/** What the person should know before deciding, beside the actions: a glyph and a sentence. */
export function Note(props: NoteProps): ReactElement {
  return usePart("div", look.note(), props);
}

export type ActionsProps = PartProps<"div">;

/** The decision's buttons, at the footer's end; on a phone they share its width. */
export function Actions(props: ActionsProps): ReactElement {
  return usePart("div", look.actions(), props);
}
