import { Button, Menu } from "@aikuora/ui";
import { useState } from "react";

export function Sort() {
  const [order, setOrder] = useState("newest");
  return (
    <Menu.Root>
      <Menu.Trigger render={<Button.Root variant="secondary" />}>
        Sort: {order === "newest" ? "newest first" : "oldest first"}
      </Menu.Trigger>
      <Menu.Popup>
        <Menu.Group>
          <Menu.GroupLabel>Sort by</Menu.GroupLabel>
          <Menu.RadioGroup value={order} onValueChange={setOrder}>
            <Menu.RadioItem value="newest">Newest first</Menu.RadioItem>
            <Menu.RadioItem value="oldest">Oldest first</Menu.RadioItem>
          </Menu.RadioGroup>
        </Menu.Group>
        <Menu.Separator />
        <Menu.Item>Refresh the list</Menu.Item>
      </Menu.Popup>
    </Menu.Root>
  );
}
