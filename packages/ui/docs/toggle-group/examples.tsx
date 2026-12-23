import { ToggleGroup } from "@aikuora/ui";
import { useState } from "react";

const RANGES = [
  { value: "day", label: "Day" },
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
];

export function Range() {
  return <ToggleGroup.Root label="Range" options={RANGES} defaultValue="week" />;
}

export function Kept() {
  const [range, setRange] = useState("day");
  return (
    <div className="flex flex-col items-start gap-3 text-body text-muted">
      <ToggleGroup.Root label="Range" options={RANGES} value={range} onValueChange={setRange} />
      <p>Showing the last {range}.</p>
    </div>
  );
}
