import { createFileRoute, notFound } from "@tanstack/react-router";

import { DocPage } from "../../page.tsx";
import { pageOf } from "../../pages.ts";

export const Route = createFileRoute("/_docs/$slug")({
  beforeLoad: ({ params }) => {
    if (pageOf(params.slug) === undefined) {
      throw notFound();
    }
  },
  component: function Slug() {
    return <DocPage slug={Route.useParams().slug} />;
  },
});
