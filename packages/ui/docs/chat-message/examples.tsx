import { ChatMessage } from "@aikuora/ui";

export function Sent() {
  return (
    <ChatMessage.Root className="w-full max-w-xl">
      <ChatMessage.Text>Book the design review on Friday at 10:00</ChatMessage.Text>
    </ChatMessage.Root>
  );
}

export function Unsent() {
  return (
    <ChatMessage.Root unsent className="w-full max-w-xl">
      <ChatMessage.Text>Move it to 11:00, and invite the whole team</ChatMessage.Text>
      <ChatMessage.Unsent />
    </ChatMessage.Root>
  );
}
