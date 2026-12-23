import { Stack, Surface, Text } from "@aikuora/ui";

export function Tones() {
  return (
    <Stack>
      <Surface tone="base">
        <Text>Base: the usual fill step.</Text>
      </Surface>
      <Surface tone="raised">
        <Text>Raised: lifted one more step.</Text>
      </Surface>
      <Surface tone="sunk">
        <Text>Sunk: pressed into the ground.</Text>
      </Surface>
    </Stack>
  );
}

export function Padding() {
  return (
    <Surface padding="none">
      <Text>No padding: the content decides its own.</Text>
    </Surface>
  );
}
