// Keeps whether live shape recognition is on, and the tuning panel's recognition tolerances,
// in localStorage (shape-recognition spec, "Switch for live recognition").
import { DEFAULT_RECOGNITION, RECOGNITION_LIMITS, type RecognitionSettings } from "../engine";

const ON_KEY = "malzeit.recognize";
const TUNING_KEY = "malzeit.recognition";

export function loadRecognizing(): boolean {
  try {
    return localStorage.getItem(ON_KEY) === "on";
  } catch {
    return false;
  }
}

export function saveRecognizing(on: boolean): void {
  try {
    if (on) localStorage.setItem(ON_KEY, "on");
    else localStorage.removeItem(ON_KEY);
  } catch {
    // Storage can be disabled; the choice then lasts until the page is reloaded.
  }
}

export function loadTuning(): RecognitionSettings {
  const settings = { ...DEFAULT_RECOGNITION };
  try {
    const stored = JSON.parse(localStorage.getItem(TUNING_KEY) ?? "{}") as Record<string, unknown>;
    for (const key of Object.keys(RECOGNITION_LIMITS) as (keyof RecognitionSettings)[]) {
      const value = stored[key];
      const { min, max } = RECOGNITION_LIMITS[key];
      if (typeof value === "number" && value >= min && value <= max) settings[key] = value;
    }
  } catch {
    // Unreadable: the defaults.
  }
  return settings;
}

export function saveTuning(settings: RecognitionSettings): void {
  try {
    localStorage.setItem(TUNING_KEY, JSON.stringify(settings));
  } catch {
    // See saveRecognizing.
  }
}

export function clearTuning(): void {
  try {
    localStorage.removeItem(TUNING_KEY);
  } catch {
    // See saveRecognizing.
  }
}
