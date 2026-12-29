import {
  AlertGlyph,
  ArrowRightGlyph,
  BanGlyph,
  BoltGlyph,
  BrowserGlyph,
  BuildingGlyph,
  CalendarGlyph,
  CheckGlyph,
  ChevronDownGlyph,
  ChevronRightGlyph,
  ClockGlyph,
  CloseGlyph,
  CodeGlyph,
  CopyGlyph,
  DownloadGlyph,
  EyeGlyph,
  EyeOffGlyph,
  GithubGlyph,
  GrowthGlyph,
  InboxGlyph,
  KeyGlyph,
  LayersGlyph,
  LockGlyph,
  MailGlyph,
  MenuGlyph,
  MoonGlyph,
  MoreGlyph,
  PenGlyph,
  PersonGlyph,
  PhoneGlyph,
  PulseGlyph,
  SafeGlyph,
  SearchGlyph,
  SendGlyph,
  ShieldCheckGlyph,
  SlidersGlyph,
  SparkGlyph,
  SpinnerGlyph,
  SunGlyph,
} from "@aikuora/ui";
import type { GlyphProps } from "@aikuora/ui";
import type { ReactElement } from "react";

function GlyphSet({ glyphs }: { glyphs: Record<string, (props: GlyphProps) => ReactElement> }) {
  return (
    <ul className="m-0 grid list-none grid-cols-2 gap-ui-3 p-0 sm:grid-cols-3">
      {Object.entries(glyphs).map(([name, Glyph]) => (
        <li key={name} className="flex items-center gap-ui-3 text-nav">
          <Glyph />
          {name}
        </li>
      ))}
    </ul>
  );
}

export function Things() {
  return (
    <GlyphSet
      glyphs={{
        MailGlyph,
        CalendarGlyph,
        GrowthGlyph,
        KeyGlyph,
        LockGlyph,
        SafeGlyph,
        BrowserGlyph,
        BuildingGlyph,
        LayersGlyph,
        InboxGlyph,
        PersonGlyph,
        PhoneGlyph,
        GithubGlyph,
        ShieldCheckGlyph,
        SparkGlyph,
        BoltGlyph,
      }}
    />
  );
}

export function Signs() {
  return (
    <GlyphSet
      glyphs={{
        ArrowRightGlyph,
        ChevronRightGlyph,
        ChevronDownGlyph,
        ClockGlyph,
        EyeGlyph,
        EyeOffGlyph,
        PenGlyph,
        BanGlyph,
        MoreGlyph,
        PulseGlyph,
        SlidersGlyph,
        CodeGlyph,
      }}
    />
  );
}

export function Controls() {
  return (
    <GlyphSet
      glyphs={{
        SearchGlyph,
        MenuGlyph,
        CloseGlyph,
        CheckGlyph,
        AlertGlyph,
        CopyGlyph,
        DownloadGlyph,
        SendGlyph,
        MoonGlyph,
        SunGlyph,
        SpinnerGlyph,
      }}
    />
  );
}
