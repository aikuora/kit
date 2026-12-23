import { OneTimeSecret } from "@aikuora/ui";

export function Shown() {
  return (
    <OneTimeSecret.Root className="w-full max-w-xl" value="b7e2c9f4-3a1d-4f6e-8c05-91d2a7e4f3b6">
      <OneTimeSecret.Value label="web-app’s secret" />
      <OneTimeSecret.Copy copiedNote="It’s on your clipboard. Paste it where the app’s server reads it.">
        Copy secret
      </OneTimeSecret.Copy>
      <OneTimeSecret.Notice>
        Shown only now. Only its fingerprint is kept, so no one can see it again, not even you.
      </OneTimeSecret.Notice>
    </OneTimeSecret.Root>
  );
}

export function Copied() {
  return (
    <OneTimeSecret.Root
      className="w-full max-w-xl"
      value="b7e2c9f4-3a1d-4f6e-8c05-91d2a7e4f3b6"
      defaultCopied
    >
      <OneTimeSecret.Value label="web-app’s secret" />
      <OneTimeSecret.Copy copiedNote="It’s on your clipboard. Paste it where the app’s server reads it.">
        Copy secret
      </OneTimeSecret.Copy>
      <OneTimeSecret.Notice />
    </OneTimeSecret.Root>
  );
}

export function Narrow() {
  return (
    <OneTimeSecret.Root
      className="w-full max-w-64"
      value="4mQ9vT2xLr8KpZ3nW6yB1cHd7FjS0aGe5UoRtYiXkNc"
    >
      <OneTimeSecret.Value label="Signing secret" />
      <OneTimeSecret.Copy>Copy</OneTimeSecret.Copy>
    </OneTimeSecret.Root>
  );
}
