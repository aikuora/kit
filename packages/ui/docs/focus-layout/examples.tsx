import {
  ArrowRightGlyph,
  Avatar,
  Button,
  FocusLayout,
  LayersGlyph,
  ShieldCheckGlyph,
  Status,
  Text,
} from "@aikuora/ui";

function Person() {
  return (
    <>
      <span className="max-sm:hidden">Lucía Fernández</span>
      <Avatar.Root initials="LF" size="sm" />
    </>
  );
}

export function Approval() {
  return (
    <FocusLayout.Root className="min-h-0 w-full overflow-hidden rounded-ui-lg">
      <FocusLayout.Header>
        <FocusLayout.Back href="#overview">Back to Overview</FocusLayout.Back>
        <FocusLayout.Context>
          <LayersGlyph />
          AndesCRM · Approval
        </FocusLayout.Context>
        <FocusLayout.End>
          <Person />
        </FocusLayout.End>
      </FocusLayout.Header>
      <FocusLayout.Body render={<div />}>
        <FocusLayout.Heading>
          <FocusLayout.Eyebrow>
            <Status.Mark status="waiting" size="sm" />
            Version 1 asks · deployed today at 09:30 by Joaquín Paz, AndesLab
          </FocusLayout.Eyebrow>
          <FocusLayout.Title render={<h2 />}>
            Let AndesCRM’s AI send emails through Mailer?
          </FocusLayout.Title>
          <FocusLayout.Lead>
            AndesCRM’s AI can send emails through Mailer. It sends the recipient, subject and text.
          </FocusLayout.Lead>
        </FocusLayout.Heading>
        <FocusLayout.Section>
          <FocusLayout.SectionTitle render={<h3 />}>What it would do</FocusLayout.SectionTitle>
          <Text>It changes something outside AndesCRM: an email really leaves.</Text>
        </FocusLayout.Section>
      </FocusLayout.Body>
      <FocusLayout.Footer>
        <FocusLayout.Note>
          <ShieldCheckGlyph />
          You’ll sign in again to confirm it’s you.
        </FocusLayout.Note>
        <FocusLayout.Actions>
          <Button.Root variant="ghost">Not now</Button.Root>
          <Button.Root variant="primary">Approve</Button.Root>
        </FocusLayout.Actions>
      </FocusLayout.Footer>
    </FocusLayout.Root>
  );
}

export function Done() {
  return (
    <FocusLayout.Root className="min-h-0 w-full overflow-hidden rounded-ui-lg">
      <FocusLayout.Header>
        <FocusLayout.Back href="#overview">Close</FocusLayout.Back>
        <FocusLayout.Context>AndesCRM · Mailer’s key</FocusLayout.Context>
      </FocusLayout.Header>
      <FocusLayout.Body render={<div />}>
        <Status.Mark status="success" size="xl" />
        <FocusLayout.Heading>
          <FocusLayout.Eyebrow>Sealed today at 09:52</FocusLayout.Eyebrow>
          <FocusLayout.Title render={<h2 />}>
            Mailer’s key is sealed. AndesCRM’s AI is live.
          </FocusLayout.Title>
        </FocusLayout.Heading>
      </FocusLayout.Body>
      <FocusLayout.Footer>
        <FocusLayout.Actions>
          <Button.Root variant="primary">
            Go to Overview
            <Button.Icon>
              <ArrowRightGlyph />
            </Button.Icon>
          </Button.Root>
        </FocusLayout.Actions>
      </FocusLayout.Footer>
    </FocusLayout.Root>
  );
}

export function Invitation() {
  return (
    <FocusLayout.Root className="min-h-0 w-full overflow-hidden rounded-ui-lg">
      <FocusLayout.Header>
        <FocusLayout.Context>AndesCRM’s console</FocusLayout.Context>
      </FocusLayout.Header>
      <FocusLayout.Body render={<div />} className="max-w-[560px]">
        <FocusLayout.Heading>
          <FocusLayout.Eyebrow>Invitation from AndesLab</FocusLayout.Eyebrow>
          <FocusLayout.Title render={<h2 />}>
            You’re invited to administer AndesCRM
          </FocusLayout.Title>
          <FocusLayout.Lead>
            AndesLab named you the project admin of AndesCRM. Here you govern what its AI does
            outside AndesCRM.
          </FocusLayout.Lead>
        </FocusLayout.Heading>
        <Button.Root variant="primary" size="lg" block>
          Sign in with Google
        </Button.Root>
      </FocusLayout.Body>
    </FocusLayout.Root>
  );
}
