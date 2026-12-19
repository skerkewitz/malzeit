// The board format: the version and the check every object from outside passes, for files,
// the clipboard and the browser's storage (board-files spec, ADR-6HK9Y5RS).
import { isPictureName } from "./picture";
import { COLORS, NOTE_COLORS } from "./style";
import type { Binding, BoardObject, ImageObject } from "./types";

/** The longest Mermaid source malzeit takes, as long as Mermaid itself draws. */
export const MAX_SOURCE = 50_000;
/** The longest name and description of an image (images spec, "Name and description"). */
export const MAX_IMAGE_NAME = 200;
export const MAX_IMAGE_DESCRIPTION = 5000;

/** The format version written; files with a higher one come from a newer malzeit. */
export const FORMAT_VERSION = 1;

export type BoardError = "not-malzeit" | "newer" | "invalid";

/** The board as the text of a `.malzeit` file. */
export function serializeBoard(objects: readonly BoardObject[]): string {
  return JSON.stringify({ malzeit: FORMAT_VERSION, objects });
}

/**
 * The objects of a `.malzeit` text, or why it cannot be read: `not-malzeit` for anything but
 * a malzeit board, `newer` for a version above FORMAT_VERSION, `invalid` for an object malzeit
 * cannot draw or two objects with one id. Ends stuck to an object that is not in the text no
 * longer stick.
 */
export function parseBoard(text: string): { objects: BoardObject[] } | { error: BoardError } {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { error: "not-malzeit" };
  }
  if (!isRecord(data) || typeof data.malzeit !== "number") return { error: "not-malzeit" };
  if (data.malzeit > FORMAT_VERSION) return { error: "newer" };
  if (data.malzeit !== FORMAT_VERSION || !Array.isArray(data.objects)) return { error: "not-malzeit" };
  const objects: BoardObject[] = [];
  const ids = new Set<string>();
  for (const raw of data.objects) {
    const o = checkedObject(raw);
    if (!o || ids.has(o.id)) return { error: "invalid" };
    ids.add(o.id);
    objects.push(o);
  }
  return { objects: objects.map((o) => withoutLooseEnds(o, ids)) };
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
