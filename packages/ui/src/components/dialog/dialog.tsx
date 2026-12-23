import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import type { ReactElement } from "react";
import type { VariantProps } from "tailwind-variants";

import { ThemeAround } from "../../theme/index.ts";
import { cn } from "../../utils/cn.ts";
import { usePart } from "../../utils/part.ts";
import type { PartProps } from "../../utils/part.ts";
import {
  backdrop,
  body,
  description,
  footer,
  header,
  popup,
  title,
  viewport,
} from "./dialog.variants.ts";

export type RootProps = BaseDialog.Root.Props;

/**
 * A dialog over the page. It is modal: while it is open the page behind it is inert, focus stays
 * inside it, and Escape or a press outside it closes it.
 */
export function Root(props: RootProps): ReactElement {
  return <BaseDialog.Root {...props} />;
}

export type TriggerProps = Omit<BaseDialog.Trigger.Props, "className"> & { className?: string };

/** What opens the dialog: unstyled, so `render` gives it the look of any button. */
export function Trigger({ className, ...rest }: TriggerProps): ReactElement {
  return <BaseDialog.Trigger {...rest} className={className} />;
}

export type PopupProps = Omit<BaseDialog.Popup.Props, "className"> &
  VariantProps<typeof popup> &
  VariantProps<typeof viewport> & {
    className?: string;
  };

/**
 * The dialog's box, drawn at the end of the document over the theme's scrim, in the theme, the mode
 * and the overrides of the part that opened it. `placement="top"` sets it high, for a dialog whose
 * height changes as it is used; `placement="side"` draws it as a sheet at the screen's end, as tall
 * as the screen, for a list a person goes through, such as an inbox.
 */
export function Popup({ size, placement, className, ...rest }: PopupProps): ReactElement {
  return (
    <BaseDialog.Portal>
      <ThemeAround>
        <BaseDialog.Backdrop className={backdrop()} />
        <BaseDialog.Viewport className={viewport({ placement })}>
          <BaseDialog.Popup
            {...rest}
            data-placement={placement ?? "center"}
            className={cn(popup({ size, placement }), className)}
          />
        </BaseDialog.Viewport>
      </ThemeAround>
    </BaseDialog.Portal>
  );
}

export type HeaderProps = PartProps<"div">;

/** The dialog's head: its `Title`, and what goes beside it, such as a count. */
export function Header(props: HeaderProps): ReactElement {
  return usePart("div", header(), props);
}

export type BodyProps = PartProps<"div">;

/** What the dialog holds between its head and its `Footer`, scrolling when it is taller. */
export function Body(props: BodyProps): ReactElement {
  return usePart("div", body(), props);
}

export type TitleProps = Omit<BaseDialog.Title.Props, "className"> &
  VariantProps<typeof title> & { className?: string };

/**
 * The dialog's name, which a screen reader says as it opens. `size="lg"` draws it as a display line,
 * for a dialog that asks one weighty question, such as whether to revoke a key, or for a sheet's
 * head.
 */
export function Title({ size, className, ...rest }: TitleProps): ReactElement {
  return <BaseDialog.Title {...rest} className={cn(title({ size }), className)} />;
}

export type DescriptionProps = Omit<BaseDialog.Description.Props, "className"> & {
  className?: string;
};

/** What the dialog is for, said after its name. */
export function Description({ className, ...rest }: DescriptionProps): ReactElement {
  return <BaseDialog.Description {...rest} className={cn(description(), className)} />;
}

export type CloseProps = Omit<BaseDialog.Close.Props, "className"> & { className?: string };

/** What closes the dialog: unstyled, so `render` gives it the look of any button. */
export function Close({ className, ...rest }: CloseProps): ReactElement {
  return <BaseDialog.Close {...rest} className={className} />;
}

export type FooterProps = PartProps<"div">;

/** The row of the dialog's actions, at its end. */
export function Footer(props: FooterProps): ReactElement {
  return usePart("div", footer(), props);
}
