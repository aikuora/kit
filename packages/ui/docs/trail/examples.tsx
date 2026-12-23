import { Trail } from "@aikuora/ui";

export function Sent() {
  return (
    <Trail.Root>
      <Trail.Step label="Asked by">AndesCRM</Trail.Step>
      <Trail.Step label="Approved by">Ana Souza</Trail.Step>
      <Trail.Step label="Through">Gateway</Trail.Step>
      <Trail.Step status="success">Mailer accepted it</Trail.Step>
    </Trail.Root>
  );
}

export function Stopped() {
  return (
    <Trail.Root>
      <Trail.Step label="Asked by">AndesCRM</Trail.Step>
      <Trail.Step label="Through">Gateway</Trail.Step>
      <Trail.Step status="failure">Stopped: CRM has no key</Trail.Step>
    </Trail.Root>
  );
}

export function Waiting() {
  return (
    <Trail.Root>
      <Trail.Step label="Asked by">AndesCRM</Trail.Step>
      <Trail.Step status="waiting">Waits for your approval</Trail.Step>
    </Trail.Root>
  );
}
