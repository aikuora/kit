import { createFileRoute } from "@tanstack/react-router";

import { DocPage } from "../../page.tsx";

export const Route = createFileRoute("/_docs/")({
  component: () => <DocPage slug="" />,
});
