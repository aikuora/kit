import { NavList, ScrollArea } from "@aikuora/ui";

const CHANGES = Array.from({ length: 24 }, (_, index) => `Change ${index + 1}`);

export function Changes() {
  return (
    <ScrollArea render={<NavList.Root aria-label="The example's changes" />} className="h-56 w-52">
      <NavList.List>
        {CHANGES.map((name) => (
          <NavList.Item key={name} href={`#${name}`} current={name === "Change 14"}>
            {name}
          </NavList.Item>
        ))}
      </NavList.List>
    </ScrollArea>
  );
}
