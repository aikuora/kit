import { useRender } from "@base-ui/react/use-render";
import type { ReactElement, Ref } from "react";

import { cn } from "./cn.ts";

/** What every part takes besides its element's own props: `render` swaps the element it draws. */
interface Parting<Element> {
  render?: useRender.RenderProp;
  className?: string | undefined;
  ref?: Ref<Element> | undefined;
}

/** The props of a part drawn as `Tag`. */
export type PartProps<Tag extends keyof React.JSX.IntrinsicElements> =
  React.JSX.IntrinsicElements[Tag] & Parting<Element>;

/**
 * Draws one part of a component: `tag`, unless the builder's `render` says otherwise, with the
 * part's classes first so the builder's `className` wins over them. `extra` is what the part itself
 * sets, so it wins over the builder's props.
 */
export function usePart<Props extends Parting<Element>>(
  tag: keyof React.JSX.IntrinsicElements,
  classes: string,
  { render, className, ref, ...rest }: Props,
  extra: Record<string, unknown> = {},
): ReactElement {
  return useRender({
    defaultTagName: tag,
    render,
    ref,
    props: { ...rest, ...extra, className: cn(classes, className) },
  });
}
