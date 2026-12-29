import { Button, CopyGlyph, DownloadGlyph, OneTimeSecret } from "@aikuora/ui";

const CODES = [
  "3f9kd-2m7qx",
  "8wz4n-h6t1c",
  "b5rj8-y0v3p",
  "q2x7m-9d4kf",
  "n6c1t-z8wh5",
  "v4p0g-r3jb7",
];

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

export function Codes() {
  return (
    <OneTimeSecret.Root className="w-full max-w-sm" value={CODES}>
      <OneTimeSecret.Value aria-label="Recovery codes" />
      <OneTimeSecret.Actions hint="Shown only now, and each works once.">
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
  );
}

export function Row() {
  return (
    <OneTimeSecret.Root className="w-full max-w-sm" layout="row" value="GEZD GNBV GY3T QOJQ">
      <OneTimeSecret.Value label="Setup key" />
      <OneTimeSecret.Copy />
    </OneTimeSecret.Root>
  );
}
