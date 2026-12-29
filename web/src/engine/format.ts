// The board format: the version and the check every object from outside passes, for files,
// the clipboard and the browser's storage (board-files spec, ADR-6J5CE0DS).
import { ABOUT_ID, checkedAbout } from "./about";
import { checkedPalette, PALETTE_ID } from "./boardPalette";
import { inFrame } from "./frames";
import { GRID_ID, gridEntry, isObject, isStep } from "./grid";
import { MAX_GROUPS } from "./groups";
import { isOrderKey } from "./order";
import type { Patch } from "./patch";
import { fromBase64, isPictureName, pictureFrom, toBase64, type Picture } from "./picture";
import { definitionNamed } from "./objects";
import { isNumber, isRecord, type Raw } from "./objects/checks";
import { decodePoints, encodePoints } from "./strokes";
import type { Arranged, BoardEntry, BoardObject } from "./types";

/** The format version malzeit writes, always (ADR-6HRH9KN6): with the corners of rectangles and
 * without rounded boxes of their own (ADR-6HVT8MTV), with notes that read Markdown
 * (ADR-6J5CE0D7), and with shapes and texts that read Markdown and shapes with their text aligned
 * left (ADR-6HWXVPPZ), with texts on connectors (ADR-6J5CE18T), and with shapes that have a meaning
 * (ADR-6HXYHFKM). Version 17, of malzeit 0.11.0, adds:
 * - the further shapes of a flowchart (ADR-6HYD84K8),
 * - connectors that end at a frame or have a cross as a head (ADR-6J5CE16B),
 * - any colour for lines, texts, notes and grids (ADR-6HYDD9RB),
 * - the board's palette (ADR-6HYKMZSK),
 * - shapes whose text has a colour of its own (ADR-6HZFWS02).
 * Version 18, of malzeit 0.12.0, adds:
 * - long lines of code that are cut off (ADR-6J5CE1D6),
 * - fonts of malzeit's own (ADR-6J02RJ9Y),
 * - the look of a diagram (ADR-6J002XBZ).
 * Version 19, of malzeit 0.13.0, adds:
 * - ends of connectors that are drawn at their place inside an object (ADR-6J0Y2S6V),
 * - texts with a width (ADR-6J0Y5C5V),
 * - polygons (ADR-6J5CE14V),
 * - frames in frames, and frames that are a layer in the drawing order (ADR-6J0YKWCT).
 * Version 20, of malzeit 0.14.0, adds:
 * - shapes without an outline (ADR-6J3V3P0S);
 * - images, shapes and texts that are turned (ADR-6J3VPXSA);
 * - strokes of the highlighter (ADR-6J3XA533);
 * - arcs (ADR-6J3Y3344), and lines with flat ends (ADR-6J3Y33PA);
 * - gradients as the fill of shapes (ADR-6J4WBMCP);
 * - texts and shapes with a weight and a letter spacing (ADR-6J451XDN);
 * - the opacity of objects and groups as a whole (ADR-6J4VT1RN);
 * - smooth corners of polygons (ADR-6J4ZK2WZ);
 * - shadows of shapes and images (ADR-6J5JK3YK).
 * Version 21, of malzeit 0.16.0, adds:
 * - frames with a fill and an outline (ADR-6J68EGTA);
 * - the description and the tags of a board (ADR-6J6ERJ3R).
 * Version 22, of malzeit 0.17.0, adds:
 * - frames whose title is hidden (ADR-6JE00JZ1);
 * - shapes with their text aligned right (ADR-6JDYV798).
 * Files with a higher one come from a newer malzeit. */
export const FORMAT_VERSION = 22;
/** The version whose strokes hold their points as compact text (ADR-6HRH9JCS). */
const COMPACT_VERSION = 4;
/** The version malzeit 0.2.0 wrote, the first with the `images` table. */
const IMAGES_VERSION = 2;
/** The version malzeit 0.1.0 wrote. Version 3 came with the shapes of ADR-6J5CE0X0. */
const FIRST_VERSION = 1;

export type BoardError = "not-malzeit" | "newer" | "invalid";

/** What a board's text holds: its objects, with the entries of the grid, the palette and the description if it
 * has them, and the pictures of its images. */
export interface BoardContent {
  objects: BoardEntry[];
  pictures: Picture[];
}

/** Where the pictures of a board's images are. */
export type PictureLookup = (name: string) => Picture | undefined;

/**
 * The data a board is written as, in files (fileText) and on the clipboard: version FORMAT_VERSION with
 * the objects as storedObject writes them and, for images, an `images` table that holds each
 * picture once. Images whose picture `pictureOf` does not have are left out; `missing` counts
 * them. What readBoard would drop is left out too, so that a board opened from its file is
 * written as the same file again.
 */
export function boardData(objects: readonly BoardEntry[], pictureOf: PictureLookup = () => undefined): { data: Record<string, unknown>; missing: number } {
  const images: Record<string, { type: string; data: string }> = {};
  const kept: BoardEntry[] = [];
  let missing = 0;
  for (const o of objects) {
    if (o.type === "image" && !images[o.picture]) {
      const picture = pictureOf(o.picture);
      if (!picture) {
        missing++;
        continue;
      }
      images[o.picture] = { type: picture.type, data: toBase64(picture.bytes) };
    }
    kept.push(o);
  }
  const ids = new Set(kept.filter(isObject).map((o) => o.id));
  const form = storedForm(kept.map((o) => withoutLeftovers(o, ids)));
  return { data: Object.keys(images).length ? { ...form, images } : form, missing };
}

/** The version and objects of a board as malzeit writes it, without the pictures: for files,
 * the clipboard and the browser's storage. */
export function storedForm(objects: readonly BoardEntry[]): { malzeit: number; objects: unknown[] } {
  return { malzeit: FORMAT_VERSION, objects: objects.map(storedObject) };
}

/** `o` as files, the browser's storage and a room's messages hold it: a stroke's points as
 * compact text (ADR-6HRH9JCS), every other object as it is. */
export function storedObject(o: BoardEntry): unknown {
  return o.type === "stroke" ? { ...o, points: encodePoints(o.points) } : o;
}

/** `patch` as a room's messages carry it: objects and points as storedObject writes them, and
 * without the tick that made a text (ticks.ts). */
export function storedPatch(patch: Patch): unknown {
  if ("add" in patch) return { ...patch, add: storedObject(patch.add) };
  if (!("set" in patch)) return patch;
  const { set, props } = patch;
  return { set, props: Array.isArray(props.points) ? { ...props, points: encodePoints(props.points as number[]) } : props };
}

/** The object of `raw` as files from version 4 and a room's messages hold it, as checkedObject
 * returns it, or null. A stroke's points must be compact text; with `either`, as in a room
 * whose board a browser of version 3 began, a list of numbers is taken too. */
export function readStored(raw: unknown, options: { either?: boolean } = {}): BoardEntry | null {
  if (!isRecord(raw) || raw.type !== "stroke") return checkedEntry(raw);
  if (typeof raw.points !== "string") return options.either ? checkedObject(raw) : null;
  const points = decodePoints(raw.points);
  return points && checkedObject({ ...raw, points });
}

/** `value` with the properties of every object in it in the order of a file: `id`, `type`, then by name. */
function inFileOrder(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(inFileOrder);
  if (!isRecord(value)) return value;
  const { id, type, ...others } = value;
  const names = Object.keys(others).sort();
  return { id, type, ...Object.fromEntries(names.map((name) => [name, inFileOrder(others[name])])) };
}

/** `items` on lines of their own. The comma stands before an item, so that the line above one that is
 * added at the end stays as it is. */
const lines = (items: readonly string[]): string => items.map((item, i) => `\n${i ? "," : ""}${item}`).join("") + "\n";

/** `data` (see boardData) as the text of a `.malzeit` file: JSON with a line for each object and each
 * picture, and one for everything else at the top, so that Git shows what changed (ADR-6J683VJX). */
export function fileText(data: Record<string, unknown>): string {
  const named = (part: Record<string, unknown>, text: (value: unknown, name: string) => string) =>
    lines(Object.entries(part).map(([name, value]) => `${JSON.stringify(name)}:${text(value, name)}`));
  const line = (value: unknown) => JSON.stringify(inFileOrder(value));
  const top = named(data, (value, name) => {
    if (name === "objects") return `[${lines((value as unknown[]).map(line))}]`;
    if (name === "images") return `{${named(value as Record<string, unknown>, line)}}`;
    return line(value);
  });
  return `{${top}}\n`;
}

/** The board as the text of a `.malzeit` file (see boardData). */
export function serializeBoard(objects: readonly BoardEntry[], pictureOf?: PictureLookup): string {
  return fileText(boardData(objects, pictureOf).data);
}

/**
 * The objects of a `.malzeit` text and the pictures of its images, or why it cannot be read:
 * `not-malzeit` for anything but a malzeit board, `newer` for a version above FORMAT_VERSION,
 * `invalid` for an object malzeit cannot draw, two objects with one id, a picture whose bytes
 * do not match its name, or an image whose picture the text lacks. With `picturesElsewhere`,
 * as for the browser's storage, images need no picture in the text. Ends stuck to an object
 * that is not in the text no longer stick, and objects of a frame that is not are in none.
 */
export function parseBoard(text: string, options: { picturesElsewhere?: boolean } = {}): BoardContent | { error: BoardError } {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { error: "not-malzeit" };
  }
  return readBoard(data, options);
}

/** The board in parsed `data`, as parseBoard says; also for the clipboard's payload. */
export function readBoard(data: unknown, options: { picturesElsewhere?: boolean } = {}): BoardContent | { error: BoardError } {
  if (!isRecord(data) || typeof data.malzeit !== "number") return { error: "not-malzeit" };
  if (data.malzeit > FORMAT_VERSION) return { error: "newer" };
  if (!Number.isInteger(data.malzeit) || data.malzeit < FIRST_VERSION || !Array.isArray(data.objects)) return { error: "not-malzeit" };
  const pictures = new Map<string, Picture>();
  if (data.malzeit >= IMAGES_VERSION && data.images !== undefined) {
    if (!isRecord(data.images)) return { error: "invalid" };
    for (const [name, entry] of Object.entries(data.images)) {
      const picture = checkedPicture(name, entry);
      if (!picture) return { error: "invalid" };
      pictures.set(name, picture);
    }
  }
  const objects: BoardEntry[] = [];
  const ids = new Set<string>();
  const used = new Set<string>();
  // Each older version comes up to this one on the way in: version 1 and 2 rectangles and
  // ellipses become shapes (checkedObject, ADR-6J5CE0X0), the points of strokes before version 4
  // move to the tenth (checkedObject), from version 4 they are read from their text, and lines
  // and arrows before version 5 become connectors (checkedObject, ADR-6J5CE00R), and rounded
  // boxes before version 13 become rectangles with a radius (checkedObject, ADR-6HVT8MTV).
  // Notes before version 13 have no `markdown` and so stay plain and centred, as they were
  // (ADR-6J5CE0D7): that step needs no code. Neither
  // does the one to version 14: shapes and texts before it have no `markdown` and stay plain, and
  // shapes no `textAlign` and stay centred (ADR-6HWXVPPZ), nor the one to version 15: connectors
  // before it have no texts and no `markdown` (ADR-6J5CE18T), nor the one to version 16: shapes
  // before it have no `meaning` (ADR-6HXYHFKM), nor the one to version 17, which only adds:
  // - kinds of shape (ADR-6HYD84K8),
  // - ends of connectors at frames, and the cross as a head (ADR-6J5CE16B),
  // - colours: those from the fixed lists are colours like any other (ADR-6HYDD9RB),
  // - the palette's entry: a board without one has malzeit's colours (ADR-6HYKMZSK),
  // - `textColor`: without one a shape's text has its outline's colour, as before (ADR-6HZFWS02).
  // Nor the one to version 18, which only adds:
  // - `cutCode`: without it long lines of code wrap (ADR-6J5CE1D6),
  // - `font`: without one text is in the system's font, as before (ADR-6J02RJ9Y),
  // - `look`: without one a diagram is Plain, as before (ADR-6J002XBZ).
  // Nor the one to version 19, which only adds:
  // - `exact` of a stuck end: without it the end is drawn at the outline, as before (ADR-6J0Y2S6V),
  // - `w` and `cutCode` of texts: without a width their lines break only where typed (ADR-6J0Y5C5V),
  // - `corners` and the kind `polygon`: no shape before it is one (ADR-6J5CE14V),
  // - `frame` and `layer` of frames: without them a frame is in none and lies below what is beside it,
  //   as before (ADR-6J0YKWCT).
  // Nor the one to version 20, which only adds:
  // - `none` as the outline of a shape: no shape before it has that (ADR-6J3V3P0S).
  // - `angle` on images: without it one is upright (ADR-6J3VPXSA).
  // - arcs, and `ends` of connectors: a line without them has the round ends it had (ADR-6J3Y33PA).
  // - `weight` and `letterSpacing` on texts and shapes: without them a text is regular and not spaced (ADR-6J451XDN).
  // - `opacity` and `groupOpacity`: without them an object and its groups show in full (ADR-6J4VT1RN).
  // - `shadow` of shapes and images: without it they have none (ADR-6J5JK3YK).
  // - `smooth` on polygons: without it all corners are sharp (ADR-6J4ZK2WZ).
  // Nor the one to version 21, which only adds:
  // - `fill`, `gradient`, `outline`, `color` and `width` of frames: without them one is white with a thin edge, as before (ADR-6J68EGTA).
  // - the entry of the description and the tags: a board without one has none (ADR-6J6ERJ3R).
  // Nor the one to version 22, which only adds:
  // - `hideTitle` of frames: without it the title shows, as before (ADR-6JE00JZ1).
  // - `right` as the `textAlign` of shapes: no shape before it has that (ADR-6JDYV798).
  const compact = data.malzeit >= COMPACT_VERSION;
  for (const raw of data.objects) {
    const o = compact ? readStored(raw) : checkedEntry(raw);
    if (!o || ids.has(o.id)) return { error: "invalid" };
    if (o.type === "image") {
      if (!pictures.has(o.picture) && !options.picturesElsewhere) return { error: "invalid" };
      used.add(o.picture);
    }
    ids.add(o.id);
    objects.push(o);
  }
  ids.delete(GRID_ID);
  ids.delete(PALETTE_ID);
  ids.delete(ABOUT_ID);
  return { objects: objects.map((o) => withoutLoose(o, ids)), pictures: [...pictures.values()].filter((p) => used.has(p.name)) };
}

/** The picture of an `images` entry, or null when its bytes are not a PNG or JPEG of the
 * declared type whose hash is `name`. */
function checkedPicture(name: string, entry: unknown): Picture | null {
  if (!isPictureName(name) || !isRecord(entry) || typeof entry.data !== "string") return null;
  const bytes = fromBase64(entry.data);
  const picture = bytes && pictureFrom(bytes);
  return picture && picture.name === name && picture.type === entry.type ? picture : null;
}

/** `o` without the ends and the frame that name an object not in `ids`. */
function withoutLoose(o: BoardEntry, ids: ReadonlySet<string>): BoardEntry {
  if (isObject(o) && o.frame !== undefined && !ids.has(o.frame)) o = inFrame(o, undefined);
  if (o.type !== "connector" || (!o.start && !o.end)) return o;
  const next = { ...o };
  if (next.start && !ids.has(next.start.id)) delete next.start;
  if (next.end && !ids.has(next.end.id)) delete next.end;
  return next;
}

/** `o` without what changes that met in a room left on it: ends and a frame that name an object not in
 * `ids`, and the opacity of a group it is no longer in. */
function withoutLeftovers(o: BoardEntry, ids: ReadonlySet<string>): BoardEntry {
  o = withoutLoose(o, ids);
  if (!isObject(o) || !o.groupOpacity) return o;
  const next = { ...o };
  const values = Object.entries(o.groupOpacity).filter(([g]) => o.groups?.includes(g));
  if (values.length) next.groupOpacity = Object.fromEntries(values);
  else delete next.groupOpacity;
  return next;
}

const isOpacity = (v: unknown): v is number => isNumber(v) && v >= 0 && v <= 1;

/** The groups, opacity, lock, order key and frame of `raw`, or null when one of them is none. */
function arranged(raw: Record<string, unknown>): Arranged | null {
  const { groups, opacity, groupOpacity, locked, order, frame } = raw;
  const out: Arranged = {};
  if (groups !== undefined) {
    if (!Array.isArray(groups) || groups.length > MAX_GROUPS || !groups.every((g) => typeof g === "string" && g !== "" && g.length <= 100)) return null;
    if (new Set(groups).size !== groups.length) return null;
    if (groups.length) out.groups = [...groups];
  }
  if (opacity !== undefined) {
    if (!isOpacity(opacity)) return null;
    if (opacity < 1) out.opacity = opacity;
  }
  if (groupOpacity !== undefined) {
    if (!isRecord(groupOpacity) || !Object.values(groupOpacity).every(isOpacity)) return null;
    // What was left of a group the object is no longer in, as after two people changed both at once, goes.
    const values = Object.entries(groupOpacity as Record<string, number>).filter(([g, v]) => v < 1 && out.groups?.includes(g));
    if (values.length) out.groupOpacity = Object.fromEntries(values);
  }
  if (locked !== undefined && typeof locked !== "boolean") return null;
  if (locked) out.locked = true;
  if (order !== undefined) {
    if (!isOrderKey(order)) return null;
    out.order = order;
  }
  if (frame !== undefined) {
    if (typeof frame !== "string" || frame === "") return null;
    out.frame = frame;
  }
  return out;
}

/** A clean copy of `raw`, an object or the entry of the grid, the palette or the description, or null if
 * it is none of them. Only those three have their ids. */
export function checkedEntry(raw: unknown): BoardEntry | null {
  if (!isRecord(raw) || (raw.type === "grid") !== (raw.id === GRID_ID) || (raw.type === "palette") !== (raw.id === PALETTE_ID)) return null;
  if ((raw.type === "about") !== (raw.id === ABOUT_ID)) return null;
  if (raw.type === "about") return checkedAbout(raw);
  if (raw.type === "palette") return checkedPalette(raw);
  if (raw.type !== "grid") return checkedObject(raw);
  return typeof raw.on === "boolean" && isStep(raw.step) ? gridEntry({ on: raw.on, step: raw.step }) : null;
}

/** A clean copy of `raw` with only the fields its type has, or null if it is not an object
 * malzeit draws. */
export function checkedObject(raw: unknown): BoardObject | null {
  if (!isRecord(raw) || typeof raw.id !== "string") return null;
  const object = definitionNamed(raw.type)?.check(raw as Raw) ?? null;
  const place = object && arranged(raw);
  if (place && raw.type === "frame") {
    // Frames are in no group (frames.ts) and do not fade.
    delete place.groups;
    delete place.opacity;
    delete place.groupOpacity;
  }
  // The type's fields and those every object has are together all of its type.
  return place && (Object.assign(object, place) as BoardObject);
}
