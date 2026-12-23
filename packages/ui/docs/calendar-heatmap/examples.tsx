import { CalendarHeatmap, Locale } from "@aikuora/ui";
import type { CalendarDate } from "@aikuora/ui";

// A value for most days from September 1st to December 18th, as a log would give them.
const DAYS: Partial<Record<CalendarDate, number>> = {};
for (let day = new Date(Date.UTC(2026, 8, 1)); day <= new Date(Date.UTC(2026, 11, 18));) {
  const at = day.getUTCDate() * 7 + day.getUTCMonth() * 3;
  if (at % 5 !== 0) {
    DAYS[day.toISOString().slice(0, 10) as CalendarDate] = (at % 11) + 1;
  }
  day = new Date(day.getTime() + 86_400_000);
}

export function Runs() {
  return (
    <CalendarHeatmap.Root
      label="Runs per day since September"
      period={{ from: "2026-09-01", to: "2026-12-18" }}
      days={DAYS}
      unit="count"
      measure="Runs"
      today="2026-12-18"
    />
  );
}

export function Sunday() {
  return (
    <Locale language="en-US">
      <CalendarHeatmap.Root
        label="Runs per day this autumn"
        period={{ from: "2026-10-01", to: "2026-12-18" }}
        days={DAYS}
        unit="count"
        measure="Runs"
        today="2026-12-18"
      />
    </Locale>
  );
}
