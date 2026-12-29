import { Prose, ReferenceTable } from "@aikuora/ui";

const TOKENS = [
  {
    name: "--ui-accent",
    value: "oklch(0.88 0.128 115)",
    what: "The color of the one action a page asks for.",
  },
  { name: "--ui-radius-lg", value: "14px", what: "The corners of a surface." },
  { name: "--ui-focus-width", value: "2px", what: "How thick the focus ring is." },
];

export function Tokens() {
  return (
    <ReferenceTable.Root caption="Some of the theme's tokens" columns={2} className="w-full">
      <ReferenceTable.Head>
        <ReferenceTable.Column>Token</ReferenceTable.Column>
        <ReferenceTable.Column>Value</ReferenceTable.Column>
      </ReferenceTable.Head>
      <ReferenceTable.Group title={<Prose.Code>Aikuora, dark</Prose.Code>}>
        {TOKENS.map(({ name, value, what }) => (
          <ReferenceTable.Row key={name}>
            <ReferenceTable.Name>{name}</ReferenceTable.Name>
            <ReferenceTable.Cell label="Value">
              <ReferenceTable.Code>{value}</ReferenceTable.Code>
            </ReferenceTable.Cell>
            <ReferenceTable.Detail>{what}</ReferenceTable.Detail>
          </ReferenceTable.Row>
        ))}
      </ReferenceTable.Group>
    </ReferenceTable.Root>
  );
}
