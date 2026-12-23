import { Breadcrumbs } from "@aikuora/ui";

export function SystemPage() {
  return (
    <Breadcrumbs.Root>
      <Breadcrumbs.Item href="#systems">Systems</Breadcrumbs.Item>
      <Breadcrumbs.Item>CRM</Breadcrumbs.Item>
    </Breadcrumbs.Root>
  );
}

export function Deeper() {
  return (
    <Breadcrumbs.Root aria-label="Where this action is">
      <Breadcrumbs.Item href="#systems">Systems</Breadcrumbs.Item>
      <Breadcrumbs.Item href="#crm">CRM</Breadcrumbs.Item>
      <Breadcrumbs.Item>Update opportunities</Breadcrumbs.Item>
    </Breadcrumbs.Root>
  );
}
