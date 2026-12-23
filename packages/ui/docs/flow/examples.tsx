import {
  BrowserGlyph,
  Flow,
  MailGlyph,
  SafeGlyph,
  ShieldCheckGlyph,
  SparkGlyph,
  Tile,
} from "@aikuora/ui";

export function Request() {
  return (
    <Flow.Root className="w-full">
      <Flow.Stop>
        <Tile.Root>
          <SparkGlyph />
        </Tile.Root>
        <Flow.Name>AndesCRM’s AI</Flow.Name>
        <Flow.Caption>When someone asks it</Flow.Caption>
      </Flow.Stop>
      <Flow.Stop crossing="Asks">
        <Tile.Root>
          <ShieldCheckGlyph />
        </Tile.Root>
        <Flow.Name>Gateway</Flow.Name>
        <Flow.Caption>Checks it is allowed, adds the key</Flow.Caption>
      </Flow.Stop>
      <Flow.Stop crossing="Sends it">
        <Tile.Root>
          <MailGlyph />
        </Tile.Root>
        <Flow.Name>Mailer</Flow.Name>
        <Flow.Caption>api.mailer.com</Flow.Caption>
      </Flow.Stop>
    </Flow.Root>
  );
}

export function Narrow() {
  return (
    <Flow.Root className="w-full max-w-xs">
      <Flow.Stop>
        <Tile.Root>
          <BrowserGlyph />
        </Tile.Root>
        <Flow.Name>This browser</Flow.Name>
        <Flow.Caption>Seals it before it leaves</Flow.Caption>
      </Flow.Stop>
      <Flow.Stop crossing="Sealed">
        <Tile.Root>
          <SafeGlyph />
        </Tile.Root>
        <Flow.Name>The gateway’s vault</Flow.Name>
        <Flow.Caption>The only place that can open it</Flow.Caption>
      </Flow.Stop>
      <Flow.Stop crossing="Opened only to call Mailer">
        <Tile.Root>
          <MailGlyph />
        </Tile.Root>
        <Flow.Name>Mailer</Flow.Name>
        <Flow.Caption>The only place it is sent</Flow.Caption>
      </Flow.Stop>
    </Flow.Root>
  );
}
