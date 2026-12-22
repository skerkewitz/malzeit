// The checks of fields from outside that types of objects share (board-files spec, ADR-6HK9Y5RS).
import type { Box } from "../box";
import { COLORS, NOTE_COLORS } from "../palette";

/** An object from outside of which only the id is checked. */
export type Raw = Record<string, unknown> & { id: string };

const LINE_COLORS: ReadonlySet<unknown> = new Set(COLORS.map((c) => c.value));
const PAPER_COLORS: ReadonlySet<unknown> = new Set(NOTE_COLORS.map((c) => c.value));

export function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

export function isNumber(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v);
}

export function numbers<K extends string>(o: Record<string, unknown>, keys: K[]): o is Record<string, unknown> & Record<K, number> {
  return keys.every((k) => isNumber(o[k]));
}

export function isLineColor(v: unknown): v is string {
  return LINE_COLORS.has(v);
}

export function isPaperColor(v: unknown): v is string {
  return PAPER_COLORS.has(v);
}

/** The colour and width of `raw`, or null when it has none a line can have. */
export function lineOf(raw: Raw): { color: string; width: number } | null {
  const { color, width } = raw;
  return isLineColor(color) && isNumber(width) && width > 0 ? { color, width } : null;
}

/** The box of `raw`, or null when it has none; with `flat`, its sides may be 0. */
export function boxIn(raw: Raw, flat = false): Box | null {
  if (!numbers(raw, ["x", "y", "w", "h"])) return null;
  const { x, y, w, h } = raw;
  return flat ? (w >= 0 && h >= 0 ? { x, y, w, h } : null) : w > 0 && h > 0 ? { x, y, w, h } : null;
}

/** Whether the text of `raw` is Markdown: `{ markdown: true }` when on, `{}` when off, or null for
 * a value it cannot have (ADR-6HVXRQRS). */
export function markdownIn(raw: Raw): { markdown?: true } | null {
  if (raw.markdown !== undefined && typeof raw.markdown !== "boolean") return null;
  return raw.markdown ? { markdown: true } : {};
}

/** Keep proportions as `raw` holds it: `{ keepRatio: true }` when on, `{}` when off, or null for
 * a value it cannot have (move-and-resize spec, "Keep proportions"; ADR-6HVWHX3F). */
export function keptIn(raw: Raw): { keepRatio?: true } | null {
  if (raw.keepRatio === undefined) return {};
  return raw.keepRatio === true ? { keepRatio: true } : null;
}
