// The texts of a connector (connector-text spec): one on the line, in a gap of it, and one at each
// end beside it. Where they are is not stored but follows from how the connector is drawn, so
// they go along when it moves, bends or is rerouted, the same on every board (ADR-6J5CE18T).
import { corners, pointInLoop, type Box } from "./box";
import { along, geometryOf, headLength, lengthOf, nearestOn, type ConnectorGeometry } from "./connectorPath";
import { layoutCache } from "./layoutCache";
import { formattedText } from "./markdown";
import { layoutRich, type PlacedText, type RichLayout } from "./richText";
import { inFont, type Measure } from "./text";
import { blockHeight, wrapText } from "./textLayout";
import type { ConnectorObject, TextPlace } from "./types";

/** The size of a connector's text when it has none of its own: small. */
export const CONNECTOR_TEXT_SIZE = 16;
/** Lines wrap at this width, in font sizes. */
const WRAP = 12.5;
/** The room between a text and the line, in canvas units. */
const GAP = 4;
/** The least of the line that stays at each end beside the gap, without the head. */
const TAIL = 12;
/** How far apart the places tried along the line for a text beside it are. */
const STEP = 6;
/** How close to an end a double-click writes at that end: screen pixels, and at most this share
 * of the line, so that the middle of a short arrow can still be reached. */
const END_REACH = 48;
const END_SHARE = 0.25;

/** A text that is nothing but what starts a list item, such as the "*" of a data model's "many": it
 * shows as typed and not as an empty bullet. */
const ONLY_MARKER = /^\s*([-*+]|\d+[.)])\s*$/;

/** Whether `text`, one of those of `o`, is read as Markdown. */
export const readsAsMarkdown = (o: ConnectorObject, text: string): boolean => o.markdown === true && !ONLY_MARKER.test(text);

type Vec = { x: number; y: number };

/** The text being written in a field, as typed so far. */
export interface Writing {
  place: TextPlace;
  text: string;
}

/** A text laid out where it lies on the board. */
export interface ConnectorLabel {
  place: TextPlace;
  box: Box;
  size: number;
  /** The lines of a text that shows as typed; empty when it is formatted. */
  lines: string[];
  formatted: PlacedText | null;
  /** Whether it lies in a gap of the line, and not beside it. */
  inLine: boolean;
}

export interface ConnectorTexts {
  /** What is drawn of the line: all of it, or the parts beside the gap. */
  line: number[][];
  labels: ConnectorLabel[];
}

export function connectorTextSize(o: ConnectorObject): number {
  return o.textSize ?? CONNECTOR_TEXT_SIZE;
}

interface Laid {
  w: number;
  h: number;
  size: number;
  lines: string[];
  rich: RichLayout | null;
}

/** `text` laid out on its own, as small as it can be; `typed` as in the field, where it is not
 * formatted and has room for the caret. */
function laidOut(o: ConnectorObject, text: string, typed: boolean, measureAny: Measure): Laid {
  const measure = inFont(measureAny, o.font);
  const size = connectorTextSize(o);
  const wrap = WRAP * size;
  const rich = !typed && readsAsMarkdown(o, text) ? formattedText(text) : null;
  if (rich) {
    const natural = layoutRich(rich, wrap, Infinity, size, "overflow", measure, "left", o.cutCode);
    // A little wider than its widest line, so that rounding does not wrap it again.
    const w = Math.min(wrap, natural.width + 0.01);
    const layout = layoutRich(rich, w, Infinity, size, "overflow", measure, "center", o.cutCode);
    return { w, h: layout.height, size, lines: [], rich: layout };
  }
  const lines = wrapText(text, wrap, size, measure);
  const widest = Math.max(typed ? size : 0, ...lines.map((line) => measure(line, size)));
  return { w: widest, h: blockHeight(lines.length, size), size, lines, rich: null };
}

const layouts = layoutCache<ConnectorObject, Map<TextPlace, Laid>>();

/** laidOut for a text the connector holds, kept per object, as a changed one is a new object. */
function heldLayout(o: ConnectorObject, place: TextPlace, text: string, measure: Measure): Laid {
  let kept = layouts.get(o);
  if (!kept) layouts.set(o, (kept = new Map()));
  let laid = kept.get(place);
  if (!laid) kept.set(place, (laid = laidOut(o, text, false, measure)));
  return laid;
}

function around({ x, y }: Vec, w: number, h: number): Box {
  return { x: x - w / 2, y: y - h / 2, w, h };
}

function widened({ x, y, w, h }: Box, by: number): Box {
  return { x: x - by, y: y - by, w: w + 2 * by, h: h + 2 * by };
}

export function inBox({ x, y, w, h }: Box, p: Vec): boolean {
  return p.x >= x && p.x <= x + w && p.y >= y && p.y <= y + h;
}

function overlap(a: Box, b: Box): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

/** The part of the segment from a to b inside `box`, as shares of the way, or null. */
function insideOf(ax: number, ay: number, bx: number, by: number, box: Box): [number, number] | null {
  let from = 0;
  let to = 1;
  for (const [a, d, low, high] of [
    [ax, bx - ax, box.x, box.x + box.w],
    [ay, by - ay, box.y, box.y + box.h],
  ]) {
    if (d === 0) {
      if (a <= low || a >= high) return null;
      continue;
    }
    const [t, u] = [(low - a) / d, (high - a) / d];
    from = Math.max(from, Math.min(t, u));
    to = Math.min(to, Math.max(t, u));
  }
  return from < to ? [from, to] : null;
}

function crosses(points: readonly number[], box: Box): boolean {
  for (let i = 0; i + 3 < points.length; i += 2) if (insideOf(points[i], points[i + 1], points[i + 2], points[i + 3], box)) return true;
  return false;
}

/** The parts of the polyline `points` outside `box`. */
function outsideOf(points: readonly number[], box: Box): number[][] {
  const parts: number[][] = [];
  let part: number[] = [points[0], points[1]];
  const close = () => {
    if (part.length >= 4 && lengthOf(part) > 1e-6) parts.push(part);
  };
  for (let i = 0; i + 3 < points.length; i += 2) {
    const [ax, ay, bx, by] = points.slice(i, i + 4);
    const cut = insideOf(ax, ay, bx, by, box);
    if (cut) {
      part.push(ax + (bx - ax) * cut[0], ay + (by - ay) * cut[0]);
      close();
      part = [ax + (bx - ax) * cut[1], ay + (by - ay) * cut[1]];
    }
    part.push(bx, by);
  }
  close();
  return parts;
}

/** The points of `path` from the distance `from` along it to `to`. */
function between(path: readonly number[], from: number, to: number): number[] {
  const a = along(path, from);
  const b = along(path, to);
  const out = [a.x, a.y];
  let walked = 0;
  for (let i = 2; i + 1 < path.length; i += 2) {
    walked += Math.hypot(path[i] - path[i - 2], path[i + 1] - path[i - 1]);
    if (walked > from && walked < to) out.push(path[i], path[i + 1]);
  }
  out.push(b.x, b.y);
  return out;
}

/** The direction of `path` at the distance `d` along it. */
function directionAt(path: readonly number[], d: number, length: number): Vec {
  const a = along(path, Math.max(0, d - 1));
  const b = along(path, Math.min(length, d + 1));
  const l = Math.hypot(b.x - a.x, b.y - a.y);
  return l > 1e-9 ? { x: (b.x - a.x) / l, y: (b.y - a.y) / l } : { x: 1, y: 0 };
}

/** How far a box w by h reaches from its middle along the unit vector `u`. */
const reachOf = (u: Vec, w: number, h: number) => (Math.abs(u.x) * w + Math.abs(u.y) * h) / 2;

/** How a connector is drawn, with what finding room for its texts asks again and again. */
interface Way {
  geometry: ConnectorGeometry;
  length: number;
  /** Half the width of the line, and the room beside it. */
  pad: number;
  heads: { start: number; end: number };
}

/** Where on the line, as a distance along it, the middle of a text w by h lies with a gap around
 * it: at `wanted`, or as near to it as leaves some of the line at both ends; null when the line
 * is too short for a gap. */
function gapAt({ geometry: { path }, length, pad, heads }: Way, wanted: number, w: number, h: number): number | null {
  const first = heads.start + TAIL;
  const last = length - heads.end - TAIL;
  if (last <= first) return null;
  const ends = [between(path, 0, first), between(path, last, length)];
  const fits = (d: number) => {
    const box = widened(around(along(path, d), w, h), pad);
    return !ends.some((end) => crosses(end, box));
  };
  if (fits(wanted)) return wanted;
  const step = Math.max(1, length / 60);
  for (let by = step; by < length; by += step) {
    for (const sign of [-1, 1]) {
      let good = wanted + sign * by;
      if (good < 0 || good > length || !fits(good)) continue;
      // Up to the edge, so that the text does not jump while the line changes.
      let bad = good - sign * step;
      for (let i = 0; i < 8; i++) {
        const middle = (good + bad) / 2;
        if (fits(middle)) good = middle;
        else bad = middle;
      }
      return good;
    }
  }
  return null;
}

/** The two sides of a line that runs along `u`, first the one a text goes to if it can: above a
 * horizontal line, right of a vertical one. */
function sidesOf(u: Vec): Vec[] {
  const n = { x: -u.y, y: u.x };
  const other = { x: u.y, y: -u.x };
  return n.x * 0.5 - n.y > 0 ? [n, other] : [other, n];
}

/** The box of a text w by h beside the line, the first that is clear of the line, its heads, the
 * objects its ends stick to and the boxes `taken`: at one of the distances `places` along the
 * line, the nearest first, on either side; further off the line when there is none. */
function besideAt(way: Way, places: readonly number[], w: number, h: number, taken: readonly Box[]): Box {
  const { geometry, length, pad } = way;
  const { path, heads, outlines } = geometry;
  const hasArea = (loop: number[] | null): loop is number[] => loop !== null && loop.length >= 6;
  const loops = [outlines.start, outlines.end].filter(hasArea);
  // Inside a frame there is room for a text, and beside an end drawn inside its object.
  const solid = [outlines.open?.start ? null : outlines.start, outlines.open?.end ? null : outlines.end].filter(hasArea);
  const closed = loops.map((loop) => [...loop, loop[0], loop[1]]);
  const isFree = (box: Box) =>
    !crosses(path, box) &&
    !heads.some((head) => crosses(head.points, box)) &&
    !closed.some((loop) => crosses(loop, box)) &&
    !solid.some((loop) => pointInLoop(box.x + box.w / 2, box.y + box.h / 2, loop)) &&
    !taken.some((other) => overlap(other, box));
  let fallback: Box | null = null;
  for (let ring = 0; ring < 3; ring++) {
    for (const d of places) {
      const at = along(path, d);
      const u = directionAt(path, d, length);
      for (const n of sidesOf(u)) {
        const off = reachOf(n, w, h) + pad + ring * h;
        const box = around({ x: at.x + n.x * off, y: at.y + n.y * off }, w, h);
        if (isFree(box)) return box;
        fallback ??= box;
      }
    }
  }
  return fallback!;
}

/** Distances along the line for the text at an end: from just behind the head to the middle. */
function endPlaces({ geometry: { path }, length, heads }: Way, which: "start" | "end", w: number, h: number): number[] {
  const u = directionAt(path, which === "start" ? 0 : length, length);
  const out: number[] = [];
  const first = Math.min(length, heads[which] + reachOf(u, w, h) + GAP);
  for (let d = first; d === first || d <= length / 2; d += STEP) out.push(which === "start" ? d : length - d);
  return out;
}

/** Distances along the line around `wanted`, the nearest first. */
function placesAround(wanted: number, length: number): number[] {
  const out = [wanted];
  for (let by = STEP; by < length; by += STEP) for (const d of [wanted - by, wanted + by]) if (d >= 0 && d <= length) out.push(d);
  return out;
}

function labelled(o: ConnectorObject, place: TextPlace, laid: Laid, box: Box, inLine: boolean): ConnectorLabel {
  const { size, lines, rich } = laid;
  return { place, box, size, lines, formatted: rich && { layout: rich, family: o.font, x: box.x, top: box.y, place }, inLine };
}

function placedTexts(o: ConnectorObject, geometry: ConnectorGeometry, measure: Measure, writing: Writing | null): ConnectorTexts {
  const laid = (place: TextPlace): Laid | null => {
    if (writing?.place === place) return laidOut(o, writing.text, true, measure);
    const text = o[place];
    return text ? heldLayout(o, place, text, measure) : null;
  };
  const length = lengthOf(geometry.path);
  const way: Way = { geometry, length, pad: GAP + o.width / 2, heads: { start: headLength(o.startHead, o.width), end: headLength(o.endHead, o.width) } };
  const labels: ConnectorLabel[] = [];
  let line = [geometry.line];
  const middle = laid("text");
  if (middle) {
    const { w, h } = middle;
    const wanted = (o.textAt ?? 0.5) * length;
    const at = gapAt(way, wanted, w, h);
    const box = at === null ? besideAt(way, placesAround(wanted, length), w, h, []) : around(along(geometry.path, at), w, h);
    if (at !== null) line = outsideOf(geometry.line, widened(box, way.pad));
    labels.push(labelled(o, "text", middle, box, at !== null));
  }
  for (const [place, which] of [["startText", "start"], ["endText", "end"]] as const) {
    const text = laid(place);
    if (!text) continue;
    const box = besideAt(way, endPlaces(way, which, text.w, text.h), text.w, text.h, labels.map((l) => widened(l.box, GAP)));
    labels.push(labelled(o, place, text, box, false));
  }
  return { line, labels };
}

const placed = layoutCache<ConnectorGeometry, ConnectorTexts>();

/** The texts of `o` where they lie, and what they leave of its line; `writing` is one that is open
 * in a field, laid out as typed. */
export function connectorTexts(o: ConnectorObject, measure: Measure, writing: Writing | null = null): ConnectorTexts {
  const geometry = geometryOf(o);
  if (writing) return placedTexts(o, geometry, measure, writing);
  if (!o.text && !o.startText && !o.endText) return { line: [geometry.line], labels: [] };
  let texts = placed.get(geometry);
  if (!texts) placed.set(geometry, (texts = placedTexts(o, geometry, measure, null)));
  return texts;
}

/** The points of all the texts' boxes, as a flat list. */
export function labelCorners(o: ConnectorObject, measure: Measure): number[] {
  return connectorTexts(o, measure).labels.flatMap((l) => corners(l.box));
}

/** The text of `o` at `p`, or null. */
export function labelAt(o: ConnectorObject, p: Vec, measure: Measure): ConnectorLabel | null {
  return connectorTexts(o, measure).labels.find((l) => inBox(l.box, p)) ?? null;
}

/** Which text a double-click at `p` on `o` opens: the one there, that of an end close by, else the
 * one on the line. */
export function placeToWrite(o: ConnectorObject, p: Vec, measure: Measure, zoom: number): TextPlace {
  const label = labelAt(o, p, measure);
  if (label) return label.place;
  const { path } = geometryOf(o);
  const length = lengthOf(path);
  const near = Math.min(END_REACH / zoom, length * END_SHARE);
  const at = nearestOn(path, p).along;
  return at < near ? "startText" : length - at < near ? "endText" : "text";
}

/** `o` with the text on the line at the place on it nearest to `p`, or in the middle when that is
 * within `snap` canvas units. */
export function withTextAt(o: ConnectorObject, p: Vec, snap: number): ConnectorObject {
  const { path } = geometryOf(o);
  const length = lengthOf(path);
  const at = nearestOn(path, p).along;
  const next: ConnectorObject = { ...o };
  delete next.textAt;
  if (length > 0 && Math.abs(at - length / 2) > snap) next.textAt = Math.min(1, at / length);
  return next;
}

/** `o` with the text `text` at `place`, or without one there for a text of only spaces and line
 * breaks. */
export function withConnectorText(o: ConnectorObject, place: TextPlace, text: string): ConnectorObject {
  const next: ConnectorObject = { ...o };
  if (text.trim() === "") delete next[place];
  else next[place] = text;
  return next;
}

/** Whether words are offered for `o` once it is drawn: an arrow between two objects. A line without
 * a head only says that two things belong together (ADR-6J5CE17W). */
export function takesWords(o: ConnectorObject): boolean {
  return Boolean((o.startHead || o.endHead) && o.start && o.end);
}

/** The texts of `o` for the connector turned round: each stays where it is on the board. */
export function reversedTexts(o: ConnectorObject): Pick<ConnectorObject, "startText" | "endText" | "textAt"> {
  return {
    ...(o.endText !== undefined && { startText: o.endText }),
    ...(o.startText !== undefined && { endText: o.startText }),
    ...(o.textAt !== undefined && { textAt: 1 - o.textAt }),
  };
}
