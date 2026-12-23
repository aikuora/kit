import { Component } from "react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";

import { mountChart, plain } from "../../testing/charts.tsx";
import { contrastRatio, groundOf, toRgba } from "../../testing/colors.ts";
import { mount, unmountAll } from "../../testing/mount.tsx";
import { find } from "../../testing/read.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { ProgressBar } from "./index.ts";

afterEach(unmountAll);

// Draws what threw under it as its message, so a test reads the error a render raised.
class Caught extends Component<{ children: ReactNode }, { message: string | undefined }> {
  override state = { message: undefined as string | undefined };
  static getDerivedStateFromError(error: Error) {
    return { message: error.message };
  }
  override render() {
    return this.state.message === undefined ? (
      this.props.children
    ) : (
      <output>{this.state.message}</output>
    );
  }
}

const barOf = (host: HTMLElement) => find(host, "[role=progressbar] > div > div");

describe("ProgressBar", () => {
  it("is a progress bar named by its label, never a live region", () => {
    const host = mountChart(<ProgressBar.Root label="Uploading" value={0.42} />);
    const bar = find(host, "[role=progressbar]");
    expect(bar.getAttribute("aria-label")).toBe("Uploading");
    expect(bar.getAttribute("aria-valuenow")).toBe("42");
    expect(host.querySelector("[aria-live]")).toBeNull();
    // Base UI's own hidden "x", which steadies how a screen reader reads the bar, is all its text.
    expect(
      [...bar.children]
        .filter((child) => child.getAttribute("role") !== "presentation")
        .map((child) => child.textContent),
    ).toEqual([""]);
  });

  it("says its progress in the words it is given", () => {
    const host = mountChart(
      <ProgressBar.Root label="Uploading" value={0.42} valueText="42 of 100 files" />,
    );
    expect(find(host, "[role=progressbar]").getAttribute("aria-valuetext")).toBe("42 of 100 files");
  });

  it("says its percent in the person's language", () => {
    const host = mountChart(<ProgressBar.Root label="Uploading" value={0.42} />, {
      language: "es",
    });
    expect(plain(find(host, "[role=progressbar]").getAttribute("aria-valuetext"))).toBe("42 %");
  });

  it("throws outside every locale, as a meter does", () => {
    const quiet = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const host = mount(
      <Caught>
        <ProgressBar.Root label="Uploading" value={0.42} />
      </Caught>,
    );
    quiet.mockRestore();
    expect(host.querySelector("output")?.textContent).toMatch(/inside a Locale/);
  });

  it("fills its track as far as what went", () => {
    const host = mountChart(
      <div style={{ width: 400 }}>
        <ProgressBar.Root label="Uploading" value={0.25} />
      </div>,
    );
    const bar = barOf(host);
    expect(
      bar.getBoundingClientRect().width / bar.parentElement!.getBoundingClientRect().width,
    ).toBeCloseTo(0.25, 1);
  });

  it.each(THEME_MODES)("draws its bar at 3:1 on its track in $label", ({ name, mode, label }) => {
    const host = mountChart(<ProgressBar.Root label="Uploading" value={0.5} />, { name, mode });
    const bar = barOf(host);
    const ratio = contrastRatio(
      toRgba(getComputedStyle(bar).backgroundColor),
      groundOf(bar.parentElement!),
    );
    expect(ratio, label).toBeGreaterThanOrEqual(3);
  });
});
