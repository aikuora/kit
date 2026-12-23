import { CodeBlock, Example, Swatch, Theme } from "@aikuora/ui";

export function Accent() {
  return (
    <Example.Root title="A brand's accent" className="w-full">
      <Example.Preview render={<Theme tokens={{ "--ui-accent": "oklch(0.56 0.2 262)" }} />}>
        <p className="m-0 flex items-center gap-ui-2 text-nav text-ink">
          <Swatch.Root size="md" />
          Cobalt blue
        </p>
      </Example.Preview>
      <Example.Code>
        <CodeBlock.Pre>
          <code>{".brand {\n  --ui-accent: oklch(0.56 0.2 262);\n}"}</code>
        </CodeBlock.Pre>
      </Example.Code>
    </Example.Root>
  );
}
