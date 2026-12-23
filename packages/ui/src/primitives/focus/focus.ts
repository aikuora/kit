/**
 * The ring every interactive part draws when the keyboard focuses it: the theme's focus color,
 * width and offset, shown only for `:focus-visible`, so a click leaves no ring behind.
 */
export const focusRing =
  "ak:outline-none ak:focus-visible:outline-solid ak:focus-visible:outline-(length:--ui-focus-width) ak:focus-visible:outline-focus ak:focus-visible:outline-offset-(--ui-focus-offset)";
