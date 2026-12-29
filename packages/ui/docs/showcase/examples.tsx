import { Button, Facts, Frame, Pill, Stack, Surface, Text } from "@aikuora/ui";

export function Approval() {
  return (
    <Frame.Root className="min-h-0 w-full overflow-hidden rounded-ui-lg shadow-ui-2">
      <Frame.Header className="border-b border-rule">
        <Frame.Logo className="gap-ui-2 font-medium">
          <span aria-hidden="true" className="size-4 rounded-[5px] bg-accent-mark" />
          Notes
        </Frame.Logo>
        <Text size="nav" tone="muted" className="ml-auto">
          Marta Ruiz
        </Text>
      </Frame.Header>
      <Frame.Content render={<div />} className="py-ui-8">
        <Surface className="mx-auto max-w-md">
          <Stack>
            <Pill.Root status="waiting" className="self-start">
              Waiting for approval
            </Pill.Root>
            <Text size="title" tone="ink">
              Approve this change
            </Text>
            <Facts.Root>
              <Facts.Item>
                <Facts.Label>Writes to</Facts.Label>
                <Facts.Value mono>/srv/notes/2026</Facts.Value>
              </Facts.Item>
              <Facts.Item>
                <Facts.Label>Runs as</Facts.Label>
                <Facts.Value>Notes service</Facts.Value>
              </Facts.Item>
              <Facts.Item>
                <Facts.Label>Requested by</Facts.Label>
                <Facts.Value>Marta Ruiz, 14:02</Facts.Value>
              </Facts.Item>
            </Facts.Root>
            <div className="flex gap-ui-3">
              <Button.Root variant="primary">Approve</Button.Root>
              <Button.Root variant="ghost">Reject</Button.Root>
            </div>
          </Stack>
        </Surface>
      </Frame.Content>
    </Frame.Root>
  );
}
