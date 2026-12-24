// Which frame each object is in, through all levels (frames spec). An object names its frame in its
// own property (ADR-6HRMMRE9), so two people at once can put two frames into each other. Every
// reader goes through `holders`, which resolves that the same way everywhere, also in the coding
// agent's tool (agent/malzeit-room/board.py; the cases of both are in testdata/frames/).
import type { BoardObject } from "./types";

/**
 * The frame each object is in, by the ids of both; an object in none, or in one that is not there,
 * is left out. Of frames that hold each other in a circle, the one with the lowest id is in none.
 */
export function holders(objects: readonly BoardObject[]): Map<string, string> {
  const held = new Map<string, string>();
  if (!objects.some((o) => o.frame !== undefined)) return held;
  const frames = new Set(objects.filter((o) => o.type === "frame").map((o) => o.id));
  for (const o of objects) if (o.frame !== undefined && frames.has(o.frame)) held.set(o.id, o.frame);
  const done = new Set<string>();
  for (const start of frames) {
    const way = new Set<string>();
    let at: string | undefined = start;
    while (at !== undefined && !done.has(at) && !way.has(at)) {
      way.add(at);
      at = held.get(at);
    }
    if (at !== undefined && way.has(at)) {
      const passed = [...way];
      const circle = passed.slice(passed.indexOf(at));
      held.delete(circle.reduce((a, b) => (b < a ? b : a)));
    }
    for (const id of way) done.add(id);
  }
  return held;
}

/** `ids` with everything the frames among them hold, through all levels, but for what `within` says
 * no to and what that holds. */
export function withContents(objects: readonly BoardObject[], ids: Iterable<string>, within: (id: string) => boolean = () => true): Set<string> {
  const all = new Set(ids);
  const inside = new Map<string, string[]>();
  for (const [id, frame] of holders(objects)) {
    const known = inside.get(frame);
    if (known) known.push(id);
    else inside.set(frame, [id]);
  }
  // The set grows while it is gone through.
  for (const id of all) for (const held of inside.get(id) ?? []) if (within(held)) all.add(held);
  return all;
}
