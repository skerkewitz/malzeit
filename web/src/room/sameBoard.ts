// Whether two boards are the same, for a board that comes again with a new connection (session.ts).
import { readStored, type BoardEntry } from "../engine";

/** Whether `a` and `b` hold the same objects with the same properties, in the same order. */
export function sameBoard(a: readonly BoardEntry[], b: readonly BoardEntry[]): boolean {
  return a.length === b.length && a.every((o, i) => o.id === b[i]!.id) && a.every((o, i) => sameEntry(o, b[i]!));
}

function sameEntry(a: BoardEntry, b: BoardEntry): boolean {
  if (same(a, b)) return true;
  // A change keeps its properties as they were sent, a whole board is read by the format's check, which
  // leaves out what says nothing, such as `locked: false`. Only read alike do the two compare.
  const [x, y] = [a, b].map((o) => readStored(o, { either: true }));
  return !!x && !!y && same(x, y);
}

/** Whether two values of a board's objects are equal. Point by point and not as JSON text, which
 * takes long for a board of handwriting. */
function same(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i] && !same(a[i], b[i])) return false;
    return true;
  }
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((k) => Object.hasOwn(b, k) && same((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]));
}
