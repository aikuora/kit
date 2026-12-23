import { Panel, Tile, BuildingGlyph, Text } from "@aikuora/ui";

export function Customers() {
  return (
    <Panel.Root className="w-full max-w-md">
      <Panel.Header>
        <Panel.Title>Customers</Panel.Title>
        <Panel.Meta>2 organizations</Panel.Meta>
        <Panel.Link href="#customers">Customers</Panel.Link>
      </Panel.Header>
      <Panel.Body>
        <ul className="m-0 flex list-none flex-col gap-ui-4 p-0">
          {[
            ["Acme", "46 people · owner Sarah Chen"],
            ["BigBang", "12 people · owner Priya Raman"],
          ].map(([name, detail]) => (
            <li key={name} className="flex items-center gap-ui-3">
              <Tile.Root size="sm">
                <BuildingGlyph />
              </Tile.Root>
              <span className="flex flex-col">
                <Text size="nav">{name}</Text>
                <Text size="meta" tone="muted">
                  {detail}
                </Text>
              </span>
            </li>
          ))}
        </ul>
      </Panel.Body>
    </Panel.Root>
  );
}

export function Tones() {
  return (
    <div className="grid w-full gap-ui-4 sm:grid-cols-3">
      {(["base", "sunk", "plain"] as const).map((tone) => (
        <Panel.Root key={tone} tone={tone}>
          <Panel.Header>
            <Panel.Title>Version</Panel.Title>
          </Panel.Header>
          <Panel.Body>
            <Text size="nav" tone="muted">
              Version 3 is running.
            </Text>
          </Panel.Body>
        </Panel.Root>
      ))}
    </div>
  );
}

export function NoHeader() {
  return (
    <Panel.Root className="w-full max-w-md">
      <Panel.Body>
        <Text size="nav" tone="muted">
          Every change asks a person first.
        </Text>
      </Panel.Body>
    </Panel.Root>
  );
}
