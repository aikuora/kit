import { guardedFiles, THEMES_FOLDER } from "./guarded.ts";
import type { Violation } from "./violation.ts";

export const RULE = "colors";

/** CSS's named colors and system colors; `transparent` and `currentColor` are not among them. */
const NAMED_COLORS = new Set(
  `aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet
  brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue
  darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange
  darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise
  darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen
  fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred
  indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan
  lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen
  lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen magenta
  maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue
  mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin
  navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen
  paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red
  rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue
  slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white
  whitesmoke yellow yellowgreen canvastext linktext visitedtext activetext buttonface buttontext
  buttonborder fieldtext highlighttext selecteditem selecteditemtext marktext graytext accentcolor
  accentcolortext`.split(/\s+/),
);

/** System colors whose names are also common words: counted only in a CSS declaration's value. */
const CSS_ONLY_COLORS = new Set(["canvas", "highlight", "field", "mark"]);

const HEX = /(?<![\w&])#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![\w-])/gi;
const COLOR_FUNCTION =
  /(?<![\w-])(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|color-mix|light-dark)\(/gi;
/** A Tailwind class naming a palette color or black or white: `bg-white`, `text-red-500/50`. */
const PALETTE_CLASS =
  /(^|[:!])(?:bg|text|border(?:-[trblxyse])?|ring(?:-offset)?|outline|fill|stroke|from|via|to|shadow|decoration|accent|caret|divide|placeholder|inset-shadow|inset-ring|drop-shadow|text-shadow)-(?:black|white|(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|taupe|mauve|mist|olive)-\d{2,3})(?:\/[\w.[\]%]+)?$/;

function withoutComments(text: string, isCss: boolean): string {
  const blocks = text.replaceAll(/\/\*[\s\S]*?\*\//g, " ");
  return isCss ? blocks : blocks.replaceAll(/(^|[^:'"`\\])\/\/[^\n]*/g, "$1");
}

/** The colors a value holds: a literal in a string of code, or in a CSS declaration's value. */
export function colorsIn(value: string, isCss: boolean): string[] {
  const found = [
    ...[...value.matchAll(HEX)].map((match) => match[0]),
    ...[...value.matchAll(COLOR_FUNCTION)].map((match) => match[0]),
  ];
  for (const word of value.split(/[\s,;()"'`{}[\]]+/)) {
    const lower = word.toLowerCase();
    const named = NAMED_COLORS.has(lower) || (isCss && CSS_ONLY_COLORS.has(lower));
    if ((named && !/^white-?space/.test(lower)) || PALETTE_CLASS.test(word)) {
      found.push(word);
    }
  }
  return found;
}

/** Every literal color in `text`, with its line: values after a `:` in CSS, strings in code. */
export function judgeText(path: string, text: string): Violation[] {
  const isCss = path.endsWith(".css");
  return withoutComments(text, isCss)
    .split("\n")
    .flatMap((line, index) => {
      const values = isCss
        ? [...line.matchAll(/:\s*([^;{}]+)/g)].map((match) => match[1] ?? "")
        : [...line.matchAll(/(['"`])((?:\\.|(?!\1).)*)\1/g)].map((match) => match[2] ?? "");
      return values
        .flatMap((value) => colorsIn(value, isCss))
        .map((color) => ({
          path,
          line: index + 1,
          rule: RULE,
          message: `a literal color, \`${color}\`: colors come from the theme's tokens`,
        }));
    });
}

/** No file under `src/` outside the themes holds a literal color. */
export function run(root: string): Violation[] {
  return guardedFiles(root)
    .filter(({ path }) => !THEMES_FOLDER.test(path))
    .flatMap(({ path, text }) => judgeText(path, text));
}
