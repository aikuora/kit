import { RadialChart } from "@aikuora/ui";

export function Goal() {
  return <RadialChart.Root label="Reviews done this month" value={61} total={100} unit="count" />;
}

export function Past() {
  return (
    <RadialChart.Root
      label="Tokens of the month's plan"
      value={1_120_000}
      total={1_000_000}
      unit="count"
    />
  );
}
