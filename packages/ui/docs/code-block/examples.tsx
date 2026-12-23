import { CodeBlock } from "@aikuora/ui";

export function Install() {
  return (
    <CodeBlock.Root className="w-full">
      <CodeBlock.Label>Terminal</CodeBlock.Label>
      <CodeBlock.Pre>
        <code>pnpm add @aikuora/ui</code>
      </CodeBlock.Pre>
    </CodeBlock.Root>
  );
}

export function LongLine() {
  return (
    <CodeBlock.Root className="w-full max-w-80">
      <CodeBlock.Label>CSS</CodeBlock.Label>
      <CodeBlock.Pre>
        <code>
          {`.approval { --ui-accent: oklch(0.56 0.2 262); --ui-radius-lg: 16px; --ui-space-5: 20px; }`}
        </code>
      </CodeBlock.Pre>
    </CodeBlock.Root>
  );
}

export function Wrapped() {
  return (
    <CodeBlock.Root className="w-full max-w-80">
      <CodeBlock.Label>Public key</CodeBlock.Label>
      <CodeBlock.Pre wrap>
        <code>MCowBQYDK2VwAyEAGb9ECWmEzf6FQbrBZ9w7lshQhqowtrbLDFw4rXAxZuE</code>
      </CodeBlock.Pre>
    </CodeBlock.Root>
  );
}
