import { CalendarGlyph, MailGlyph, Status, Tile, Timeline } from "@aikuora/ui";

export function Log() {
  return (
    <Timeline.Root className="w-full max-w-lg">
      <Timeline.Group>
        <Timeline.Heading detail="Thursday, December 18">Today</Timeline.Heading>
        <Timeline.List>
          <Timeline.Item time="09:51" mark={<Status.Mark status="success" />}>
            <Timeline.Text aside="Mailer">Sent the renewal email to Acme</Timeline.Text>
          </Timeline.Item>
          <Timeline.Item time="09:12" mark={<Status.Mark status="waiting" />}>
            <Timeline.Text aside="Calendar">Wants to book a meeting with Acme</Timeline.Text>
          </Timeline.Item>
          <Timeline.Item time="08:40" mark={<Status.Mark status="failure" />}>
            <Timeline.Text aside="CRM">Could not update an opportunity: no key</Timeline.Text>
          </Timeline.Item>
        </Timeline.List>
      </Timeline.Group>
      <Timeline.Group>
        <Timeline.Heading detail="Wednesday, December 17">Yesterday</Timeline.Heading>
        <Timeline.List>
          <Timeline.Item time="17:05" mark={<Status.Mark status="success" />}>
            <Timeline.Text aside="Mailer">Replied to a support email</Timeline.Text>
          </Timeline.Item>
        </Timeline.List>
      </Timeline.Group>
    </Timeline.Root>
  );
}

export function Tiles() {
  return (
    <Timeline.List className="w-full max-w-lg">
      <Timeline.Item
        dense
        time="09:51"
        mark={
          <Tile.Root size="xs">
            <MailGlyph />
          </Tile.Root>
        }
      >
        <Timeline.Text>Sent an email</Timeline.Text>
      </Timeline.Item>
      <Timeline.Item
        dense
        time="09:12"
        mark={
          <Tile.Root size="xs">
            <CalendarGlyph />
          </Tile.Root>
        }
      >
        <Timeline.Text>Booked a meeting</Timeline.Text>
      </Timeline.Item>
    </Timeline.List>
  );
}

export function Versions() {
  return (
    <Timeline.List className="w-full max-w-lg">
      <Timeline.Item raised time="v4" mark={<Status.Mark status="success" />}>
        <Timeline.Text aside="Today">
          Calendar may book meetings, once you approve each
        </Timeline.Text>
      </Timeline.Item>
      <Timeline.Item raised time="v3" mark={<Status.Mark />}>
        <Timeline.Text aside="Dec 2">CRM may update opportunities</Timeline.Text>
      </Timeline.Item>
    </Timeline.List>
  );
}
