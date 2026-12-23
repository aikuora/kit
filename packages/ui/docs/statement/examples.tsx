import { KeyGlyph, PenGlyph, PersonGlyph, Statement } from "@aikuora/ui";

export function Facts() {
  return (
    <div className="flex max-w-xl flex-col gap-ui-4">
      <Statement.Root tone="waiting">
        <Statement.Icon>
          <PenGlyph />
        </Statement.Icon>
        <Statement.Title>
          It changes something outside AndesCRM: an email really leaves.
        </Statement.Title>
        <Statement.Description>A sent email can’t be taken back.</Statement.Description>
      </Statement.Root>
      <Statement.Root>
        <Statement.Icon>
          <PersonGlyph />
        </Statement.Icon>
        <Statement.Title>
          The person who asked approves each email before it leaves.
        </Statement.Title>
        <Statement.Description>
          In AndesCRM they see exactly what will happen first. Here you decide whether the AI may do
          it at all.
        </Statement.Description>
      </Statement.Root>
      <Statement.Root>
        <Statement.Icon>
          <KeyGlyph />
        </Statement.Icon>
        <Statement.Title>
          It needs Mailer’s API key. You’ll enter it right after approving.
        </Statement.Title>
      </Statement.Root>
    </div>
  );
}
