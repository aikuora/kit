import { SegmentedBar } from "@aikuora/ui";

export function Languages() {
  return (
    <SegmentedBar.Root
      className="w-full"
      label="Publications by language"
      segments={[
        { key: "python", label: "Python", value: 52 },
        { key: "typescript", label: "TypeScript", value: 31 },
        { key: "rust", label: "Rust", value: 17 },
      ]}
      unit="count"
    />
  );
}

export function Four() {
  return (
    <SegmentedBar.Root
      className="w-full"
      label="Storage by kind"
      segments={[
        { key: "logs", label: "Logs", value: 4_200_000_000 },
        { key: "files", label: "Files", value: 2_900_000_000 },
        { key: "keys", label: "Keys", value: 120_000_000 },
        { key: "other", label: "Other", value: 640_000_000 },
      ]}
      unit="bytes"
    />
  );
}

export function Empty() {
  return (
    <SegmentedBar.Root
      className="w-full"
      label="Answers this week"
      segments={[
        { key: "approved", label: "Approved", value: 18 },
        { key: "refused", label: "Refused", value: 0 },
        { key: "expired", label: "Expired", value: 2 },
      ]}
      unit="count"
    />
  );
}
