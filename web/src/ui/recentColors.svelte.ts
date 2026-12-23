// The colours last picked in the colour picker that are not in the palette (drawing-style spec,
// "Recently used colours"): each person's own, in their browser and not in the document.
import { colorIn } from "../engine";

const KEY = "malzeit.recent-colours";
/** Two rows of the popover. */
export const MAX_RECENT = 12;

function load(): string[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(stored) ? stored.map(colorIn).filter((c) => c !== null).slice(0, MAX_RECENT) : [];
  } catch {
    return [];
  }
}

let recent: string[] = $state.raw(load());

export const recentColors = (): readonly string[] => recent;

/** Puts `color` first. */
export function rememberColor(color: string): void {
  recent = [color, ...recent.filter((c) => c !== color)].slice(0, MAX_RECENT);
  try {
    localStorage.setItem(KEY, JSON.stringify(recent));
  } catch {
    // Storage can be disabled; the colours then last until the page is reloaded.
  }
}
