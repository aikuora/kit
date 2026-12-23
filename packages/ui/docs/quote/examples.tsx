import { Quote } from "@aikuora/ui";

export function Attributed() {
  return (
    <Quote.Root className="max-w-xl">
      <Quote.Text>
        Sends a follow-up email to a contact, written from the notes of the last meeting.
      </Quote.Text>
      <Quote.Source>Written by AndesLab’s developers, shown exactly as they wrote it.</Quote.Source>
    </Quote.Root>
  );
}
