import { CodeGlyph, Disclosure, Facts } from "@aikuora/ui";

function Request() {
  return (
    <Facts.Root layout="table">
      <Facts.Item>
        <Facts.Label>Tool</Facts.Label>
        <Facts.Value mono>send_email</Facts.Value>
      </Facts.Item>
      <Facts.Item>
        <Facts.Label>Request</Facts.Label>
        <Facts.Value mono>POST https://api.mailer.com/v1/messages</Facts.Value>
      </Facts.Item>
      <Facts.Item>
        <Facts.Label>Fields</Facts.Label>
        <Facts.Value mono>to, subject, text</Facts.Value>
      </Facts.Item>
      <Facts.Item>
        <Facts.Label>Key</Facts.Label>
        <Facts.Value mono>Mailer API key, added by the gateway</Facts.Value>
      </Facts.Item>
    </Facts.Root>
  );
}

function Technical({ defaultOpen = false }: { defaultOpen?: boolean }) {
  return (
    <Disclosure.Root defaultOpen={defaultOpen} className="w-full max-w-xl">
      <Disclosure.Trigger hint="For developers">
        <CodeGlyph />
        Technical details
      </Disclosure.Trigger>
      <Disclosure.Panel>
        <Request />
      </Disclosure.Panel>
    </Disclosure.Root>
  );
}

export function Folded() {
  return <Technical />;
}

export function Open() {
  return <Technical defaultOpen />;
}
