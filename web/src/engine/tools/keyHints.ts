// The keys that change what is going on, for the line that shows them (key-hints spec, ADR-6J149YDE). A
// tool says in `hints` what each key it reads does; the words stand beside the code that reads the key. Which
// keys there are must not depend on the ones that are held, or the line would change under the user's hand.
import { snapsAt, type SnapTargets } from "../snap";
import type { Held, Point } from "./tool";

/** A key as a hint names it; ctrl is Command on macOS. A double-click stands beside the key that does the same. */
export type HintKey = "shift" | "ctrl" | "alt" | "enter" | "escape" | "backspace" | "undo" | "double-click";

export interface KeyHint {
  /** Each of them does it. */
  keys: readonly HintKey[];
  /** What it does, in a few words. */
  does: string;
  /** Shows also with the key hints switched off: a mode that needs its keys explained. */
  always?: true;
}

/** A hint as it shows now. */
export interface ShownHint extends KeyHint {
  held: boolean;
}

/** Ctrl for what snaps to `targets` around `p` (tool.ts, placesFreely); none where nothing is to snap to. */
export function snapHints(targets: SnapTargets, p: Point): KeyHint[] {
  return snapsAt(targets, p.x, p.y) ? [{ keys: ["ctrl"], does: "snap to nothing" }] : [];
}

/** Escape during a drag, which the engine reads for every tool. */
const GIVE_UP: KeyHint = { keys: ["escape"], does: "give up" };

/** The hints during a drag that Escape gives up, from the tool's own `hints`: what else Escape does has to wait. */
export function givingUp(hints: readonly KeyHint[]): KeyHint[] {
  const during = hints.filter((hint) => !hint.keys.includes("escape"));
  const always = hints.some((hint) => hint.always && !during.includes(hint));
  return [...during, always ? { ...GIVE_UP, always } : GIVE_UP];
}

/** `hints` with whether a key of each is `held`. */
export function shownHints(hints: readonly KeyHint[], held: Held): ShownHint[] {
  return hints.map((hint) => ({ ...hint, held: hint.keys.some((key) => (key === "shift" && held.shift) || (key === "ctrl" && held.ctrl) || (key === "alt" && held.alt === true)) }));
}
