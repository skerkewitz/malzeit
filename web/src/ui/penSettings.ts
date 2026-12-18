// Keeps the tuning panel's pen settings in localStorage while trying them.
import { DEFAULT_PEN, PEN_LIMITS, type PenSettings } from "../engine";

const KEY = "malzeit.pen";

export function loadPenSettings(): PenSettings {
  try {
    const stored = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Record<keyof PenSettings, unknown>>;
    const settings = { ...DEFAULT_PEN };
    for (const key of Object.keys(PEN_LIMITS) as (keyof PenSettings)[]) {
      const value = stored[key];
      const { min, max } = PEN_LIMITS[key];
      if (typeof value === "number" && value >= min && value <= max) settings[key] = value;
    }
    return settings;
  } catch {
    return { ...DEFAULT_PEN };
  }
}

export function savePenSettings(settings: PenSettings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    // Storage can be disabled; the settings then last until the page is reloaded.
  }
}

export function clearPenSettings(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // See savePenSettings.
  }
}
