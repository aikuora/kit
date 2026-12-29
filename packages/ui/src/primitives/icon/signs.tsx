// The glyphs of signs a page shows beside words: where something leads, when, what is looked at or
// changed, what is taken back, and more of something.
import { glyphOf } from "./glyph.tsx";

/** Where something goes, or what leads on. */
export const ArrowRightGlyph = glyphOf(<path d="M3 8h10M9 4l4 4-4 4" />);

/** One step further in, such as a place inside another. */
export const ChevronRightGlyph = glyphOf(<path d="m6 4 4 4-4 4" />);

/** The Return key: what Enter takes. */
export const ReturnGlyph = glyphOf(<path d="M13 4v2.5A2.5 2.5 0 0 1 10.5 9H3M6 6 3 9l3 3" />);

/** The Control key: a caret, drawn at the middle of the line. */
export const ControlGlyph = glyphOf(<path d="m4 10 4-4 4 4" />);

/** A time, or what waits. */
export const ClockGlyph = glyphOf(
  <>
    <circle cx="8" cy="8" r="5.75" />
    <path d="M8 5v3.25l2 1.25" />
  </>,
);

/** What only looks, or reads: an eye. */
export const EyeGlyph = glyphOf(
  <>
    <path d="M2 8s2.2-4.25 6-4.25S14 8 14 8s-2.2 4.25-6 4.25S2 8 2 8Z" />
    <circle cx="8" cy="8" r="1.75" />
  </>,
);

/** What no one sees: an eye struck through. */
export const EyeOffGlyph = glyphOf(
  <>
    <path d="M2 8s2.2-4.25 6-4.25S14 8 14 8s-2.2 4.25-6 4.25S2 8 2 8Z" />
    <circle cx="8" cy="8" r="1.75" />
    <path d="M2.5 13.5 13.5 2.5" />
  </>,
);

/** What changes something: a pen. */
export const PenGlyph = glyphOf(
  <path d="M10.5 2.75 13.25 5.5 6 12.75l-3.5.75.75-3.5 7.25-7.25ZM9.25 4l2.75 2.75" />,
);

/** What is taken back or refused: a ring struck through. */
export const BanGlyph = glyphOf(
  <>
    <circle cx="8" cy="8" r="5.75" />
    <path d="m3.95 3.95 8.1 8.1" />
  </>,
);

/** More actions: three dots. */
export const MoreGlyph = glyphOf(
  <>
    <circle cx="3.75" cy="8" r=".6" fill="currentColor" />
    <circle cx="8" cy="8" r=".6" fill="currentColor" />
    <circle cx="12.25" cy="8" r=".6" fill="currentColor" />
  </>,
  2,
);

/** What happens over time, such as activity: a pulse. */
export const PulseGlyph = glyphOf(<path d="M1.75 8.5h2.5l1.75-4.5 3 8 1.75-4.5h3.5" />);

/** Settings or rules: two sliders. */
export const SlidersGlyph = glyphOf(
  <>
    <path d="M2.5 5h1.25M7.25 5h6.25M2.5 11h6.25M12.25 11h1.25" />
    <circle cx="5.5" cy="5" r="1.75" />
    <circle cx="10.5" cy="11" r="1.75" />
  </>,
);

/** What is code or meant for developers: two angle brackets. */
export const CodeGlyph = glyphOf(<path d="m5.5 4.5-3.5 3.5 3.5 3.5M10.5 4.5l3.5 3.5-3.5 3.5" />);
