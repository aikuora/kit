import { BrowserGlyph, Button, CardLayout, ItemList, PhoneGlyph, Pill, Text } from "@aikuora/ui";
import { useRef, useState } from "react";
import type { ReactElement } from "react";

import { SESSIONS } from "./sample.ts";

type Session = (typeof SESSIONS)[number];

/** A session, and the button that closes it unless it is the one the person is in. */
function Row({ session, onClose }: { session: Session; onClose: () => void }): ReactElement {
  return (
    <ItemList.Item>
      <ItemList.Mark>{session.phone ? <PhoneGlyph /> : <BrowserGlyph />}</ItemList.Mark>
      <ItemList.Content>
        <ItemList.Name>{session.name}</ItemList.Name>
        <ItemList.Detail>{session.used}</ItemList.Detail>
      </ItemList.Content>
      <ItemList.Action>
        {session.here ? (
          <Pill.Root>This session</Pill.Root>
        ) : (
          <Button.Root
            size="sm"
            aria-label={`Close the session of ${session.name}`}
            onClick={onClose}
          >
            Close
          </Button.Root>
        )}
      </ItemList.Action>
    </ItemList.Item>
  );
}

/** The person's open sessions, each with a way to close it, and the ways to close more than one. */
export function Sessions(): ReactElement {
  const [sessions, setSessions] = useState(SESSIONS);
  const [told, tell] = useState("");
  const said = useRef<HTMLParagraphElement>(null);
  // The button that was pressed leaves with its row, so the focus goes to what says it happened.
  const keep = (kept: typeof SESSIONS, words: string) => {
    setSessions(kept);
    tell(words);
    said.current?.focus();
  };
  return (
    <>
      <CardLayout.Section aria-labelledby="sessions">
        <CardLayout.SectionTitle id="sessions">Open sessions</CardLayout.SectionTitle>
        <ItemList.Root flush>
          {sessions.map((session) => (
            <Row
              key={session.name}
              session={session}
              onClose={() =>
                keep(
                  sessions.filter((other) => other !== session),
                  `The session of ${session.name} was closed.`,
                )
              }
            />
          ))}
        </ItemList.Root>
        <Text ref={said} role="status" tabIndex={-1} size="meta" tone="muted">
          {told}
        </Text>
      </CardLayout.Section>
      <CardLayout.Actions>
        {sessions.length > 1 ? (
          <Button.Root
            onClick={() =>
              keep(
                sessions.filter((session) => session.here),
                "The other sessions were closed.",
              )
            }
          >
            Close the others
          </Button.Root>
        ) : null}
        <Button.Root>Sign out</Button.Root>
      </CardLayout.Actions>
    </>
  );
}
