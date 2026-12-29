import { Facts } from "@aikuora/ui";

export function Effect() {
  return (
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
  );
}

export function Rows() {
  return (
    <Facts.Root layout="row" className="w-full max-w-sm">
      <Facts.Item>
        <Facts.Label>Email</Facts.Label>
        <Facts.Value>name@example.com</Facts.Value>
      </Facts.Item>
      <Facts.Item>
        <Facts.Label>Personal organization</Facts.Label>
        <Facts.Value>name</Facts.Value>
      </Facts.Item>
      <Facts.Item>
        <Facts.Label>Your role</Facts.Label>
        <Facts.Value>Owner</Facts.Value>
      </Facts.Item>
    </Facts.Root>
  );
}

export function Table() {
  return (
    <Facts.Root layout="table" className="w-full">
      <Facts.Item>
        <Facts.Label>Address</Facts.Label>
        <Facts.Value mono>https://api.crm.com/v3</Facts.Value>
      </Facts.Item>
      <Facts.Item>
        <Facts.Label>Signs in with</Facts.Label>
        <Facts.Value mono>Bearer token</Facts.Value>
      </Facts.Item>
      <Facts.Item>
        <Facts.Label>Scopes</Facts.Label>
        <Facts.Value mono>contacts.read, deals.write</Facts.Value>
      </Facts.Item>
      <Facts.Item>
        <Facts.Label>Gives up after</Facts.Label>
        <Facts.Value mono>30 s</Facts.Value>
      </Facts.Item>
    </Facts.Root>
  );
}
