// Keeps the tuning panel's picture settings in localStorage while they are tried out (design of
// add-images, task "the prototype").
import { DEFAULT_PICTURE_SETTINGS, PICTURE_LIMITS, type PictureSettings } from "../engine";

const KEY = "malzeit.pictureSettings";

export function loadPictureSettings(): PictureSettings {
  const settings = { ...DEFAULT_PICTURE_SETTINGS };
  try {
    const stored = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Record<string, unknown>;
    for (const key of Object.keys(PICTURE_LIMITS) as (keyof PictureSettings)[]) {
      const value = stored[key];
      const { min, max } = PICTURE_LIMITS[key];
      if (typeof value === "number" && value >= min && value <= max) settings[key] = value;
    }
  } catch {
    // Unreadable: the defaults.
  }
  return settings;
}

export function savePictureSettings(settings: PictureSettings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    // Storage can be disabled; the settings then last until the page is reloaded.
  }
}

export function clearPictureSettings(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // See savePictureSettings.
  }
}
