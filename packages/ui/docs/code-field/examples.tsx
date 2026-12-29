import { CodeField, Field } from "@aikuora/ui";

export function SixDigits() {
  return (
    <Field.Root className="w-full max-w-sm">
      <Field.Label>6-digit code</Field.Label>
      <CodeField.Root />
      <Field.Description>We sent it to name@example.com.</Field.Description>
    </Field.Root>
  );
}

export function Refused() {
  return (
    <Field.Root invalid className="w-full max-w-sm">
      <Field.Label>6-digit code</Field.Label>
      <CodeField.Root defaultValue="424242" />
      <Field.Error>That code isn’t right, or it no longer works.</Field.Error>
    </Field.Root>
  );
}

export function Letters() {
  return (
    <Field.Root className="w-full max-w-64">
      <Field.Label>Pairing code</Field.Label>
      <CodeField.Root length={4} validationType="alphanumeric" autoComplete="off" />
    </Field.Root>
  );
}
