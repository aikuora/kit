import { MiniChart } from "@aikuora/ui";

const ROW = "flex items-center justify-between gap-4 text-body text-ink";

export function Shapes() {
  return (
    <div className="flex w-full max-w-xs flex-col gap-3">
      <div className={ROW}>
        Runs
        <MiniChart.Root label="Runs" values={[310, 352, 330, 391, 380, 425, 431]} unit="count" />
      </div>
      <div className={ROW}>
        Publications
        <MiniChart.Root
          shape="bar"
          label="Publications"
          values={[4, 7, 3, 8, 6, 9, 7]}
          unit="count"
        />
      </div>
      <div className={ROW}>
        Approvals
        <MiniChart.Root
          shape="area"
          label="Approvals"
          values={[12, 15, 19, 17, 22, 25, 31]}
          unit="count"
        />
      </div>
    </div>
  );
}

export function Marked() {
  return (
    <div className={`${ROW} w-full max-w-xs`}>
      Busiest day
      <MiniChart.Root
        shape="bar"
        label="Busiest day"
        values={[4, 7, 3, 12, 6, 9, 7]}
        unit="count"
        mark={3}
      />
    </div>
  );
}
