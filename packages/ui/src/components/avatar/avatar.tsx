import type { ReactElement } from "react";
import type { VariantProps } from "tailwind-variants";

import { usePart } from "../../utils/part.ts";
import type { PartProps } from "../../utils/part.ts";
import { avatar } from "./avatar.variants.ts";

export type RootProps = Omit<PartProps<"span">, "children"> &
  VariantProps<typeof avatar> & {
    /** The person's initials, one or two letters. */
    initials: string;
    /**
     * The person's name, which a screen reader says for the avatar when no words beside it name
     * them; unset, it is hidden from it, since the words beside it do.
     */
    label?: string;
  };

/** A person, as their initials in a small round chip. */
export function Root({ initials, label, size, ...rest }: RootProps): ReactElement {
  const named =
    label === undefined ? { "aria-hidden": true } : { role: "img", "aria-label": label };
  return usePart("span", avatar({ size }), rest, { ...named, children: initials });
}
