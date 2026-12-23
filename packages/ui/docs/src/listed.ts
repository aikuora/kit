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
  {
    title: "Components",
    pages: [
      {
        slug: "access-list",
        title: "AccessList",
        description: "Who can read something, party by party, each with its answer.",
      },
      {
        slug: "action-item",
        title: "ActionItem",
        description: "One thing that needs the person, with the action that settles it.",
      },
      {
        slug: "activity-strip",
        title: "ActivityStrip",
        description: "How busy something was day by day, as a strip of a cell per day.",
      },
      {
        slug: "agent-turn",
        title: "AgentTurn",
        description: "An agent's turn in a conversation: all it said and asked, under one mark.",
      },
      {
        slug: "app-bar",
        title: "AppBar",
        description: "The bar across the top of an app: who it is, its sections and its tools.",
      },
      {
        slug: "approval-card",
        title: "ApprovalCard",
        description: "A request to approve an effect, with each value exactly as it would leave.",
      },
      {
        slug: "avatar",
        title: "Avatar",
        description: "A person, as their initials in a small round chip.",
      },
      {
        slug: "bar-chart",
        title: "BarChart",
        description: "How much there was in each of a few periods, as bars over an axis.",
      },
      {
        slug: "breadcrumbs",
        title: "Breadcrumbs",
        description: "Where a page sits: the places above it, then the page.",
      },
      {
        slug: "button",
        title: "Button",
        description: "A button, with variants, sizes and a loading state.",
      },
      {
        slug: "calendar-heatmap",
        title: "CalendarHeatmap",
        description: "How busy each day of a period was, as a square per day in weeks.",
      },
      {
        slug: "chat-message",
        title: "ChatMessage",
        description: "A person's message in a conversation, and when it was never sent.",
      },
      {
        slug: "code-block",
        title: "CodeBlock",
        description: "A block of code in a frame, with what it is above it.",
      },
      {
        slug: "command",
        title: "Command",
        description: "A command palette: a search over a list of results, in a dialog.",
      },
      {
        slug: "comparison-chart",
        title: "ComparisonChart",
        description: "Options side by side by one measure at a time, so the person picks one.",
      },
      {
        slug: "composer",
        title: "Composer",
        description: "Where a person writes a message and sends it, held with its reason.",
      },
      {
        slug: "connection-map",
        title: "ConnectionMap",
        description: "Where something reaches, through a hub, each line drawn by its state.",
      },
      {
        slug: "count",
        title: "Count",
        description: "How many there are, as a number in a small pill.",
      },
      {
        slug: "dialog",
        title: "Dialog",
        description: "A box over the page that asks for one thing before it goes on.",
      },
      {
        slug: "disclosure",
        title: "Disclosure",
        description: "Detail folded away under one line, open on demand.",
      },
      {
        slug: "example",
        title: "Example",
        description: "A live example with its source, in two tabs under a title.",
      },
      {
        slug: "facts",
        title: "Facts",
        description: "A list of labelled facts, such as what a change will do.",
      },
      {
        slug: "field",
        title: "Field",
        description: "A control with its label, its description and why its value was refused.",
      },
      {
        slug: "flow",
        title: "Flow",
        description: "The way something travels, stop by stop, with what crosses between them.",
      },
      {
        slug: "focus-layout",
        title: "FocusLayout",
        description: "A page given whole to one task, its decision held at the foot.",
      },
      {
        slug: "frame",
        title: "Frame",
        description: "A page: its header with a slot for a logo, above its content.",
      },
      {
        slug: "funnel-chart",
        title: "FunnelChart",
        description: "How many go on at each step of a path, as a bar per step.",
      },
      {
        slug: "glyphs",
        title: "Glyphs",
        description: "The small drawings beside words: things, signs and controls.",
      },
      {
        slug: "heatmap-chart",
        title: "HeatmapChart",
        description: "How busy each pair of two things was, as a grid of cells.",
      },
      {
        slug: "item-list",
        title: "ItemList",
        description: "Things one to a row: a mark, a name, a detail line and an action.",
      },
      {
        slug: "kbd",
        title: "Kbd",
        description: "A key to press, or keys pressed together, drawn as caps.",
      },
      {
        slug: "key-card",
        title: "KeyCard",
        description: "A key as an object with a state: sealed, missing or being revoked.",
      },
      {
        slug: "line-chart",
        title: "LineChart",
        description: "How a few values went over a run of periods, as lines over an axis.",
      },
      {
        slug: "locale",
        title: "Locale",
        description: "The language in which components say their figures.",
      },
      {
        slug: "menu",
        title: "Menu",
        description: "A list of actions or choices a button opens.",
      },
      {
        slug: "meter",
        title: "Meter",
        description: "How much of a limit is used, as a thin bar under its share.",
      },
      {
        slug: "mini-chart",
        title: "MiniChart",
        description: "A small drawing of a few values beside the words they belong to.",
      },
      {
        slug: "mode-switch",
        title: "ModeSwitch",
        description: "The choice of the mode, dark or light, as a moon and a sun.",
      },
      {
        slug: "nav-list",
        title: "NavList",
        description: "A site's list of pages, in groups, the visitor's page raised.",
      },
      {
        slug: "notice",
        title: "Notice",
        description: "A line of words about a state, on a faint tint of its status.",
      },
      {
        slug: "one-time-secret",
        title: "OneTimeSecret",
        description: "A secret shown only this once, with a button that copies it.",
      },
      {
        slug: "page-header",
        title: "PageHeader",
        description: "A page's title as a sentence about its state, with what it is for.",
      },
      {
        slug: "panel",
        title: "Panel",
        description: "A region of a page with a small head, a link onward and its body.",
      },
      {
        slug: "pie-chart",
        title: "PieChart",
        description: "How a whole splits into a few parts, as slices of a circle.",
      },
      {
        slug: "pill",
        title: "Pill",
        description: "A status shown with a mark and words, never by color alone.",
      },
      {
        slug: "progress-bar",
        title: "ProgressBar",
        description: "How much of something went, as a thin bar that grows.",
      },
      {
        slug: "prose",
        title: "Prose",
        description: "Long-form text, such as a page written in Markdown, in the theme's type.",
      },
      {
        slug: "quote",
        title: "Quote",
        description: "Someone else's words, quoted and attributed.",
      },
      {
        slug: "radar-chart",
        title: "RadarChart",
        description: "How a few series compare across a few measures, as shapes over spokes.",
      },
      {
        slug: "radial-chart",
        title: "RadialChart",
        description: "How far one value went toward a total, as a ring with its share.",
      },
      {
        slug: "reference-table",
        title: "ReferenceTable",
        description: "A table of reference data, such as a component's props.",
      },
      {
        slug: "scatter-chart",
        title: "ScatterChart",
        description: "How two values of the same things go together, as dots over two axes.",
      },
      {
        slug: "scroll-area",
        title: "ScrollArea",
        description: "A region that scrolls with no bar, fading at an edge with more beyond it.",
      },
      {
        slug: "segmented-bar",
        title: "SegmentedBar",
        description: "How a whole splits into a few parts, as one bar cut by share.",
      },
      {
        slug: "stat",
        title: "Stat",
        description: "One figure a page reports, with what it is and what explains it.",
      },
      {
        slug: "statement",
        title: "Statement",
        description: "One plain sentence about something, with a glyph and a line under it.",
      },
      {
        slug: "status",
        title: "Status",
        description: "A state as a round mark of its own shape, alone or with its words.",
      },
      {
        slug: "steps",
        title: "Steps",
        description: "A short sequence and where the person is in it.",
      },
      {
        slug: "surface",
        title: "Surface",
        description: "A region lifted off the ground by one fill step.",
      },
      {
        slug: "swatch",
        title: "Swatch",
        description: "A dot of an accent, beside its name.",
      },
      {
        slug: "tabs",
        title: "Tabs",
        description: "Panels shown one at a time, each named by a tab.",
      },
      {
        slug: "tag-list",
        title: "TagList",
        description: "The pieces of something, such as the data an action sends, as named chips.",
      },
      {
        slug: "tile",
        title: "Tile",
        description: "A small lit square that stands for a system, an app or a kind of fact.",
      },
      {
        slug: "timeline",
        title: "Timeline",
        description: "What happened, as moments on one rail, newest first.",
      },
      {
        slug: "toc",
        title: "Toc",
        description: "The index of a page, the section in view marked as it scrolls.",
      },
      {
        slug: "toggle-group",
        title: "ToggleGroup",
        description: "A choice of one among a few options that applies at once.",
      },
      {
        slug: "trail",
        title: "Trail",
        description: "How one action went, as a short chain of steps.",
      },
      {
        slug: "working",
        title: "Working",
        description: "A sign that something is under way, which a screen reader is told.",
      },
    ],
  },
  {
    title: "Showcase",
    pages: [
      {
        slug: "showcase",
        title: "Approval page",
        description: "The page where a person approves an effect, built on the package.",
      },
    ],
  },
];
