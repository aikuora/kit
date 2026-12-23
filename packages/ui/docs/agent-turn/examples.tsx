import { AgentTurn, Button, ChatMessage, Working } from "@aikuora/ui";

export function Words() {
  return (
    <AgentTurn.Root className="w-full max-w-xl">
      <AgentTurn.Mark />
      <AgentTurn.Content>
        <AgentTurn.Name>Assistant</AgentTurn.Name>
        <AgentTurn.Text>
          {
            "You have two meetings on Friday:\n1. Design review at 10:00\n2. Weekly planning at 15:00"
          }
        </AgentTurn.Text>
      </AgentTurn.Content>
    </AgentTurn.Root>
  );
}

export function Suggestions() {
  return (
    <AgentTurn.Root className="w-full max-w-xl">
      <AgentTurn.Mark />
      <AgentTurn.Content>
        <AgentTurn.Name>Assistant</AgentTurn.Name>
        <AgentTurn.Text>
          I keep your calendar. Ask me to book a meeting, or to list the ones you have. Before I
          book anything, I show you exactly what I’ll send, and nothing is written until you approve
          it.
        </AgentTurn.Text>
        <div className="flex flex-wrap gap-ui-2">
          <Button.Root size="sm">Book the design review on Friday</Button.Root>
          <Button.Root size="sm">List my meetings</Button.Root>
        </div>
      </AgentTurn.Content>
    </AgentTurn.Root>
  );
}

export function Conversation() {
  return (
    <div className="flex w-full max-w-xl flex-col gap-ui-6">
      <ChatMessage.Root>
        <ChatMessage.Text>What’s on my calendar on Friday?</ChatMessage.Text>
      </ChatMessage.Root>
      <AgentTurn.Root>
        <AgentTurn.Mark />
        <AgentTurn.Content>
          <AgentTurn.Name>Assistant</AgentTurn.Name>
          <AgentTurn.Text>
            The design review at 10:00, and the weekly planning at 15:00.
          </AgentTurn.Text>
        </AgentTurn.Content>
      </AgentTurn.Root>
      <ChatMessage.Root>
        <ChatMessage.Text>Move the planning to 16:00</ChatMessage.Text>
      </ChatMessage.Root>
      <AgentTurn.Root>
        <AgentTurn.Mark />
        <AgentTurn.Content>
          <AgentTurn.Name>Assistant</AgentTurn.Name>
          <Working.Root />
        </AgentTurn.Content>
      </AgentTurn.Root>
    </div>
  );
}
