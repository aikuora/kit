import { FunnelChart } from "@aikuora/ui";

export function Adoption() {
  return (
    <FunnelChart.Root
      className="w-full"
      label="Adoption, last month"
      steps={[
        { key: "signed", label: "Signed up", value: 1_284 },
        { key: "workspace", label: "Made a workspace", value: 912 },
        { key: "installed", label: "Installed one", value: 565 },
        { key: "back", label: "Came back", value: 372 },
      ]}
      unit="count"
      measure="People"
    />
  );
}
