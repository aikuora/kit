import { Button, Composer } from "@aikuora/ui";
import { useState } from "react";

export function Free() {
  return (
    <Composer.Root className="w-full max-w-xl">
      <Composer.Input
        label="Message to the assistant"
        placeholder="Ask the assistant to book a meeting, or to list them"
      />
      <Composer.Send />
    </Composer.Root>
  );
}

export function Held() {
  return (
    <Composer.Root className="w-full max-w-xl" held="Approve or reject its request above to go on">
      <Composer.Input label="Message to the assistant" />
      <Composer.Send />
    </Composer.Root>
  );
}

export function Kept() {
  const [draft, setDraft] = useState("");
  return (
    <div className="flex w-full max-w-xl flex-col gap-ui-3">
      <div className="flex flex-wrap gap-ui-2">
        <Button.Root size="sm" onClick={() => setDraft("Book the design review on Friday")}>
          Book the design review on Friday
        </Button.Root>
        <Button.Root size="sm" onClick={() => setDraft("List my meetings")}>
          List my meetings
        </Button.Root>
      </div>
      <Composer.Root value={draft} onValueChange={setDraft} onSend={() => setDraft("")}>
        <Composer.Input label="Message to the assistant" placeholder="Or write your own" />
        <Composer.Send />
      </Composer.Root>
    </div>
  );
}
