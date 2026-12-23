import type { ReactElement, ReactNode } from "react";
import type { VariantProps } from "tailwind-variants";

import { SearchGlyph } from "../../primitives/icon/index.ts";
import { fieldSurface } from "../../primitives/field/index.ts";
import { cn } from "../../utils/cn.ts";
import { Dialog } from "../dialog/index.ts";
import type { DialogTriggerProps } from "../dialog/index.ts";
import { Kbd } from "../kbd/index.ts";
import { searchTrigger } from "./command.variants.ts";
import { useShortcutKey, useShortcutKeys } from "./shortcut.ts";

export type SearchTriggerProps = Omit<DialogTriggerProps, "children"> &
  VariantProps<typeof searchTrigger> & {
    /** What the field would hold before anything is typed, such as "Search documentation". */
    children?: ReactNode;
  };

/**
 * A button drawn as the field it opens: the theme's field, a magnifier, the placeholder, and the
 * palette's shortcut at its end, as the person's keyboard shows it, in `Kbd` caps. It is a button, not a field: it
 * takes no typing, it opens the palette, by a click, Enter or Space. Its name is its placeholder, and
 * it tells a screen reader the shortcut through `aria-keyshortcuts`. Below 768px, unless `collapse`
 * is false, it is the magnifier alone, its placeholder still read.
 */
export function SearchTrigger({
  size,
  collapse,
  className,
  children = "Search",
  ...rest
}: SearchTriggerProps): ReactElement {
  const key = useShortcutKey();
  const keys = useShortcutKeys(key);
  const look = searchTrigger({ size, collapse });
  return (
    <Dialog.Trigger
      aria-keyshortcuts={
        key === undefined ? undefined : `Meta+${key.toUpperCase()} Control+${key.toUpperCase()}`
      }
      {...rest}
      className={cn(fieldSurface({ size }), look.root(), className)}
    >
      <SearchGlyph className={look.glyph()} />
      <span className={look.placeholder()}>{children}</span>
      {keys === undefined ? null : (
        <Kbd.Group aria-hidden="true" className={look.hint()}>
          {keys.map((cap) => (
            <Kbd.Root key={cap} size="sm">
              {cap}
            </Kbd.Root>
          ))}
        </Kbd.Group>
      )}
    </Dialog.Trigger>
  );
}
