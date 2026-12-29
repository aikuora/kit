import { COMPONENTS } from "./components.ts";

/** A page the site lists, in the order the list shows it. */
export interface Listed {
  /** The page's path under the site, with no slashes around it; empty for the start page. */
  slug: string;
  title: string;
  description: string;
}

/** The site's list of pages, by section, as its navigation shows them. */
export const LISTED: readonly { title: string; pages: readonly Listed[] }[] = [
  {
    title: "Guides",
    pages: [
      {
        slug: "",
        title: "Start",
        description: "Install @aikuora/ui, import its styles and draw your first component.",
      },
      {
        slug: "theming",
        title: "Theming",
        description: "How a theme and a mode set every color, font, space and radius.",
      },
    ],
  },
  { title: "Components", pages: COMPONENTS },
  {
    title: "Showcase",
    pages: [
      {
        slug: "showcase",
        title: "Approval page",
        description: "The page where a person approves an effect, built on the package.",
      },
      {
        slug: "account-pages",
        title: "Account pages",
        description: "The pages where a person makes an account, drawn with the package alone.",
      },
    ],
  },
];
