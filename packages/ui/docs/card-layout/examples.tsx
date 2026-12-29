import { Button, CardLayout, Divider, Field, Link } from "@aikuora/ui";

export function SignIn() {
  return (
    <CardLayout.Root className="min-h-0 w-full">
      <CardLayout.Card render={<div />}>
        <CardLayout.Logo href="#start">Notes</CardLayout.Logo>
        <CardLayout.Heading>
          <CardLayout.Title render={<h2 />}>Sign in</CardLayout.Title>
          <CardLayout.Lead>With the account you use at work.</CardLayout.Lead>
        </CardLayout.Heading>
        <CardLayout.Body render={<form />}>
          <Button.Root block>Continue with Acme</Button.Root>
          <Divider>or with your email</Divider>
          <Field.Root>
            <Field.Label>Email</Field.Label>
            <Field.Control type="email" autoComplete="username" />
          </Field.Root>
          <Button.Root type="submit" variant="primary" block>
            Continue
          </Button.Root>
        </CardLayout.Body>
        <CardLayout.Links>
          <p>
            No account yet? <Link href="#sign-up">Create one</Link>
          </p>
          <p>
            <Link href="#help">I can’t get in</Link>
          </p>
        </CardLayout.Links>
      </CardLayout.Card>
      <CardLayout.Footer>
        <Button.Root variant="ghost" size="sm" lang="es">
          Español
        </Button.Root>
      </CardLayout.Footer>
    </CardLayout.Root>
  );
}

export function Done() {
  return (
    <CardLayout.Root className="min-h-0 w-full pb-ui-8">
      <CardLayout.Card render={<div />}>
        <CardLayout.Logo render={<div />}>Notes</CardLayout.Logo>
        <CardLayout.Heading>
          <CardLayout.Title render={<h2 />}>Your email changed</CardLayout.Title>
          <CardLayout.Lead>We’ll write to name@example.com from now on.</CardLayout.Lead>
        </CardLayout.Heading>
        <CardLayout.Actions>
          <Button.Root>Change it back</Button.Root>
          <Button.Root variant="primary">Go to Notes</Button.Root>
        </CardLayout.Actions>
      </CardLayout.Card>
    </CardLayout.Root>
  );
}
