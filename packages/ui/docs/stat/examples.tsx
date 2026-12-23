import { MiniChart, Stat } from "@aikuora/ui";

export function Systems() {
  return (
    <Stat.Root>
      <Stat.Label>Systems</Stat.Label>
      <Stat.Value>
        3<Stat.Unit>of 3 fully live</Stat.Unit>
      </Stat.Value>
      <Stat.Detail>Mailer, CRM and Calendar</Stat.Detail>
    </Stat.Root>
  );
}

export function WithChart() {
  return (
    <Stat.Root className="w-full max-w-xs gap-3">
      <Stat.Label>Actions</Stat.Label>
      <Stat.Value>
        232<Stat.Unit>in 14 days</Stat.Unit>
      </Stat.Value>
      <MiniChart.Root
        shape="bar"
        values={[12, 18, 9, 0, 22, 31, 27, 19, 24, 0, 28, 35, 30, 17]}
        unit="count"
        label="Actions today"
      />
    </Stat.Root>
  );
}

export function Row() {
  return (
    <div className="grid w-full grid-cols-2 gap-6 sm:grid-cols-3">
      <Stat.Root>
        <Stat.Label>Waiting for you</Stat.Label>
        <Stat.Value>2</Stat.Value>
        <Stat.Detail>The oldest since 09:12</Stat.Detail>
      </Stat.Root>
      <Stat.Root>
        <Stat.Label>Approved today</Stat.Label>
        <Stat.Value>14</Stat.Value>
      </Stat.Root>
      <Stat.Root>
        <Stat.Label>Stopped</Stat.Label>
        <Stat.Value>1</Stat.Value>
        <Stat.Detail>CRM has no key</Stat.Detail>
      </Stat.Root>
    </div>
  );
}
