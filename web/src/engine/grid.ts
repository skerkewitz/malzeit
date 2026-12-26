// The board's grid (layout spec, "The grid"). There is one for everybody: it is an entry of the
// board's list, so files, rooms and undo carry it as they carry objects, but nothing on the
// canvas ever sees it as one.
import type { BoardEntry, BoardObject, GridEntry } from "./types";

export type Grid = Pick<GridEntry, "on" | "step">;

export const GRID_ID = "grid";
/** The grid of a board that has no entry for it, as boards saved before the grid was on at
 * first have (ADR-6HTW09ZS). */
export const DEFAULT_GRID: Grid = { on: false, step: 20 };
/** The grid a new board starts with (layout spec, "The grid"). */
const NEW_GRID: Grid = { on: true, step: 20 };
/** The sides of the squares to choose from, in canvas units. */
export const GRID_STEPS = [10, 20, 40] as const;
/** The sides taken from outside, so that a later malzeit can offer others. */
export const MIN_STEP = 1;
export const MAX_STEP = 10_000;

export function isObject(entry: BoardEntry): entry is BoardObject {
  return entry.type !== "grid" && entry.type !== "palette" && entry.type !== "about";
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

/** What a new board holds: no objects, and its grid switched on. The entry makes the grid the
 * same for everybody once the board is shared, and a board kept or saved without one keeps the
 * grid off. */
export function newBoard(): BoardEntry[] {
  return [gridEntry(NEW_GRID)];
}
