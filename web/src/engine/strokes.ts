// The compact form of a pen stroke's points, in files from version 4, in the browser's storage
// and in a room's messages (ADR-6HRH9JCS). The coordinates are rounded to a tenth of a canvas
// unit; the first point is written whole, every other one as the step from the point before;
// each number, in tenths, is a signed variable-length number in the 64 characters of URL-safe
// base64: five bits a character, lowest first, with the sixth bit set while more follow.
// In memory a stroke keeps its points as numbers, already on the tenth, so that writing and
// reading them again gives the same numbers on every board.

const DIGITS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
const VALUE = new Map([...DIGITS].map((c, i) => [c, i]));
/** The most characters one number takes: 55 bits, past the largest safe whole number. */
const MAX_DIGITS = 11;

/** `v` rounded to a tenth of a canvas unit, never -0. */
export function onTenth(v: number): number {
  return Math.round(v * 10) / 10 || 0;
}

/** `points` rounded to tenths of a canvas unit, as a stroke keeps them. */
export function pointsOnTenth(points: readonly number[]): number[] {
  return points.map(onTenth);
}

function writeNumber(n: number, out: string[]): void {
  // Zigzag: 0, -1, 1, -2 ... become 0, 1, 2, 3 ..., so small steps take one character.
  let u = n < 0 ? -2 * n - 1 : 2 * n;
  do {
    const low = u % 32;
    u = Math.floor(u / 32);
    out.push(DIGITS[u ? low + 32 : low]!);
  } while (u);
}

/** The compact text of `points`: x and y of each point in turn, as a stroke holds them. */
export function encodePoints(points: readonly number[]): string {
  const out: string[] = [];
  let px = 0;
  let py = 0;
  for (let i = 0; i + 1 < points.length; i += 2) {
    const x = Math.round(points[i]! * 10);
    const y = Math.round(points[i + 1]! * 10);
    writeNumber(x - px, out);
    writeNumber(y - py, out);
    px = x;
    py = y;
  }
  return out.join("");
}

/** The points of a compact text, on the tenth; null when `text` is not one: a character outside
 * the 64, a number cut off or too long, or an odd count of numbers. */
export function decodePoints(text: string): number[] | null {
  const tenths: number[] = [];
  let value = 0;
  let scale = 1;
  let digits = 0;
  for (const c of text) {
    const d = VALUE.get(c);
    if (d === undefined || ++digits > MAX_DIGITS) return null;
    value += (d % 32) * scale;
    scale *= 32;
    if (d >= 32) continue;
    const step = value % 2 ? -(value + 1) / 2 : value / 2;
    const at = tenths.length >= 2 ? tenths[tenths.length - 2]! + step : step;
    if (!Number.isSafeInteger(at)) return null;
    tenths.push(at);
    value = 0;
    scale = 1;
    digits = 0;
  }
  if (digits || tenths.length % 2) return null;
  return tenths.map((t) => t / 10);
}
