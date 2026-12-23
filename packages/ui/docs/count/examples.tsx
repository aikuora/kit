import { Button, Count, InboxGlyph } from "@aikuora/ui";

export function Counts() {
  return (
    <div className="flex flex-wrap items-center gap-ui-3">
      <Count.Root attention>2</Count.Root>
      <Count.Root>14</Count.Root>
    </div>
  );
}

export function InAButton() {
  return (
    <Button.Root variant="ghost" size="sm" aria-label="Inbox, 2 need you">
      <InboxGlyph />
      Inbox <Count.Root attention>2</Count.Root>
    </Button.Root>
  );
}
