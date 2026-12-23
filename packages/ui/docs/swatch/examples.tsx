import { Swatch, Theme } from "@aikuora/ui";

const ACCENTS = [
  { name: "Signal orange", accent: "oklch(0.68 0.21 40)" },
  { name: "Cobalt blue", accent: "oklch(0.56 0.2 262)" },
  { name: "Moss", accent: "oklch(0.6 0.09 120)" },
];

export function Accents() {
  return (
    <ul className="m-0 grid list-none gap-ui-2 p-0 text-nav text-ink">
      <li className="flex items-center gap-ui-2">
        <Swatch.Root />
        The theme's own
      </li>
      {ACCENTS.map(({ name, accent }) => (
        <li key={name} className="flex items-center gap-ui-2">
          <Theme tokens={{ "--ui-accent": accent }} render={<span />} className="contents">
            <Swatch.Root />
          </Theme>
          {name}
        </li>
      ))}
    </ul>
  );
}
