import { Kbd } from "@aikuora/ui";

export function Keys() {
  return (
    <p className="m-0 flex flex-wrap items-center gap-ui-3 text-nav text-muted">
      <Kbd.Hint>
        <Kbd.Root size="sm">↵</Kbd.Root> to open
      </Kbd.Hint>
      <Kbd.Hint>
        <Kbd.Root size="sm">↑</Kbd.Root> <Kbd.Root size="sm">↓</Kbd.Root> to move
      </Kbd.Hint>
      <Kbd.Hint>
        <Kbd.Root size="sm">esc</Kbd.Root> to close
      </Kbd.Hint>
    </p>
  );
}

export function Combination() {
  return (
    <p className="m-0 text-body text-ink">
      Press{" "}
      <Kbd.Group>
        <Kbd.Root>⌘</Kbd.Root>
        <Kbd.Root>K</Kbd.Root>
      </Kbd.Group>{" "}
      to search.
    </p>
  );
}
