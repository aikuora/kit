import { ProgressBar } from "@aikuora/ui";

export function Upload() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-2 text-body text-muted">
      <p className="flex justify-between">
        <span className="text-ink">Uploading the log</span>
        <span>42%</span>
      </p>
      <ProgressBar.Root label="Uploading the log" value={0.42} />
    </div>
  );
}

export function Files() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-2 text-body text-muted">
      <p>12 of 40 files imported</p>
      <ProgressBar.Root label="Importing files" value={12 / 40} valueText="12 of 40 files" />
    </div>
  );
}
