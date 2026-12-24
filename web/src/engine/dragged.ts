// What moving and scaling a selection makes of its objects (move-and-resize spec). A drag with the Select tool
// and a value typed in the inspector (place.ts) both go through here, so they do the same.
import { placed } from "./box";
import { heldOutside, withBinding } from "./connectors";
import { windowed } from "./objects/image";
import { grown } from "./shapes";
import type { Measure } from "./text";
import { transform, translation, type Transform } from "./transform";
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
  const resized = (o: BoardObject) => (alone && o.type === "image" && o.fit === "crop" ? windowed(o, placed(o, t)) : transform(o, t));
  return originals.map((o) => unbindOutside(resized(o), ids)).map((o) => (o.type === "shape" ? grown(o, measure) : o));
}
