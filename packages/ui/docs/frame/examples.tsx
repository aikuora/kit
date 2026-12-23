import { Button, Frame, Text } from "@aikuora/ui";

export function Page() {
  return (
    <Frame.Root className="min-h-0 w-full overflow-hidden rounded-ui-lg shadow-ui-2">
      <Frame.Header className="border-b border-rule">
        <Frame.Logo className="font-medium">Notes</Frame.Logo>
        <Button.Root variant="ghost" size="sm" className="ml-auto">
          Sign out
        </Button.Root>
      </Frame.Header>
      <Frame.Content render={<div />}>
        <Text tone="muted">The page's content, centered at the theme's page width.</Text>
      </Frame.Content>
    </Frame.Root>
  );
}
