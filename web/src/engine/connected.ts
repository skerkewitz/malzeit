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

/** Whether Select connected would add anything, for controls that ask again with every state of the
 * engine, also while a colour or a width is tried out: it searches only when the objects asked about
 * are others, or after `boardChanged`. */
export class ConnectedCheck {
  private readonly objects: readonly BoardObject[];
  private last: { ids: readonly string[]; adds: boolean } | null = null;

  /** `objects` is the board's own list, which stays the same one. */
  constructor(objects: readonly BoardObject[]) {
    this.objects = objects;
  }

  /** The board changed, and with it perhaps a connection, a group or a lock. */
  boardChanged(): void {
    this.last = null;
  }

  adds(ids: readonly string[]): boolean {
    const { last } = this;
    if (last && last.ids.length === ids.length && last.ids.every((id, i) => id === ids[i])) return last.adds;
    const known = new Set(ids);
    let adds = false;
    for (const id of connected(this.objects, ids)) if (!known.has(id)) adds = true;
    this.last = { ids: [...ids], adds };
    return adds;
  }
}
