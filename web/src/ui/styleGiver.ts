// How a popup of the inspector gives the objects it was opened for a style.
import type { StyleChanges } from "../engine";

export interface StyleGiver {
  /** Makes `changes` one change. */
  change(changes: StyleChanges, ids?: string[]): void;
  /** Shows `changes` on the objects without making them; null ends that. */
  preview(changes: StyleChanges | null, ids?: string[]): void;
}

/** What a field for a number does with `change`: makes it with the number taken, and shows it while the number is typed. */
export const numbered = (give: StyleGiver, change: (typed: number) => StyleChanges) => ({
  ontake: (typed: number) => give.change(change(typed)),
  onpreview: (typed: number | null) => give.preview(typed === null ? null : change(typed)),
});

/** The same for a colour. */
export const coloured = (give: StyleGiver, change: (color: string) => StyleChanges) => ({
  onpick: (color: string) => give.change(change(color)),
  onpreview: (color: string | null) => give.preview(color === null ? null : change(color)),
});
