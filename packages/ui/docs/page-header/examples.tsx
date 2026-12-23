import { Button, PageHeader, Status } from "@aikuora/ui";

export function Live() {
  return (
    <PageHeader.Root className="w-full">
      <PageHeader.Eyebrow>
        <Status.Mark status="success" size="sm" live />
        Live · version 3 · Thursday, December 18
      </PageHeader.Eyebrow>
      <PageHeader.Title render={<h2 />}>
        AndesCRM’s AI is live in 3 systems. Nothing needs you.
      </PageHeader.Title>
      <PageHeader.Lead>
        Today it acted 232 times for Acme and BigBang. Every change it made was approved by the
        person who asked for it.
      </PageHeader.Lead>
    </PageHeader.Root>
  );
}

export function WithActions() {
  return (
    <PageHeader.Root className="w-full">
      <PageHeader.Eyebrow>
        <Status.Mark status="waiting" size="sm" />
        Thursday, December 18 · 11:24
      </PageHeader.Eyebrow>
      <PageHeader.Title render={<h2 />}>2 things need you.</PageHeader.Title>
      <PageHeader.Lead>
        Until you act, AndesCRM’s AI can’t book meetings or update opportunities. Everything else
        keeps working.
      </PageHeader.Lead>
      <PageHeader.Actions>
        <Button.Root variant="primary">Review</Button.Root>
      </PageHeader.Actions>
    </PageHeader.Root>
  );
}

export function TitleOnly() {
  return (
    <PageHeader.Root className="w-full">
      <PageHeader.Title render={<h2 />}>AndesCRM’s AI reaches 3 systems.</PageHeader.Title>
    </PageHeader.Root>
  );
}
