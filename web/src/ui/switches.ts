// Keeps in localStorage the switches of the person looking: whether things snap to objects and whether
// aligning leaves the first in place (layout spec; the grid is the board's), and whether a tool stays
// active after it was used (tool-selection spec), and whether the keys of the present action show (page-layout spec)
// and the overview map (overview-map spec).
function load(key: string, initial: boolean): boolean {
  try {
    const stored = localStorage.getItem(key);
    return stored === null ? initial : stored === "on";
  } catch {
    return initial;
  }
}

function save(key: string, on: boolean): void {
  try {
    localStorage.setItem(key, on ? "on" : "off");
  } catch {
    // Storage can be disabled; the choice then lasts until the page is reloaded.
  }
}

const SNAP_KEY = "malzeit.snap-to-objects";
const KEEP_FIRST_KEY = "malzeit.keep-first";
const KEY_HINTS_KEY = "malzeit.key-hints";
const OVERVIEW_KEY = "malzeit.overview-map";
export const KEEP_TOOL_KEY = "malzeit.keep-tool";

export const loadSnapToObjects = () => load(SNAP_KEY, true);
export const saveSnapToObjects = (on: boolean) => save(SNAP_KEY, on);
export const loadKeepFirst = () => load(KEEP_FIRST_KEY, false);
export const saveKeepFirst = (on: boolean) => save(KEEP_FIRST_KEY, on);
export const loadKeepTool = () => load(KEEP_TOOL_KEY, false);
export const saveKeepTool = (on: boolean) => save(KEEP_TOOL_KEY, on);
export const loadKeyHints = () => load(KEY_HINTS_KEY, true);
export const saveKeyHints = (on: boolean) => save(KEY_HINTS_KEY, on);
export const loadOverview = () => load(OVERVIEW_KEY, false);
export const saveOverview = (on: boolean) => save(OVERVIEW_KEY, on);
