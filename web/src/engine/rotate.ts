// Rotating what is selected (move-and-resize spec, "Rotate by the handle" and "Rotate by 90 degrees"; ADR-6J3VPXSA): what
// can turn, about which point, and the commands Rotate right and Rotate left.
import type { Op } from "./board";
import { turnedBy } from "./dragged";
import { Groups } from "./groups";
import { definitionOf } from "./objects";
import type { Measure } from "./text";
import { boundsOf, ownBox } from "./transform";
import { middleOf } from "./turn";
import type { BoardObject } from "./types";

export type RotateCommand = "right" | "left";

/** Whether the objects `ids` can be rotated: each can turn, at least one of them keeps an angle, and none is
 * locked. */
export function canRotate(objects: readonly BoardObject[], ids: ReadonlySet<string>): boolean {
  const selected = objects.filter((o) => ids.has(o.id));
  if (!selected.some((o) => definitionOf(o).angled) || !selected.every((o) => definitionOf(o).turn)) return false;
  const groups = new Groups(objects);
  return !selected.some((o) => groups.locked(o.id));
}

/** The point that `selected`, which is not empty, turns about: the middle of the only object, or of the box around
 * all of them. */
export function pivotOf(selected: BoardObject[], measure: Measure): { x: number; y: number } {
  return middleOf(selected.length === 1 ? ownBox(selected[0], measure) : boundsOf(selected, measure)!);
}

/** Rotates the objects `ids` as a whole by a quarter turn; null when they cannot be rotated. */
export function rotate(command: RotateCommand, objects: readonly BoardObject[], ids: ReadonlySet<string>, measure: Measure): Op | null {
  if (!canRotate(objects, ids)) return null;
  const selected = objects.filter((o) => ids.has(o.id));
  const after = turnedBy(selected, pivotOf(selected, measure), command === "right" ? 90 : -90, measure);
  return { kind: "update", items: selected.map((before, i) => ({ before, after: after[i] })) };
}
