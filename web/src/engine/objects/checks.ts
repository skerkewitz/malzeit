// The checks of fields from outside that types of objects share (board-files spec, ADR-6J5CE0DS).
import type { Box } from "../box";
import { colorIn } from "../color";
import { isLetterSpacing, isTextFont, isTextWeight } from "../palette";
import { MAX_SHADOW_BLUR, MAX_SHADOW_OFFSET } from "../shadow";
import type { Lettered, Shadowed, TextFont } from "../types";

/** An object from outside of which only the id is checked. */
export type Raw = Record<string, unknown> & { id: string };

export function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

export function isNumber(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v);
}

export function numbers<K extends string>(o: Record<string, unknown>, keys: K[]): o is Record<string, unknown> & Record<K, number> {
  return keys.every((k) => isNumber(o[k]));
}

/** The colour and width of `raw`, or null when it has none a line can have. */
export function lineOf(raw: Raw): { color: string; width: number } | null {
  const { width } = raw;
  const color = colorIn(raw.color);
  return color && isNumber(width) && width > 0 ? { color, width } : null;
}

/** Whether the stroke `raw` is a highlighter's, as keptIn. */
export function highlightIn(raw: Raw): { highlight?: true } | null {
  if (raw.highlight === undefined) return {};
  return raw.highlight === true ? { highlight: true } : null;
}

/** The box of `raw`, or null when it has none; with `flat`, its sides may be 0. */
export function boxIn(raw: Raw, flat = false): Box | null {
  if (!numbers(raw, ["x", "y", "w", "h"])) return null;
  const { x, y, w, h } = raw;
  return flat ? (w >= 0 && h >= 0 ? { x, y, w, h } : null) : w > 0 && h > 0 ? { x, y, w, h } : null;
}

/** Whether the text of `raw` is Markdown: `{ markdown: true }` when on, `{}` when off, or null for
 * a value it cannot have (ADR-6J5CE0D7). */
export function markdownIn(raw: Raw): { markdown?: true } | null {
  if (raw.markdown !== undefined && typeof raw.markdown !== "boolean") return null;
  return raw.markdown ? { markdown: true } : {};
}

/** Whether long lines of code in `raw` are cut off, as markdownIn (ADR-6J5CE1D6). */
export function cutCodeIn(raw: Raw): { cutCode?: true } | null {
  if (raw.cutCode !== undefined && typeof raw.cutCode !== "boolean") return null;
  return raw.cutCode ? { cutCode: true } : {};
}

/** The flat ends of `raw`, as markdownIn. */
export function endsIn(raw: Raw): { ends?: "flat" } | null {
  if (raw.ends !== undefined && raw.ends !== "flat" && raw.ends !== "round") return null;
  return raw.ends === "flat" ? { ends: "flat" } : {};
}

/** The font of the text of `raw`, as markdownIn (ADR-6J02RJ9Y). */
export function fontIn(raw: Raw): { font?: TextFont } | null {
  if (raw.font === undefined) return {};
  return isTextFont(raw.font) ? { font: raw.font } : null;
}

/** The weight and the letter spacing of the text of `raw`, as markdownIn. */
export function letteredIn({ weight, letterSpacing }: Raw): Lettered | null {
  const out: Lettered = {};
  if (weight !== undefined && weight !== "regular") {
    if (!isTextWeight(weight)) return null;
    out.weight = weight;
  }
  if (letterSpacing !== undefined && letterSpacing !== 0) {
    if (!isLetterSpacing(letterSpacing)) return null;
    out.letterSpacing = letterSpacing;
  }
  return out;
}

/** Keep proportions as `raw` holds it: `{ keepRatio: true }` when on, `{}` when off, or null for
 * a value it cannot have (move-and-resize spec, "Keep proportions"; ADR-6HVWHX3F). */
export function keptIn(raw: Raw): { keepRatio?: true } | null {
  if (raw.keepRatio === undefined) return {};
  return raw.keepRatio === true ? { keepRatio: true } : null;
}

/** The shadow of `raw`: `{}` for none, or null for a value it cannot have. */
export function shadowIn({ shadow }: Raw): Shadowed | null {
  if (shadow === undefined) return {};
  if (shadow === "raised" || shadow === "sunken") return { shadow };
  if (!isRecord(shadow) || !numbers(shadow, ["x", "y", "blur"])) return null;
  const { x, y, blur, inside } = shadow;
  const color = colorIn(shadow.color);
  if (!color || Math.max(Math.abs(x), Math.abs(y)) > MAX_SHADOW_OFFSET || blur < 0 || blur > MAX_SHADOW_BLUR) return null;
  if (inside !== undefined && inside !== true) return null;
  return { shadow: { x, y, blur, color, ...(inside && { inside }) } };
}
