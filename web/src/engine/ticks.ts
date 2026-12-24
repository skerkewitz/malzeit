// Ticking the boxes of a checklist (formatted-text spec, "Ticking a box"; ADR-6HX080GS, ADR-6HXAY505, ADR-6J37YK5G). A tick
// changes one line of a text, and the text is one property that the last change wins; a connector has
// three of them, each by itself. So a tick
// is kept beside the text it gave, on its patch, and put on whatever text the object has by then:
// when it is undone, and when a colleague's text arrives while it is on its way.
import { IndexedObjects, type Patch } from "./patch";
import type { BoardEntry, TextPlace } from "./types";

/** A box set to ticked or not. Its line is named by what it says, so that it is found again after
 * lines above it came or went. */
export interface Tick {
  /** The line as typed, with an empty box. */
  item: string;
  /** Which of the lines that say this it is, from 0. */
  nth: number;
  checked: boolean;
  /** Which text of a connector it is in; left out for `text`, the only one of other objects. */
  place?: TextPlace;
}

/** A list item with a box, as markdown.ts reads one: up to the box's state, the state, the rest. */
const BOX = /^([ \t]*(?:[-*+]|\d{1,9}[.)])[ \t]+\[)([ xX])(\](?:[ \t]+.*)?)$/;

/** The lines of `text` at the even places, what ends each at the odd ones. */
const parts = (text: string): string[] => text.split(/(\r\n|\r|\n)/);

const withState = (line: string, checked: boolean): string => line.replace(BOX, `$1${checked ? "x" : " "}$3`);

/** The tick that turns the box on line `line` of `text` round, or null when it has none. */
export function tickAt(text: string, line: number): Tick | null {
  const lines = parts(text).filter((_, i) => i % 2 === 0);
  const box = BOX.exec(lines[line] ?? "");
  if (!box) return null;
  const item = withState(lines[line], false);
  const nth = lines.slice(0, line).filter((l) => BOX.test(l) && withState(l, false) === item).length;
  return { item, nth, checked: box[2] === " " };
}

/** `text` with `tick` made on it; as it was when its line is not there or in that state already. */
export function withTick(text: string, { item, nth, checked }: Tick): string {
  const all = parts(text);
  let seen = 0;
  for (let i = 0; i < all.length; i += 2) {
    const box = BOX.exec(all[i]);
    if (!box || withState(all[i], false) !== item || seen++ !== nth) continue;
    if ((box[2] !== " ") !== checked) all[i] = withState(all[i], checked);
    break;
  }
  return all.join("");
}

/** `patches` with every tick among them made on the text its object has in `base` and after the
 * patches before it; ticks that change nothing there are left out. */
export function reticked(base: readonly BoardEntry[], patches: readonly Patch[]): Patch[] {
  if (!patches.some((p) => "set" in p && p.tick)) return [...patches];
  const work = new IndexedObjects(base);
  const out: Patch[] = [];
  for (const patch of patches) {
    let next = patch;
    if ("set" in patch && patch.tick) {
      const place = patch.tick.place ?? "text";
      const text = textIn(work.get(patch.set), place);
      const after = text === null ? null : withTick(text, patch.tick);
      if (after === null || after === text) continue;
      next = { ...patch, props: { [place]: after } };
    }
    work.apply(next);
    out.push(next);
  }
  return out;
}

/** The text of an object at `place`, or null when it has none there. */
export function textIn(o: BoardEntry | null | undefined, place: TextPlace): string | null {
  const text = (o as Partial<Record<TextPlace, unknown>> | null | undefined)?.[place];
  return typeof text === "string" ? text : null;
}

/**
 * What a colleague's new text, or texts, for the object `id` means for the user's changes on their way. The
 * server put that text first, so a tick already sent, which holds a whole text, will replace it.
 * `changes` are the user's changes in order, made on `confirmed`: ticks not sent yet are made anew on
 * the colleague's text, in place. Returns the patches that set the text right after the ones already
 * sent, or none.
 */
export function mended(confirmed: readonly BoardEntry[], changes: readonly { patches: Patch[]; sent?: true }[], id: string): Patch[] {
  const ticks = new Map<string, Tick>();
  // The object as the user means it, and as the server will have it.
  const meant = confirmed.filter((o) => o.id === id);
  const coming = [...meant];
  const apply = (objects: BoardEntry[], patches: readonly Patch[]) => {
    const work = new IndexedObjects(objects);
    for (const p of patches) work.apply(p);
    objects.splice(0, objects.length, ...work.list());
  };
  for (const change of changes) {
    const isTick = (p: Patch) => "set" in p && p.set === id && p.tick !== undefined;
    const own = change.patches.filter((p) => ("add" in p ? p.add.id : "remove" in p ? p.remove : p.set) === id);
    if (own.length === 0) continue;
    for (const p of own) if ("set" in p && p.tick) ticks.set(`${p.tick.place ?? "text"} ${p.tick.nth} ${p.tick.item}`, p.tick);
    const anew = reticked(meant, own);
    apply(meant, anew);
    if (!change.sent && own.some(isTick)) change.patches = [...change.patches.filter((p) => !own.includes(p)), ...anew];
    apply(coming, change.sent ? own : anew);
  }
  if (ticks.size === 0 || meant.length === 0) return [];
  // One patch for each tick, all with the right text, so that they can be made anew once more.
  return [...ticks.values()].flatMap((tick) => {
    const place = tick.place ?? "text";
    // A shape whose text the colleague deleted has none, and a tick already sent must not bring it back.
    const text = textIn(meant[0], place);
    return text === textIn(coming[0], place) ? [] : [{ set: id, props: { [place]: text }, tick }];
  });
}
