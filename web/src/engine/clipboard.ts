// What goes on the system clipboard and what comes back from it (clipboard spec, design of
// add-selection). The objects travel in the `data-malzeit` attribute of an HTML fragment,
// because the Windows clipboard history keeps HTML and drops formats of our own.
import { newId } from "./ids";
import type { Measure } from "./text";
import { boundsOf, transform, translation } from "./transform";
import { COLORS, NOTE_COLORS } from "./style";
import type { Binding, BoardObject } from "./types";

/** The version of the payload, as the `.malzeit` file will have one (ADR-6HK9Y5RS). */
export const CLIPBOARD_VERSION = 1;

export interface ClipboardContent {
  /** The texts of the copied texts and notes, one per line. */
  text: string;
  html: string;
}

export function toClipboard(objects: BoardObject[]): ClipboardContent {
  const lines = objects.flatMap((o) => (o.type === "text" || o.type === "note") && o.text ? [o.text] : []);
  const payload = encodeURIComponent(JSON.stringify({ malzeit: CLIPBOARD_VERSION, objects }));
  const shown = lines.map(escapeHtml).join("<br>").replace(/\n/g, "<br>");
  return { text: lines.join("\n"), html: `<div data-malzeit="${payload}">${shown}</div>` };
}

/** The objects in a pasted HTML fragment, or null when it holds none that pass the check. */
export function fromHtml(html: string): BoardObject[] | null {
  const match = /data-malzeit="([^"]*)"/.exec(html);
  if (!match) return null;
  let data: unknown;
  try {
    data = JSON.parse(decodeURIComponent(match[1].replace(/&amp;/g, "&")));
  } catch {
    return null;
  }
  if (!isRecord(data) || data.malzeit !== CLIPBOARD_VERSION || !Array.isArray(data.objects)) return null;
  const objects: BoardObject[] = [];
  for (const raw of data.objects) {
    const o = checked(raw);
    if (!o) return null;
    objects.push(o);
  }
  return objects.length ? objects : null;
}

/**
 * Copies of `objects` to add to the board: new ids, bindings kept only between the copies,
 * and moved so that the centre of their bounds is at (cx, cy).
 */
export function copiesAt(objects: BoardObject[], cx: number, cy: number, measure: Measure): BoardObject[] {
  const ids = new Map(objects.map((o) => [o.id, newId()] as [string, string]));
  const box = boundsOf(objects, measure);
  const t = box ? translation(cx - (box.x + box.w / 2), cy - (box.y + box.h / 2)) : translation(0, 0);
  return objects.map((o) => {
    const copy = { ...transform(o, t), id: ids.get(o.id)! };
    if (copy.type !== "line" && copy.type !== "arrow") return copy;
    for (const which of ["start", "end"] as const) {
      const binding = copy[which];
      const id = binding && ids.get(binding.id);
      if (binding && id) copy[which] = { ...binding, id };
      else delete copy[which];
    }
    return copy;
  });
}

// --- the check -----------------------------------------------------------------------

const LINE_COLORS: ReadonlySet<string> = new Set(COLORS.map((c) => c.value));
const PAPER_COLORS: ReadonlySet<string> = new Set(NOTE_COLORS.map((c) => c.value));

function isRecord(v: unknown): v is Record<string, unknown> {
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
function checked(raw: unknown): BoardObject | null {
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
    default:
      return null;
  }
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
