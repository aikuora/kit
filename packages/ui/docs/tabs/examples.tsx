import { Facts, Tabs, Text } from "@aikuora/ui";

export function Effect() {
  return (
    <Tabs.Root defaultValue="effect" className="w-full max-w-md">
      <Tabs.List aria-label="The change">
        <Tabs.Tab value="effect">Effect</Tabs.Tab>
        <Tabs.Tab value="request">Request</Tabs.Tab>
        <Tabs.Tab value="history">History</Tabs.Tab>
      </Tabs.List>
      <Tabs.Panel value="effect">
        <Facts.Root>
          <Facts.Item>
            <Facts.Label>Writes to</Facts.Label>
            <Facts.Value mono>/srv/notes/2026</Facts.Value>
          </Facts.Item>
        </Facts.Root>
      </Tabs.Panel>
      <Tabs.Panel value="request">
        <Text tone="muted">Marta Ruiz asked for it at 14:02.</Text>
      </Tabs.Panel>
      <Tabs.Panel value="history">
        <Text tone="muted">No change of this kind was made before.</Text>
      </Tabs.Panel>
    </Tabs.Root>
  );
}

export function Disabled() {
  return (
    <Tabs.Root defaultValue="open">
      <Tabs.List aria-label="Changes">
        <Tabs.Tab value="open">Open</Tabs.Tab>
        <Tabs.Tab value="approved">Approved</Tabs.Tab>
        <Tabs.Tab value="archived" disabled>
          Archived
        </Tabs.Tab>
      </Tabs.List>
      <Tabs.Panel value="open">
        <Text tone="muted">Two changes wait for a person.</Text>
      </Tabs.Panel>
      <Tabs.Panel value="approved">
        <Text tone="muted">Nine changes ran this week.</Text>
      </Tabs.Panel>
    </Tabs.Root>
  );
}
