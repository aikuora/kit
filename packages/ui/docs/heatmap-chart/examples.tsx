import { HeatmapChart } from "@aikuora/ui";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];
const HOURS = ["8", "10", "12", "14", "16", "18", "20", "22"];
const RUNS = [
  [2, 9, 14, 8, 15, 5, 1, 0],
  [4, 15, 13, 6, 9, 9, 1, 0],
  [1, 8, 9, 14, 15, 4, 0, 0],
  [5, 4, 14, 9, 8, 2, 1, 0],
  [2, 9, 4, 5, 2, 0, 0, 0],
];

export function Hours() {
  return (
    <HeatmapChart.Root
      className="w-full"
      label="Runs by day and hour, this week"
      rows={DAYS}
      columns={HOURS}
      values={RUNS}
      unit="count"
      mark={3}
    />
  );
}

export function Unmarked() {
  return (
    <HeatmapChart.Root
      className="w-full"
      label="Time waiting by system and day"
      rows={["Mailer", "CRM", "Calendar"]}
      columns={DAYS}
      values={[
        [120, 0, 340, 60, 0],
        [900, 1_500, 600, 0, 30],
        [0, 0, 45, 0, 0],
      ]}
      unit="duration"
    />
  );
}
