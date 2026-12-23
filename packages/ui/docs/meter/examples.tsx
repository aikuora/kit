import { Meter } from "@aikuora/ui";

export function Tokens() {
  return (
    <Meter.Root
      className="w-full max-w-sm"
      label="Tokens this month"
      value={61_000}
      max={100_000}
    />
  );
}

export function Past() {
  return <Meter.Root className="w-full max-w-sm" label="Emails today" value={336} max={300} />;
}

export function Said() {
  return (
    <Meter.Root
      className="w-full max-w-sm"
      label="Emails a day, Mailer"
      value={164}
      max={300}
      valueText="164 of 300 emails"
    />
  );
}

export function Limits() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-5">
      <Meter.Root label="Mailer" value={40} max={300} />
      <Meter.Root label="CRM" value={88} max={100} />
      <Meter.Root label="Calendar" value={0} max={0} />
    </div>
  );
}
