import {
  BanGlyph,
  BrowserGlyph,
  Button,
  ItemList,
  PenGlyph,
  KeyGlyph,
  PersonGlyph,
  PhoneGlyph,
  SearchGlyph,
} from "@aikuora/ui";

const APPS = [
  {
    id: "284466190312-q8v2k1m4t7r0n3c6.apps.googleusercontent.com",
    added: "Added by you, Dec 19 at 10:05",
  },
  {
    id: "284466190312-7fj3l0x9b2w5d8hs.apps.googleusercontent.com",
    added: "Added by another project admin, Dec 20 at 16:40",
  },
];

export function Apps() {
  return (
    <ItemList.Root className="w-full max-w-2xl">
      {APPS.map(({ id, added }) => (
        <ItemList.Item key={id}>
          <ItemList.Mark>
            <BrowserGlyph />
          </ItemList.Mark>
          <ItemList.Content>
            <ItemList.Name mono>{id}</ItemList.Name>
            <ItemList.Detail>{added}</ItemList.Detail>
          </ItemList.Content>
          <ItemList.Action>
            <Button.Root variant="ghost" size="sm" aria-label={`Remove ${id}`}>
              <Button.Icon>
                <BanGlyph />
              </Button.Icon>
              <span className="max-sm:hidden">Remove</span>
            </Button.Root>
          </ItemList.Action>
        </ItemList.Item>
      ))}
    </ItemList.Root>
  );
}

export function Actions() {
  return (
    <ItemList.Root className="w-full max-w-2xl">
      <ItemList.Item>
        <ItemList.Mark shape="round" look="raised" size="xs">
          <SearchGlyph />
        </ItemList.Mark>
        <ItemList.Content>
          <ItemList.Name>list_events</ItemList.Name>
          <ItemList.Detail>Sends from and to.</ItemList.Detail>
        </ItemList.Content>
      </ItemList.Item>
      <ItemList.Item>
        <ItemList.Mark shape="round" look="raised" size="xs">
          <PenGlyph />
        </ItemList.Mark>
        <ItemList.Content>
          <ItemList.Name>create_event</ItemList.Name>
          <ItemList.Detail>Sends title, start and attendees.</ItemList.Detail>
        </ItemList.Content>
        <ItemList.Action>
          <Button.Root variant="primary" size="sm">
            Review
          </Button.Root>
        </ItemList.Action>
      </ItemList.Item>
    </ItemList.Root>
  );
}

export function Choices() {
  return (
    <ItemList.Root className="w-full max-w-md">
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
  );
}

export function Empty() {
  return (
    <ItemList.Empty icon={<PersonGlyph />} className="w-full max-w-2xl">
      No app signs people in at this provider yet, so no one who signs in there reaches the AI.
    </ItemList.Empty>
  );
}
