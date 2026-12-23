import { createContext, use } from "react";
import type { ReactElement, ReactNode } from "react";

import { Hidden } from "../../primitives/hidden/index.ts";
import { usePart } from "../../utils/part.ts";
import type { PartProps } from "../../utils/part.ts";
import { membersOf } from "./members.ts";
import { referenceTable } from "./reference-table.variants.ts";

/** How many columns the table around has. */
const ColumnsContext = createContext<2 | 3>(2);

const looks = (columns: 2 | 3) => referenceTable({ columns });

export type RootProps = PartProps<"div"> & {
  /** The table's name for a screen reader, such as "Props of Button". */
  caption: string;
  /**
   * Two columns, a name and a value, or three, a name, a value and a short one, such as a default.
   * @default 2
   */
  columns?: 2 | 3;
  children?: ReactNode;
};

/**
 * A table of reference data, such as the props of a component: a row for each entry, its name and
 * its values side by side and what it does under them, in groups, each with its title. On a phone
 * each row stacks, every value after its column's name.
 */
export function Root({ caption, columns = 2, children, ...rest }: RootProps): ReactElement {
  const look = looks(columns);
  return usePart("div", look.root(), rest, {
    children: (
      <ColumnsContext value={columns}>
        <table className={look.table()}>
          <caption className={look.caption()}>{caption}</caption>
          {children}
        </table>
      </ColumnsContext>
    ),
  });
}

export type HeadProps = PartProps<"thead"> & {
  /**
   * The name a screen reader gives the details under each row, which is not drawn.
   * @default 'Description'
   */
  detail?: string;
};

/** The heads of the columns, each a `Column`; hidden on a phone, where each value says its own. */
export function Head({ detail = "Description", children, ...rest }: HeadProps): ReactElement {
  const look = looks(use(ColumnsContext));
  return usePart("thead", look.head(), rest, {
    children: (
      <tr className={look.headRow()}>
        {children}
        <th scope="col" className={look.caption()}>
          {detail}
        </th>
      </tr>
    ),
  });
}

export type ColumnProps = PartProps<"th">;

export function Column(props: ColumnProps): ReactElement {
  return usePart("th", looks(use(ColumnsContext)).column(), props, { scope: "col" });
}

export type GroupProps = Omit<PartProps<"tbody">, "title"> & {
  /** The group's title, such as the part of a component its rows belong to. */
  title?: ReactNode;
};

/** Rows that belong together, under their title. */
export function Group({ title, children, ...rest }: GroupProps): ReactElement {
  const columns = use(ColumnsContext);
  const look = looks(columns);
  return usePart("tbody", look.group(), rest, {
    children: (
      <>
        {title === undefined ? null : (
          <tr className={look.groupRow()}>
            <th scope="colgroup" colSpan={columns + 1} className={look.groupTitle()}>
              {title}
            </th>
          </tr>
        )}
        {children}
      </>
    ),
  });
}

export type RowProps = PartProps<"tr">;

/** An entry: its `Name`, a `Cell` for each value, and its `Detail`. */
export function Row(props: RowProps): ReactElement {
  return usePart("tr", looks(use(ColumnsContext)).row(), props);
}

export type NameProps = PartProps<"th">;

/** The entry's name, the head of its row. */
export function Name(props: NameProps): ReactElement {
  return usePart("th", looks(use(ColumnsContext)).name(), props, { scope: "row" });
}

export type NoteProps = PartProps<"span">;

/** A word under the name, such as "Required". */
export function Note(props: NoteProps): ReactElement {
  return usePart("span", looks(use(ColumnsContext)).note(), props);
}

export type CellProps = PartProps<"td"> & {
  /** The column's name, which the value says before it on a phone, where the heads are hidden. */
  label: string;
};

export function Cell({ label, ...rest }: CellProps): ReactElement {
  return usePart("td", looks(use(ColumnsContext)).cell(), rest, { "data-label": label });
}

export type DetailProps = PartProps<"td">;

/** What the entry does, under its name and values, the row's width; it may hold a list. */
export function Detail(props: DetailProps): ReactElement {
  return usePart("td", looks(use(ColumnsContext)).detail(), props);
}

export type CodeProps = PartProps<"code">;

/** A value in the code face, such as a default. */
export function Code(props: CodeProps): ReactElement {
  return usePart("code", looks(use(ColumnsContext)).code(), props);
}

/** A type longer than this many characters is drawn one member of its union to a line. */
const LONG = 36;

export type TypeProps = Omit<PartProps<"code">, "children"> & {
  /** The type, as TypeScript writes it. */
  of: string;
};

/** A TypeScript type as a reader reads it: a long union one member to a line, any line free to wrap. */
export function Type({ of, ...rest }: TypeProps): ReactElement {
  const look = looks(use(ColumnsContext));
  const members = of.length > LONG ? membersOf(of) : [of];
  return usePart("code", look.type(), rest, {
    children: members.map((member, index) => (
      <span key={member} className={look.member()}>
        {index > 0 ? <span className={look.bar()}>| </span> : null}
        {member}
      </span>
    )),
  });
}

export type NoneProps = Omit<PartProps<"span">, "children">;

/** What a cell shows when it has nothing to say: a dash, read as "None". */
export function None(props: NoneProps): ReactElement {
  return usePart("span", looks(use(ColumnsContext)).none(), props, {
    children: (
      <>
        <span aria-hidden="true">—</span>
        <Hidden>None</Hidden>
      </>
    ),
  });
}
