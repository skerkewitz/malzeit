// The board's grid (layout spec, "The grid"). There is one for everybody: it is an entry of the
// board's list, so files, rooms and undo carry it as they carry objects, but nothing on the
// canvas ever sees it as one.
import type { BoardEntry, BoardObject, GridEntry } from "./types";

export type Grid = Pick<GridEntry, "on" | "step">;

export const GRID_ID = "grid";
/** The grid of a board that has no entry for it. */
export const DEFAULT_GRID: Grid = { on: false, step: 20 };
/** The sides of the squares to choose from, in canvas units. */
export const GRID_STEPS = [10, 20, 40] as const;
/** The sides taken from outside, so that a later malzeit can offer others. */
const MIN_STEP = 1;
const MAX_STEP = 10_000;

export function isObject(entry: BoardEntry): entry is BoardObject {
  return entry.type !== "grid";
}

export function isStep(v: unknown): v is number {
  return typeof v === "number" && v >= MIN_STEP && v <= MAX_STEP;
}

export function gridEntry(grid: Grid): GridEntry {
  return { id: GRID_ID, type: "grid", on: grid.on, step: grid.step };
}

export function gridOf(entries: readonly BoardEntry[]): Grid {
  const entry = entries.find((e): e is GridEntry => e.type === "grid");
  return entry ? { on: entry.on, step: entry.step } : DEFAULT_GRID;
}
