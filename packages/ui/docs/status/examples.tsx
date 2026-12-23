import { Status } from "@aikuora/ui";

export function Words() {
  return (
    <div className="flex flex-wrap gap-ui-5">
      <Status.Root status="success">Live</Status.Root>
      <Status.Root status="waiting">Waits for you</Status.Root>
      <Status.Root status="failure">No key</Status.Root>
      <Status.Root>Declined</Status.Root>
    </div>
  );
}

export function Marks() {
  return (
    <div className="flex flex-wrap items-center gap-ui-4">
      <Status.Mark status="success" label="Mailer is live" />
      <Status.Mark status="failure" label="The CRM has no key" />
      <Status.Mark status="waiting" label="The Calendar waits for you" />
      <Status.Mark label="Not approved yet" />
    </div>
  );
}

export function Sizes() {
  return (
    <div className="flex flex-wrap items-center gap-ui-4">
      <Status.Mark status="success" size="sm" label="Approved" />
      <Status.Mark status="success" size="md" label="Approved" />
      <Status.Mark status="success" size="lg" label="Approved" />
      <Status.Mark status="success" size="xl" label="Approved" />
    </div>
  );
}

export function Live() {
  return (
    <p className="m-0 flex items-center gap-ui-2">
      <Status.Mark status="success" size="sm" live />
      <Status.Root render={<span />}>Live · version 3 · Thursday, December 18</Status.Root>
    </p>
  );
}
