// Ends of lines and arrows that stick to rectangles, ellipses, notes, texts and Mermaid
// diagrams (connectors spec). An end keeps its place as fractions of its target's box, so it
// follows the target when that is moved or scaled, also unevenly.
import type { Change, Op } from "./board";
import { hits } from "./hit";
import type { Measure } from "./text";
import { bounds, outlinePoints, pointInLoop } from "./transform";
import type { Binding, BoardObject, BoxObject, LineObject, MermaidObject, NoteObject, TextObject } from "./types";

/** How close to a target's outline an end still sticks, in screen pixels. */
export const STICK_REACH = 6;

export type Target = BoxObject | NoteObject | TextObject | MermaidObject;

export function isTarget(o: BoardObject): o is Target {
  return o.type === "rect" || o.type === "ellipse" || o.type === "note" || o.type === "text" || o.type === "mermaid";
}

/** Whether (x, y) is inside `o` or within `reach` canvas units of its outline. */
function isOn(o: Target, x: number, y: number, reach: number, measure: Measure): boolean {
  return pointInLoop(x, y, outlinePoints(o, measure)) || hits(o, x, y, reach, measure);
}

/** The topmost target at (x, y), ignoring the objects whose ids are in `skip`. */
export function targetAt(
  objects: readonly BoardObject[],
  x: number,
  y: number,
  reach: number,
  measure: Measure,
  skip: ReadonlySet<string> = new Set(),
): Target | null {
  for (let i = objects.length - 1; i >= 0; i--) {
    const o = objects[i];
    if (isTarget(o) && !skip.has(o.id) && isOn(o, x, y, reach, measure)) return o;
  }
  return null;
}

/** The binding of an end at (x, y) to `target`. */
export function bindTo(target: Target, x: number, y: number, measure: Measure): Binding {
  const b = bounds(target, measure);
  return { id: target.id, fx: b.w ? (x - b.x) / b.w : 0.5, fy: b.h ? (y - b.y) / b.h : 0.5 };
}

/** Where an end bound by `binding` to `target` belongs. */
export function boundPoint(target: Target, binding: Binding, measure: Measure): { x: number; y: number } {
  const b = bounds(target, measure);
  return { x: b.x + binding.fx * b.w, y: b.y + binding.fy * b.h };
}

/** `line` with the binding of one end set, or dropped for null. */
export function withBinding(line: LineObject, which: "start" | "end", binding: Binding | null): LineObject {
  const next: LineObject = { ...line };
  if (binding) next[which] = binding;
  else delete next[which];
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
    if ((o.type !== "line" && o.type !== "arrow") || (!o.start && !o.end)) continue;
    let next: LineObject = o;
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

/** The ids of the objects an operation adds, removes or changes. */
export function touchedIds(op: Op, into: Set<string> = new Set()): Set<string> {
  if (op.kind === "batch") for (const inner of op.ops) touchedIds(inner, into);
  else if (op.kind === "update") for (const c of op.items) into.add(c.after.id);
  else for (const p of op.items) into.add(p.object.id);
  return into;
}
