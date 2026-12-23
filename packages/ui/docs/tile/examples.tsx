import {
  CalendarGlyph,
  GrowthGlyph,
  LayersGlyph,
  MailGlyph,
  PenGlyph,
  SparkGlyph,
  Tile,
} from "@aikuora/ui";

export function Systems() {
  return (
    <div className="flex flex-wrap items-center gap-ui-3">
      <Tile.Root>
        <SparkGlyph />
      </Tile.Root>
      <Tile.Root>
        <MailGlyph />
      </Tile.Root>
      <Tile.Root>
        <GrowthGlyph />
      </Tile.Root>
      <Tile.Root>
        <CalendarGlyph />
      </Tile.Root>
      <Tile.Root>
        <span>G</span>
      </Tile.Root>
    </div>
  );
}

export function Sizes() {
  return (
    <div className="flex flex-wrap items-center gap-ui-3">
      {(["xs", "sm", "md", "lg", "xl"] as const).map((size) => (
        <Tile.Root key={size} size={size}>
          <MailGlyph />
        </Tile.Root>
      ))}
    </div>
  );
}

export function Looks() {
  return (
    <div className="flex flex-wrap items-center gap-ui-3">
      <Tile.Root look="raised">
        <LayersGlyph />
      </Tile.Root>
      <Tile.Root look="outline">
        <LayersGlyph />
      </Tile.Root>
      <Tile.Root look="accent">
        <LayersGlyph />
      </Tile.Root>
      <Tile.Root shape="round" size="sm" look="waiting">
        <PenGlyph />
      </Tile.Root>
      <Tile.Root shape="round" size="sm" look="success">
        <PenGlyph />
      </Tile.Root>
      <Tile.Root shape="round" size="sm" look="failure">
        <PenGlyph />
      </Tile.Root>
    </div>
  );
}

export function WithStatus() {
  return (
    <div className="flex flex-wrap items-center gap-ui-4">
      <Tile.Root status="success" label="Mailer, live">
        <MailGlyph />
      </Tile.Root>
      <Tile.Root status="failure" label="The CRM, no key">
        <GrowthGlyph />
      </Tile.Root>
      <Tile.Root status="waiting" label="The Calendar, waits for you">
        <CalendarGlyph />
      </Tile.Root>
      <Tile.Root size="sm" status="neutral" label="Mailer, declined">
        <MailGlyph />
      </Tile.Root>
    </div>
  );
}
