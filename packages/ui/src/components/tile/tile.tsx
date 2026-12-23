import type { ReactElement } from "react";
import type { VariantProps } from "tailwind-variants";

import type { Status as StatusValue } from "../../primitives/status/index.ts";
import { tile } from "../../primitives/tile/index.ts";
import { usePart } from "../../utils/part.ts";
import type { PartProps } from "../../utils/part.ts";
import { Status } from "../status/index.ts";
import { corner } from "./tile.variants.ts";

export type RootProps = PartProps<"span"> &
  VariantProps<typeof tile> & {
    /** A status on the tile's corner, as a small mark, such as a system that waits for a person. */
    status?: StatusValue | undefined;
    /**
     * The words a screen reader says for the tile, when nothing beside it names what it stands for;
     * unset, it is hidden from it, since the words beside it do.
     */
    label?: string;
  };

/**
 * A small lit square, or circle, that holds a glyph or a letter and stands for something: a system,
 * an app, the kind of a fact. Systems are drawn in the theme, never in their brands' colors.
 */
export function Root({
  shape,
  size,
  look,
  status,
  label,
  children,
  ...rest
}: RootProps): ReactElement {
  const named =
    label === undefined ? { "aria-hidden": true } : { role: "img", "aria-label": label };
  const place = corner({ size });
  return usePart("span", tile({ shape, size, look }), rest, {
    ...named,
    children: (
      <>
        {children}
        {status === undefined ? null : (
          <span className={place.holder()}>
            <Status.Mark status={status} className={place.mark()} />
          </span>
        )}
      </>
    ),
  });
}
