import { ClockGlyph, KeyGlyph, LockGlyph, Notice, ShieldCheckGlyph } from "@aikuora/ui";

export function Blocked() {
  return (
    <Notice.Root status="failure" className="w-full max-w-lg">
      <Notice.Icon>
        <KeyGlyph />
      </Notice.Icon>
      Still approved, but blocked: the gateway has no key to send it with.
    </Notice.Root>
  );
}

export function Statuses() {
  return (
    <div className="flex w-full max-w-lg flex-col gap-ui-3">
      <Notice.Root>
        <Notice.Icon>
          <LockGlyph />
        </Notice.Icon>
        Sealed in this browser before it is sent.
      </Notice.Root>
      <Notice.Root status="success">
        <Notice.Icon>
          <ShieldCheckGlyph />
        </Notice.Icon>
        Signed in again with your account at 09:49.
      </Notice.Root>
      <Notice.Root status="waiting">
        <Notice.Icon>
          <ClockGlyph />
        </Notice.Icon>
        Version 4 waits for you. Version 3 keeps running.
      </Notice.Root>
      <Notice.Root status="failure">
        <Notice.Icon>
          <KeyGlyph />
        </Notice.Icon>
        Still approved, but blocked: the gateway has no key to send it with.
      </Notice.Root>
    </div>
  );
}
