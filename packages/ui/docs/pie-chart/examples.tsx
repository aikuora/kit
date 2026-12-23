import { PieChart } from "@aikuora/ui";

const LANGUAGES = [
  { key: "python", label: "Python", value: 52 },
  { key: "typescript", label: "TypeScript", value: 31 },
  { key: "rust", label: "Rust", value: 17 },
] as const;

export function Pie() {
  return <PieChart.Root label="Publications by language" segments={LANGUAGES} unit="count" />;
}

export function Donut() {
  return (
    <PieChart.Root
      shape="donut"
      label="Answers this week"
      segments={[
        { key: "approved", label: "Approved", value: 41 },
        { key: "refused", label: "Refused", value: 9 },
        { key: "expired", label: "Expired", value: 4 },
        { key: "waiting", label: "Waiting", value: 2 },
      ]}
      unit="count"
    />
  );
}
