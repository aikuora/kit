import { Button, Surface } from "@aikuora/ui";

export function Variants() {
  return (
    <div className="flex flex-wrap gap-ui-3">
      <Button.Root variant="primary">Approve</Button.Root>
      <Button.Root variant="secondary">Review the effect</Button.Root>
      <Button.Root variant="danger">Revoke key</Button.Root>
      <Button.Root variant="ghost">Reject</Button.Root>
    </div>
  );
}

export function OnSurface() {
  return (
    <Surface className="flex gap-ui-3">
      <Button.Root variant="primary">Keep it</Button.Root>
      <Button.Root>Close the others</Button.Root>
    </Surface>
  );
}

export function Sizes() {
  return (
    <div className="flex flex-wrap items-center gap-ui-3">
      <Button.Root size="sm">Small</Button.Root>
      <Button.Root size="md">Medium</Button.Root>
      <Button.Root size="lg">Large</Button.Root>
    </div>
  );
}

export function States() {
  return (
    <div className="flex flex-wrap gap-ui-3">
      <Button.Root variant="primary" loading>
        Approving
      </Button.Root>
      <Button.Root variant="secondary" disabled>
        Already approved
      </Button.Root>
    </div>
  );
}

export function AsLink() {
  return (
    <Button.Root variant="secondary" nativeButton={false} render={<a href="/ui/showcase/" />}>
      Open the approval page
    </Button.Root>
  );
}
