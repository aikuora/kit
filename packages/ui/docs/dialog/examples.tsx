import { BanGlyph, Button, CloseGlyph, Count, Dialog, InboxGlyph, Text, Tile } from "@aikuora/ui";

export function Confirm() {
  return (
    <Dialog.Root>
      <Dialog.Trigger render={<Button.Root variant="secondary" />}>
        Reject the change
      </Dialog.Trigger>
      <Dialog.Popup size="sm">
        <Dialog.Title>Reject this change?</Dialog.Title>
        <Dialog.Description>
          The effect will not run, and Marta Ruiz will be told it was rejected.
        </Dialog.Description>
        <Dialog.Footer>
          <Dialog.Close render={<Button.Root variant="ghost" />}>Keep it</Dialog.Close>
          <Dialog.Close render={<Button.Root variant="primary" />}>Reject</Dialog.Close>
        </Dialog.Footer>
      </Dialog.Popup>
    </Dialog.Root>
  );
}

export function Revoke() {
  return (
    <Dialog.Root>
      <Dialog.Trigger render={<Button.Root variant="secondary" />}>Revoke the key</Dialog.Trigger>
      <Dialog.Popup>
        <div className="flex items-center gap-ui-3">
          <Tile.Root shape="round" look="failure" size="md">
            <BanGlyph />
          </Tile.Root>
          <Dialog.Title size="lg">Revoke the CRM's key?</Dialog.Title>
        </div>
        <Dialog.Description>
          AndesCRM's AI stops updating opportunities in the CRM, for every customer, right away.
        </Dialog.Description>
        <Dialog.Footer>
          <Dialog.Close render={<Button.Root variant="ghost" />}>Cancel</Dialog.Close>
          <Dialog.Close render={<Button.Root variant="danger" />}>Revoke key</Dialog.Close>
        </Dialog.Footer>
      </Dialog.Popup>
    </Dialog.Root>
  );
}

export function Sheet() {
  return (
    <Dialog.Root>
      <Dialog.Trigger render={<Button.Root variant="secondary" />}>
        <InboxGlyph />
        Inbox
        <Count.Root attention>2</Count.Root>
      </Dialog.Trigger>
      <Dialog.Popup placement="side">
        <Dialog.Header>
          <Dialog.Title size="lg">Inbox</Dialog.Title>
          <Count.Root attention>2</Count.Root>
          <Dialog.Close
            render={<Button.Root variant="ghost" size="sm" square className="ml-auto" />}
            aria-label="Close the inbox"
          >
            <CloseGlyph />
          </Dialog.Close>
        </Dialog.Header>
        <Dialog.Body>
          <Dialog.Description>
            Book meetings in the Calendar? Version 4 asks for one new action. The CRM has no key:
            the AI can't update opportunities until someone enters a new one.
          </Dialog.Description>
        </Dialog.Body>
        <Dialog.Footer>
          <Text size="meta" tone="muted">
            Only what needs a project admin. Each company's automatic changes go to its own
            approvers.
          </Text>
        </Dialog.Footer>
      </Dialog.Popup>
    </Dialog.Root>
  );
}
