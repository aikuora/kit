import { AccessList } from "@aikuora/ui";

export function WhoCanRead() {
  return (
    <AccessList.Root className="w-full max-w-xl">
      <AccessList.Item>
        <AccessList.Who>You</AccessList.Who>
        <AccessList.Detail>It is never shown again, not even to you</AccessList.Detail>
        <AccessList.Answer>Never</AccessList.Answer>
      </AccessList.Item>
      <AccessList.Item>
        <AccessList.Who>AndesLab’s developers</AccessList.Who>
        <AccessList.Detail>Not in the code, the logs or the database</AccessList.Detail>
        <AccessList.Answer>Never</AccessList.Answer>
      </AccessList.Item>
      <AccessList.Item>
        <AccessList.Who>AndesCRM’s AI</AccessList.Who>
        <AccessList.Detail>It asks the gateway to act; it never holds the key</AccessList.Detail>
        <AccessList.Answer>Never</AccessList.Answer>
      </AccessList.Item>
      <AccessList.Item sees>
        <AccessList.Who>The gateway’s vault</AccessList.Who>
        <AccessList.Detail>Opens it for each call to Mailer, then forgets it</AccessList.Detail>
        <AccessList.Answer>Only to call Mailer</AccessList.Answer>
      </AccessList.Item>
    </AccessList.Root>
  );
}
