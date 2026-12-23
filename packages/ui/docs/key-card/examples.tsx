import { BanGlyph, Button, KeyCard, KeyGlyph } from "@aikuora/ui";

export function Sealed() {
  return (
    <KeyCard.Root className="w-full max-w-md">
      <KeyCard.Header>
        <KeyCard.Name>CRM private app token</KeyCard.Name>
        <KeyCard.Masked />
        <KeyCard.Status>Sealed</KeyCard.Status>
      </KeyCard.Header>
      <KeyCard.Details>
        Sealed by Martín Ibarra on December 5. Last used 14 minutes ago. It can’t be shown: only
        replaced, or revoked.
      </KeyCard.Details>
      <KeyCard.Actions>
        <Button.Root size="sm">Replace</Button.Root>
        <Button.Root variant="ghost" size="sm">
          <Button.Icon>
            <BanGlyph />
          </Button.Icon>
          Revoke
        </Button.Root>
      </KeyCard.Actions>
    </KeyCard.Root>
  );
}

export function Revoking() {
  return (
    <KeyCard.Root state="revoking" className="w-full max-w-md">
      <KeyCard.Header>
        <KeyCard.Name>CRM private app token</KeyCard.Name>
        <KeyCard.Status>Revoking</KeyCard.Status>
      </KeyCard.Header>
      <KeyCard.Details>
        You asked at 10:03, after signing in again. Nothing is sent with it any more, and it was
        deleted from the vault.
      </KeyCard.Details>
    </KeyCard.Root>
  );
}

export function Missing() {
  return (
    <div className="flex w-full max-w-md flex-col gap-ui-4">
      <KeyCard.Root state="missing">
        <KeyCard.Header>
          <KeyCard.Name>Mailer API key</KeyCard.Name>
          <KeyCard.Status>No key</KeyCard.Status>
        </KeyCard.Header>
        <KeyCard.Details>Until it is entered, no email leaves through Mailer.</KeyCard.Details>
        <KeyCard.Actions>
          <Button.Root variant="primary" size="sm">
            <Button.Icon>
              <KeyGlyph />
            </Button.Icon>
            Enter the key
          </Button.Root>
        </KeyCard.Actions>
      </KeyCard.Root>
      <KeyCard.Root state="revoked">
        <KeyCard.Header>
          <KeyCard.Name>CRM private app token</KeyCard.Name>
          <KeyCard.Status>Revoked</KeyCard.Status>
        </KeyCard.Header>
        <KeyCard.Details>
          You revoked it today at 10:03. Confirmed at 10:04: every call that had started before
          ended, and nothing has left with it since.
        </KeyCard.Details>
      </KeyCard.Root>
    </div>
  );
}
