// The drawing order of the board (ADR-6HRMMRE9): an object with an `order` key stands where the
// key says, and one without keeps its place from the list, between the keys below MIDDLE and
// those above it. Every browser sorts by the same rule, so only the keys travel.
//
// Keys are fractional indexes: text that sorts by its characters, with a new key possible
// between any two. The first letter says how many digits the whole number after it has, so that
// one more object on top makes a key no longer; what follows is a fraction.
//
// Frames give the order levels (frames spec, ADR-6J0YKWCT). What is compared by its key is what is in one
// layer: the board, or a frame with `layer`, which stands in the order with all it holds as one thing. A
// frame without `layer` is on the floor of its layer, below everything there, and what it holds is
// ordered with what is beside it. Only what was sent behind the frames, with a key below FLOOR, lies
// below the floor.
import { holders } from "./frameTree";
import type { BoardObject } from "./types";

const DIGITS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
/** Where the objects without a key stand among the keys. No object has it as its key. */
export const MIDDLE = "a0";
/** The longest key taken from outside. */
const MAX_KEY = 1000;
/** The lowest whole number: nothing is below it, so it is no key by itself. */
const LOWEST = "A" + "0".repeat(26);

/** Keys below this one put an object behind the frames on the floor of its layer. No board of an older
 * malzeit has one: it takes 62 to the 25th objects sent to the back to get there. */
export const FLOOR = "B" + "0".repeat(25);

/** How long the whole number of a key is that starts with `letter`, the letter included. */
function wholeLength(letter: string): number {
  return letter >= "a" ? letter.charCodeAt(0) - 97 + 2 : 90 - letter.charCodeAt(0) + 2;
}

export function isOrderKey(v: unknown): v is string {
  if (typeof v !== "string" || v.length > MAX_KEY || !/^[A-Za-z][0-9A-Za-z]+$/.test(v)) return false;
  const whole = wholeLength(v[0]);
  return v.length >= whole && !(v.length > whole && v.endsWith("0")) && v !== LOWEST && v !== MIDDLE;
}

/** The whole number after `whole` (`by` 1) or before it (`by` -1), or null at the end of the range. */
function step(whole: string, by: 1 | -1): string | null {
  const digits = [...whole.slice(1)];
  const [last, first] = by === 1 ? ["z", "0"] : ["0", "z"];
  let i = digits.length - 1;
  while (i >= 0 && digits[i] === last) digits[i--] = first;
  if (i >= 0) {
    digits[i] = DIGITS[DIGITS.indexOf(digits[i]) + by];
    return whole[0] + digits.join("");
  }
  // Every digit turned over: the next letter, with a digit more or less.
  if (whole[0] === (by === 1 ? "z" : "A")) return null;
  if (by === 1 && whole[0] === "Z") return "a0";
  if (by === -1 && whole[0] === "a") return "Zz";
  const letter = String.fromCharCode(whole.charCodeAt(0) + by);
  return letter + first.repeat(wholeLength(letter) - 1);
}

/** A fraction between `a` and `b`, or above `a` for null; "" is nought. */
function middle(a: string, b: string | null): string {
  if (b !== null) {
    let n = 0;
    while (n < b.length && (a[n] ?? "0") === b[n]) n++;
    if (n > 0) return b.slice(0, n) + middle(a.slice(n), b.slice(n));
  }
  const low = a ? DIGITS.indexOf(a[0]) : 0;
  const high = b ? DIGITS.indexOf(b[0]) : DIGITS.length;
  if (high - low > 1) return DIGITS[Math.round((low + high) / 2)];
  if (b && b.length > 1) return b[0];
  return DIGITS[low] + middle(a.slice(1), null);
}

/** A key above `low` and below `high`, null for no limit on that side; low < high. */
export function keyBetween(low: string | null, high: string | null): string {
  if (low === null && high === null) return "a1";
  if (low === null) {
    const whole = high!.slice(0, wholeLength(high![0]));
    if (whole === LOWEST) return whole + middle("", high!.slice(whole.length));
    const key = whole < high! ? whole : step(whole, -1)!;
    return key === MIDDLE ? step(key, -1)! : key;
  }
  const whole = low.slice(0, wholeLength(low[0]));
  const fraction = low.slice(whole.length);
  if (high === null) {
    const above = step(whole, 1);
    if (above === null) return whole + middle(fraction, null);
    return above === MIDDLE ? step(above, 1)! : above;
  }
  if (high.startsWith(whole)) return whole + middle(fraction, high.slice(whole.length));
  const next = step(whole, 1);
  return next !== null && next < high && next !== MIDDLE ? next : whole + middle(fraction, null);
}

/** `count` keys between `low` and `high`, ascending. */
export function keysBetween(low: string | null, high: string | null, count: number): string[] {
  if (count <= 0) return [];
  if (high === null || low === null) {
    // From the limited side outwards, so that each key is the next whole number.
    const keys: string[] = [];
    let last = low ?? high;
    for (let i = 0; i < count; i++) keys.push((last = high === null ? keyBetween(last, null) : keyBetween(null, last)));
    return high === null ? keys : keys.reverse();
  }
  const half = Math.floor(count / 2);
  const mid = keyBetween(low, high);
  return [...keysBetween(low, mid, half), mid, ...keysBetween(mid, high, count - half - 1)];
}

function placeOf(o: BoardObject): string {
  return o.order ?? MIDDLE;
}

/** What is in one layer, each part from the bottom up: below the frames on the floor, those, and the
 * rest. */
interface Layer {
  under: BoardObject[];
  floor: BoardObject[];
  items: BoardObject[];
}

/** The layers of a board, by the id of the frame that is one; null is the board. */
export class Layers {
  /** The frame each object is in. */
  readonly held: ReadonlyMap<string, string>;
  private readonly frames = new Set<string>();
  private readonly layers = new Map<string | null, Layer>();

  /** `objects` is a list as patches build it, or one in drawing order. */
  constructor(objects: readonly BoardObject[]) {
    this.held = holders(objects);
    for (const o of objects) if (o.type === "frame" && o.layer) this.frames.add(o.id);
    const floors = new Map<string | null, BoardObject[]>();
    for (const o of byKeys(objects)) {
      const id = this.of(o.id);
      const layer = this.in(id);
      if (o.type === "frame" && !o.layer) {
        const around = this.held.get(o.id) ?? null;
        const beside = floors.get(around);
        if (beside) beside.push(o);
        else floors.set(around, [o]);
      } else if (isUnder(o) && !this.onFloor(o.id)) layer.under.push(o);
      else layer.items.push(o);
    }
    // A frame on the floor lies in front of the one it is in.
    for (const id of [null, ...this.frames]) {
      const { floor } = this.in(id);
      const open = [...(floors.get(id) ?? [])].reverse();
      for (let o = open.pop(); o; o = open.pop()) {
        floor.push(o);
        open.push(...[...(floors.get(o.id) ?? [])].reverse());
      }
    }
  }

  /** The layer the object `id` is in. */
  of(id: string): string | null {
    let at = this.held.get(id);
    while (at !== undefined && !this.frames.has(at)) at = this.held.get(at);
    return at ?? null;
  }

  /** Whether the object `id` is in a frame on the floor of its layer, which it cannot go behind. */
  onFloor(id: string): boolean {
    return (this.held.get(id) ?? null) !== this.of(id);
  }

  /** What is in the layer `id`. */
  in(id: string | null): Layer {
    let layer = this.layers.get(id);
    if (!layer) this.layers.set(id, (layer = { under: [], floor: [], items: [] }));
    return layer;
  }

  /** Everything in drawing order. */
  drawn(): BoardObject[] {
    const out: BoardObject[] = [];
    const all = (id: string | null) => {
      const { under, floor, items } = this.in(id);
      return [...under, ...floor, ...items].reverse();
    };
    // What comes next is at the end. No calls in calls, which a very deep nesting could exhaust.
    let open = all(null);
    for (let o = open.pop(); o; o = open.pop()) {
      out.push(o);
      if (this.frames.has(o.id)) open = open.concat(all(o.id));
    }
    return out;
  }
}

/** Whether the key of `o` puts it behind the frames on the floor. */
export function isUnder(o: BoardObject): boolean {
  return o.order !== undefined && o.order < FLOOR;
}

/** `objects`, a list as patches build it, in drawing order. Objects with the same key, given by
 * two people at once, go by their ids. */
export function inOrder(objects: readonly BoardObject[]): BoardObject[] {
  return objects.some((o) => o.type === "frame") ? new Layers(objects).drawn() : byKeys(objects);
}

function byKeys(objects: readonly BoardObject[]): BoardObject[] {
  if (!objects.some((o) => o.order !== undefined)) return [...objects];
  return [...objects].sort((a, b) => {
    const [p, q] = [placeOf(a), placeOf(b)];
    if (p !== q) return p < q ? -1 : 1;
    // Array.sort is stable, so objects without a key keep their order from the list.
    return a.order === undefined || a.id === b.id ? 0 : a.id < b.id ? -1 : 1;
  });
}

/** The key that puts a new object above `objects`, or undefined when the end of the list does. */
export function keyOnTop(objects: readonly BoardObject[]): string | undefined {
  let top = MIDDLE;
  for (const o of objects) if (o.order !== undefined && o.order > top) top = o.order;
  return top === MIDDLE ? undefined : keyBetween(top, null);
}

/**
 * The keys that put `run` between `rest[at - 1]` and `rest[at]`, by id. `rest` holds the other
 * objects in drawing order. Where both neighbours stand at the same place, as two objects
 * without a key do, no key fits between them: then the neighbours on the side with fewer of them
 * get keys as well.
 */
export function keysFor(run: readonly BoardObject[], rest: readonly BoardObject[], at: number): Map<string, string> {
  let from = at;
  let to = at;
  if (at > 0 && at < rest.length && placeOf(rest[at - 1]) === placeOf(rest[at])) {
    const shared = placeOf(rest[at]);
    while (from > 0 && placeOf(rest[from - 1]) === shared) from--;
    while (to < rest.length && placeOf(rest[to]) === shared) to++;
    if (at - from < to - at) to = at;
    else from = at;
  }
  const keyed = [...rest.slice(from, at), ...run, ...rest.slice(at, to)];
  if (rest.length === 0) return new Map();
  const keys = keysBetween(from > 0 ? placeOf(rest[from - 1]) : null, to < rest.length ? placeOf(rest[to]) : null, keyed.length);
  return new Map(keyed.map((o, i) => [o.id, keys[i]] as [string, string]));
}
