/**
 * What covers the page behind a modal part, such as a dialog: the theme's scrim, blurred, so the
 * part over it is all that reads. It fades in and out.
 */
export const scrim = [
  "ak:fixed ak:inset-0 ak:z-50 ak:bg-scrim ak:backdrop-blur-(--ui-blur-scrim)",
  "ak:transition-opacity ak:duration-(--ui-duration) ak:ease-ui ak:motion-reduce:transition-none",
  "ak:data-starting-style:opacity-0 ak:data-ending-style:opacity-0",
];
