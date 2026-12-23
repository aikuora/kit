import { ComparisonChart } from "@aikuora/ui";
import { useState } from "react";

const FRAMEWORKS = [
  { key: "astro", label: "Astro" },
  { key: "next", label: "Next.js" },
  { key: "remix", label: "Remix" },
  { key: "tanstack", label: "TanStack Start" },
];

const WORDS = { metric: "Measure", more: "More is better", less: "Less is better" };

export function Frameworks() {
  const [picked, setPicked] = useState<string>();
  return (
    <ComparisonChart.Root
      className="w-full"
      label="Frameworks"
      items={FRAMEWORKS}
      metrics={[
        {
          key: "load",
          label: "Load",
          unit: "duration",
          better: "less",
          values: { astro: 0.8, next: 1.4, remix: 1.1, tanstack: 0.9 },
        },
        {
          key: "size",
          label: "Size",
          unit: "bytes",
          better: "less",
          values: { astro: 41_000, next: 92_000, remix: 68_000, tanstack: 57_000 },
        },
        {
          key: "maturity",
          label: "Maturity",
          unit: "count",
          better: "more",
          values: { astro: 6, next: 9, remix: 5, tanstack: 2 },
        },
      ]}
      words={WORDS}
      selected={picked}
      onSelect={setPicked}
    />
  );
}

export function Plain() {
  return (
    <ComparisonChart.Root
      className="w-full"
      label="Systems by calls"
      items={[
        { key: "mailer", label: "Mailer" },
        { key: "crm", label: "CRM" },
        { key: "calendar", label: "Calendar" },
      ]}
      metrics={[
        {
          key: "calls",
          label: "Calls",
          unit: "count",
          better: "more",
          values: { mailer: 1_820, crm: 4_100, calendar: 960 },
        },
      ]}
      words={WORDS}
    />
  );
}
