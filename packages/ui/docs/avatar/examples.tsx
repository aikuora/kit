import { Avatar } from "@aikuora/ui";

export function Person() {
  return (
    <p className="m-0 flex items-center gap-ui-2">
      <Avatar.Root initials="LF" size="sm" />
      Lucía Fernández, project admin
    </p>
  );
}

export function Sizes() {
  return (
    <div className="flex flex-wrap items-center gap-ui-3">
      {(["xs", "sm", "md", "lg"] as const).map((size) => (
        <Avatar.Root key={size} size={size} initials="JP" label="Joaquín Paz" />
      ))}
    </div>
  );
}
