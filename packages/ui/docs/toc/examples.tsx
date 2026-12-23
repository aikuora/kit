import { Toc } from "@aikuora/ui";

export function ThisPage() {
  return (
    <Toc.Root offset={80} aria-label="Sections of this page" className="w-56">
      <Toc.Title>On this page</Toc.Title>
      <Toc.List>
        <Toc.Item id="usage">Usage</Toc.Item>
        <Toc.Item id="the-section-in-view" level={3}>
          The section in view
        </Toc.Item>
        <Toc.Item id="api">API</Toc.Item>
        <Toc.Item id="accessibility">Accessibility</Toc.Item>
      </Toc.List>
    </Toc.Root>
  );
}
