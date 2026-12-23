import { AgentTurn, ApprovalCard, PenGlyph, Quote } from "@aikuora/ui";
import type { ApprovalCardState } from "@aikuora/ui";

export function Waiting() {
  return (
    <ApprovalCard.Root state="waiting" className="w-full max-w-xl">
      <ApprovalCard.Header>
        <ApprovalCard.Icon>
          <PenGlyph />
        </ApprovalCard.Icon>
        <ApprovalCard.Status>Waiting for your approval</ApprovalCard.Status>
        <ApprovalCard.Title>Let the assistant write to your calendar?</ApprovalCard.Title>
      </ApprovalCard.Header>
      <ApprovalCard.Lead>It sends exactly this, and nothing else:</ApprovalCard.Lead>
      <ApprovalCard.Body>
        <ApprovalCard.Value name="title" travel="Sent in the request’s body">
          {'"Design review"'}
        </ApprovalCard.Value>
        <ApprovalCard.Value name="start" travel="Sent in the request’s body">
          {'"2026-12-26T10:00:00-03:00"'}
        </ApprovalCard.Value>
        <Quote.Root>
          <Quote.Text>Books a meeting in the calendar</Quote.Text>
          <Quote.Source>Written by the app’s developers</Quote.Source>
        </Quote.Root>
        <ApprovalCard.Details>
          create_event · POST https://api.calendar.example/v1/events
        </ApprovalCard.Details>
        <ApprovalCard.Answers>
          <ApprovalCard.Reject />
          <ApprovalCard.Approve />
        </ApprovalCard.Answers>
      </ApprovalCard.Body>
      <ApprovalCard.Note>Only you can answer. Nothing is sent until you approve.</ApprovalCard.Note>
    </ApprovalCard.Root>
  );
}

/** What the request is, for the developer who opens the details. */
const REQUEST = "create_event · POST https://api.calendar.example/v1/events";

/** The card for one state, with the words that state says. */
function Event({
  state,
  status,
  title,
  lead,
  note,
}: {
  state: ApprovalCardState;
  status: string;
  title: string;
  lead: string;
  note: string;
}) {
  return (
    <ApprovalCard.Root state={state} className="w-full max-w-xl">
      <ApprovalCard.Header>
        <ApprovalCard.Icon>
          <PenGlyph />
        </ApprovalCard.Icon>
        <ApprovalCard.Status>{status}</ApprovalCard.Status>
        <ApprovalCard.Title>{title}</ApprovalCard.Title>
      </ApprovalCard.Header>
      <ApprovalCard.Lead>{lead}</ApprovalCard.Lead>
      <ApprovalCard.Body>
        <ApprovalCard.Value name="title" travel="Sent in the request’s body">
          {'"Design review"'}
        </ApprovalCard.Value>
        <ApprovalCard.Details>{REQUEST}</ApprovalCard.Details>
        <ApprovalCard.Answers>
          <ApprovalCard.Reject />
          <ApprovalCard.Approve />
        </ApprovalCard.Answers>
      </ApprovalCard.Body>
      <ApprovalCard.Note>{note}</ApprovalCard.Note>
    </ApprovalCard.Root>
  );
}

export function Approving() {
  return (
    <Event
      state="approving"
      status="Approving…"
      title="Let the assistant write to your calendar?"
      lead="It sends exactly this, and nothing else:"
      note="Sending it to api.calendar.example, once, exactly as shown."
    />
  );
}

export function Approved() {
  return (
    <Event
      state="approved"
      status="Approved by you at 14:06"
      title="The assistant wrote to your calendar"
      lead="It sent exactly this:"
      note="Sent once to api.calendar.example, exactly as shown."
    />
  );
}

export function Rejected() {
  return (
    <Event
      state="rejected"
      status="Rejected by you at 14:06"
      title="The assistant didn’t write to your calendar"
      lead="What it would have sent:"
      note="Nothing was sent."
    />
  );
}

export function Expired() {
  return (
    <Event
      state="expired"
      status="Expired at 14:21"
      title="The assistant didn’t write to your calendar"
      lead="What it would have sent:"
      note="No one answered in time, so nothing was sent."
    />
  );
}

export function InATurn() {
  return (
    <AgentTurn.Root className="w-full max-w-xl">
      <AgentTurn.Mark />
      <AgentTurn.Content>
        <AgentTurn.Name>Assistant</AgentTurn.Name>
        <AgentTurn.Text>I’ll book the design review. It waits for your approval:</AgentTurn.Text>
        <Waiting />
      </AgentTurn.Content>
    </AgentTurn.Root>
  );
}
