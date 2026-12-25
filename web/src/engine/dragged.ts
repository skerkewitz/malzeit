// What moving and scaling a selection makes of its objects (move-and-resize spec). A drag with the Select tool
// and a value typed in the inspector (place.ts) both go through here, so they do the same.
import { placed, type Box } from "./box";
import { heldOutside, withBinding } from "./connectors";
import { definitionOf, keepsRatio } from "./objects";
import { windowed } from "./objects/image";
import { grown } from "./shapes";
import type { Measure } from "./text";
import { ownBox, transform, translation, type Transform } from "./transform";
import { angleOf, changedInOwnTerms, isAskew, middleOf, turnedAgain, upright } from "./turn";
import type { BoardObject } from "./types";

/** `o` without the bindings to objects that are not in `moving` (connectors spec, "Unstick"). */
function unbindOutside(o: BoardObject, moving: ReadonlySet<string>): BoardObject {
  if (o.type !== "connector") return o;
  let next = o;
  for (const which of ["start", "end"] as const) {
    const binding = next[which];
    if (binding && !moving.has(binding.id)) next = withBinding(next, which, null);
  }
  return next;
}

/** `originals`, the objects of `selection` with all that the frames among them hold, moved by (dx, dy). */
export function movedBy(originals: readonly BoardObject[], selection: ReadonlySet<string>, dx: number, dy: number): BoardObject[] {
  const t = translation(dx, dy);
  const ids = new Set(originals.map((o) => o.id));
  // What goes along with a frame was not picked itself, so its ends hold on to what stays.
  return originals.map((o) => (selection.has(o.id) ? unbindOutside(transform(o, t), ids) : heldOutside(o, transform(o, t), ids)));
}

/** `originals`, the objects of a selection, scaled by `t`. */
export function scaledBy(originals: readonly BoardObject[], t: Transform, measure: Measure): BoardObject[] {
  const ids = new Set(originals.map((o) => o.id));
  // A shape that grows stays as tall as its text needs (shape-text spec); a cropped image alone
  // is a window, its picture stays where it is (images spec).
  const alone = originals.length === 1;
  const resized = (o: BoardObject) => (alone && o.type === "image" && o.fit === "crop" ? changedInOwnTerms(o, t, (image, own) => windowed(image, placed(image, own))) : transform(o, t));
  return originals.map((o) => unbindOutside(resized(o), ids)).map((o) => (o.type === "shape" ? grown(o, measure) : o));
}

/** An object at an angle, with its own box and the middle it turns about. */
export interface Askew {
  object: BoardObject;
  box: Box;
  angle: number;
}

/** The only object of a selection, when it is turned so that no side of it is level: it is resized along its own
 * sides, and everything else within an upright box. */
export function askewAlone(selected: readonly BoardObject[], measure: Measure): Askew | null {
  const [only] = selected;
  return selected.length === 1 && isAskew(angleOf(only)) ? { object: only, box: ownBox(only, measure), angle: angleOf(only) } : null;
}

/** Whether resizing `selected` keeps its proportions: some in it always do, or one lies at an angle among others,
 * which would not stay a box otherwise. */
export function keepsProportions(selected: readonly BoardObject[]): boolean {
  return selected.some(keepsRatio) || (selected.length > 1 && selected.some((o) => isAskew(angleOf(o))));
}

/** An object scaled along its own sides: `t` is in its terms before it turns. */
export function scaledAlong({ object, box, angle }: Askew, t: Transform, measure: Measure): BoardObject {
  const [scaled] = scaledBy([upright(object)], t, measure) as (BoardObject & { x: number; y: number })[];
  return turnedAgain(scaled, middleOf(box), angle, ownBox(scaled, measure));
}

/** `originals`, the objects of a selection that can all turn, turned clockwise by `by` degrees about `about`. */
export function turnedBy(originals: readonly BoardObject[], about: { x: number; y: number }, by: number, measure: Measure): BoardObject[] {
  const ids = new Set(originals.map((o) => o.id));
  return originals.map((o) => unbindOutside(definitionOf(o).turn?.(o, about, by, measure) ?? o, ids));
}
