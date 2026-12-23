import { Button, Steps } from "@aikuora/ui";

export function Setup() {
  return (
    <Steps.Root className="w-full">
      <Steps.Item state="done">
        <Steps.Title>Connect Mailer</Steps.Title>
        <Steps.Detail>Its key is sealed.</Steps.Detail>
      </Steps.Item>
      <Steps.Item state="current">
        <Steps.Title>Connect CRM</Steps.Title>
        <Steps.Detail>Add the key AndesCRM uses for it.</Steps.Detail>
        <Steps.Action>
          <Button.Root size="sm" variant="primary">
            Add key
          </Button.Root>
        </Steps.Action>
      </Steps.Item>
      <Steps.Item state="todo">
        <Steps.Title>Connect Calendar</Steps.Title>
        <Steps.Detail>After CRM.</Steps.Detail>
      </Steps.Item>
    </Steps.Root>
  );
}

export function Revoking() {
  return (
    <Steps.Root direction="down" className="w-full max-w-sm">
      <Steps.Item state="done">
        <Steps.Title>New calls stopped</Steps.Title>
        <Steps.Detail>10:03:12</Steps.Detail>
      </Steps.Item>
      <Steps.Item state="current">
        <Steps.Title>Calls already on their way: 1 of 2 ended</Steps.Title>
        <Steps.Detail>The Gateway lets the last one finish.</Steps.Detail>
      </Steps.Item>
      <Steps.Item state="todo">
        <Steps.Title>Confirmed</Steps.Title>
      </Steps.Item>
    </Steps.Root>
  );
}

export function Worded() {
  return (
    <Steps.Root direction="down" className="w-full max-w-sm">
      <Steps.Item state="done" stateLabel="Hecho:">
        <Steps.Title>Mailer conectado</Steps.Title>
      </Steps.Item>
      <Steps.Item state="current" stateLabel="Paso actual:">
        <Steps.Title>Conectar CRM</Steps.Title>
      </Steps.Item>
      <Steps.Item state="todo" stateLabel="Por hacer:">
        <Steps.Title>Conectar Calendar</Steps.Title>
      </Steps.Item>
    </Steps.Root>
  );
}
