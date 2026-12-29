import { Metadata } from "@aikuora/sites/shell";
import { Theme } from "@aikuora/ui";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { AS_SERVED, lookOf } from "../../look.ts";
import type { Look } from "../../look.ts";
import { screenOf } from "../../screens.ts";

/** One screen with nothing around it, in the theme, the accent and the mode its address asks for. */
export const Route = createFileRoute("/screens/$name")({
  beforeLoad: ({ params }) => {
    if (screenOf(params.name) === undefined) {
      throw notFound();
    }
  },
  component: function Whole() {
    const screen = screenOf(Route.useParams().name)!;
    // The page is served as a file, with no knowledge of what its address asks for.
    const [look, setLook] = useState<Look>(AS_SERVED);
    useEffect(() => setLook(lookOf(location.search)), []);
    useEffect(() => {
      document.documentElement.dataset["uiMode"] = look.mode;
      document.documentElement.dataset["uiTheme"] = look.theme;
    }, [look]);
    return (
      // No form of a screen is sent anywhere.
      <Theme
        name={look.theme}
        mode={look.mode}
        tokens={look.tokens}
        onSubmit={(event) => event.preventDefault()}
      >
        <Metadata title={`${screen.title} · Aikuora UI`} description={screen.description} />
        <screen.Screen />
      </Theme>
    );
  },
});
