// What lines and arrows connect to a selection (selection spec, "Select connected").
import { isTarget } from "./connectors";
import { Groups } from "./groups";
import type { BoardObject } from "./types";

/**
 * Those of `ids` that are on the board and not locked, with everything that connectors link to them,
 * directly or through other objects, whichever way they point. A group counts as one object, and the
 * search ends at locked objects. A frame is an object like the others: what it holds is not linked to
 * it. Takes time in proportion to the board, however many connections there are to follow.
 */
export function connected(objects: readonly BoardObject[], ids: Iterable<string>): Set<string> {
  const groups = new Groups(objects);
  const byId = new Map(objects.map((o) => [o.id, o] as [string, BoardObject]));
  const links = new Map<string, string[]>();
  const link = (from: string, to: string) => {
    const known = links.get(from);
    if (known) known.push(to);
    else links.set(from, [to]);
  };
  for (const o of objects) {
    if (o.type !== "connector") continue;
    for (const binding of [o.start, o.end]) {
      const target = binding && byId.get(binding.id);
      // A binding outlives its target, for undo.
      if (!target || !isTarget(target)) continue;
      link(o.id, target.id);
      link(target.id, o.id);
    }
  }
  const found = new Set<string>();
  const open = [...ids];
  for (let id = open.pop(); id !== undefined; id = open.pop()) {
    if (found.has(id) || !byId.has(id) || groups.locked(id)) continue;
    for (const member of groups.unit(id)) {
      found.add(member);
      for (const next of links.get(member) ?? []) if (!found.has(next)) open.push(next);
    }
  }
  return found;
}
