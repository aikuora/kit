import { Tabs as BaseTabs } from "@base-ui/react/tabs";
import type { ReactElement } from "react";

import { cn } from "../../utils/cn.ts";
import { list, panel, root, tab } from "./tabs.variants.ts";

export type RootProps = Omit<BaseTabs.Root.Props, "className"> & { className?: string };

/**
 * Panels shown one at a time, each named by a tab. The first tab's panel shows unless
 * `defaultValue` or `value` names another.
 */
export function Root({ className, ...rest }: RootProps): ReactElement {
  return <BaseTabs.Root {...rest} className={cn(root(), className)} />;
}

export type ListProps = Omit<BaseTabs.List.Props, "className"> & { className?: string };

/** The row of tabs: Tab moves into it and out, the arrow keys move along it. */
export function List({ className, ...rest }: ListProps): ReactElement {
  return <BaseTabs.List {...rest} className={cn(list(), className)} />;
}

export type TabProps = Omit<BaseTabs.Tab.Props, "className"> & { className?: string };

/** One tab, which shows the panel of the same `value`. */
export function Tab({ className, ...rest }: TabProps): ReactElement {
  return <BaseTabs.Tab {...rest} className={cn(tab(), className)} />;
}

export type PanelProps = Omit<BaseTabs.Panel.Props, "className"> & { className?: string };

/**
 * What a tab shows. A hidden panel leaves the page unless `keepMounted` keeps it there, hidden, for
 * what must stay in the document.
 */
export function Panel({ className, ...rest }: PanelProps): ReactElement {
  return <BaseTabs.Panel {...rest} className={cn(panel(), className)} />;
}
