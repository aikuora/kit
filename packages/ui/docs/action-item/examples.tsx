import {
  ActionItem,
  BanGlyph,
  Button,
  CalendarGlyph,
  GrowthGlyph,
  LayersGlyph,
  Tile,
} from "@aikuora/ui";

export function NeedsYou() {
  return (
    <div className="flex w-full flex-col gap-ui-5">
      <ActionItem.Root>
        <ActionItem.Media>
          <Tile.Root status="waiting">
            <CalendarGlyph />
          </Tile.Root>
        </ActionItem.Media>
        <ActionItem.Content>
          <ActionItem.Title>Book meetings in Calendar?</ActionItem.Title>
          <ActionItem.Description>
            Version 4 asks for one new action: booking a meeting and inviting its attendees. It
            can’t until you approve it.
          </ActionItem.Description>
          <ActionItem.Context>
            <span>Systems</span>
            <span>Calendar</span>
            <span>New in version 4 · 11:20</span>
          </ActionItem.Context>
        </ActionItem.Content>
        <ActionItem.Actions>
          <Button.Root variant="primary" size="sm">
            Review
          </Button.Root>
        </ActionItem.Actions>
      </ActionItem.Root>
      <ActionItem.Root>
        <ActionItem.Media>
          <Tile.Root status="failure">
            <GrowthGlyph />
          </Tile.Root>
        </ActionItem.Media>
        <ActionItem.Content>
          <ActionItem.Title>CRM has no key</ActionItem.Title>
          <ActionItem.Description>
            You revoked it this morning. The AI can’t update opportunities until a new key is
            entered.
          </ActionItem.Description>
          <ActionItem.Context>
            <span>Systems</span>
            <span>CRM</span>
            <span>Since 10:03</span>
          </ActionItem.Context>
        </ActionItem.Content>
        <ActionItem.Actions>
          <Button.Root size="sm">Enter key</Button.Root>
        </ActionItem.Actions>
      </ActionItem.Root>
    </div>
  );
}

export function Stacked() {
  return (
    <ActionItem.Root stacked className="w-full max-w-sm">
      <ActionItem.Media>
        <Tile.Root status="waiting">
          <CalendarGlyph />
        </Tile.Root>
      </ActionItem.Media>
      <ActionItem.Content>
        <ActionItem.Title>Book meetings in Calendar?</ActionItem.Title>
        <ActionItem.Description>
          Version 4 asks for one new action. Until you decide, the AI can’t book meetings.
        </ActionItem.Description>
        <ActionItem.Context>
          <span>Calendar</span>
          <span>Version 4 · 11:20</span>
        </ActionItem.Context>
      </ActionItem.Content>
      <ActionItem.Actions>
        <Button.Root variant="primary" size="sm">
          Review
        </Button.Root>
      </ActionItem.Actions>
    </ActionItem.Root>
  );
}

export function Done() {
  return (
    <div className="flex w-full flex-col gap-ui-4">
      <ActionItem.Root done>
        <ActionItem.Media>
          <Tile.Root look="outline">
            <BanGlyph />
          </Tile.Root>
        </ActionItem.Media>
        <ActionItem.Content>
          <ActionItem.Title>You revoked CRM’s key</ActionItem.Title>
          <ActionItem.Context>
            <span>Today 10:03</span>
            <span>Confirmed 10:04</span>
          </ActionItem.Context>
        </ActionItem.Content>
      </ActionItem.Root>
      <ActionItem.Root done>
        <ActionItem.Media>
          <Tile.Root look="outline">
            <LayersGlyph />
          </Tile.Root>
        </ActionItem.Media>
        <ActionItem.Content>
          <ActionItem.Title>You approved version 3</ActionItem.Title>
          <ActionItem.Context>
            <span>Dec 10</span>
          </ActionItem.Context>
        </ActionItem.Content>
      </ActionItem.Root>
    </div>
  );
}
