// Colours as objects hold them (ADR-6HYDD9RB; drawing-style spec, "Any colour"): "#rrggbb", or
// "#rrggbbaa" when they let something through. Every colour from outside passes `colorIn`, so what
// reaches the canvas, an SVG or a style of the page is never more than that.

const COLOR_PATTERN = /^#[0-9a-f]{6}([0-9a-f]{2})?$/;

/** `v` as a colour, in small letters and without an opacity of 100%, or null when it is none. */
export function colorIn(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const color = v.toLowerCase();
  if (!COLOR_PATTERN.test(color)) return null;
  return color.length === 9 && color.endsWith("ff") ? color.slice(0, 7) : color;
}

/** `color` without its opacity. */
export const opaque = (color: string): string => color.slice(0, 7);

/** The opacity of `color`, from 0 to 1. */
export const opacityOf = (color: string): number => (color.length === 9 ? parseInt(color.slice(7), 16) / 255 : 1);

/** `color` with the opacity `opacity`, from 0 to 1, in place of its own. */
export function withOpacity(color: string, opacity: number): string {
  const alpha = Math.round(Math.min(1, Math.max(0, opacity)) * 255);
  return alpha === 255 ? opaque(color) : opaque(color) + alpha.toString(16).padStart(2, "0");
}

/** Red, green and blue of `color`, from 0 to 255. */
export function channelsOf(color: string): [number, number, number] {
  return [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16)) as [number, number, number];
}

/** Whether text on `color` has to be white, with a see-through colour as it looks on white. */
export function isDark(color: string): boolean {
  const alpha = opacityOf(color);
  const [r, g, b] = channelsOf(color).map((c) => c * alpha + 255 * (1 - alpha));
  return 0.299 * r + 0.587 * g + 0.114 * b < 128;
}

/** `color` as it looks on white, opaque. */
export function onWhite(color: string): string {
  const alpha = opacityOf(color);
  return `#${channelsOf(color).map((c) => Math.round(c * alpha + 255 * (1 - alpha)).toString(16).padStart(2, "0")).join("")}`;
}

/** The colour of a text that can be read on the opaque `color`: white on a dark one, but black where white has a contrast below
 * 3 to 1, as on a bright green. */
export function readableOn(color: string): string {
  const [r, g, b] = channelsOf(color).map((c) => (c <= 10 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4));
  const light = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return isDark(color) && 1.05 / (light + 0.05) >= 3 ? "#ffffff" : "#1e1e1e";
}

/** Reads colours as CSS writes them, such as "red" or "#f00", with the canvas `ctx`, which keeps a
 * colour in one of two ways and ignores what is none; null for that. */
export function cssColors(ctx: CanvasRenderingContext2D): (css: string) => string | null {
  return (css) => {
    // Two colours before it: what is ignored leaves them, and so shows.
    const [a, b] = ["#000000", "#ffffff"].map((before) => {
      ctx.fillStyle = before;
      ctx.fillStyle = css;
      return String(ctx.fillStyle);
    });
    if (a !== b) return null;
    const [r, g, bl, alpha] = /^rgba\(/.test(a) ? (a.match(/[\d.]+/g) ?? []).map(Number) : [];
    if (alpha === undefined) return colorIn(a);
    return colorIn(withOpacity(`#${[r, g, bl].map((c) => c.toString(16).padStart(2, "0")).join("")}`, alpha));
  };
}
