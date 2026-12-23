import { Menu as BaseMenu } from "@base-ui/react/menu";
import type { ReactElement } from "react";

import { CheckGlyph, ChevronDownGlyph } from "../../primitives/icon/index.ts";
import { ThemeAround } from "../../theme/index.ts";
import { cn } from "../../utils/cn.ts";
import { check, groupLabel, item, popup, separator, triggerIcon } from "./menu.variants.ts";

export type RootProps = BaseMenu.Root.Props;

/**
 * A menu a button opens. The arrow keys move through its items, typing a letter jumps to an item,
 * Enter or Space takes one, and Escape closes it, giving focus back to its button.
 */
export function Root(props: RootProps): ReactElement {
  return <BaseMenu.Root {...props} />;
}

export type TriggerProps = BaseMenu.Trigger.Props;

/** The button that opens the menu: unstyled, so `render` gives it the look of any button. */
export function Trigger(props: TriggerProps): ReactElement {
  return <BaseMenu.Trigger {...props} />;
}

export interface TriggerIconProps {
  className?: string;
}

/** The chevron at the end of a trigger that says it opens a menu; hidden from a screen reader. */
export function TriggerIcon({ className }: TriggerIconProps): ReactElement {
  return <ChevronDownGlyph className={cn(triggerIcon(), className)} />;
}

export type PopupProps = Omit<BaseMenu.Popup.Props, "className"> & {
  className?: string;
  /**
   * Which side of its button the menu draws on.
   * @default 'bottom'
   */
  side?: BaseMenu.Positioner.Props["side"];
  /**
   * How the menu lines up with its button along that side.
   * @default 'end'
   */
  align?: BaseMenu.Positioner.Props["align"];
  /**
   * The room between the button and the menu, in pixels.
   * @default 6
   */
  sideOffset?: number;
};

/**
 * The menu's box, drawn at the end of the document beside its button, in the theme, the mode and the
 * overrides of the part that opened it.
 */
export function Popup({
  side = "bottom",
  align = "end",
  sideOffset = 6,
  className,
  ...rest
}: PopupProps): ReactElement {
  return (
    <BaseMenu.Portal>
      <ThemeAround>
        <BaseMenu.Positioner side={side} align={align} sideOffset={sideOffset} className="ak:z-50">
          <BaseMenu.Popup {...rest} className={cn(popup(), className)} />
        </BaseMenu.Positioner>
      </ThemeAround>
    </BaseMenu.Portal>
  );
}

export type ItemProps = Omit<BaseMenu.Item.Props, "className"> & { className?: string };

/** An action. */
export function Item({ className, ...rest }: ItemProps): ReactElement {
  return <BaseMenu.Item {...rest} className={cn(item(), className)} />;
}

export type GroupProps = BaseMenu.Group.Props;

/** Items that belong together, named by a `GroupLabel`. */
export function Group(props: GroupProps): ReactElement {
  return <BaseMenu.Group {...props} />;
}

export type GroupLabelProps = Omit<BaseMenu.GroupLabel.Props, "className"> & { className?: string };

/** A group's name, above its items. */
export function GroupLabel({ className, ...rest }: GroupLabelProps): ReactElement {
  return <BaseMenu.GroupLabel {...rest} className={cn(groupLabel(), className)} />;
}

export type RadioGroupProps = BaseMenu.RadioGroup.Props;

/** Items of which one is chosen: its `value` is the chosen item's. */
export function RadioGroup(props: RadioGroupProps): ReactElement {
  return <BaseMenu.RadioGroup {...props} />;
}

export type RadioItemProps = Omit<BaseMenu.RadioItem.Props, "className" | "closeOnClick"> & {
  className?: string;
  /**
   * Whether choosing the item closes the menu.
   * @default true
   */
  closeOnClick?: boolean;
};

/**
 * One choice of a `RadioGroup`, marked with a tick while it is the chosen one. Choosing it closes
 * the menu, unless `closeOnClick` is false.
 */
export function RadioItem({
  className,
  closeOnClick = true,
  children,
  ...rest
}: RadioItemProps): ReactElement {
  return (
    <BaseMenu.RadioItem {...rest} closeOnClick={closeOnClick} className={cn(item(), className)}>
      {children}
      <BaseMenu.RadioItemIndicator className={check()}>
        <CheckGlyph />
      </BaseMenu.RadioItemIndicator>
    </BaseMenu.RadioItem>
  );
}

export type SeparatorProps = Omit<BaseMenu.Separator.Props, "className"> & { className?: string };

/** A rule between groups of items. */
export function Separator({ className, ...rest }: SeparatorProps): ReactElement {
  return <BaseMenu.Separator {...rest} className={cn(separator(), className)} />;
}
