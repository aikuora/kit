/** A color as the browser draws it: red, green and blue in 0 to 255, alpha in 0 to 1. */
export type Rgba = readonly [number, number, number, number];

/** How a person sees colors: with full color vision, or with one of the three dichromacies. */
export type Vision = "normal" | "protanopia" | "deuteranopia" | "tritanopia";

export const VISIONS: readonly Vision[] = ["normal", "protanopia", "deuteranopia", "tritanopia"];

/**
 * How far apart two series' colors must be, by vision, for a person to tell them apart at a glance,
 * as a categorical chart palette is validated: 15 with full color vision and 8 under each
 * simulated dichromacy, as distances in OKLab times 100. The 8 is calibrated to the simulation
 * below at full severity, so the two go together.
 */
export const APART: Readonly<Record<Vision, number>> = {
  normal: 15,
  protanopia: 8,
  deuteranopia: 8,
  tritanopia: 8,
};

// What each dichromat sees of a color in linear sRGB, at full severity: Machado, Oliveira and
// Fernandes, "A Physiologically-based Model for Simulation of Color Vision Deficiency", IEEE
// Transactions on Visualization and Computer Graphics 15(6), 2009.
const SIMULATION: Readonly<Record<Exclude<Vision, "normal">, readonly number[][]>> = {
  protanopia: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  deuteranopia: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
  tritanopia: [
    [1.255528, -0.076749, -0.178779],
    [-0.078411, 0.930809, 0.147602],
    [0.004733, 0.691367, 0.3039],
  ],
};

function linear(channel: number): number {
  const scaled = channel / 255;
  return scaled <= 0.04045 ? scaled / 12.92 : ((scaled + 0.055) / 1.055) ** 2.4;
}

type Triple = readonly [number, number, number];

function seen(color: Triple, vision: Vision): Triple {
  if (vision === "normal") {
    return color;
  }
  const [red, green, blue] = color;
  const [first, second, third] = SIMULATION[vision].map(([r = 0, g = 0, b = 0]) =>
    Math.min(1, Math.max(0, r * red + g * green + b * blue)),
  );
  return [first ?? 0, second ?? 0, third ?? 0];
}

// OKLab from linear sRGB, by Björn Ottosson's matrices.
function oklab([red, green, blue]: Triple): Triple {
  const l = Math.cbrt(0.4122214708 * red + 0.5363325363 * green + 0.0514459929 * blue);
  const m = Math.cbrt(0.2119034982 * red + 0.6806995451 * green + 0.1073969566 * blue);
  const s = Math.cbrt(0.0883024619 * red + 0.2817188376 * green + 0.6299787005 * blue);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

function seenOklab([red, green, blue]: Rgba, vision: Vision): Triple {
  return oklab(seen([linear(red), linear(green), linear(blue)], vision));
}

/** WCAG's contrast ratio of two opaque colors. */
export function contrastRatio(first: Rgba, second: Rgba): number {
  const luminance = ([red, green, blue]: Rgba) =>
    0.2126 * linear(red) + 0.7152 * linear(green) + 0.0722 * linear(blue);
  const [light = 0, dark = 0] = [luminance(first), luminance(second)].toSorted((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
}

/** How far apart two opaque colors look to a person of `vision`: their OKLab distance times 100. */
export function distance(first: Rgba, second: Rgba, vision: Vision): number {
  const [l1, a1, b1] = seenOklab(first, vision);
  const [l2, a2, b2] = seenOklab(second, vision);
  return 100 * Math.hypot(l1 - l2, a1 - a2, b1 - b2);
}

/** Each pair of `colors` closer than `APART` allows under some vision, named by their places. */
export function tooClose(colors: readonly Rgba[]): string[] {
  return colors.flatMap((first, i) =>
    colors
      .slice(i + 1)
      .flatMap((second, k) =>
        VISIONS.filter((vision) => distance(first, second, vision) < APART[vision]).map(
          (vision) =>
            `${i + 1} and ${i + k + 2}: ${distance(first, second, vision).toFixed(1)} in ${vision}`,
        ),
      ),
  );
}
