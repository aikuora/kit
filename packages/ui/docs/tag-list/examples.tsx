import { TagList, Text } from "@aikuora/ui";

export function Sent() {
  return (
    <div className="flex flex-col gap-ui-3">
      <TagList.Root>
        <TagList.Item>
          <TagList.Name>Recipient</TagList.Name>
          <TagList.Hint>The address it writes to</TagList.Hint>
        </TagList.Item>
        <TagList.Item>
          <TagList.Name>Subject</TagList.Name>
          <TagList.Hint>One line</TagList.Hint>
        </TagList.Item>
        <TagList.Item>
          <TagList.Name>Text</TagList.Name>
          <TagList.Hint>The body of the email</TagList.Hint>
        </TagList.Item>
      </TagList.Root>
      <Text size="meta" tone="muted">
        Nothing else leaves AndesCRM with this action.
      </Text>
    </div>
  );
}

export function NamesOnly() {
  return (
    <TagList.Root>
      <TagList.Item>
        <TagList.Name>Opportunity</TagList.Name>
      </TagList.Item>
      <TagList.Item>
        <TagList.Name>Stage</TagList.Name>
      </TagList.Item>
      <TagList.Item>
        <TagList.Name>Amount</TagList.Name>
      </TagList.Item>
      <TagList.Item>
        <TagList.Name>Close date</TagList.Name>
      </TagList.Item>
    </TagList.Root>
  );
}
