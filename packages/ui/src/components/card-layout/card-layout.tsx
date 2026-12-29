import type { ReactElement } from "react";

import { usePart } from "../../utils/part.ts";
import type { PartProps } from "../../utils/part.ts";
import { cardLayout } from "./card-layout.variants.ts";

const look = cardLayout();

export type RootProps = PartProps<"div">;

/**
 * A page with one card that asks for one thing, as those where a person signs up and in: a `Card`
 * and, at the page's foot, a `Footer`. On a phone there is no card, and the page is the surface.
 */
export function Root(props: RootProps): ReactElement {
  return usePart("div", look.page(), props);
}

export type CardProps = PartProps<"main">;

/** The card, the page's `main`: a `Logo`, a `Heading`, a `Body` and, at its foot, `Links`. */
export function Card(props: CardProps): ReactElement {
  return usePart("main", look.card(), props);
}

export type FooterProps = PartProps<"footer">;

/** The page's foot, however tall the card is, such as the choice of language. */
export function Footer(props: FooterProps): ReactElement {
  return usePart("footer", look.footer(), props);
}

export type LogoProps = PartProps<"a">;

/**
 * The place of your logo, the card's first line, as a link to where your product starts. `render`
 * draws a router's link, or a `div` for a logo that leads nowhere.
 */
export function Logo(props: LogoProps): ReactElement {
  return usePart("a", look.logo(), props);
}

export type HeadingProps = PartProps<"div">;

/** What the card is for: its `Title` and its `Lead`, close together. */
export function Heading(props: HeadingProps): ReactElement {
  return usePart("div", look.heading(), props);
}

export type LeadProps = PartProps<"p">;

/** What the title means for the person, in one sentence under it. */
export function Lead(props: LeadProps): ReactElement {
  return usePart("p", look.lead(), props);
}

export type TitleProps = PartProps<"h1">;

/** What the card asks or says, in a few words, the page's one `h1`. */
export function Title(props: TitleProps): ReactElement {
  return usePart("h1", look.title(), props);
}

export type BodyProps = PartProps<"div">;

/** The task, in groups one step apart. `render` draws it as a `form`. */
export function Body(props: BodyProps): ReactElement {
  return usePart("div", look.body(), props);
}

export type ActionsProps = PartProps<"div">;

/** Buttons side by side, each as wide as the other; one that does not fit goes to a row below. */
export function Actions(props: ActionsProps): ReactElement {
  return usePart("div", look.actions(), props);
}

export type SectionTitleProps = PartProps<"h2">;

/** A section's name, above it. */
export function SectionTitle(props: SectionTitleProps): ReactElement {
  return usePart("h2", look.sectionTitle(), props);
}

export type SectionProps = PartProps<"section">;

/** A group whose parts are closer to each other than to the rest, under its `SectionTitle`. */
export function Section(props: SectionProps): ReactElement {
  return usePart("section", look.section(), props);
}

export type OnPhoneProps = PartProps<"div">;

/**
 * What only a phone shows, such as a link that opens an app on it: nobody scans the phone they hold.
 */
export function OnPhone(props: OnPhoneProps): ReactElement {
  return usePart("div", look.onPhone(), props);
}

export type LinksProps = PartProps<"div">;

/** The other ways to go, at the card's foot, under a rule: a `p` for each, with its link in it. */
export function Links(props: LinksProps): ReactElement {
  return usePart("div", look.links(), props);
}
