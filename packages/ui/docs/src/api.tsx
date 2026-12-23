import { Prose, ReferenceTable as Table } from "@aikuora/ui";
import type { ReactElement, ReactNode } from "react";
import api from "virtual:ui-api";

type ApiRow = NonNullable<(typeof api)[string]>[number];

/** A line of a description, with what its comment writes between backticks drawn as code. */
function Inline({ text }: { text: string }): ReactNode {
  return text
    .split("`")
    .map((piece, index) =>
      index % 2 === 1 ? <Prose.Code key={index}>{piece}</Prose.Code> : piece,
    );
}

/** A description: its prose, and the list it holds, if any, as a list. */
function Described({ text }: { text: string }): ReactNode {
  const lines = text.split("\n");
  const items = lines.filter((line) => line.startsWith("- "));
  const lead = lines.filter((line) => !line.startsWith("- ")).join(" ");
  return (
    <>
      <Inline text={lead} />
      {items.length === 0 ? null : (
        <ul>
          {items.map((item) => (
            <li key={item}>
              <Inline text={item.slice(2)} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function Row({ row, withDefault }: { row: ApiRow; withDefault: boolean }): ReactElement {
  const none = row.defaultValue === null;
  return (
    <Table.Row>
      <Table.Name>
        {row.name}
        {row.optional ? null : <Table.Note>Required</Table.Note>}
      </Table.Name>
      <Table.Cell label="Type">
        <Table.Type of={row.type} />
      </Table.Cell>
      {withDefault ? (
        <Table.Cell label="Default" className={none ? "max-sm:hidden" : undefined}>
          {none ? <Table.None /> : <Table.Code>{row.defaultValue}</Table.Code>}
        </Table.Cell>
      ) : null}
      {row.description === "" ? null : (
        <Table.Detail>
          <Described text={row.description} />
        </Table.Detail>
      )}
    </Table.Row>
  );
}

/** The rows of each part, in the order the types list them. */
function byPart(rows: readonly ApiRow[]): [string | null, ApiRow[]][] {
  const parts = new Map<string | null, ApiRow[]>();
  for (const row of rows) {
    parts.set(row.part, [...(parts.get(row.part) ?? []), row]);
  }
  return [...parts];
}

/**
 * The table of what a component takes, read from its types when the documentation was built: for
 * each part, each prop with its type, its default when a tag says it, and what its comment says.
 */
export function Api({ of }: { of: string }): ReactElement {
  const rows = api[of];
  if (rows === undefined) {
    throw new Error(`@aikuora/ui exports no component named ${of}`);
  }
  const withDefault = rows.some((row) => row.defaultValue !== null);
  return (
    <Table.Root caption={`Props of ${of}`} columns={withDefault ? 3 : 2} className="my-ui-5">
      <Table.Head>
        <Table.Column>Prop</Table.Column>
        <Table.Column>Type</Table.Column>
        {withDefault ? <Table.Column>Default</Table.Column> : null}
      </Table.Head>
      {byPart(rows).map(([part, partRows]) => (
        <Table.Group
          key={part ?? of}
          title={
            part === null ? undefined : <Prose.Code className="-ml-1">{`${of}.${part}`}</Prose.Code>
          }
        >
          {partRows.map((row) => (
            <Row key={row.name} row={row} withDefault={withDefault} />
          ))}
        </Table.Group>
      ))}
    </Table.Root>
  );
}
