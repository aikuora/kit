import { Pill } from "@aikuora/ui";

export function Statuses() {
  return (
    <div className="flex flex-wrap gap-ui-3">
      <Pill.Root>Draft</Pill.Root>
      <Pill.Root status="success">Approved</Pill.Root>
      <Pill.Root status="failure">Rejected</Pill.Root>
      <Pill.Root status="waiting">Waiting for approval</Pill.Root>
    </div>
  );
}

export function Described() {
  return (
    <Pill.Root status="waiting" statusLabel="Waiting for a person">
      Marta Ruiz
    </Pill.Root>
  );
}
