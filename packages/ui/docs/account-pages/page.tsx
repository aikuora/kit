import { Button, CardLayout } from "@aikuora/ui";
import { Wordmark } from "@aikuora/ui/themes/aikuora";
import type { ReactElement, ReactNode } from "react";

/** What every page of an account shares: the logo, the title and its lead, and the language. */
export function AccountPage({
  title,
  lead,
  children,
}: {
  title: string;
  lead: string;
  children: ReactNode;
}): ReactElement {
  return (
    <CardLayout.Root>
      <CardLayout.Card>
        <CardLayout.Logo href="#start">
          <Wordmark label="Aikuora, home" />
        </CardLayout.Logo>
        <CardLayout.Heading>
          <CardLayout.Title>{title}</CardLayout.Title>
          <CardLayout.Lead>{lead}</CardLayout.Lead>
        </CardLayout.Heading>
        {children}
      </CardLayout.Card>
      <CardLayout.Footer>
        <Button.Root variant="ghost" size="sm" lang="es">
          Español
        </Button.Root>
      </CardLayout.Footer>
    </CardLayout.Root>
  );
}
