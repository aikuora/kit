import { ScatterChart } from "@aikuora/ui";

const FRAMEWORKS = [
  { key: "astro", label: "Astro", x: 42, y: 0.8 },
  { key: "next", label: "Next.js", x: 96, y: 1.4 },
  { key: "remix", label: "Remix", x: 71, y: 1.1 },
  { key: "tanstack", label: "TanStack Start", x: 58, y: 0.9 },
  { key: "nuxt", label: "Nuxt", x: 88, y: 1.25 },
  { key: "svelte", label: "SvelteKit", x: 35, y: 0.7 },
];

export function Frameworks() {
  return (
    <ScatterChart.Root
      className="w-full"
      label="Packages and load time of each framework"
      points={FRAMEWORKS}
      x={{ label: "Packages", unit: "count" }}
      y={{ label: "Load", unit: "duration" }}
      mark="astro"
    />
  );
}

export function Unmarked() {
  return (
    <ScatterChart.Root
      className="w-full"
      label="Size and calls of each extension"
      points={[
        { key: "mailer", label: "Mailer", x: 412_000, y: 1_820 },
        { key: "crm", label: "CRM", x: 1_300_000, y: 4_100 },
        { key: "calendar", label: "Calendar", x: 230_000, y: 960 },
        { key: "drive", label: "Drive", x: 2_100_000, y: 2_700 },
      ]}
      x={{ label: "Size", unit: "bytes" }}
      y={{ label: "Calls", unit: "count" }}
    />
  );
}
