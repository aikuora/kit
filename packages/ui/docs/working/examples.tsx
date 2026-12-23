import { AgentTurn, Working } from "@aikuora/ui";

export function Alone() {
  return <Working.Root />;
}

export function InATurn() {
  return (
    <AgentTurn.Root className="w-full max-w-xl">
      <AgentTurn.Mark />
      <AgentTurn.Content>
        <AgentTurn.Name>Assistant</AgentTurn.Name>
        <Working.Root>Checking your calendar…</Working.Root>
      </AgentTurn.Content>
    </AgentTurn.Root>
  );
}
