// The palette of a board (drawing-style spec, "The palette of the board"): malzeit's colours, less
// those taken out of it, and the ones added to it. As the grid, it is an entry of the board's list
// that nothing on the canvas sees as an object, so files, rooms and undo carry it (ADR-6HYKMZSK).
import { isRecord } from "./objects/checks";
import { PALETTE } from "./palette";
import type { BoardEntry, PaletteColor, PaletteEntry } from "./types";

export const PALETTE_ID = "palette";
/** malzeit's own colours: the palette of a board that has no entry for it. */
export const DEFAULT_PALETTE: PaletteEntry = { id: PALETTE_ID, type: "palette" };
/** The colours a board can add. A room can go over it when several people add some at once. */
export const MAX_OWN_COLORS = 48;
export const MAX_COLOR_NAME = 40;

export interface PaletteRow {
  name: string;
  colors: readonly NamedColor[];
}
export interface NamedColor {
  name: string;
  value: string;
}
type Key = `#${string}`;

const isKey = (key: string): key is Key => /^#[0-9a-f]{6}$/.test(key);
const builtIn = (color: string) => PALETTE.flatMap((row) => row.colors).find((c) => c.value === color);

export function paletteOf(entries: readonly BoardEntry[]): PaletteEntry {
  return entries.find((e): e is PaletteEntry => e.type === "palette") ?? DEFAULT_PALETTE;
}

/** The colours of `palette` that malzeit does not have, in the order they were added. */
export function ownPaletteColors(palette: PaletteEntry): NamedColor[] {
  const own: { value: string; name: string; place: number }[] = [];
  for (const [value, color] of Object.entries(palette) as [string, unknown][]) {
    if (!isKey(value) || !color || builtIn(value)) continue;
    const { name, place = 0 } = color as PaletteColor;
    own.push({ value, name: name || value, place });
  }
  // Two people can add one at the same place; the value then decides, the same for everybody.
  return own.sort((a, b) => a.place - b.place || (a.value < b.value ? -1 : 1)).map(({ value, name }) => ({ value, name }));
}

/** `colors`, some of malzeit's, as `palette` has them: without those taken out, under their names. */
export function inPaletteOf(palette: PaletteEntry, colors: readonly NamedColor[]): NamedColor[] {
  return colors.flatMap(({ name, value }) => {
    const color = palette[value as Key];
    return color === false ? [] : [{ name: (color && color.name) || name, value }];
  });
}

/** The rows the palette shows, without empty ones. */
export function paletteRows(palette: PaletteEntry): PaletteRow[] {
  const rows = PALETTE.map((row) => ({ name: row.name, colors: inPaletteOf(palette, row.colors) }));
  return [...rows, { name: "Colours of this board", colors: ownPaletteColors(palette) }].filter((row) => row.colors.length > 0);
}

/** `palette` with `color`, under `name`; one that is there gets that name. Without a name, one of
 * malzeit's colours has malzeit's, and any other shows its value. */
export function withPaletteColor(palette: PaletteEntry, color: string, name: string): PaletteEntry {
  const key = color as Key;
  const next = { ...palette };
  const known = builtIn(color);
  name = name.trim().slice(0, MAX_COLOR_NAME);
  if (known) {
    delete next[key];
    if (name && name !== known.name) next[key] = { name };
    return next;
  }
  const now = palette[key];
  const places = Object.values(palette).map((c: unknown) => (isRecord(c) && typeof c.place === "number" ? c.place : 0));
  next[key] = { name: name === color ? "" : name, place: (now && now.place) || Math.max(0, ...places) + 1 };
  return next;
}

export function withoutPaletteColor(palette: PaletteEntry, color: string): PaletteEntry {
  const next = { ...palette };
  delete next[color as Key];
  if (builtIn(color)) next[color as Key] = false;
  return next;
}

/** `palette` with all of malzeit's colours under malzeit's names, and its own as they are. */
export function withBuiltIns(palette: PaletteEntry): PaletteEntry {
  const next = { ...palette };
  for (const { value } of PALETTE.flatMap((row) => row.colors)) delete next[value as Key];
  return next;
}

/** A clean copy of `raw`, or null when a colour of it is none. */
export function checkedPalette(raw: Record<string, unknown>): PaletteEntry | null {
  const out = { ...DEFAULT_PALETTE };
  for (const [key, color] of Object.entries(raw)) {
    if (!isKey(key)) continue;
    if (color === false) {
      out[key] = false;
      continue;
    }
    if (!isRecord(color) || typeof color.name !== "string" || color.name.length > MAX_COLOR_NAME) return null;
    if (color.place !== undefined && (typeof color.place !== "number" || !Number.isFinite(color.place))) return null;
    out[key] = { name: color.name, ...(color.place !== undefined && { place: color.place }) };
  }
  return out;
}
