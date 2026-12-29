# ui

`@aikuora/ui`, React components that take their whole look from a theme: the neutral one when none
is set, Aikuora's when asked, or your own.

```tsx
import "@aikuora/ui/styles.css";
import "@aikuora/ui/themes/aikuora.css";
import { Button, Theme } from "@aikuora/ui";

<Theme name="aikuora" mode="dark">
  <Button.Root variant="primary">Approve</Button.Root>
</Theme>;
```

## The theme API

The theme is a set of CSS custom properties, `--ui-*`: every color, font, space and radius a
component draws is one of them (`tokenNames` lists them all, typed). A theme declares every token,
so a nested theme never inherits a value from the one around it.

- **The neutral theme** is in `styles.css` and draws wherever no theme is set: plain greys, one
  calm blue and the system's fonts.
- **Aikuora's theme**, `themes/aikuora.css`, holds System v2's tokens in dark and light, loads
  Hanken Grotesk and Fragment Mono, and carries the status colors: success in Moss, failure in
  Oxide, waiting in Ochre.
- **`Theme`** sets `data-ui-theme` and `data-ui-mode` on the element it draws, and any token through
  `tokens`, for its subtree only. A nested `Theme` overrides the one around it, and one that sets
  only the mode keeps the theme, and the reverse. The mode, `dark` or `light`, is set apart from
  the theme, and every theme works in both; a theme's default mode is dark for Aikuora's and light
  for the neutral one.
- **`theme.css`** maps the tokens into a Tailwind 4 builder's namespaces with `@theme inline`, so
  inside a nested `Theme` a builder's `bg-surface-1`, `text-ink`, `rounded-ui-md` or `p-ui-4` draws
  that theme's token.

The classes in `styles.css` carry Tailwind's `ak` prefix and sit in the `components` layer, so a
builder's own utilities override them; Tailwind's own variables in it (`--ak-*`, `--tw-*`) are not
part of the theme API.

## What it holds

- **Primitives:** `Surface`, `Text`, `Link`, `Divider`, a rule with words in its middle when it has
  any, `Stack`, `Hidden` and `ScrollArea`, a region that scrolls with no bar drawn, fading at an edge
  with more beyond it and keeping its current item in view. Inside
  the package, the pieces every component composes and none draws privately live in
  `src/primitives/` too: the field surface (`field`, with its refused and disabled states, `bare`
  for a field that is a surface's own), the overlay surface (`overlay`), the scrim, the option row
  (`option`), the group label, the caption and a control's label (`label`), the hint or error under
  a control (`message`), what a surface says to a secondary button on it, so the button stands out
  from it (`lift`), the look of a link (`link`), the separator, the segmented group (`segmented`), the focus ring (`focus`),
  the glyphs (`icon`), a status's ink and tint (`status`), the small square or round that holds a
  glyph or letters (`tile`), the thin track and its bar (`track`), what the charts share (`chart`:
  the scales, box, marks, figure, category chart, legends and drawing) and the looks of a pressable
  piece under the pointer and when chosen (`interaction`). Every glyph is exported too, as `MailGlyph`, `KeyGlyph` and
  the rest, each drawn in the color of the text around it.
- **Components, made of parts under one name:** `Button` (`Root`, `Icon`), `Facts` (`Root`, `Item`,
  `Label`, `Value`), `Pill` (`Root`) and `Frame` (`Root`, `Header`, `Logo`, `Content`).
- **New in 0.2.0, for documentation sites and any page that needs them:** `Field`, a control with its
  label, its description and why its value was refused (`Root`, `Label`, `Control`, `Password`, a control
  with a button that shows what is typed, `Description`, `Error`), `Tabs` (`Root`, `List`, `Tab`, `Panel`), `Dialog` (`Root`, `Trigger`, `Popup`, `Title`,
  `Description`, `Close`, `Footer`),
  `Menu` (`Root`, `Trigger`, `Popup`, `Item`, `Group`, `GroupLabel`, `RadioGroup`, `RadioItem`,
  `Separator`, `TriggerIcon`), `Command`, a command palette over a `Dialog` (`Root`, `Trigger`,
  `SearchTrigger`, `Popup`, `Input`, `List`, `Group`, `GroupLabel`, `Collection`, `Item`,
  `ItemLabel`, `ItemDetail`, `Empty`, `Footer`), `Toc`, the index of a page that marks the section in
  view (`Root`, `Title`, `List`, `Item`), `Kbd`, a key, keys pressed together, or keys and what they do (`Root`, `Group`, `Hint`),
  `Swatch`, a dot of an accent (`Root`), `ModeSwitch`, the choice of dark or light (`Root`), and
  `NavList`, a site's list of pages (`Root`, `Group`, `Title`, `List`, `Item`, `Toggle`), and what
  a page of documentation is made of: `Prose` (`Root`, `Heading`, `Paragraph`, `List`, `Item`,
  `Strong`, `Link`, `Code`), `CodeBlock` (`Root`, `Label`, `Pre`, which scrolls a long line or,
  with `wrap`, breaks it), `Example`, a live example with its source (`Root`, `Preview`, `Code`),
  and `ReferenceTable`, for API and reference data (`Root`, `Head`, `Column`, `Group`, `Row`,
  `Name`, `Note`, `Cell`, `Detail`, `Code`, `Type`, `None`). `Button` gains `square`, and `Frame`
  gains `Brand`, `Name` and `Link` for a site's header. A popup is drawn at the end of the document,
  yet in the theme, the mode and the overrides around its trigger.
- **For an application's pages, such as a console where a person governs what an AI may do:**
  `Status`, a state's mark and its words (`Mark`, `Root`), `Tile` (`Root`), `Avatar` (`Root`),
  `Count` (`Root`), `AppBar` (`Root`, `Brand`, `Divider`, `Owner`, `Name`, `Nav`, `Item`, `Tools`),
  `PageHeader` (`Root`, `Eyebrow`, `Title`, `Lead`, `Actions`), `Panel` (`Root`, `Header`, `Title`,
  `Meta`, `Link`, `Body`), `Breadcrumbs` (`Root`, `Item`), `FocusLayout`, a page for one task
  (`Root`, `Header`, `Back`, `Context`, `End`, `Body`, `Heading`, `Eyebrow`, `Title`, `Lead`,
  `Section`, `SectionTitle`, `Footer`, `Note`, `Actions`), `ActionItem`, what needs the person
  (`Root`, `Media`, `Content`, `Title`, `Description`, `Context`, `Actions`), `Flow` (`Root`, `Stop`,
  `Name`, `Caption`), `TagList` (`Root`, `Item`, `Name`, `Hint`), `Statement` (`Root`, `Icon`,
  `Title`, `Description`), `Quote` (`Root`, `Text`, `Source`), `Disclosure` (`Root`, `Trigger`,
  `Panel`), `KeyCard` (`Root`, `Header`, `Name`, `Status`, `Masked`, `Details`, `Actions`),
  `AccessList` (`Root`, `Item`, `Who`, `Detail`, `Answer`), `Notice` (`Root`, `Icon`), `Stat`
  (`Root`, `Label`, `Value`, `Unit`, `Detail`), `Meter` (`Root`), `ProgressBar` (`Root`), the
  charts, each a `Root`: `BarChart`, `LineChart`, `MiniChart`, `SegmentedBar`, `PieChart`,
  `RadialChart`, `RadarChart`, `FunnelChart`, `HeatmapChart`, `CalendarHeatmap`, `ScatterChart`,
  `ComparisonChart` and `ActivityStrip`, `ToggleGroup` (`Root`), `Steps` (`Root`, `Item`, `Title`,
  `Detail`, `Action`), `Timeline` (`Root`, `Group`, `Heading`, `List`, `Item`, `Text`), `Trail`
  (`Root`, `Step`) and `ConnectionMap` (`Root`). A chart or a map says what it draws in words a
  screen reader reads. A chart draws each series in one of the theme's four chart colors
  (`--ui-chart-1` to `--ui-chart-4`), the accent's mark and its hue turned at even steps, and how
  much a heatmap's cell holds in four levels of one hue (`--ui-chart-level-1` to
  `--ui-chart-level-4`); a chart with a plot takes a `density`, `comfortable` unless it is
  `compact`.
  `Locale`, placed once at a page's root, sets the language in which every chart, meter and
  progress bar says its figures; drawn outside one, they throw.
  `Button` gains the `danger` variant, drawn in the theme's danger fill (`--ui-danger`), `Dialog`
  gains `placement="side"`, a sheet at the screen's end, with `Header` and `Body`, and a `size="lg"`
  title, and `Facts` gains `layout="table"` and `layout="row"`.
- **For a conversation between a person and an agent:** `ChatMessage`, a person's message and
  whether it was never sent (`Root`, `Text`, `Unsent`), `AgentTurn`, all an agent said and asked in
  a turn, under one mark (`Root`, `Mark`, `Content`, `Name`, `Text`), `Working`, a sign that
  something is under way, which a screen reader is told (`Root`), `Composer`, a message field and
  its send button, held with the reason said in the field (`Root`, `Input`, `Send`), and
  `ApprovalCard`, a request to approve an effect in its five states, waiting, approving, approved,
  rejected and expired, which opens on the question and each value exactly as it would leave, as
  JSON, and folds the request's detail under a closed "Details" (`Root`, `Header`, `Icon`,
  `Status`, `Title`, `Lead`, `Body`, `Value`, `Details`, `Answers`, `Approve`, `Reject`, `Note`).
- **For an app's settings:** `OneTimeSecret`, a secret or several shown once, with a button that
  copies them and says so or that the browser refused, and one that saves them as a file (`Root`,
  `Value`, `Actions`, `Copy`, `Download`, `Notice`), and `ItemList`,
  things one to a row, each a mark, a name or an identifier, a detail line and an action, or a
  row to choose, and what to say with no item (`Root`, `Item`, `Choice`, `Mark`, `Content`, `Name`,
  `Detail`, `Action`, `Empty`).
- **For the pages where a person signs up and in, and any page that asks for one thing:** `CodeField`,
  a short code with one place per character, filled whole by a paste or by the browser, inside a
  `Field` (`Root`), and `QrCode`, a value a phone's camera reads, drawn dark on the theme's light
  plate (`--ui-qr-plate`) in both modes (`Root`). An app that draws no QR code gets none of `qr`, the
  library that encodes one, in what it builds. `CardLayout` is the page itself, one card that asks for
  one thing and is no card on a phone (`Root`, `Card`, `Logo`, `Heading`, `Title`, `Lead`, `Body`,
  `Section`, `SectionTitle`, `Actions`, `OnPhone`, `Links`, `Footer`). The documentation's Account
  pages draws five whole pages with them.
- **From `@aikuora/ui/themes/aikuora` alone:** `Wordmark`, Aikuora's logo, for its own products.

Each part takes `render` to draw another element, and a `className` that wins over its own classes.
Every interactive part is usable by keyboard and draws a visible focus; every text reaches WCAG AA
contrast in both themes and both modes; a `Pill` shows its status with a mark of its own shape, never
by color alone, and so does every `Status`. A component imports another only through that component's `index.ts`, and no module
imports `@aikuora/sdk` or `@aikuora/client`.

## Tasks

`moon run ui:build` writes `dist/`, the only folder npm receives besides this file, `package.json`
and `LICENSE`: tsc writes the code, and Vite with Tailwind writes `styles.css`. `moon run ui:test`
draws the components in Chromium and reads what the browser computes.

The package's documentation is `@aikuora/ui-docs`, in [docs](docs): a static site built with
`@aikuora/sites`, which `moon run ui-docs:dev` serves and `moon run ui-docs:build` writes, ready to be
served under `/ui/`. Each page's examples are in its `examples.tsx`, and its tables of props are
read from this package's types when the site is built.
