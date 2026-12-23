import { contrastRatio } from "./vision.ts";
import type { Rgba } from "./vision.ts";

export { contrastRatio };
export type { Rgba };

const BLANK = document.createElement("canvas");
BLANK.width = 1;
BLANK.height = 1;
const CONTEXT = BLANK.getContext("2d", { willReadFrequently: true });

/** Any CSS color, as the browser draws it: red, green and blue in 0 to 255, alpha in 0 to 1. */
export function toRgba(color: string): Rgba {
  if (CONTEXT === null) {
    throw new Error("the page cannot draw a canvas");
  }
  CONTEXT.clearRect(0, 0, 1, 1);
  CONTEXT.fillStyle = color;
  CONTEXT.fillRect(0, 0, 1, 1);
  const [red = 0, green = 0, blue = 0, alpha = 0] = CONTEXT.getImageData(0, 0, 1, 1).data;
  return [red, green, blue, alpha / 255];
}

/** `top` laid over the opaque `under`. */
export function over(top: Rgba, under: Rgba): Rgba {
  const [red, green, blue] = top;
  const [underRed, underGreen, underBlue] = under;
  const alpha = top[3];
  return [
    red * alpha + underRed * (1 - alpha),
    green * alpha + underGreen * (1 - alpha),
    blue * alpha + underBlue * (1 - alpha),
    1,
  ];
}

const PAGE: Rgba = [255, 255, 255, 1];

/** What lies behind `element`: its ancestors' backgrounds, laid one over the next, on the page. */
export function groundOf(element: Element): Rgba {
  const chain: Element[] = [];
  for (let at: Element | null = element; at !== null; at = at.parentElement) {
    chain.unshift(at);
  }
  return chain.reduce<Rgba>(
    (ground, at) => over(toRgba(getComputedStyle(at).backgroundColor), ground),
    PAGE,
  );
}

export interface TextContrast {
  text: string;
  ratio: number;
  required: number;
}

const LARGE_TEXT_PX = 24;

/** The contrast of every visible text under `root` against what lies behind it. */
export function textContrasts(root: Element): TextContrast[] {
  return [root, ...root.querySelectorAll("*")].flatMap((element) => {
    const text = [...element.childNodes]
      .filter((node) => node.nodeType === Node.TEXT_NODE)
      .map((node) => node.textContent?.trim() ?? "")
      .join(" ")
      .trim();
    const rect = element.getBoundingClientRect();
    if (text === "" || rect.width < 2 || rect.height < 2) {
      return [];
    }
    const style = getComputedStyle(element);
    const ground = groundOf(element);
    const ink = over(toRgba(style.color), ground);
    const large = Number.parseFloat(style.fontSize) >= LARGE_TEXT_PX;
    return [{ text, ratio: contrastRatio(ink, ground), required: large ? 3 : 4.5 }];
  });
}
