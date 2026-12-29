// The glyphs of things a page names: a message, a date, a key, a place that keeps something, a
// person, a building, a version, an app's AI.
import { glyphOf } from "./glyph.tsx";

/** An email or a message. */
export const MailGlyph = glyphOf(
  <>
    <rect x="2" y="3.5" width="12" height="9" rx="1.5" />
    <path d="m2.5 4.5 5.5 4 5.5-4" />
  </>,
);

/** A date, a meeting or a calendar. */
export const CalendarGlyph = glyphOf(
  <>
    <rect x="2.25" y="3.25" width="11.5" height="10.5" rx="1.5" />
    <path d="M2.25 6.5h11.5M5.5 1.75v2.5M10.5 1.75v2.5" />
  </>,
);

/** Something that grows, such as a sale moving up: three rising bars and an arrow. */
export const GrowthGlyph = glyphOf(
  <>
    <path d="M2.5 13.5h11" />
    <path d="M4 11V8.5M7 11V6.5M10 11V4.5" />
    <path d="m10 2.5 2 2-2 2" />
  </>,
);

/** A key, such as a system's credential. */
export const KeyGlyph = glyphOf(
  <>
    <circle cx="5.25" cy="10.75" r="2.75" />
    <path d="m7.25 8.75 5.5-5.5M10.75 5.25l1.5 1.5M9.25 6.75l1.25 1.25" />
  </>,
);

/** What is locked or sealed. */
export const LockGlyph = glyphOf(
  <>
    <rect x="3" y="7" width="10" height="7" rx="1.5" />
    <path d="M5.25 7V5a2.75 2.75 0 0 1 5.5 0v2" />
  </>,
);

/** A safe, where something is kept that only it can open. */
export const SafeGlyph = glyphOf(
  <>
    <rect x="2" y="2.5" width="12" height="11" rx="1.5" />
    <circle cx="8" cy="8" r="2.5" />
    <path d="M8 5.5v1M8 9.5v1M5.5 8h1M9.5 8h1" />
  </>,
);

/** A browser's window. */
export const BrowserGlyph = glyphOf(
  <>
    <rect x="1.75" y="2.75" width="12.5" height="10.5" rx="1.5" />
    <path d="M1.75 5.75h12.5M4 4.25h.01M5.75 4.25h.01" />
  </>,
);

/** An organization: a building. */
export const BuildingGlyph = glyphOf(
  <>
    <path d="M3 14V3a1 1 0 0 1 1-1h5a1 1 0 0 1 1 1v11M10 6.5h2a1 1 0 0 1 1 1V14M1.75 14h12.5" />
    <path d="M5.5 5h1.5M5.5 7.75h1.5M5.5 10.5h1.5" />
  </>,
);

/** Versions or layers, one on another. */
export const LayersGlyph = glyphOf(
  <>
    <path d="M8 2 14 5.25 8 8.5 2 5.25 8 2Z" />
    <path d="m2 8.25 6 3.25 6-3.25M2 11.25l6 3.25 6-3.25" />
  </>,
);

/** What arrives for a person: a tray. */
export const InboxGlyph = glyphOf(
  <>
    <path d="M2.25 9.25 4 3.75h8l1.75 5.5v3a1 1 0 0 1-1 1H3.25a1 1 0 0 1-1-1v-3Z" />
    <path d="M2.25 9.25h3.25l.75 1.5h3.5l.75-1.5h3.25" />
  </>,
);

/** A person. */
export const PersonGlyph = glyphOf(
  <>
    <circle cx="8" cy="5.25" r="2.75" />
    <path d="M2.75 14c.6-2.6 2.7-4.25 5.25-4.25s4.65 1.65 5.25 4.25" />
  </>,
);

/** What guards and has checked: a shield with a tick. */
export const ShieldCheckGlyph = glyphOf(
  <>
    <path d="M8 1.75 13.25 3.5v4.25c0 3.1-2.2 5.35-5.25 6.5-3.05-1.15-5.25-3.4-5.25-6.5V3.5L8 1.75Z" />
    <path d="m5.75 8 1.6 1.6 2.9-3.1" />
  </>,
);

/** An AI, or what it makes: a spark. */
export const SparkGlyph = glyphOf(
  <path d="M8 1.75c.4 2.9 1.35 3.85 4.25 4.25-2.9.4-3.85 1.35-4.25 4.25-.4-2.9-1.35-3.85-4.25-4.25 2.9-.4 3.85-1.35 4.25-4.25ZM12.25 10.5c.2 1.2.55 1.55 1.75 1.75-1.2.2-1.55.55-1.75 1.75-.2-1.2-.55-1.55-1.75-1.75 1.2-.2 1.55-.55 1.75-1.75Z" />,
);

/** A process that runs on its own, nobody asking: a bolt. */
export const BoltGlyph = glyphOf(<path d="M9 1.75 3.5 9h4l-.5 5.25L12.5 7h-4L9 1.75Z" />);

/** A phone, such as the one that holds an authenticator app. */
export const PhoneGlyph = glyphOf(
  <>
    <rect x="4" y="1.75" width="8" height="12.5" rx="1.75" />
    <path d="M7.25 12h1.5" />
  </>,
);

/** GitHub, by its mark: the one glyph that is filled, as the mark is always drawn. */
export const GithubGlyph = glyphOf(
  <path
    fill="currentColor"
    stroke="none"
    d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z"
  />,
);
