import { NavList } from "@aikuora/ui";
import { useState } from "react";

const GROUPS = [
  { title: "Guides", pages: ["Start", "Theming"] },
  { title: "Components", pages: ["Button", "Surface", "Facts"] },
];

export function Pages() {
  const [here, setHere] = useState("Theming");
  return (
    <NavList.Root aria-label="The example's pages" className="w-44">
      {GROUPS.map(({ title, pages }) => (
        <NavList.Group key={title}>
          <NavList.Title>{title}</NavList.Title>
          <NavList.List>
            {pages.map((name) => (
              <NavList.Item
                key={name}
                href={`#${name.toLowerCase()}`}
                current={name === here}
                onClick={(event) => {
                  event.preventDefault();
                  setHere(name);
                }}
              >
                {name}
              </NavList.Item>
            ))}
          </NavList.List>
        </NavList.Group>
      ))}
    </NavList.Root>
  );
}

export function Toggle() {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex flex-col items-center gap-ui-3">
      <NavList.Toggle
        open={open}
        aria-controls="example-sheet"
        onClick={() => setOpen((now) => !now)}
      />
      <NavList.Root id="example-sheet" aria-label="The sheet's pages" hidden={!open}>
        <NavList.List>
          <NavList.Item href="#start" current>
            Start
          </NavList.Item>
          <NavList.Item href="#theming">Theming</NavList.Item>
        </NavList.List>
      </NavList.Root>
    </div>
  );
}
