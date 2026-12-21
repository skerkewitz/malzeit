// Keeps whether things snap to objects in localStorage (layout spec, "Snapping to objects is a
// choice of the browser"). The grid is the board's.
const KEY = "malzeit.snap-to-objects";

export function loadSnapToObjects(): boolean {
  try {
    return localStorage.getItem(KEY) !== "off";
  } catch {
    return true;
  }
}

export function saveSnapToObjects(on: boolean): void {
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {
    // Storage can be disabled; the choice then lasts until the page is reloaded.
  }
}
