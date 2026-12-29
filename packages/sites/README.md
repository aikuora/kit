# sites

`@aikuora/sites`, what every Aikuora site shares beyond the components of `@aikuora/ui`: its shell
and the layout of its documentation. It is built to be released like `@aikuora/ui`, and is not on npm
yet: it has no npm package, trusted publisher or release-please entry until a site first needs it.

## What it holds

- **`@aikuora/sites/shell`**, plain React that knows no router and no framework: `Shell`, the frame
  with the site's name and logo, its navigation and its controls above the page, composed from
  `@aikuora/ui`'s `Frame`; and `Metadata`, which tells the document the page's title, description
  and address. The links and the page's metadata come in as props, and a site with a router passes
  the component that draws its links. A rule of `.dependency-cruiser.mjs` keeps it so: the shell
  imports only React, `@aikuora/ui` and its own files.
- **`@aikuora/sites/docs`**, the documentation layout, built on TanStack Start, whose packages are
  optional peer dependencies the shell never needs: `DocsDocument`, the HTML document of the site,
  whose own ground follows the mode, and `DocsLayout`. The layout runs edge to edge: the sidebar of
  the pages flush left (behind a menu button in the header on a narrow screen), the page as one
  reading column 46rem wide, its prose, examples and tables sharing one width and one left edge,
  centred between them, and "On this page", the index of the page's headings that marks the section in view,
  flush right on a screen 1280px wide or more. Its header holds the search, a field that a click, Enter, ⌘K or Ctrl+K
  opens over the pages, and over their headings once something is typed, the theme and the accent every example draws in, kept
  in the browser and read by an example with `usePreview`, and the mode, kept between visits. The
  layout only composes `@aikuora/ui`'s components, `Command`, `Kbd`, `Menu`, `Button`, `Swatch`,
  `ModeSwitch`, `NavList`, `ScrollArea`, which scrolls both sidebars with no bar, and `Toc`: it draws none of its own, and the `drawing` check of
  `repo:check` fails a site's code that draws a control's element or styles one with a class. The site gives it its sections, each page with its headings, and the themes and accents
  its selector offers.
- **`@aikuora/sites/styles.css`**, the compiled styles of both, with Tailwind's `sk` prefix, in the
  `components` layer.

It needs `@aikuora/ui` and React 19 as peer dependencies, so the site and the kit share one theme.

## Tasks

`moon run sites:build` writes `dist/`, the only folder npm would receive besides this file,
`package.json` and `LICENSE`: tsc writes the code, and Vite with Tailwind writes `styles.css`.
`moon run sites:pack` checks what `npm pack --dry-run` lists, and `moon run sites:test` draws the
shell and the layout in Chromium.
