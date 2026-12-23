import {
  BrowserGlyph,
  CalendarGlyph,
  ConnectionMap,
  LayersGlyph,
  MailGlyph,
  Tile,
} from "@aikuora/ui";
import type { ConnectionMapTarget } from "@aikuora/ui";

const SOURCE = {
  name: "AndesCRM",
  caption: "Its AI asks to act",
  tile: (
    <Tile.Root size="md" look="accent">
      <BrowserGlyph />
    </Tile.Root>
  ),
};

const HUB = {
  name: "Gateway",
  caption: "Checks every call against the policy",
  tile: (
    <Tile.Root size="lg">
      <LayersGlyph />
    </Tile.Root>
  ),
};

const TARGETS: ConnectionMapTarget[] = [
  {
    id: "mailer",
    name: "Mailer",
    caption: "Sends and replies to emails",
    tile: (
      <Tile.Root size="md">
        <MailGlyph />
      </Tile.Root>
    ),
    state: "live",
    stateLabel: "Live",
    onLine: "137 today",
    href: "#mailer",
  },
  {
    id: "crm",
    name: "CRM",
    caption: "Can't update opportunities",
    tile: <Tile.Root size="md">C</Tile.Root>,
    state: "blocked",
    stateLabel: "No key",
    onLine: "No key",
    href: "#crm",
  },
  {
    id: "calendar",
    name: "Calendar",
    caption: "Booking meetings waits for you",
    tile: (
      <Tile.Root size="md">
        <CalendarGlyph />
      </Tile.Root>
    ),
    state: "waiting",
    stateLabel: "1 waits",
    onLine: "Waits for you",
    href: "#calendar",
  },
];

const LEGEND = [
  { state: "live", label: "Live: calls go through" },
  { state: "waiting", label: "Waits for you" },
  { state: "blocked", label: "Blocked" },
] as const;

export function Reach() {
  return (
    <ConnectionMap.Root
      className="w-full"
      label="Where AndesCRM's AI reaches"
      source={SOURCE}
      hub={HUB}
      targets={TARGETS}
      legend={LEGEND}
    />
  );
}

export function Narrow() {
  return (
    <div className="w-full max-w-sm">
      <ConnectionMap.Root
        label="Where AndesCRM's AI reaches"
        source={SOURCE}
        hub={HUB}
        targets={TARGETS}
      />
    </div>
  );
}

export function Focused() {
  return (
    <ConnectionMap.Root
      className="w-full"
      label="CRM in AndesCRM's reach"
      source={SOURCE}
      hub={HUB}
      targets={[
        { ...TARGETS[0]!, state: "off", stateLabel: "Not this page", onLine: undefined },
        { ...TARGETS[1]!, state: "pending", stateLabel: "Not connected yet", focus: true },
      ]}
    />
  );
}
