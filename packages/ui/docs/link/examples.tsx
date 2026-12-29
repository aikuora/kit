import { Link, Text } from "@aikuora/ui";

export function Sentence() {
  return (
    <Text size="nav" tone="muted">
      Already have an account? <Link href="#sign-in">Sign in</Link>
    </Text>
  );
}

export function Acts() {
  return (
    <Text size="nav" tone="muted">
      No code yet? <Link render={<button type="button" />}>Send it again</Link>
    </Text>
  );
}
