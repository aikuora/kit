import { Locale, Meter, MiniChart } from "@aikuora/ui";

function Usage() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <Meter.Root label="Tokens" value={1_234_567} max={2_000_000} />
      <div className="flex items-center justify-between text-body text-ink">
        Time
        <MiniChart.Root label="Time" values={[3_600, 5_400, 4_200, 9_000]} unit="duration" />
      </div>
    </div>
  );
}

export function Languages() {
  return (
    <div className="grid w-full gap-6 sm:grid-cols-2">
      <Locale language="en">
        <Usage />
      </Locale>
      <Locale language="es-CL">
        <Usage />
      </Locale>
    </div>
  );
}
