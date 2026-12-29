import { Divider, Field, GithubGlyph, Button, Stack } from "@aikuora/ui";

export function Words() {
  return (
    <Stack className="w-full max-w-sm">
      <Button.Root block>
        <Button.Icon>
          <GithubGlyph />
        </Button.Icon>
        Continue with GitHub
      </Button.Root>
      <Divider>or with your email</Divider>
      <Field.Root>
        <Field.Label>Email</Field.Label>
        <Field.Control type="email" autoComplete="email" />
      </Field.Root>
    </Stack>
  );
}

export function Plain() {
  return (
    <Stack className="w-full max-w-sm text-nav">
      <span>Marta Ruiz approved this change at 14:02.</span>
      <Divider />
      <span>The notes service ran it at 14:03.</span>
    </Stack>
  );
}
