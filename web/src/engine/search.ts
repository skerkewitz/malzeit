// What the search on the board finds and where (board-search spec): the texts of the objects as one reads them, the
// hits in reading order, and where the words lie. What the objects' texts are is in objects/; the search that is
// open, its marks and the view are in boardSearch.ts.
import { boxOf, corners, type Box } from "./box";
import { holders } from "./frameTree";
import { definitionOf } from "./objects";
import type { TextBlock } from "./painter";
import type { PlacedText } from "./richText";
import { inFace, LINE_HEIGHT, type FontStyle, type Measure } from "./text";
import { bounds } from "./transform";
import type { BoardObject, TextPlace } from "./types";

/** Which text of an object: the one written in it, one of a connector's three, or the name or description. */
export type SearchPlace = TextPlace | "name" | "description";

/** A text of an object as one reads it. */
export interface ReadText {
  place: SearchPlace;
  text: string;
}

/** The lines of a text that shows as typed, where they lie. */
export type TypedLines = Omit<TextBlock, "color">;

/** One text that holds what is looked for. */
export interface Hit {
  id: string;
  place: SearchPlace;
}

const ACCENTS = /[\u0300-\u036f]/g;
const PLAIN = /^[\0-\x7f]*$/;

/** `text` without the difference of upper and lower case and of accents. Upper case, as "ß" and "SS" are the same there. */
function folded(text: string): string {
  return (PLAIN.test(text) ? text : text.normalize("NFD").replace(ACCENTS, "").normalize("NFC")).toUpperCase();
}

/** What `text` is looked for as: folded, and with one space for every run of spaces and line breaks. Empty for nothing to look for. */
export const wanted = (text: string): string => folded(text).replace(/\s+/g, " ").trim();

/** The texts of each object ready to be looked through, kept as a changed object is a new one. */
const kept = new WeakMap<BoardObject, ReadText[]>();

/** The texts of `o`, as `wanted` makes them. */
export function lookedThrough(o: BoardObject): ReadText[] {
  let texts = kept.get(o);
  if (!texts) {
    texts = definitionOf(o).reads(o).map(({ place, text }) => ({ place, text: wanted(text) }));
    kept.set(o, texts);
  }
  return texts;
}

/** Something with a place in the reading order: a hit, or a frame with what was found in it. */
interface Item {
  box: Box;
  hit: Hit | null;
  inside: Item[];
}

/** `items` line by line from the top, each line from the left. An item is on the line of the first one when its top
 * is less than half of the lower of the two below that one's. */
function inReadingOrder(items: Item[]): Item[] {
  const rest = [...items].sort((a, b) => a.box.y - b.box.y);
  const out: Item[] = [];
  while (rest.length > out.length) {
    const from = out.length;
    const { y, h } = rest[from].box;
    let to = from + 1;
    while (to < rest.length && rest[to].box.y < y + Math.min(h, rest[to].box.h) / 2) to++;
    out.push(...rest.slice(from, to).sort((a, b) => a.box.x - b.box.x));
  }
  return out;
}

/** The texts among `objects` that hold `text`, which `wanted` made: frame by frame, from the top left to the bottom right. */
export function hitsIn(objects: readonly BoardObject[], text: string, measure: Measure): Hit[] {
  if (!text) return [];
  const found = objects.flatMap((o) => {
    const places = lookedThrough(o).filter((t) => t.text.includes(text));
    return places.length ? [{ o, places }] : [];
  });
  if (!found.length) return [];
  const held = holders(objects);
  const frames = new Map(objects.filter((o) => o.type === "frame").map((o) => [o.id, o]));
  const made = new Map<string, Item>();
  const top: Item[] = [];
  /** The frame `id` among what is found, with its own place where it lies. */
  const frameItem = (id: string): Item => {
    let item = made.get(id);
    if (!item) {
      item = { box: bounds(frames.get(id)!, measure), hit: null, inside: [] };
      made.set(id, item);
      around(id).push(item);
    }
    return item;
  };
  /** What lies beside the object `id`: in the same frame, or in none. */
  const around = (id: string): Item[] => {
    const frame = held.get(id);
    return frame === undefined ? top : frameItem(frame).inside;
  };
  for (const { o, places } of found) {
    for (const { place } of places) {
      const hit = { id: o.id, place };
      if (o.type === "frame") frameItem(o.id).hit = hit;
      // The texts of a connector lie apart, all others at their object.
      else around(o.id).push({ box: (o.type === "connector" && boxAround(piecesOf(o, place, measure, 1))) || bounds(o, measure), hit, inside: [] });
    }
  }
  const read = (items: Item[]): Hit[] => inReadingOrder(items).flatMap(({ hit, inside }) => [...(hit ? [hit] : []), ...read(inside)]);
  return read(top);
}

// --- where the words lie -------------------------------------------------------------------------------------------

/** A piece of a line in one font. */
interface Piece extends Box {
  text: string;
  size: number;
  font: FontStyle;
  line: number;
}

/** The pieces of the text of `o` at `place` as the board shows them, or none for one it does not show; a screen pixel is `pixel` canvas units. */
export function piecesOf(o: BoardObject, place: SearchPlace, measure: Measure, pixel: number): Piece[] {
  const laid = definitionOf(o).laid?.(o, measure, place, pixel);
  if (!laid) return [];
  const { within } = laid;
  const pieces = "layout" in laid ? richPieces(laid) : typedPieces(laid, measure);
  return within ? pieces.filter((p) => p.y + p.h <= within.y + within.h + 1e-6) : pieces;
}

const richPieces = (placed: PlacedText): Piece[] =>
  placed.layout.lines.flatMap(({ runs, size, height, top: below }, line) => runs.map((run) => ({ text: run.text, x: placed.x + run.x, y: placed.top + below, w: run.width, h: height, size, font: inFace(run.font, placed), line })));

function typedPieces(typed: TypedLines, measure: Measure): Piece[] {
  const { lines, x, top, size, centred } = typed;
  const h = LINE_HEIGHT * size;
  const font = inFace({}, typed);
  return lines.map((text, line) => {
    const w = measure(text, size, font);
    return { text, x: centred ? x - w / 2 : x, y: top + line * h, w, h, size, font, line };
  });
}

/** The box around `boxes`, or null for none. */
export const boxAround = (boxes: readonly Box[]): Box | null => (boxes.length ? boxOf(boxes.flatMap(corners)) : null);

/** Where `text`, which `wanted` made, stands in `pieces`: a box for each piece of a line it runs over. */
export function wordsIn(pieces: readonly Piece[], text: string, measure: Measure): Box[] {
  if (!text) return [];
  // The pieces as one folded text, with the letter that each of its characters comes from.
  let all = "";
  const from: ({ piece: number; at: number; end: number } | null)[] = [];
  const add = (made: string, letter: (typeof from)[number]): void => {
    if (made === " " && (all === "" || all.endsWith(" "))) return;
    all += made;
    for (let i = 0; i < made.length; i++) from.push(letter);
  };
  pieces.forEach((piece, i) => {
    const before = pieces[i - 1];
    // The space at which a line wraps is not in it, nor is the room between the cells of a table, which is more than that between two letters.
    if (before && (before.line !== piece.line || piece.x > before.x + before.w + (0.1 + (before.font.spacing ?? 0)) * piece.size)) add(" ", null);
    let at = 0;
    for (const letter of piece.text) {
      add(folded(letter).replace(/\s/g, " "), { piece: i, at, end: at + letter.length });
      at += letter.length;
    }
  });
  const boxes: Box[] = [];
  for (let start = all.indexOf(text); start >= 0; start = all.indexOf(text, start + text.length)) {
    const spans = new Map<number, { at: number; end: number }>();
    for (const letter of from.slice(start, start + text.length)) {
      if (!letter) continue;
      const span = spans.get(letter.piece);
      if (span) span.end = letter.end;
      else spans.set(letter.piece, { at: letter.at, end: letter.end });
    }
    for (const [i, { at, end }] of spans) {
      const { text: typed, x, y, h, size, font } = pieces[i];
      // Without the room after its last letter, as a line has none there.
      const upTo = (n: number) => measure(typed.slice(0, n), size, font);
      const left = at ? upTo(at) + (font.spacing ?? 0) * size : 0;
      boxes.push({ x: x + left, y, w: upTo(end) - left, h });
    }
  }
  return boxes;
}
