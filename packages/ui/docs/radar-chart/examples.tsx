import { RadarChart } from "@aikuora/ui";

const KINDS = ["Tools", "Agents", "Skills", "Views", "Connectors"] as const;

export function Months() {
  return (
    <RadarChart.Root
      className="w-full"
      label="Use by kind, October and November"
      axes={KINDS}
      series={[
        { key: "october", label: "October", values: [30, 12, 20, 8, 15] },
        { key: "november", label: "November", values: [40, 18, 22, 10, 25] },
      ]}
      unit="count"
    />
  );
}

export function One() {
  return (
    <RadarChart.Root
      className="w-full"
      label="Checks passed by area"
      axes={["Access", "Keys", "Logs", "Limits"]}
      series={[{ key: "passed", label: "Passed", values: [0.9, 0.75, 0.6, 1] }]}
      unit="percent"
    />
  );
}
