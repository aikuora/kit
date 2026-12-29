import { decodeQR } from "qr/decode.js";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it } from "vite-plus/test";
import { page } from "vite-plus/test/browser";

import { contrastRatio, toRgba } from "../../testing/colors.ts";
import { mount, unmountAll } from "../../testing/mount.tsx";
import { find } from "../../testing/read.ts";
import { THEME_MODES } from "../../testing/themes.ts";
import { Surface } from "../../primitives/surface/index.ts";
import { Theme } from "../../theme/index.ts";
import { QrCode } from "./index.ts";

afterEach(unmountAll);

/** What an authenticator app is given, of the length a real one has. */
const SETUP =
  "otpauth://totp/Notes:name%40example.com?secret=GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ&issuer=Notes";

/** What a reader finds in `element`, as the browser painted it. */
async function read(element: Element): Promise<string> {
  const base64 = await page.elementLocator(element).screenshot({ save: false, base64: true });
  const image = new Image();
  image.src = `data:image/png;base64,${typeof base64 === "string" ? base64 : base64.base64}`;
  await image.decode();
  const canvas = new OffscreenCanvas(image.width, image.height);
  const context = canvas.getContext("2d")!;
  context.drawImage(image, 0, 0);
  const { data } = context.getImageData(0, 0, image.width, image.height);
  return decodeQR({ width: image.width, height: image.height, data });
}

describe("QrCode", () => {
  it.each(THEME_MODES)("is read back from what is painted, on a card, in $label", async (theme) => {
    const host = mount(
      <Theme name={theme.name} mode={theme.mode}>
        <Surface>
          <QrCode.Root value={SETUP} label="QR code of the setup key" />
        </Surface>
      </Theme>,
    );
    expect(await read(find(host, "svg"))).toBe(SETUP);
  });

  it.each(THEME_MODES)("draws dark marks on a light plate in $label", ({ name, mode }) => {
    const host = mount(
      <Theme name={name} mode={mode}>
        <QrCode.Root value={SETUP} label="QR code" />
      </Theme>,
    );
    const { color, backgroundColor } = getComputedStyle(find(host, "svg"));
    const [marks, plate] = [toRgba(color), toRgba(backgroundColor)];
    expect(plate[0]).toBeGreaterThan(marks[0]);
    expect(plate[0] === 255).toBe(mode === "light");
    expect(contrastRatio(marks, plate)).toBeGreaterThan(12);
  });

  it("leaves four blank modules at every side", () => {
    const svg = find(mount(<QrCode.Root value="a" label="QR code" />), "svg");
    const side = Number(svg.getAttribute("viewBox")!.split(" ")[2]);
    const { x, y, width, height } = (find(svg, "path") as Element as SVGPathElement).getBBox();
    expect([x, y, side - x - width, side - y - height]).toEqual([4, 4, 4, 4]);
  });

  it("says its label to a screen reader, as one picture", () => {
    const svg = find(mount(<QrCode.Root value={SETUP} label="QR code of the key" />), "svg");
    expect(svg.getAttribute("role")).toBe("img");
    expect(svg.getAttribute("aria-label")).toBe("QR code of the key");
  });

  it("holds the longest value a code takes, and refuses a longer one", () => {
    const longest = "a".repeat(2953);
    expect(renderToString(<QrCode.Root value={longest} label="QR code" />)).toContain("<path");
    expect(() => renderToString(<QrCode.Root value={`${longest}a`} label="QR code" />)).toThrow();
  });
});
