import { LineChart } from "@aikuora/ui";

const DAYS = Array.from({ length: 13 }, (_, index) => `Dec ${index + 6}`).concat("today");

export function Runs() {
  return (
    <LineChart.Root
      className="w-full"
      label="Runs per day, the last 14 days"
      categories={DAYS}
      series={[
        {
          key: "runs",
          label: "Runs",
          values: [412, 455, 398, 330, 478, 520, 531, 556, 470, 384, 563, 588, 601, 620],
        },
        {
          key: "failed",
          label: "Failed",
          values: [14, 9, 18, 6, 11, 16, 3, 7, 12, 5, 8, 2, 9, 4],
        },
      ]}
      unit="count"
      mark={13}
    />
  );
}

export function Area() {
  return (
    <LineChart.Root
      className="w-full"
      shape="area"
      label="Time spent per day, the last 7 days"
      categories={["Dec 13", "Dec 14", "Dec 15", "Dec 16", "Dec 17", "Dec 18", "today"]}
      series={[
        { key: "time", label: "Time", values: [5_400, 7_200, 3_600, 9_000, 8_100, 6_300, 10_800] },
      ]}
      unit="duration"
      mark={6}
    />
  );
}

// Approval, refusal and expiry rates over the last six months.
const RATES = {
  categories: ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  series: [
    { key: "approved", label: "Approved", values: [0.62, 0.7, 0.68, 0.75, 0.81, 0.79] },
    { key: "refused", label: "Refused", values: [0.3, 0.22, 0.25, 0.18, 0.12, 0.15] },
    { key: "expired", label: "Expired", values: [0.08, 0.08, 0.07, 0.07, 0.07, 0.06] },
  ],
} as const;

export function Past() {
  return (
    <LineChart.Root
      className="w-full"
      label="Approval rate by month"
      categories={RATES.categories}
      series={RATES.series}
      unit="percent"
    />
  );
}

export function Compact() {
  return (
    <LineChart.Root
      className="w-full"
      density="compact"
      label="Approval rate by month"
      categories={RATES.categories}
      series={RATES.series}
      unit="percent"
    />
  );
}
