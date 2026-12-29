import {
  Button,
  CardLayout,
  CodeField,
  CopyGlyph,
  Divider,
  DownloadGlyph,
  Facts,
  Field,
  GithubGlyph,
  ItemList,
  KeyGlyph,
  Link,
  OneTimeSecret,
  PhoneGlyph,
  QrCode,
  Stack,
} from "@aikuora/ui";

import { AccountPage } from "./page.tsx";
import { CODES, SETUP, SETUP_KEY } from "./sample.ts";
import { Sessions } from "./sessions.tsx";

export function SignUp() {
  return (
    <AccountPage title="Create your account" lead="We’ll send a code to your email.">
      <CardLayout.Body render={<form />}>
        <Button.Root block>
          <Button.Icon>
            <GithubGlyph />
          </Button.Icon>
          Continue with GitHub
        </Button.Root>
        <Divider>or with your email</Divider>
        <Field.Root>
          <Field.Label>Email</Field.Label>
          <Field.Control type="email" name="email" autoComplete="email" required />
        </Field.Root>
        <Button.Root type="submit" variant="primary" block>
          Continue
        </Button.Root>
      </CardLayout.Body>
      <CardLayout.Links>
        <p>
          Already have an account? <Link href="#sign-in">Sign in</Link>
        </p>
      </CardLayout.Links>
    </AccountPage>
  );
}

export function SecondFactor() {
  return (
    <AccountPage title="Add a second factor" lead="We’ll ask for it each time you sign in.">
      <CardLayout.Body>
        <ItemList.Root flush>
          <ItemList.Choice>
            <ItemList.Mark>
              <KeyGlyph />
            </ItemList.Mark>
            <ItemList.Content>
              <ItemList.Name>Use a passkey</ItemList.Name>
              <ItemList.Detail>With your fingerprint, face or a PIN.</ItemList.Detail>
            </ItemList.Content>
          </ItemList.Choice>
          <ItemList.Choice>
            <ItemList.Mark>
              <PhoneGlyph />
            </ItemList.Mark>
            <ItemList.Content>
              <ItemList.Name>Use an authenticator app</ItemList.Name>
              <ItemList.Detail>With a new code every 30 seconds.</ItemList.Detail>
            </ItemList.Content>
          </ItemList.Choice>
        </ItemList.Root>
      </CardLayout.Body>
    </AccountPage>
  );
}

export function AuthenticatorApp() {
  return (
    <AccountPage title="Set up your app" lead="Scan the QR with your authenticator app.">
      <CardLayout.Body render={<form />}>
        <Stack>
          <Stack align="center">
            <QrCode.Root value={SETUP} label="QR code to set up your authenticator app" />
          </Stack>
          <CardLayout.OnPhone>
            <Button.Root block nativeButton={false} render={<a href={SETUP} />}>
              Open it in an app on this device
            </Button.Root>
          </CardLayout.OnPhone>
          <OneTimeSecret.Root value={SETUP_KEY} layout="row">
            <OneTimeSecret.Value label="Setup key" />
            <OneTimeSecret.Copy />
          </OneTimeSecret.Root>
        </Stack>
        <Field.Root>
          <Field.Label>Code the app shows</Field.Label>
          <CodeField.Root name="code" />
        </Field.Root>
        <Button.Root type="submit" variant="primary" block>
          Continue
        </Button.Root>
      </CardLayout.Body>
      <CardLayout.Links>
        <p>
          <Link href="#second-factor">Choose another way</Link>
        </p>
      </CardLayout.Links>
    </AccountPage>
  );
}

export function RecoveryCodes() {
  return (
    <AccountPage title="Keep your codes" lead="They let you in if you lose your second factor.">
      <CardLayout.Body>
        <OneTimeSecret.Root value={CODES}>
          <OneTimeSecret.Value aria-label="Recovery codes" />
          <OneTimeSecret.Actions hint="Shown only now, and each works once. Don’t keep them on this device alone.">
            <OneTimeSecret.Copy>
              <Button.Icon>
                <CopyGlyph />
              </Button.Icon>
              Copy
            </OneTimeSecret.Copy>
            <OneTimeSecret.Download fileName="recovery-codes.txt">
              <Button.Icon>
                <DownloadGlyph />
              </Button.Icon>
              Download
            </OneTimeSecret.Download>
          </OneTimeSecret.Actions>
        </OneTimeSecret.Root>
        <Button.Root variant="primary" block>
          I’ve kept them
        </Button.Root>
      </CardLayout.Body>
    </AccountPage>
  );
}

export function OpenSession() {
  return (
    <AccountPage title="You’re signed in" lead="These are your account’s details.">
      <CardLayout.Body>
        <Facts.Root layout="row">
          <Facts.Item>
            <Facts.Label>Email</Facts.Label>
            <Facts.Value>name@example.com</Facts.Value>
          </Facts.Item>
          <Facts.Item>
            <Facts.Label>Personal organization</Facts.Label>
            <Facts.Value>name</Facts.Value>
          </Facts.Item>
          <Facts.Item>
            <Facts.Label>Your role</Facts.Label>
            <Facts.Value>Owner</Facts.Value>
          </Facts.Item>
        </Facts.Root>
        <Divider />
        <Sessions />
      </CardLayout.Body>
    </AccountPage>
  );
}
