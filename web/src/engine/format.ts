// The board format: the version and the check every object from outside passes, for files,
// the clipboard and the browser's storage (board-files spec, ADR-6HK9Y5RS).
import { GRID_ID, gridEntry, isObject, isStep } from "./grid";
import { MAX_GROUPS } from "./groups";
import { isOrderKey } from "./order";
import type { Patch } from "./patch";
import { fromBase64, isPictureName, pictureFrom, toBase64, type Picture } from "./picture";
import { DEFAULT_TEXT_SIZE, FILL_PATTERN, isShapeKind } from "./shapes";
import { decodePoints, encodePoints, pointsOnTenth } from "./strokes";
import { COLORS, isHeadShape, NOTE_COLORS } from "./style";
import type { Arranged, Binding, BoardEntry, BoardObject, ConnectorObject, ElbowLeg, HeadShape, ImageObject, ShapeObject, ViaPoint } from "./types";

/** The longest Mermaid source malzeit takes, as long as Mermaid itself draws. */
export const MAX_SOURCE = 50_000;
/** The longest name and description of an image (images spec, "Name and description"). */
export const MAX_IMAGE_NAME = 200;
export const MAX_IMAGE_DESCRIPTION = 5000;

/** The format version malzeit writes, always (ADR-6HRH9KN6): among the objects, the entry of
 * the board's grid (grid.ts). Files with a higher one come from a newer malzeit. */
export const FORMAT_VERSION = 9;
/** The most control points a connector may have. */
export const MAX_VIA = 200;
/** The version whose strokes hold their points as compact text (ADR-6HRH9JCS). */
const COMPACT_VERSION = 4;
/** The version malzeit 0.2.0 wrote, the first with the `images` table. */
const IMAGES_VERSION = 2;
/** The version malzeit 0.1.0 wrote. Version 3 came with the shapes of ADR-6HPC35GD. */
const FIRST_VERSION = 1;

export type BoardError = "not-malzeit" | "newer" | "invalid";

/** What a board's text holds: its objects, with the grid's entry if it has one, and the
 * pictures of its images. */
export interface BoardContent {
  objects: BoardEntry[];
  pictures: Picture[];
}

/** Where the pictures of a board's images are. */
export type PictureLookup = (name: string) => Picture | undefined;

/**
 * The data a board is written as, in files and on the clipboard: version FORMAT_VERSION with
 * the objects as storedObject writes them and, for images, an `images` table that holds each
 * picture once. Images whose picture `pictureOf` does not have are left out; `missing` counts
 * them.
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
  const clean = missing ? kept.map((o) => withoutLooseEnds(o, ids)) : kept;
  const form = storedForm(clean);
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

/** `patch` as a room's messages carry it: objects and points as storedObject writes them. */
export function storedPatch(patch: Patch): unknown {
  if ("add" in patch) return { ...patch, add: storedObject(patch.add) };
  if ("set" in patch && Array.isArray(patch.props.points)) return { ...patch, props: { ...patch.props, points: encodePoints(patch.props.points as number[]) } };
  return patch;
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

/** The board as the text of a `.malzeit` file (see boardData). */
export function serializeBoard(objects: readonly BoardEntry[], pictureOf?: PictureLookup): string {
  return JSON.stringify(boardData(objects, pictureOf).data);
}

/**
 * The objects of a `.malzeit` text and the pictures of its images, or why it cannot be read:
 * `not-malzeit` for anything but a malzeit board, `newer` for a version above FORMAT_VERSION,
 * `invalid` for an object malzeit cannot draw, two objects with one id, a picture whose bytes
 * do not match its name, or an image whose picture the text lacks. With `picturesElsewhere`,
 * as for the browser's storage, images need no picture in the text. Ends stuck to an object
 * that is not in the text no longer stick.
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
  // ellipses become shapes (checkedObject, ADR-6HPC35GD), the points of strokes before version 4
  // move to the tenth (checkedObject), from version 4 they are read from their text, and lines
  // and arrows before version 5 become connectors (checkedObject, ADR-6HRP3AY2).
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
  return { objects: objects.map((o) => withoutLooseEnds(o, ids)), pictures: [...pictures.values()].filter((p) => used.has(p.name)) };
}

/** The picture of an `images` entry, or null when its bytes are not a PNG or JPEG of the
 * declared type whose hash is `name`. */
function checkedPicture(name: string, entry: unknown): Picture | null {
  if (!isPictureName(name) || !isRecord(entry) || typeof entry.data !== "string") return null;
  const bytes = fromBase64(entry.data);
  const picture = bytes && pictureFrom(bytes);
  return picture && picture.name === name && picture.type === entry.type ? picture : null;
}

function withoutLooseEnds(o: BoardEntry, ids: ReadonlySet<string>): BoardEntry {
  if (o.type !== "connector" || (!o.start && !o.end)) return o;
  const next = { ...o };
  if (next.start && !ids.has(next.start.id)) delete next.start;
  if (next.end && !ids.has(next.end.id)) delete next.end;
  return next;
}

const LINE_COLORS: ReadonlySet<string> = new Set(COLORS.map((c) => c.value));
const PAPER_COLORS: ReadonlySet<string> = new Set(NOTE_COLORS.map((c) => c.value));

export function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function isNumber(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v);
}

function numbers(o: Record<string, unknown>, keys: string[]): boolean {
  return keys.every((k) => isNumber(o[k]));
}

function binding(v: unknown): Binding | undefined | null {
  if (v === undefined) return undefined;
  if (!isRecord(v) || typeof v.id !== "string" || !numbers(v, ["fx", "fy"])) return null;
  return { id: v.id, fx: v.fx as number, fy: v.fy as number };
}

/** The control points of `v`: undefined when there are none, null when it is not a list of
 * points ordered by `t` with 0 < t < 1 (ADR-6HRZN130). */
function via(v: unknown): ViaPoint[] | undefined | null {
  if (v === undefined) return undefined;
  if (!Array.isArray(v) || v.length > MAX_VIA) return null;
  const out: ViaPoint[] = [];
  for (const p of v) {
    if (!isRecord(p) || !numbers(p, ["t", "dx", "dy"])) return null;
    const t = p.t as number;
    if (t <= 0 || t >= 1 || (out.length && t < out[out.length - 1].t)) return null;
    out.push({ t, dx: p.dx as number, dy: p.dy as number });
  }
  return out.length ? out : undefined;
}

/** The legs of `v`: undefined when there are none, null when it is not a list of them whose axes
 * take turns (ADR-6HS6GHSY). */
function legs(v: unknown): ElbowLeg[] | undefined | null {
  if (v === undefined) return undefined;
  if (!Array.isArray(v) || v.length > MAX_VIA) return null;
  const out: ElbowLeg[] = [];
  for (const l of v) {
    if (!isRecord(l) || !numbers(l, ["t", "d"]) || (l.axis !== "x" && l.axis !== "y")) return null;
    const t = l.t as number;
    if (t < 0 || t > 1 || l.axis === out[out.length - 1]?.axis) return null;
    out.push({ axis: l.axis, t, d: l.d as number });
  }
  return out.length ? out : undefined;
}

/** A shape of kind `kind` from the fields of `raw`, or null if they do not make one. Old
 * `rect` and `ellipse` objects become shapes this way (ADR-6HPC35GD). */
function checkedShape(raw: Record<string, unknown>, kind: unknown, lined: boolean): ShapeObject | null {
  if (!lined || !isShapeKind(kind) || !numbers(raw, ["x", "y", "w", "h"]) || (raw.w as number) < 0 || (raw.h as number) < 0) return null;
  const shape: ShapeObject = { id: raw.id as string, type: "shape", shape: kind, x: raw.x as number, y: raw.y as number, w: raw.w as number, h: raw.h as number, color: raw.color as string, width: raw.width as number };
  const { fill, outline, text, textSize, fit } = raw;
  if (fill !== undefined) {
    if (typeof fill !== "string" || !FILL_PATTERN.test(fill)) return null;
    shape.fill = fill.toLowerCase();
  }
  if (outline !== undefined && outline !== "solid") {
    if (outline !== "dashed" && outline !== "dotted") return null;
    shape.outline = outline;
  }
  if (text !== undefined) {
    if (typeof text !== "string") return null;
    if (text !== "") shape.text = text;
  }
  if (textSize !== undefined) {
    if (!isNumber(textSize) || textSize <= 0) return null;
    if (textSize !== DEFAULT_TEXT_SIZE) shape.textSize = textSize;
  }
  if (fit !== undefined && fit !== "shrink") {
    if (fit !== "grow" && fit !== "overflow") return null;
    shape.fit = fit;
  }
  return shape;
}

/** A head of `raw`: undefined when it has none, null when it is not a head. */
function head(v: unknown): HeadShape | undefined | null {
  if (v === undefined) return undefined;
  return isHeadShape(v) ? v : null;
}

/** A connector from the fields of `raw`, or null if they do not make one. Lines and arrows of
 * format 4 and older, in files and in rooms an older malzeit began, become connectors: a line
 * without heads, an arrow with an open arrow at its end unless it holds an end head of its own
 * (ADR-6HRP3AY2). A head of "none" is left out. */
function checkedConnector(raw: Record<string, unknown>, type: "connector" | "line" | "arrow"): ConnectorObject | null {
  if (!numbers(raw, ["x1", "y1", "x2", "y2"])) return null;
  const start = binding(raw.start);
  const end = binding(raw.end);
  const startHead = head(raw.startHead);
  const endHead = type === "arrow" && raw.endHead === undefined ? "arrow" : head(raw.endHead);
  const { dash, route, bend } = raw;
  const points = via(raw.via);
  const inner = legs(raw.legs);
  if (start === null || end === null || startHead === null || endHead === null || points === null || inner === null) return null;
  if (dash !== undefined && dash !== "solid" && dash !== "dashed" && dash !== "dotted") return null;
  if (route !== undefined && route !== "straight" && route !== "elbow" && route !== "curve") return null;
  if (bend !== undefined && !isNumber(bend)) return null;
  const c: ConnectorObject = { id: raw.id as string, type: "connector", x1: raw.x1 as number, y1: raw.y1 as number, x2: raw.x2 as number, y2: raw.y2 as number, color: raw.color as string, width: raw.width as number };
  if (start) c.start = start;
  if (end) c.end = end;
  if (startHead && startHead !== "none") c.startHead = startHead;
  if (endHead && endHead !== "none") c.endHead = endHead;
  if (dash === "dashed" || dash === "dotted") c.dash = dash;
  if (route === "elbow" || route === "curve") c.route = route;
  if (points) c.via = points;
  if (inner) c.legs = inner;
  if (bend !== undefined) c.bend = bend as number;
  return c;
}

/** The groups, lock and order key of `raw`, or null when one of them is none. */
function arranged(raw: Record<string, unknown>): Arranged | null {
  const { groups, locked, order } = raw;
  const out: Arranged = {};
  if (groups !== undefined) {
    if (!Array.isArray(groups) || groups.length > MAX_GROUPS || !groups.every((g) => typeof g === "string" && g !== "" && g.length <= 100)) return null;
    if (new Set(groups).size !== groups.length) return null;
    if (groups.length) out.groups = [...groups];
  }
  if (locked !== undefined && typeof locked !== "boolean") return null;
  if (locked) out.locked = true;
  if (order !== undefined) {
    if (!isOrderKey(order)) return null;
    out.order = order;
  }
  return out;
}

/** A clean copy of `raw`, an object or the grid's entry, or null if it is neither. Only the grid
 * has the grid's id. */
export function checkedEntry(raw: unknown): BoardEntry | null {
  if (!isRecord(raw) || (raw.type === "grid") !== (raw.id === GRID_ID)) return null;
  if (raw.type !== "grid") return checkedObject(raw);
  return typeof raw.on === "boolean" && isStep(raw.step) ? gridEntry({ on: raw.on, step: raw.step }) : null;
}

/** A clean copy of `raw` with only the fields its type has, or null if it is not an object
 * malzeit draws. */
export function checkedObject(raw: unknown): BoardObject | null {
  if (!isRecord(raw) || typeof raw.id !== "string") return null;
  const object = checkedByType(raw as Record<string, unknown> & { id: string });
  const place = object && arranged(raw);
  return place && Object.assign(object, place);
}

function checkedByType(raw: Record<string, unknown> & { id: string }): BoardObject | null {
  const { id, color } = raw;
  const lined = typeof color === "string" && LINE_COLORS.has(color) && isNumber(raw.width) && raw.width > 0;
  switch (raw.type) {
    case "stroke": {
      const points = raw.points;
      if (!lined || !Array.isArray(points) || points.length < 2 || points.length % 2 || !points.every(isNumber)) return null;
      // On the tenth, as every stroke is kept (ADR-6HRH9JCS): the step from older versions.
      return { id, type: "stroke", points: pointsOnTenth(points), color: color as string, width: raw.width as number };
    }
    case "connector":
    case "line":
    case "arrow":
      return lined ? checkedConnector(raw, raw.type) : null;
    case "rect":
    case "ellipse":
      return checkedShape(raw, raw.type, lined);
    case "shape":
      return checkedShape(raw, raw.shape, lined);
    case "text":
      if (typeof color !== "string" || !LINE_COLORS.has(color) || typeof raw.text !== "string" || !numbers(raw, ["x", "y", "size"]) || (raw.size as number) <= 0) return null;
      return { id, type: "text", x: raw.x as number, y: raw.y as number, text: raw.text, size: raw.size as number, color };
    case "note":
      if (typeof color !== "string" || !PAPER_COLORS.has(color) || typeof raw.text !== "string" || !numbers(raw, ["x", "y", "w", "h"]) || (raw.w as number) <= 0 || (raw.h as number) <= 0) return null;
      return { id, type: "note", x: raw.x as number, y: raw.y as number, w: raw.w as number, h: raw.h as number, text: raw.text, color };
    case "mermaid":
      if (typeof raw.source !== "string" || raw.source.length > MAX_SOURCE || !numbers(raw, ["x", "y", "w", "h"]) || (raw.w as number) <= 0 || (raw.h as number) <= 0) return null;
      return { id, type: "mermaid", x: raw.x as number, y: raw.y as number, w: raw.w as number, h: raw.h as number, source: raw.source };
    case "image": {
      if (!isPictureName(raw.picture) || !numbers(raw, ["x", "y", "w", "h"]) || (raw.w as number) <= 0 || (raw.h as number) <= 0) return null;
      const { name, description } = raw;
      if (name !== undefined && (typeof name !== "string" || name.length > MAX_IMAGE_NAME)) return null;
      if (description !== undefined && (typeof description !== "string" || description.length > MAX_IMAGE_DESCRIPTION)) return null;
      const image: ImageObject = { id, type: "image", x: raw.x as number, y: raw.y as number, w: raw.w as number, h: raw.h as number, picture: raw.picture };
      if (name !== undefined) image.name = name;
      if (description !== undefined) image.description = description;
      return image;
    }
    default:
      return null;
  }
}
