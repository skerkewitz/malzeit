// The board format: the version and the check every object from outside passes, for files,
// the clipboard and the browser's storage (board-files spec, ADR-6HK9Y5RS).
import { fromBase64, isPictureName, pictureFrom, toBase64, type Picture } from "./picture";
import { COLORS, NOTE_COLORS } from "./style";
import type { Binding, BoardObject, ImageObject } from "./types";

/** The longest Mermaid source malzeit takes, as long as Mermaid itself draws. */
export const MAX_SOURCE = 50_000;
/** The longest name and description of an image (images spec, "Name and description"). */
export const MAX_IMAGE_NAME = 200;
export const MAX_IMAGE_DESCRIPTION = 5000;

/** The format version written for a board with images; files with a higher one come from a
 * newer malzeit. */
export const FORMAT_VERSION = 2;
/** The version written for a board without images, the one malzeit 0.1.0 reads (board-files
 * spec, "Files older malzeit can open"). */
export const FIRST_VERSION = 1;

export type BoardError = "not-malzeit" | "newer" | "invalid";

/** What a board's text holds: its objects and the pictures of its images. */
export interface BoardContent {
  objects: BoardObject[];
  pictures: Picture[];
}

/** Where the pictures of a board's images are. */
export type PictureLookup = (name: string) => Picture | undefined;

/**
 * The data a board is written as, in files and on the clipboard: version 1 without images,
 * version 2 with an `images` table that holds each picture once. Images whose picture
 * `pictureOf` does not have are left out; `missing` counts them.
 */
export function boardData(objects: readonly BoardObject[], pictureOf: PictureLookup = () => undefined): { data: Record<string, unknown>; missing: number } {
  const images: Record<string, { type: string; data: string }> = {};
  const kept: BoardObject[] = [];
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
  const ids = new Set(kept.map((o) => o.id));
  const clean = missing ? kept.map((o) => withoutLooseEnds(o, ids)) : kept;
  const data = Object.keys(images).length ? { malzeit: FORMAT_VERSION, objects: clean, images } : { malzeit: FIRST_VERSION, objects: clean };
  return { data, missing };
}

/** The board as the text of a `.malzeit` file (see boardData). */
export function serializeBoard(objects: readonly BoardObject[], pictureOf?: PictureLookup): string {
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
  if ((data.malzeit !== FIRST_VERSION && data.malzeit !== FORMAT_VERSION) || !Array.isArray(data.objects)) return { error: "not-malzeit" };
  const pictures = new Map<string, Picture>();
  if (data.malzeit === FORMAT_VERSION && data.images !== undefined) {
    if (!isRecord(data.images)) return { error: "invalid" };
    for (const [name, entry] of Object.entries(data.images)) {
      const picture = checkedPicture(name, entry);
      if (!picture) return { error: "invalid" };
      pictures.set(name, picture);
    }
  }
  const objects: BoardObject[] = [];
  const ids = new Set<string>();
  const used = new Set<string>();
  for (const raw of data.objects) {
    const o = checkedObject(raw);
    if (!o || ids.has(o.id)) return { error: "invalid" };
    if (o.type === "image") {
      if (!pictures.has(o.picture) && !options.picturesElsewhere) return { error: "invalid" };
      used.add(o.picture);
    }
    ids.add(o.id);
    objects.push(o);
  }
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

function withoutLooseEnds(o: BoardObject, ids: ReadonlySet<string>): BoardObject {
  if ((o.type !== "line" && o.type !== "arrow") || (!o.start && !o.end)) return o;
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

/** A clean copy of `raw` with only the fields its type has, or null if it is not an object
 * malzeit draws. */
export function checkedObject(raw: unknown): BoardObject | null {
  if (!isRecord(raw) || typeof raw.id !== "string") return null;
  const { id, color } = raw;
  const lined = typeof color === "string" && LINE_COLORS.has(color) && isNumber(raw.width) && raw.width > 0;
  switch (raw.type) {
    case "stroke": {
      const points = raw.points;
      if (!lined || !Array.isArray(points) || points.length < 2 || points.length % 2 || !points.every(isNumber)) return null;
      return { id, type: "stroke", points: [...points], color: color as string, width: raw.width as number };
    }
    case "line":
    case "arrow": {
      if (!lined || !numbers(raw, ["x1", "y1", "x2", "y2"])) return null;
      const start = binding(raw.start);
      const end = binding(raw.end);
      if (start === null || end === null) return null;
      const line: BoardObject = { id, type: raw.type, x1: raw.x1 as number, y1: raw.y1 as number, x2: raw.x2 as number, y2: raw.y2 as number, color: color as string, width: raw.width as number };
      if (start) line.start = start;
      if (end) line.end = end;
      return line;
    }
    case "rect":
    case "ellipse":
      if (!lined || !numbers(raw, ["x", "y", "w", "h"]) || (raw.w as number) < 0 || (raw.h as number) < 0) return null;
      return { id, type: raw.type, x: raw.x as number, y: raw.y as number, w: raw.w as number, h: raw.h as number, color: color as string, width: raw.width as number };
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
