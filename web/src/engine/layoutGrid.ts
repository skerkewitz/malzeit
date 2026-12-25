// The layout grids of a frame (frames spec, "The grids of a frame"): squares, columns and rows,
// each with its own colour, opacity and visibility. bands() is where the columns and rows are,
// for drawing, for snapping and for the tests alike.
import { isStep, MAX_STEP, MIN_STEP } from "./grid";
import { COLORS } from "./palette";
import { colorIn, opaque } from "./color";
import { isNumber, isRecord } from "./objects/checks";
import { timesWithin } from "./objects/lengths";

export type GridKind = "squares" | "columns" | "rows";
/** Stretch fills the frame less the margins; start is left or top, end right or bottom. */
export type GridAlign = "stretch" | "start" | "center" | "end";

interface GridLook {
  /** Any colour, "#rrggbb"; what it lets through is `opacity`. */
  color: string;
  /** From 0 to 1. */
  opacity: number;
  hidden?: true;
}

export interface SquaresGrid extends GridLook {
  kind: "squares";
  step: number;
}

export interface BandsGrid extends GridLook {
  kind: "columns" | "rows";
  count: number;
  align: GridAlign;
  gutter: number;
  margin: number;
  /** The width of a column or the height of a row when not stretched. */
  size: number;
  offset: number;
}

export type LayoutGrid = SquaresGrid | BandsGrid;

/** The most grids a frame holds. */
export const MAX_GRIDS = 20;
export const MAX_BANDS = 100;
/** The largest gutter, margin, size and offset. */
export const MAX_LENGTH = 10_000;
export const GRID_ALIGNS: readonly GridAlign[] = ["stretch", "start", "center", "end"];

const BLACK = COLORS[0].value;
const RED = COLORS[1].value;

/** A grid of squares of `step`, black at 10%, as a new frame and an old file's grid get. */
export function squaresGrid(step: number): SquaresGrid {
  return { kind: "squares", step, color: BLACK, opacity: 0.1 };
}

/** The grid Add grid adds: 12 stretched columns, gutter 20, margin 20, red at 10%. */
export function newGrid(): LayoutGrid {
  return { kind: "columns", count: 12, align: "stretch", gutter: 20, margin: 20, size: 60, offset: 0, color: RED, opacity: 0.1 };
}

/** `grid` as a grid of `kind`, with its colour, opacity and visibility and the kind's first values. */
export function withKind(grid: LayoutGrid, kind: GridKind): LayoutGrid {
  if (grid.kind === kind) return grid;
  const look: GridLook = { color: grid.color, opacity: grid.opacity, ...(grid.hidden && { hidden: true as const }) };
  if (kind === "squares") return { ...squaresGrid(20), ...look };
  return { kind, count: kind === "columns" ? 12 : 8, align: "stretch", gutter: 20, margin: 20, size: 60, offset: 0, ...look };
}

/** `grid` with its lengths `by` times as large, for a frame that is scaled. */
export function gridTimes(grid: LayoutGrid, by: number): LayoutGrid {
  if (grid.kind === "squares") return { ...grid, step: timesWithin(grid.step, by, MIN_STEP, MAX_STEP) };
  const times = (value: number, least = 0) => timesWithin(value, by, least, MAX_LENGTH);
  return { ...grid, gutter: times(grid.gutter), margin: times(grid.margin), size: times(grid.size, 1), offset: times(grid.offset) };
}

const isLength = (v: unknown): v is number => isNumber(v) && v >= 0 && v <= MAX_LENGTH;

/** A clean copy of `raw` as a layout grid, or null when it is none malzeit draws. */
export function checkedGrid(raw: unknown): LayoutGrid | null {
  if (!isRecord(raw)) return null;
  const { kind, opacity, hidden } = raw;
  const color = colorIn(raw.color);
  if (!color || color !== opaque(color) || !isNumber(opacity) || opacity < 0 || opacity > 1) return null;
  if (hidden !== undefined && typeof hidden !== "boolean") return null;
  const look: GridLook = { color, opacity, ...(hidden && { hidden: true as const }) };
  if (kind === "squares") {
    // Any side the board's grid takes, so that a later malzeit can offer others.
    return isStep(raw.step) ? { kind, step: raw.step, ...look } : null;
  }
  if (kind !== "columns" && kind !== "rows") return null;
  const { count, align, gutter, margin, size, offset } = raw;
  if (!Number.isInteger(count) || (count as number) < 1 || (count as number) > MAX_BANDS) return null;
  if (!GRID_ALIGNS.includes(align as GridAlign)) return null;
  if (!isLength(gutter) || !isLength(margin) || !isLength(size) || size < 1 || !isLength(offset)) return null;
  return { kind, count: count as number, align: align as GridAlign, gutter, margin, size, offset, ...look };
}

/** The grids of `raw`, a frame: its `grids`, or one grid of squares for the `grid` of a frame
 * saved before format version 11; null when they are none malzeit draws. */
export function checkedGrids(raw: Record<string, unknown>): LayoutGrid[] | null {
  if (raw.grids === undefined) {
    const old = raw.grid;
    if (old === undefined) return [];
    return isStep(old) ? [squaresGrid(old)] : null;
  }
  if (!Array.isArray(raw.grids) || raw.grids.length > MAX_GRIDS) return null;
  const grids = raw.grids.map(checkedGrid);
  return grids.every((g): g is LayoutGrid => g !== null) ? grids : null;
}

/**
 * The columns or rows of `grid` along a side of `length` that starts at `from`, as [start, end]
 * pairs, cut to the side; those wholly outside it, and all of a stretched grid that leaves no
 * room, are left out (frames spec, "Columns", "Rows", "Columns and rows that do not fit").
 */
export function bands(grid: BandsGrid, from: number, length: number): [number, number][] {
  const { count, gutter } = grid;
  let size = grid.size;
  let start: number;
  if (grid.align === "stretch") {
    size = (length - 2 * grid.margin - (count - 1) * gutter) / count;
    if (size <= 0) return [];
    start = grid.margin;
  } else {
    const total = count * size + (count - 1) * gutter;
    start = grid.align === "start" ? grid.offset : grid.align === "end" ? length - grid.offset - total : (length - total) / 2;
  }
  const out: [number, number][] = [];
  for (let i = 0; i < count; i++) {
    const a = Math.max(0, start + i * (size + gutter));
    const b = Math.min(length, start + i * (size + gutter) + size);
    if (b > a) out.push([from + a, from + b]);
  }
  return out;
}

/** The smallest visible squares of `grids`, which things lie on (frames spec, "Squares"), or null. */
export function smallestSquares(grids: readonly LayoutGrid[] | undefined): SquaresGrid | null {
  return shown(grids).reduce<SquaresGrid | null>((best, g) => (g.kind === "squares" && (!best || g.step < best.step) ? g : best), null);
}

/** The visible grids of `grids`. */
export function shown(grids: readonly LayoutGrid[] | undefined): LayoutGrid[] {
  return (grids ?? []).filter((g) => !g.hidden);
}
