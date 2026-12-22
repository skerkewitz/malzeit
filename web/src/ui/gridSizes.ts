// The sizes the board's grid can have, as its menu offers them (layout spec).
import { GRID_STEPS } from "../engine";

const NAMES = ["Small", "Medium", "Large"];

export const GRID_SIZES = GRID_STEPS.map((step, i) => ({ value: String(step), name: NAMES[i], key: String(step) }));
