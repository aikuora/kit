import { build } from "vite";
import { beforeAll, describe, expect, it } from "vite-plus/test";

/** Words only the library that draws a QR code has, which no build shortens. */
const QR = "Expected number [1..40]";
/** How the shape of Aikuora's logo begins. */
const LOGO = "M32.00 22.32";

/** The code an app that runs `source` would send to the browser, built as a builder's Vite does. */
async function appOf(source: string): Promise<string> {
  const entry = "virtual:app";
  const built = await build({
    configFile: false,
    logLevel: "error",
    root: import.meta.dirname,
    plugins: [
      {
        name: "app",
        resolveId: (id) => (id === entry ? `\0${entry}` : null),
        load: (id) => (id === `\0${entry}` ? source : null),
      },
    ],
    build: { write: false, rolldownOptions: { input: entry } },
  });
  const outputs = Array.isArray(built) ? built : "output" in built ? [built] : [];
  return outputs
    .flatMap(({ output }) => output)
    .map((file) => (file.type === "chunk" ? file.code : ""))
    .join("\n");
}

describe("what an app built with @aikuora/ui sends to the browser", () => {
  let plain = "";
  beforeAll(async () => {
    plain = await appOf('import { Button } from "@aikuora/ui"; console.log(Button.Root);');
  });

  it("holds the library that draws a QR code only when the app draws one", async () => {
    const drawing = await appOf('import { QrCode } from "@aikuora/ui"; console.log(QrCode.Root);');
    expect(drawing).toContain(QR);
    expect(plain).toContain("data-loading");
    expect(plain).not.toContain(QR);
  });

  it("holds Aikuora's logo only when the app asks its theme for it", async () => {
    const own = await appOf(
      'import { Wordmark } from "@aikuora/ui/themes/aikuora"; console.log(Wordmark);',
    );
    const page = await appOf('import * as ui from "@aikuora/ui"; console.log(ui);');
    expect(own).toContain(LOGO);
    expect(page).toContain(QR);
    expect(page).not.toContain(LOGO);
  });
});
