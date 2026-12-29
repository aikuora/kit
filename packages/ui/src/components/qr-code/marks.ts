import encodeQR from "qr";

/** The blank modules a reader needs around a code to find it. */
const MARGIN = 4;

/**
 * The least correction there is: a screen has no dirt to recover from, and the fewer the modules, the
 * larger each one is drawn.
 */
const CORRECTION = "low";

/** A code as a drawing: how many modules it has a side, and the path that fills the dark ones. */
export interface Marks {
  side: number;
  path: string;
}

/** The dark runs of a row, each as a rectangle one module high. */
function runsOf(row: readonly boolean[], y: number): string {
  let path = "";
  for (let x = 0; x < row.length; x += 1) {
    const start = x;
    while (row[x] === true) {
      x += 1;
    }
    if (x > start) {
      path += `M${start} ${y}h${x - start}v1h-${x - start}z`;
    }
  }
  return path;
}

/** Encodes `value`, with its margin; one that no QR code can hold throws. */
export function marksOf(value: string): Marks {
  const rows = encodeQR(value, "raw", { border: MARGIN, ecc: CORRECTION });
  return { side: rows.length, path: rows.map(runsOf).join("") };
}
