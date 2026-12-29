import { Field } from "@aikuora/ui";

export function Credential() {
  return (
    <Field.Root className="w-full max-w-sm">
      <Field.Label>Notes API key</Field.Label>
      <Field.Control type="password" autoComplete="off" spellCheck={false} />
      <Field.Description>
        Sealed in this browser before it is sent; no one can read it back.
      </Field.Description>
    </Field.Root>
  );
}

export function Password() {
  return (
    <Field.Root className="w-full max-w-sm">
      <Field.Label>Password</Field.Label>
      <Field.Password autoComplete="new-password" defaultValue="correct horse battery" />
      <Field.Description>At least 8 characters; several words are better.</Field.Description>
    </Field.Root>
  );
}

export function Invalid() {
  return (
    <Field.Root invalid className="w-full max-w-sm">
      <Field.Label>Notes API key</Field.Label>
      <Field.Control
        type="password"
        autoComplete="off"
        spellCheck={false}
        defaultValue="nk_4f9a0c2e"
      />
      <Field.Description>
        Sealed in this browser before it is sent; no one can read it back.
      </Field.Description>
      <Field.Error>This key is too short: a notes API key has 32 characters.</Field.Error>
    </Field.Root>
  );
}

export function Disabled() {
  return (
    <Field.Root disabled className="w-full max-w-sm">
      <Field.Label>Notes API key</Field.Label>
      <Field.Control type="password" autoComplete="off" defaultValue="nk_4f9a0c2e7b1d" />
      <Field.Description>Revoked on 18 December by Marta Ruiz.</Field.Description>
    </Field.Root>
  );
}
