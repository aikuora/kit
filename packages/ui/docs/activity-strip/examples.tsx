import { ActivityStrip } from "@aikuora/ui";

const HOURS = [0, 2.5, 0, 1, 1.5, 4, 0, 0, 3, 3.5, 4, 1, 3.5, 2];

export function Work() {
  return (
    <ActivityStrip.Root
      className="w-full"
      label="Work of the last 14 days"
      days={HOURS.map((hours, index) => ({
        label: `${index === 13 ? "Today" : `Dec ${index + 5}`}: ${hours === 0 ? "nothing" : `${hours} h`}`,
        value: hours,
      }))}
      mark={13}
    />
  );
}
