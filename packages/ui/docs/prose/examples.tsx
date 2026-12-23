import { Prose } from "@aikuora/ui";

export function Article() {
  return (
    <Prose.Root className="max-w-[36rem]">
      <Prose.Heading level={3}>Before you approve</Prose.Heading>
      <Prose.Paragraph>
        An approval runs the effect at once. Read what it will do, then call{" "}
        <Prose.Code>approve</Prose.Code> with its <Prose.Strong>id</Prose.Strong>, or read the{" "}
        <Prose.Link href="#steps">steps</Prose.Link> first.
      </Prose.Paragraph>
      <Prose.List ordered>
        <Prose.Item>Read the effect and its reason.</Prose.Item>
        <Prose.Item>Approve it, or reject it with a note.</Prose.Item>
      </Prose.List>
    </Prose.Root>
  );
}
