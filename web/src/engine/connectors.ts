// Ends of connectors that stick to shapes, notes, texts, Mermaid diagrams, images and frames
// (connectors spec). An end keeps its place as fractions of its target's box before it turns, so it
// follows the target when that is moved, turned or scaled, also unevenly.
import type { Change } from "./board";
import { deriveGeometry, type Outlines } from "./connectorPath";
import { fromHole } from "./arc";
import { isFrame, uncovered, type OnTab } from "./frames";
import { distanceToLoop } from "./box";
import { hits } from "./hit";
import { nearestOnOutline } from "./polygon";
import { definitionOf } from "./objects";
import { frameLineWidth } from "./frameLook";
import { outlineWidth } from "./shapes";
import type { Measure } from "./text";
import { outlinePoints, ownBox, pointInLoop } from "./transform";
import { angleOf, boardPlace, middleOf, ownPlace, turnedPlace, upright } from "./turn";
import type { Binding, BoardObject, FrameObject, ImageObject, ConnectorObject, MermaidObject, NoteObject, ShapeObject, TextObject } from "./types";

/** How close to a target's outline an end still sticks, in screen pixels. */
export const STICK_REACH = 6;

export type Target = ShapeObject | NoteObject | TextObject | MermaidObject | ImageObject | FrameObject;

export function isTarget(o: BoardObject): o is Target {
  return definitionOf(o).holdsEnds;
}

/** Whether (x, y) is inside `o` or within `reach` canvas units of its outline; of a frame only the
 * second, since its inside is for what it holds (ADR-6J5CE16B). */
function isOn(o: Target, x: number, y: number, reach: number, measure: Measure): boolean {
  if (hits(o, x, y, reach, measure)) return true;
  if (isFrame(o)) return false;
  const points = outlinePoints(o, measure);
  // A shape without fill and outline is hit at its text only, but ends stick to its form.
  return pointInLoop(x, y, points) || (o.type === "shape" && distanceToLoop(x, y, points) <= reach);
}

/** The topmost target at (x, y), ignoring the objects whose ids are in `skip` and what the frames' tabs hide, which `onTab` knows. */
export function targetAt(
  objects: readonly BoardObject[],
  x: number,
  y: number,
  reach: number,
  measure: Measure,
  skip: ReadonlySet<string> = new Set(),
  onTab: OnTab = () => false,
): Target | null {
  const seen = uncovered(objects, x, y, onTab);
  for (let i = seen.length - 1; i >= 0; i--) {
    const o = seen[i];
    if (isTarget(o) && !skip.has(o.id) && isOn(o, x, y, reach, measure)) return o;
  }
  return null;
}

/** The place on the edge of `frame` nearest to (x, y). */
export function onEdge({ x: left, y: top, w, h }: FrameObject, x: number, y: number): { x: number; y: number } {
  const [px, py] = [Math.min(Math.max(x, left), left + w), Math.min(Math.max(y, top), top + h)];
  // Outside, the nearest place of the box is on its edge already.
  if (px !== x || py !== y) return { x: px, y: py };
  const places = [
    { x: left, y },
    { x: left + w, y },
    { x, y: top },
    { x, y: top + h },
  ];
  const far = (p: { x: number; y: number }) => Math.abs(p.x - x) + Math.abs(p.y - y);
  return places.reduce((best, p) => (far(p) < far(best) ? p : best));
}

/** `line` with its end `which` stuck to `target` where it is, drawn up to that place if `exact`; on a
 * frame it goes onto the edge. */
export function withEndOn(line: ConnectorObject, which: "start" | "end", target: Target, measure: Measure, exact = false): ConnectorObject {
  const at = which === "start" ? { x: line.x1, y: line.y1 } : { x: line.x2, y: line.y2 };
  const { x, y } = isFrame(target) ? onEdge(target, at.x, at.y) : at;
  const placed = which === "start" ? { ...line, x1: x, y1: y } : { ...line, x2: x, y2: y };
  return withBinding(placed, which, bindTo(target, x, y, measure, exact));
}

/** The binding of an end at (atX, atY) to `target`, which ends at that place if `exact` and else at the
 * outline. At a frame the two are the same. */
export function bindTo(target: Target, atX: number, atY: number, measure: Measure, exact = false): Binding {
  const b = ownBox(target, measure);
  const { x, y } = turnedPlace({ x: atX, y: atY }, middleOf(b), -angleOf(target));
  return { id: target.id, fx: b.w ? (x - b.x) / b.w : 0.5, fy: b.h ? (y - b.y) / b.h : 0.5, ...(exact && !isFrame(target) && { exact: true as const }) };
}

/** Where an end at (x, y) on the board, in the box of `target`, is on its form: there, but for an arc, of which much of the box can
 * be empty. An end that is not on what is drawn of it goes to the nearest place that is (connectors spec, "Ends at an arc");
 * one in the hole of a ring goes halfway into the ring, so that the line stops at the edge it comes to. */
export function onForm(target: Target, x: number, y: number, measure: Measure): { x: number; y: number } {
  if (target.type !== "shape" || target.shape !== "arc") return { x, y };
  if (angleOf(target)) {
    // Worked out before the turn, as the angles of the arc count from its own top.
    const own = ownPlace({ x, y }, target);
    return boardPlace(onForm(upright(target), own.x, own.y, measure), target);
  }
  const loop = outlinePoints(target, measure);
  if (pointInLoop(x, y, loop)) return { x, y };
  const inRing = fromHole(target, x, y);
  if (inRing) return inRing;
  const points = Array.from({ length: loop.length / 2 }, (_, i) => ({ x: loop[2 * i], y: loop[2 * i + 1] }));
  return nearestOnOutline(points, { x, y });
}

/** Where an end bound by `binding` to `target` belongs. */
export function boundPoint(target: Target, binding: Binding, measure: Measure): { x: number; y: number } {
  const b = ownBox(target, measure);
  const p = { x: b.x + binding.fx * b.w, y: b.y + binding.fy * b.h };
  return turnedPlace(binding.exact ? p : onForm(upright(target), p.x, p.y, measure), middleOf(b), angleOf(target));
}

/** `line` with the binding of one end set, or dropped for null. */
export function withBinding(line: ConnectorObject, which: "start" | "end", binding: Binding | null): ConnectorObject {
  const next: ConnectorObject = { ...line };
  if (binding) next[which] = binding;
  else delete next[which];
  return next;
}

/** `after`, a connector that went along with its frame as `before`, with the ends that stick to
 * something not in `moving` where they were: it is stretched, not torn off (frames spec). */
export function heldOutside(before: BoardObject, after: BoardObject, moving: ReadonlySet<string>): BoardObject {
  if (before.type !== "connector" || after.type !== "connector") return after;
  const next = { ...after };
  if (before.start && !moving.has(before.start.id)) [next.x1, next.y1] = [before.x1, before.y1];
  if (before.end && !moving.has(before.end.id)) [next.x2, next.y2] = [before.x2, before.y2];
  return next;
}

/** `line` with its ends that stick to `target`, whose outline changed, at their places on the board, or at the nearest
 * place on the outline when they would be outside; an end at the centre stays there (move-and-resize spec, "Connectors at
 * a polygon"). */
export function keptOnOutline(line: ConnectorObject, target: Target, measure: Measure): ConnectorObject {
  let next = line;
  for (const which of ["start", "end"] as const) {
    const binding = next[which];
    if (binding?.id !== target.id || (binding.fx === 0.5 && binding.fy === 0.5)) continue;
    const [x, y] = which === "start" ? [next.x1, next.y1] : [next.x2, next.y2];
    const loop = outlinePoints(target, measure);
    const outline = Array.from({ length: loop.length / 2 }, (_, i) => ({ x: loop[2 * i], y: loop[2 * i + 1] }));
    const place = pointInLoop(x, y, loop) ? { x, y } : nearestOnOutline(outline, { x, y });
    next = withBinding(which === "start" ? { ...next, x1: place.x, y1: place.y } : { ...next, x2: place.x, y2: place.y }, which, bindTo(target, place.x, place.y, measure, binding.exact));
  }
  return next;
}

const CLOSE = 1e-6;

/**
 * The changes that keep the lines and arrows of `objects` stuck to their targets after the
 * objects with the ids in `changed` were changed or removed: an end bound to a changed
 * target goes back to its place on it, an end bound to a removed one stays where it is and
 * no longer sticks.
 */
export function followUps(objects: readonly BoardObject[], changed: ReadonlySet<string>, measure: Measure): Change[] {
  if (changed.size === 0) return [];
  const byId = new Map(objects.map((o) => [o.id, o] as [string, BoardObject]));
  const out: Change[] = [];
  for (const o of objects) {
    if (o.type !== "connector" || (!o.start && !o.end)) continue;
    let next: ConnectorObject = o;
    for (const which of ["start", "end"] as const) {
      const binding = next[which];
      if (!binding || !changed.has(binding.id)) continue;
      const target = byId.get(binding.id);
      if (!target || !isTarget(target)) {
        next = withBinding(next, which, null);
        continue;
      }
      const p = boundPoint(target, binding, measure);
      const [x, y] = which === "start" ? [next.x1, next.y1] : [next.x2, next.y2];
      if (Math.abs(p.x - x) < CLOSE && Math.abs(p.y - y) < CLOSE) continue;
      next = which === "start" ? { ...next, x1: p.x, y1: p.y } : { ...next, x2: p.x, y2: p.y };
    }
    if (next !== o) out.push({ before: o, after: next });
  }
  return out;
}

/**
 * Puts every end of `objects` that is bound to a target there at its place on that target, in
 * place, and returns the ids of the lines and arrows it moved. Where a bound end is follows
 * from the board itself (ADR-6HRMMRE9): every browser calls this whenever its board
 * changes, also by changes from the room, so the ends agree on every board whatever order the
 * changes arrived in. An end bound to an object that is not there, or is no target, keeps its
 * place; the binding is left as it is, so an undone delete binds it again.
 */
export function placeBoundEnds(objects: BoardObject[], measure: Measure): Set<string> {
  const moved = new Set<string>();
  if (!objects.some((o) => o.type === "connector" && (o.start || o.end))) return moved;
  const byId = new Map(objects.map((o) => [o.id, o] as [string, BoardObject]));
  for (let i = 0; i < objects.length; i++) {
    const o = objects[i];
    if (o.type !== "connector" || (!o.start && !o.end)) continue;
    let next: ConnectorObject = o;
    for (const which of ["start", "end"] as const) {
      const binding = next[which];
      const target = binding && byId.get(binding.id);
      if (!binding || !target || !isTarget(target)) continue;
      const p = boundPoint(target, binding, measure);
      const [x, y] = which === "start" ? [next.x1, next.y1] : [next.x2, next.y2];
      if (Math.abs(p.x - x) < CLOSE && Math.abs(p.y - y) < CLOSE) continue;
      next = which === "start" ? { ...next, x1: p.x, y1: p.y } : { ...next, x2: p.x, y2: p.y };
    }
    if (next !== o) {
      objects[i] = next;
      moved.add(o.id);
    }
  }
  return moved;
}

export { touchedIds } from "./board";

/** The outlines of the objects the ends of `o` stick to, where they are targets in `byId`. */
export function outlinesOf(o: ConnectorObject, byId: ReadonlyMap<string, BoardObject>, measure: Measure): Outlines {
  const outline = (binding: Binding | undefined) => {
    const target = binding && byId.get(binding.id);
    if (!target || !isTarget(target)) return { points: null, size: null, angle: 0, width: 0, open: false };
    // Only shapes and frames have a line around them; the others end at the edge of their box.
    return { points: outlinePoints(target, measure), size: ownBox(target, measure), angle: angleOf(target), width: target.type === "shape" ? outlineWidth(target) : isFrame(target) ? frameLineWidth(target) : 0, open: isFrame(target) };
  };
  const [start, end] = [outline(o.start), outline(o.end)];
  return { start: start.points, end: end.points, widths: { start: start.width, end: end.width }, sizes: { start: start.size, end: end.size }, angles: { start: start.angle, end: end.angle }, open: { start: start.open, end: end.open } };
}

/** Derives how every connector of `objects` is drawn, cut at the outlines of the objects its
 * ends stick to (connectors spec, "Ends drawn up to the outline"). Every browser calls it after
 * each change to its board and before drawing, as it places the bound ends (ADR-6HRMMRE9). */
export function deriveConnectors(objects: readonly BoardObject[], measure: Measure): void {
  let byId: Map<string, BoardObject> | null = null;
  for (const o of objects) {
    if (o.type !== "connector" || (!o.start && !o.end)) continue;
    byId ??= new Map(objects.map((x) => [x.id, x] as [string, BoardObject]));
    deriveGeometry(o, outlinesOf(o, byId, measure));
  }
}

/** The outlines of the objects the ends of `o` stick to, looked up in `objects`. */
export function outlinesIn(o: ConnectorObject, objects: readonly BoardObject[], measure: Measure): Outlines {
  if (!o.start && !o.end) return { start: null, end: null };
  return outlinesOf(o, new Map(objects.map((x) => [x.id, x] as [string, BoardObject])), measure);
}
