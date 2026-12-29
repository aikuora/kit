import { Button, Command, Kbd } from "@aikuora/ui";
import type { ReactNode } from "react";
import { useState } from "react";

const CHANGES = [
  {
    value: "Waiting for approval",
    items: [
      { id: "notes", label: "Write /srv/notes/2026" },
      { id: "keys", label: "Rotate the signing key" },
    ],
  },
  {
    value: "Ran today",
    items: [
      { id: "backup", label: "Back up the notes" },
      { id: "index", label: "Rebuild the search index" },
    ],
  },
];

type Change = (typeof CHANGES)[number]["items"][number];

/** The palette both examples open: the changes, in their groups, and the keys it answers to. */
function Changes({ take }: { take: (change: Change) => void }): ReactNode {
  return (
    <Command.Popup
      label="Find a change"
      items={CHANGES}
      itemToStringValue={(change) => (change as { label: string }).label}
    >
      <Command.Input aria-label="Find a change" placeholder="Find a change" />
      <Command.Empty>No change matches.</Command.Empty>
      <Command.List>
        {(group: (typeof CHANGES)[number]) => (
          <Command.Group key={group.value} items={group.items}>
            <Command.GroupLabel>{group.value}</Command.GroupLabel>
            <Command.Collection>
              {(change: Change) => (
                <Command.Item key={change.id} value={change} onClick={() => take(change)}>
                  {change.label}
                </Command.Item>
              )}
            </Command.Collection>
          </Command.Group>
        )}
      </Command.List>
      <Command.Footer>
        <Kbd.Hint>
          <Kbd.Root size="sm">↵</Kbd.Root> to open
        </Kbd.Hint>
        <Kbd.Hint>
          <Kbd.Root size="sm">esc</Kbd.Root> to close
        </Kbd.Hint>
      </Command.Footer>
    </Command.Popup>
  );
}

/** Whether the palette is open, and the change last taken, which closes it. */
function useTaking() {
  const [open, setOpen] = useState(false);
  const [taken, setTaken] = useState("nothing yet");
  const take = (change: Change) => {
    setTaken(change.label);
    setOpen(false);
  };
  return { open, setOpen, taken, take };
}

export function Palette() {
  const { open, setOpen, taken, take } = useTaking();
  return (
    <div className="flex flex-col items-center gap-ui-3">
      <Command.Root open={open} onOpenChange={setOpen}>
        <Command.Trigger render={<Button.Root variant="secondary" />}>
          Find a change
        </Command.Trigger>
        <Changes take={take} />
      </Command.Root>
      <p className="m-0 text-meta text-muted">Opened: {taken}</p>
    </div>
  );
}

export function SearchField() {
  const { open, setOpen, taken, take } = useTaking();
  return (
    <div className="flex flex-col items-center gap-ui-3">
      <Command.Root open={open} onOpenChange={setOpen} shortcut="j">
        <Command.SearchTrigger>Search changes</Command.SearchTrigger>
        <Changes take={take} />
      </Command.Root>
      <p className="m-0 text-meta text-muted">Opened: {taken}</p>
    </div>
  );
}
