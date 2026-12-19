// Keeps whether live shape recognition is on, and the tuning panel's recognition settings
// while they are tried, in localStorage (shape-recognition spec, "Switch for live recognition").
import { DEFAULT_RECOGNITION, RECOGNITION_LIMITS, type Recognition, type RecognitionSettings, type Trigger } from "../engine";

const ON_KEY = "malzeit.recognize";
const TUNING_KEY = "malzeit.recognition";
const TRIGGERS: Trigger[] = ["release", "hold", "both"];
export const HOLD_LIMITS = { min: 100, max: 1500, step: 50 } as const;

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

export type Tuning = Omit<Recognition, "on">;

export const DEFAULT_TUNING: Tuning = { trigger: "release", hold: 500, settings: { ...DEFAULT_RECOGNITION } };

export function loadTuning(): Tuning {
  try {
    const stored = JSON.parse(localStorage.getItem(TUNING_KEY) ?? "{}") as { trigger?: unknown; hold?: unknown; settings?: Record<string, unknown> };
    const tuning: Tuning = { ...DEFAULT_TUNING, settings: { ...DEFAULT_RECOGNITION } };
    if (TRIGGERS.includes(stored.trigger as Trigger)) tuning.trigger = stored.trigger as Trigger;
    if (typeof stored.hold === "number" && stored.hold >= HOLD_LIMITS.min && stored.hold <= HOLD_LIMITS.max) tuning.hold = stored.hold;
    for (const key of Object.keys(RECOGNITION_LIMITS) as (keyof RecognitionSettings)[]) {
      const value = stored.settings?.[key];
      const { min, max } = RECOGNITION_LIMITS[key];
      if (typeof value === "number" && value >= min && value <= max) tuning.settings[key] = value;
    }
    return tuning;
  } catch {
    return { ...DEFAULT_TUNING, settings: { ...DEFAULT_RECOGNITION } };
  }
}

export function saveTuning(tuning: Tuning): void {
  try {
    localStorage.setItem(TUNING_KEY, JSON.stringify(tuning));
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
