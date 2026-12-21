// The sizes a grid can have, as the menus and fields offer them (layout and frames specs).
import { GRID_STEPS } from "../engine";

/** The choice for a frame without a grid. */
export const NO_GRID = "off";

const NAMES = ["Small", "Medium", "Large"];

/** No grid first, which only a frame offers here: the board's has a button of its own. */
export const GRID_SIZES = [{ value: NO_GRID, name: "No grid" }, ...GRID_STEPS.map((step, i) => ({ value: String(step), name: NAMES[i], key: String(step) }))];

/** The size `value` stands for, null for no grid. */
export function stepOf(value: string): number | null {
  return value === NO_GRID ? null : Number(value);
}
