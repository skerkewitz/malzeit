// Keeps what things snap to in localStorage (layout spec, "Snapping is a choice of the browser").
import { DEFAULT_SNAPPING, type Snapping } from "../engine";

const KEY = "malzeit.snapping";

export function loadSnapping(): Snapping {
  try {
    const stored = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Record<keyof Snapping, unknown>>;
    const read = (key: keyof Snapping) => (typeof stored[key] === "boolean" ? stored[key] : DEFAULT_SNAPPING[key]);
    return { objects: read("objects"), grid: read("grid") };
  } catch {
    return { ...DEFAULT_SNAPPING };
  }
}

export function saveSnapping(snapping: Snapping): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(snapping));
  } catch {
    // Storage can be disabled; the choice then lasts until the page is reloaded.
  }
}
