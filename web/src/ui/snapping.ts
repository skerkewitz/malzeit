// Keeps in localStorage how things line up for the person looking (layout spec): whether they snap
// to objects, and whether aligning leaves the first in place. The grid is the board's.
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

export const loadSnapToObjects = () => load(SNAP_KEY, true);
export const saveSnapToObjects = (on: boolean) => save(SNAP_KEY, on);
export const loadKeepFirst = () => load(KEEP_FIRST_KEY, false);
export const saveKeepFirst = (on: boolean) => save(KEEP_FIRST_KEY, on);
