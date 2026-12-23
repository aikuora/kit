import { BarChart } from "@aikuora/ui";

const DAYS = Array.from({ length: 13 }, (_, index) => `Dec ${index + 6}`).concat("today");

export function Tokens() {
  return (
    <BarChart.Root
      className="w-full"
      label="Tokens per day, the last 14 days"
      categories={DAYS}
      series={[
        {
          key: "tokens",
          label: "Tokens",
          values: [
            18_200, 23_900, 8_700, 0, 31_000, 42_600, 38_100, 46_900, 29_400, 11_800, 51_200,
            44_700, 58_900, 63_100,
          ],
        },
      ]}
      unit="count"
      mark={13}
    />
  );
}

export function Stacked() {
  return (
    <BarChart.Root
      className="w-full"
      label="Publications by language, the last 7 days"
      categories={["Dec 13", "Dec 14", "Dec 15", "Dec 16", "Dec 17", "Dec 18", "today"]}
      series={[
        { key: "python", label: "Python", values: [6, 8, 3, 9, 7, 10, 8] },
        { key: "typescript", label: "TypeScript", values: [4, 5, 2, 6, 5, 4, 6] },
        { key: "rust", label: "Rust", values: [1, 2, 0, 3, 2, 1, 3] },
        { key: "go", label: "Go", values: [1, 0, 1, 1, 0, 2, 1] },
      ]}
      unit="count"
      mark={6}
    />
  );
}

const WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function Shared() {
  return (
    <div className="grid w-full gap-6 sm:grid-cols-2">
      <BarChart.Root
        label="Calls to Mailer, last week"
        categories={WEEK}
        series={[{ key: "calls", label: "Calls", values: [42, 51, 38, 60, 47, 9, 4] }]}
        unit="count"
        max={120}
      />
      <BarChart.Root
        label="Calls to CRM, last week"
        categories={WEEK}
        series={[{ key: "calls", label: "Calls", values: [88, 104, 97, 112, 91, 12, 6] }]}
        unit="count"
        max={120}
      />
    </div>
  );
}

export function Nothing() {
  return (
    <BarChart.Root
      className="w-full"
      label="Failed runs, last week"
      categories={WEEK}
      series={[{ key: "failed", label: "Failed runs", values: [0, 0, 0, 0, 0, 0, 0] }]}
      unit="count"
    />
  );
}
