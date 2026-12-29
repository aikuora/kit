import { QrCode } from "@aikuora/ui";

export function Setup() {
  return (
    <QrCode.Root
      value="otpauth://totp/Notes:name%40example.com?secret=GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ&issuer=Notes"
      label="QR code to set up your authenticator app"
    />
  );
}

export function Address() {
  return (
    <QrCode.Root
      value="https://example.com/notes"
      label="QR code of the web app"
      className="size-64"
    />
  );
}
