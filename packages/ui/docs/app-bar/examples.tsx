import {
  AppBar,
  Avatar,
  Button,
  Count,
  InboxGlyph,
  LayersGlyph,
  SearchGlyph,
  Tile,
} from "@aikuora/ui";

const SECTIONS = ["Overview", "Activity", "Systems", "Customers", "Rules", "Versions", "Settings"];

function Sections({ current, label }: { current: string; label: string }) {
  return (
    <AppBar.Nav aria-label={label}>
      {SECTIONS.map((section) => (
        <AppBar.Item key={section} href={`#${section.toLowerCase()}`} current={section === current}>
          {section}
        </AppBar.Item>
      ))}
    </AppBar.Nav>
  );
}

export function Console() {
  return (
    <AppBar.Root className="w-full">
      <AppBar.Brand>
        <Tile.Root size="sm">
          <LayersGlyph />
        </Tile.Root>
        <AppBar.Divider />
        <AppBar.Owner>AndesLab</AppBar.Owner>
        <AppBar.Name>AndesCRM</AppBar.Name>
      </AppBar.Brand>
      <Sections current="Overview" label="Sections" />
      <AppBar.Tools>
        <Button.Root variant="ghost" size="sm" square aria-label="Search">
          <SearchGlyph />
        </Button.Root>
        <Button.Root variant="ghost" size="sm" aria-label="Inbox, 2 need you">
          <InboxGlyph />
          <span className="max-sm:hidden">Inbox</span> <Count.Root attention>2</Count.Root>
        </Button.Root>
        <Button.Root variant="ghost" size="sm" square>
          <Avatar.Root initials="LF" label="Lucía Fernández" size="sm" />
        </Button.Root>
      </AppBar.Tools>
    </AppBar.Root>
  );
}

export function NameOnly() {
  return (
    <AppBar.Root className="w-full">
      <AppBar.Brand>
        <Tile.Root size="sm" look="accent">
          A
        </Tile.Root>
        <AppBar.Divider />
        <AppBar.Name>AndesCRM</AppBar.Name>
      </AppBar.Brand>
      <Sections current="Systems" label="Project sections" />
      <AppBar.Tools>
        <Button.Root variant="ghost" size="sm" aria-label="Inbox">
          <InboxGlyph />
          <span className="max-sm:hidden">Inbox</span>
        </Button.Root>
      </AppBar.Tools>
    </AppBar.Root>
  );
}
