// Which objects belong together, and which are locked (arranging spec). A group is nothing but
// its id in the `groups` of its members, innermost first, so groups cannot form a loop and there
// is no group object that two people could change against each other.
import type { BoardObject } from "./types";

/** The most groups an object can be in, one inside the other. */
export const MAX_GROUPS = 100;

type Ids = ReadonlySet<string>;

/**
 * The groups of `objects`, read once. A group that holds no more than the group inside it, or
 * than one object, is none to the user: that is what remains when its other members were
 * deleted. Groups that share some of their members, which only two people grouping at once can
 * make, count as one.
 */
export class Groups {
  private readonly members = new Map<string, Set<string>>();
  private readonly byId = new Map<string, BoardObject>();
  /** For each object in a group, the outermost group, which is the same Set for its members. */
  private readonly outer = new Map<string, Set<string>>();
  private readonly lockedIds = new Set<string>();

  constructor(objects: readonly BoardObject[]) {
    const plain = !objects.some((o) => o.groups || o.locked);
    if (plain) return;
    for (const o of objects) {
      this.byId.set(o.id, o);
      for (const g of o.groups ?? []) {
        const set = this.members.get(g);
        if (set) set.add(o.id);
        else this.members.set(g, new Set([o.id]));
      }
    }
    for (const set of this.members.values()) {
      if (set.size < 2) continue;
      // Every group of these members becomes one with the groups they are in already.
      let whole: Set<string> = set;
      for (const id of set) {
        const other = this.outer.get(id);
        if (!other || other === whole) continue;
        const [large, small] = other.size > whole.size ? [other, whole] : [whole, other];
        if ([...small].every((x) => large.has(x))) whole = large;
        else whole = new Set([...large, ...small]);
      }
      for (const id of whole) this.outer.set(id, whole);
    }
    for (const o of objects) {
      if (!o.locked) continue;
      this.lockedIds.add(o.id);
      for (const id of this.outer.get(o.id) ?? []) this.lockedIds.add(id);
    }
  }

  /** Whether `id` is locked: it, or an object in the same outermost group. */
  locked(id: string): boolean {
    return this.lockedIds.has(id);
  }

  /** Those of `ids` that are not locked. */
  free(ids: Iterable<string>): Set<string> {
    return new Set([...ids].filter((id) => !this.locked(id)));
  }

  /** The members of each group `id` is in, innermost first. */
  private levels(id: string): Set<string>[] {
    const out: Set<string>[] = [];
    let size = 1;
    for (const g of this.byId.get(id)?.groups ?? []) {
      const set = this.members.get(g)!;
      if (set.size <= size) continue;
      out.push(set);
      size = set.size;
    }
    const outer = this.outer.get(id);
    // The same members as the last group, but one Set for all of them.
    if (outer && outer.size === size) out[out.length - 1] = outer;
    else if (outer) out.push(outer);
    return out;
  }

  /** The group the objects `ids` are picked in: the smallest that holds them all and more, or
   * null when they are not part of a group. */
  context(ids: Ids): Ids | null {
    const [first] = ids;
    if (first === undefined) return null;
    return this.levels(first).find((set) => set.size > ids.size && [...ids].every((id) => set.has(id))) ?? null;
  }

  /** What a click on `id` picks, inside the group `context`: the outermost group in there that
   * holds it, or the object alone. */
  unit(id: string, context: Ids | null = null): Ids {
    const levels = this.levels(id);
    const at = context ? levels.findIndex((set) => same(set, context)) : -1;
    return (at < 0 ? levels[levels.length - 1] : levels[at - 1]) ?? new Set([id]);
  }

  /** The groups and single objects that `ids` are, each once, whole. */
  units(ids: Ids): Ids[] {
    const context = this.context(ids);
    const out: Ids[] = [];
    const seen = new Set<string>();
    for (const id of ids) {
      if (seen.has(id)) continue;
      const unit = this.unit(id, context);
      for (const x of unit) seen.add(x);
      out.push(unit);
    }
    return out;
  }

  /** How many objects the group `id` has. */
  sizeOf(id: string): number {
    return this.members.get(id)?.size ?? 0;
  }

  /** Those groups of `o` that have the same members as `unit`, which holds it: a group or a single object as
   * `units` gives them. Of a unit that is several groups which cross, the outermost one `o` is in. */
  idsOf(o: BoardObject, unit: Ids): string[] {
    const inside = (o.groups ?? []).filter((g) => this.sizeOf(g) <= unit.size);
    const size = inside.length ? this.sizeOf(inside[inside.length - 1]) : 0;
    return inside.filter((g) => this.sizeOf(g) === size);
  }

  /** The groups of `o` with the group `id` around what it is in the group `context`. */
  grouped(o: BoardObject, id: string, context: Ids | null): string[] {
    const groups = o.groups ?? [];
    const at = context ? groups.findIndex((g) => this.members.get(g)!.size >= context.size) : -1;
    return at < 0 ? [...groups, id] : [...groups.slice(0, at), id, ...groups.slice(at)];
  }

  /** The groups of `o` without the group `unit`, and without those only it is in. */
  ungrouped(o: BoardObject, unit: Ids): string[] {
    const groups = o.groups ?? [];
    const size = (g: string) => this.members.get(g)!.size;
    const top = Math.max(...groups.map(size).filter((n) => n <= unit.size));
    return groups.filter((g) => size(g) > 1 && size(g) !== top);
  }

  /** `objects` for a copy: each keeps only the groups copied whole. */
  forCopy(objects: readonly BoardObject[]): BoardObject[] {
    const ids = new Set(objects.map((o) => o.id));
    return objects.map((o) => {
      if (!o.groups) return o;
      return withGroups(o, o.groups.filter((g) => [...(this.members.get(g) ?? [])].every((id) => ids.has(id))));
    });
  }
}

function same(a: Ids, b: Ids): boolean {
  return a === b || (a.size === b.size && [...a].every((id) => b.has(id)));
}

/** `o` in the groups `groups`; without the property for none. It keeps the opacity only of those (fades.ts). */
export function withGroups(o: BoardObject, groups: string[]): BoardObject {
  const next = { ...o };
  if (groups.length) next.groups = groups;
  else delete next.groups;
  const opacity = Object.entries(o.groupOpacity ?? {}).filter(([g]) => groups.includes(g));
  if (opacity.length) next.groupOpacity = Object.fromEntries(opacity);
  else delete next.groupOpacity;
  return next;
}
