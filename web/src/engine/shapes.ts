// The kinds of shape, described once for a box: the outline to draw, the polygon to hit test and
// stick to, the SVG path, and the area their text is laid out in (shape-tools and shape-text
// specs, design of add-shapes, "One outline per kind"); and the corners of rectangles
// (ADR-6HVT8MTV).
import { boxOf, type Box } from "./box";
import { formattedText } from "./markdown";
import { polySegs, sample, type Seg } from "./path";
import { layoutRich, type PlacedText } from "./richText";
import { LINE_HEIGHT, type Measure } from "./text";
import { blockHeight, layoutText, type TextLayout } from "./textLayout";
import type { Corners, ShapeEntry, ShapeKind, ShapeObject, TextAlign, TextFit } from "./types";

/** The entries of the chooser in the order it shows them; the rounded box and Square are
 * rectangles, Circle an ellipse (shape-tools spec, "Square and Circle"). */
export const SHAPE_KINDS: readonly { kind: ShapeEntry; name: string }[] = [
  { kind: "rect", name: "Rectangle" },
  { kind: "square", name: "Square" },
  { kind: "ellipse", name: "Ellipse" },
  { kind: "circle", name: "Circle" },
  { kind: "diamond", name: "Diamond" },
  { kind: "roundrect", name: "Rounded box" },
  { kind: "cylinder", name: "Cylinder" },
  { kind: "cloud", name: "Cloud" },
];

export function isShapeEntry(v: unknown): v is ShapeEntry {
  return SHAPE_KINDS.some((k) => k.kind === v);
}

/** The entries that are presets of a kind, and the kind each draws. */
const PRESETS: Readonly<Record<string, ShapeKind>> = { roundrect: "rect", square: "rect", circle: "ellipse" };

/** Whether `v` is a kind a shape holds: an entry of the chooser but the presets. */
export function isShapeKind(v: unknown): v is ShapeKind {
  return typeof v === "string" && !Object.hasOwn(PRESETS, v) && isShapeEntry(v);
}

/** The kind the entry `entry` draws. */
export function kindOf(entry: ShapeEntry): ShapeKind {
  return Object.hasOwn(PRESETS, entry) ? PRESETS[entry] : (entry as ShapeKind);
}

/** The entries that draw a shape that keeps its proportions, with equal sides. */
export function isEven(entry: ShapeEntry): boolean {
  return entry === "square" || entry === "circle";
}

/** How far apart two sides may be and still count as equal: scaling leaves rounding. */
const EVEN = 0.01;

/** The radius of a new rounded box, whatever its size. */
export const ROUNDED_RADIUS = 16;
/** The largest radius a corner holds; enough for a pill of any size a board has. */
export const MAX_RADIUS = 9999;
/** What the quick bar offers for all corners (quick-bar spec, "Corners in the quick bar"). */
export const RADII = [
  { value: 0, name: "None" },
  { value: 8, name: "Small" },
  { value: 24, name: "Large" },
  { value: MAX_RADIUS, name: "Pill" },
] as const;

type Four = [number, number, number, number];

/** The four radii of `o`, top left first and clockwise; 0 for a sharp corner. */
export function cornersOf(o: Pick<ShapeObject, "radius">): Four {
  const r = o.radius ?? 0;
  return typeof r === "number" ? [r, r, r, r] : [...r];
}

/** Whether `v` is one corner's radius. */
export function isRadius(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= MAX_RADIUS;
}

/** `corners` as a shape holds them: a number when the four are equal, undefined when all are 0. */
export function storedCorners(corners: Corners): Corners | undefined {
  const [a, b, c, d] = typeof corners === "number" ? [corners, corners, corners, corners] : corners;
  if (a === b && b === c && c === d) return a === 0 ? undefined : a;
  return [a, b, c, d];
}

/** The radius in `raw` as a shape holds it, undefined for none, or null when it is no radius. */
export function checkedCorners(raw: unknown): Corners | undefined | null {
  if (raw === undefined) return undefined;
  if (isRadius(raw)) return storedCorners(raw);
  if (Array.isArray(raw) && raw.length === 4 && raw.every(isRadius)) return storedCorners(raw as Four);
  return null;
}

/** The entry of the chooser that `o` shows: the rounded box for a rectangle with a round corner;
 * Square or Circle for a rectangle or an ellipse that keeps its proportions with equal sides
 * (shape-tools spec, "The shape a square or circle shows"). */
export function entryOf(o: Pick<ShapeObject, "shape" | "radius" | "w" | "h" | "keepRatio">): ShapeEntry {
  if (o.shape === "rect" && cornersOf(o).some((r) => r > 0)) return "roundrect";
  const even = o.keepRatio === true && Math.abs(Math.abs(o.w) - Math.abs(o.h)) <= EVEN;
  if (even && o.shape === "rect") return "square";
  if (even && o.shape === "ellipse") return "circle";
  return o.shape;
}

/** The radii a rectangle is drawn with: its own, all made smaller by one factor where two corners
 * do not fit on a side, as CSS does it (shape-tools spec, "Too large a radius"). */
export function drawnCorners(o: Pick<ShapeObject, "w" | "h" | "radius">): Four {
  const [tl, tr, br, bl] = cornersOf(o);
  const w = Math.abs(o.w);
  const h = Math.abs(o.h);
  const fit = (side: number, a: number, b: number) => (a + b > side ? side / (a + b) : 1);
  const f = Math.min(1, fit(w, tl, tr), fit(h, tr, br), fit(w, br, bl), fit(h, bl, tl));
  return [tl * f, tr * f, br * f, bl * f];
}

/** The fills the page offers besides none (drawing-style spec, "Fill colours"): the lightest
 * shades of the line colours' palette, so outlines and text stay readable on them. */
export const FILL_COLORS = [
  { name: "White", value: "#ffffff" },
  { name: "Light grey", value: "#f1f3f5" },
  { name: "Light red", value: "#ffe3e3" },
  { name: "Light blue", value: "#d0ebff" },
  { name: "Light green", value: "#d3f9d8" },
  { name: "Light orange", value: "#ffe8cc" },
] as const;

/** A fill a shape can hold: any colour, with or without transparency. */
export const FILL_PATTERN = /^#[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/;

export const OUTLINE_STYLES = [
  { value: "solid", name: "Solid" },
  { value: "dashed", name: "Dashed" },
  { value: "dotted", name: "Dotted" },
] as const;

/** The sizes of a shape's text (shape-text spec, "Text size"). */
export const TEXT_SIZES = [
  { name: "Small", value: 16 },
  { name: "Medium", value: 24 },
  { name: "Large", value: 36 },
] as const;
export const DEFAULT_TEXT_SIZE = 24;

export const TEXT_FITS = [
  { value: "shrink", name: "Shrink" },
  { value: "grow", name: "Grow" },
  { value: "overflow", name: "Overflow" },
] as const;

/** How a shape's text can lie from left to right (shape-text spec, "Text alignment"). */
export const TEXT_ALIGNS = [
  { value: "left", name: "Left" },
  { value: "center", name: "Centre" },
] as const;

/** Room between a shape's text area and its text, in board units. */
export const TEXT_MARGIN = 8;

export function textSizeOf(o: ShapeObject): number {
  return o.textSize ?? DEFAULT_TEXT_SIZE;
}

export function fitOf(o: ShapeObject): TextFit {
  return o.fit ?? "shrink";
}

export function alignOf(o: ShapeObject): TextAlign {
  return o.textAlign ?? "center";
}

/** Whether a shape is hit and erased anywhere inside it, as a note is. */
export function isFilled(o: ShapeObject): boolean {
  return o.fill !== undefined;
}

/** The dash pattern of an outline, which scales with its width. */
export function dashPattern(o: ShapeObject): number[] {
  if (o.outline === "dashed") return [4 * o.width, 3 * o.width];
  if (o.outline === "dotted") return [0, 2 * o.width];
  return [];
}

export interface ShapePaths {
  /** The closed outline, which is filled and stroked. */
  outline: Seg[];
  /** Lines drawn over the fill only, such as the front of a cylinder's top. */
  detail: Seg[];
}

type ShapeBox = Pick<ShapeObject, "shape" | "x" | "y" | "w" | "h" | "radius">;

/** Appends an arc of the ellipse around (cx, cy) from angle a0 to a1, as cubic curves of at
 * most a quarter turn each; with `move`, starts with a move to its first point. */
function arc(out: Seg[], cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, move = false): void {
  const n = Math.max(1, Math.ceil(Math.abs(a1 - a0) / (Math.PI / 2) - 1e-9));
  const d = (a1 - a0) / n;
  const k = (4 / 3) * Math.tan(d / 4);
  if (move) out.push({ op: "M", p: [cx + rx * Math.cos(a0), cy + ry * Math.sin(a0)] });
  for (let i = 0; i < n; i++) {
    const t0 = a0 + i * d;
    const t1 = t0 + d;
    out.push({
      op: "C",
      p: [
        cx + rx * (Math.cos(t0) - k * Math.sin(t0)),
        cy + ry * (Math.sin(t0) + k * Math.cos(t0)),
        cx + rx * (Math.cos(t1) + k * Math.sin(t1)),
        cy + ry * (Math.sin(t1) - k * Math.cos(t1)),
        cx + rx * Math.cos(t1),
        cy + ry * Math.sin(t1),
      ],
    });
  }
}

/** The radius a rounded box of format 12 and older was drawn with; it becomes the radius of its
 * rectangle when it is read (ADR-6HVT8MTV). */
export function cornerRadius(w: number, h: number): number {
  return Math.min(Math.min(w, h) / 6, 24);
}

/** The half height of a cylinder's top and bottom ellipses. */
export function capRadius(w: number, h: number): number {
  return Math.min(w, h) / 6;
}

interface Cloud {
  /** The outline in the unit box, 0 to 1 on both axes. */
  outline: Seg[];
  /** The ellipse the bulges sit on, in the unit box. */
  inner: { cx: number; cy: number; rx: number; ry: number };
}

const clouds = new Map<number, Cloud>();

/**
 * A cloud for a box of the aspect ratio `aspect` (width / height), in the unit box: half
 * circles bulging out between points spaced evenly along an ellipse, scaled to fill the box.
 * It has no randomness, so every browser and export draws the same cloud, and its number of
 * bulges grows from 8 with how long the box is.
 */
function cloudFor(aspect: number): Cloud {
  const key = Math.round(aspect * 1000) / 1000;
  const known = clouds.get(key);
  if (known) return known;
  const rx = key / 2;
  const ry = 0.5;
  const long = Math.max(rx, ry) / Math.min(rx, ry);
  const count = Math.min(12, Math.max(8, Math.round(6 + 2 * long)));
  // Points along the ellipse, evenly spaced by length, starting just right of the top.
  const SAMPLES = 360;
  const samples: [number, number][] = [];
  for (let i = 0; i <= SAMPLES; i++) {
    const t = -Math.PI / 2 + (i / SAMPLES) * Math.PI * 2;
    samples.push([rx * Math.cos(t), ry * Math.sin(t)]);
  }
  const lengths = [0];
  for (let i = 1; i <= SAMPLES; i++) lengths.push(lengths[i - 1] + Math.hypot(samples[i][0] - samples[i - 1][0], samples[i][1] - samples[i - 1][1]));
  const total = lengths[SAMPLES];
  const points: [number, number][] = [];
  let j = 0;
  for (let k = 0; k < count; k++) {
    const at = ((k + 0.5) / count) * total;
    while (lengths[j + 1] < at) j++;
    const f = (at - lengths[j]) / (lengths[j + 1] - lengths[j] || 1);
    points.push([samples[j][0] + f * (samples[j + 1][0] - samples[j][0]), samples[j][1] + f * (samples[j + 1][1] - samples[j][1])]);
  }
  const raw: Seg[] = [];
  for (let k = 0; k < count; k++) {
    const [px, py] = points[k];
    const [qx, qy] = points[(k + 1) % count];
    const mx = (px + qx) / 2;
    const my = (py + qy) / 2;
    const r = Math.hypot(qx - px, qy - py) / 2;
    const a0 = Math.atan2(py - my, px - mx);
    // Bulge away from the middle of the cloud.
    const outward = Math.hypot(mx + r * Math.cos(a0 + Math.PI / 2), my + r * Math.sin(a0 + Math.PI / 2)) > Math.hypot(mx, my);
    arc(raw, mx, my, r, r, a0, outward ? a0 + Math.PI : a0 - Math.PI, k === 0);
  }
  raw.push({ op: "Z" });
  const box = boxOf(sample(raw));
  const sx = 1 / (box.w || 1);
  const sy = 1 / (box.h || 1);
  const map = (x: number, y: number): [number, number] => [(x - box.x) * sx, (y - box.y) * sy];
  const cloud: Cloud = { outline: mapSegs(raw, map), inner: { cx: -box.x * sx, cy: -box.y * sy, rx: rx * sx, ry: ry * sy } };
  if (clouds.size > 200) clouds.clear();
  clouds.set(key, cloud);
  return cloud;
}

function mapSegs(segs: Seg[], map: (x: number, y: number) => [number, number]): Seg[] {
  return segs.map((s): Seg => {
    if (s.op === "Z") return s;
    if (s.op === "C") return { op: "C", p: [...map(s.p[0], s.p[1]), ...map(s.p[2], s.p[3]), ...map(s.p[4], s.p[5])] };
    if (s.op === "Q") return { op: "Q", p: [...map(s.p[0], s.p[1]), ...map(s.p[2], s.p[3])] };
    return { op: s.op, p: map(s.p[0], s.p[1]) };
  });
}

/** The outline and details of a shape of `o.shape` filling its box. */
export function shapePaths(o: ShapeBox): ShapePaths {
  const { x, y, w, h } = o;
  const cx = x + w / 2;
  const cy = y + h / 2;
  switch (o.shape) {
    case "rect": {
      const [tl, tr, br, bl] = drawnCorners(o);
      if (tl + tr + br + bl === 0) return { outline: polySegs([x, y, x + w, y, x + w, y + h, x, y + h], true), detail: [] };
      const out: Seg[] = [{ op: "M", p: [x + tl, y] }, { op: "L", p: [x + w - tr, y] }];
      if (tr) arc(out, x + w - tr, y + tr, tr, tr, -Math.PI / 2, 0);
      out.push({ op: "L", p: [x + w, y + h - br] });
      if (br) arc(out, x + w - br, y + h - br, br, br, 0, Math.PI / 2);
      out.push({ op: "L", p: [x + bl, y + h] });
      if (bl) arc(out, x + bl, y + h - bl, bl, bl, Math.PI / 2, Math.PI);
      out.push({ op: "L", p: [x, y + tl] });
      if (tl) arc(out, x + tl, y + tl, tl, tl, Math.PI, (3 * Math.PI) / 2);
      out.push({ op: "Z" });
      return { outline: out, detail: [] };
    }
    case "diamond":
      return { outline: polySegs([cx, y, x + w, cy, cx, y + h, x, cy], true), detail: [] };
    case "ellipse": {
      const out: Seg[] = [];
      arc(out, cx, cy, w / 2, h / 2, 0, Math.PI * 2, true);
      out.push({ op: "Z" });
      return { outline: out, detail: [] };
    }
    case "cylinder": {
      const ry = capRadius(w, h);
      const out: Seg[] = [{ op: "M", p: [x, y + ry] }];
      arc(out, cx, y + ry, w / 2, ry, Math.PI, 2 * Math.PI);
      out.push({ op: "L", p: [x + w, y + h - ry] });
      arc(out, cx, y + h - ry, w / 2, ry, 0, Math.PI);
      out.push({ op: "Z" });
      const detail: Seg[] = [];
      arc(detail, cx, y + ry, w / 2, ry, 0, Math.PI, true);
      return { outline: out, detail };
    }
    case "cloud": {
      if (w <= 0 || h <= 0) return { outline: polySegs([x, y, x + w, y, x + w, y + h, x, y + h], true), detail: [] };
      const cloud = cloudFor(w / h);
      return { outline: mapSegs(cloud.outline, (u, v) => [x + u * w, y + v * h]), detail: [] };
    }
  }
}

const polygons = new WeakMap<object, { outline: number[]; detail: number[] }>();

/** The outline of `o` as a polygon (flat list, not repeated at the end), and its details as a
 * polyline; kept per object, as a changed shape is a new object. */
export function shapePolygon(o: ShapeObject): { outline: number[]; detail: number[] } {
  let known = polygons.get(o);
  if (!known) {
    const paths = shapePaths(o);
    known = { outline: sample(paths.outline), detail: sample(paths.detail) };
    polygons.set(o, known);
  }
  return known;
}

/** The area a shape's text is laid out in: the part of the box inside its outline, less
 * TEXT_MARGIN on every side. */
export function textArea(o: ShapeBox): Box {
  const { x, y, w, h } = o;
  let area: Box;
  switch (o.shape) {
    case "rect": {
      // Each side moves in so far that the area's corners lie on or inside the round corners
      // (shape-text spec, "Text in round corners"); up to a radius of 27 the margin is enough.
      const [tl, tr, br, bl] = drawnCorners(o).map((r) => Math.max(0, r * (1 - Math.SQRT1_2) - TEXT_MARGIN));
      const [left, top, right, bottom] = [Math.max(tl, bl), Math.max(tl, tr), Math.max(tr, br), Math.max(br, bl)];
      area = { x: x + left, y: y + top, w: Math.max(0, w - left - right), h: Math.max(0, h - top - bottom) };
      break;
    }
    case "ellipse":
      area = { x: x + (w - w / Math.SQRT2) / 2, y: y + (h - h / Math.SQRT2) / 2, w: w / Math.SQRT2, h: h / Math.SQRT2 };
      break;
    case "diamond":
      area = { x: x + w / 4, y: y + h / 4, w: w / 2, h: h / 2 };
      break;
    case "cylinder": {
      const ry = capRadius(w, h);
      area = { x, y: y + 2 * ry, w, h: Math.max(0, h - 3 * ry) };
      break;
    }
    case "cloud": {
      if (w <= 0 || h <= 0) {
        area = { x, y, w, h };
        break;
      }
      const { cx, cy, rx, ry } = cloudFor(w / h).inner;
      const iw = rx * Math.SQRT2 * w;
      const ih = ry * Math.SQRT2 * h;
      area = { x: x + cx * w - iw / 2, y: y + cy * h - ih / 2, w: iw, h: ih };
      break;
    }
  }
  return {
    x: area.x + TEXT_MARGIN,
    y: area.y + TEXT_MARGIN,
    w: Math.max(1, area.w - 2 * TEXT_MARGIN),
    h: Math.max(1, area.h - 2 * TEXT_MARGIN),
  };
}

export interface ShapeTextLayout extends TextLayout {
  /** The text area, and the top of the first line: the lines are centred in the area. */
  area: Box;
  top: number;
}

/** How `text` sits in a shape like `o`. */
export function layoutShapeText(o: ShapeObject, text: string, measure: Measure): ShapeTextLayout {
  const area = textArea(o);
  const layout = layoutText(text, area.w, area.h, textSizeOf(o), fitOf(o), measure);
  return { ...layout, area, top: area.y + (area.h - blockHeight(layout.lines.length, layout.size)) / 2 };
}

const formatted = new WeakMap<ShapeObject, PlacedText | null>();

/** The formatted text of `o` in its place, centred in its area from top to bottom, or null when it
 * shows as typed; kept per object. Like plain text it is not cut to the shape. */
export function shapeFormatted(o: ShapeObject, measure: Measure): PlacedText | null {
  if (!o.markdown || !o.text) return null;
  let placed = formatted.get(o);
  if (placed === undefined) {
    const rich = formattedText(o.text);
    const area = textArea(o);
    const layout = rich && layoutRich(rich, area.w, area.h, textSizeOf(o), fitOf(o), measure, alignOf(o));
    placed = layout && { layout, x: area.x, top: area.y + (area.h - layout.height) / 2 };
    formatted.set(o, placed);
  }
  return placed;
}

const layouts = new WeakMap<ShapeObject, ShapeTextLayout>();

/** layoutShapeText for a shape on the board and its own text, kept per object. */
export function shapeTextLayout(o: ShapeObject, measure: Measure): ShapeTextLayout {
  let layout = layouts.get(o);
  if (!layout) {
    layout = layoutShapeText(o, o.text ?? "", measure);
    layouts.set(o, layout);
  }
  return layout;
}

/** The height a growing shape needs for its text as it shows, or for `source`, the text being
 * written, as typed: its height, or more when the text needs more room; never less (shape-text
 * spec, "Shape text and resizing"). A shape that keeps its proportions grows in width with it
 * ("Growing with kept proportions"). */
export function grownHeight(o: ShapeObject, measure: Measure, source?: string): number {
  const text = source ?? o.text ?? "";
  if (fitOf(o) !== "grow" || text.trim() === "") return o.h;
  const size = textSizeOf(o);
  const rich = source === undefined && o.markdown ? formattedText(text) : null;
  const heightIn = (area: Box) => (rich ? layoutRich(rich, area.w, area.h, size, "grow", measure).height : blockHeight(layoutText(text, area.w, area.h, size, "grow", measure).lines.length, size));
  const widthAt = widthFor(o);
  const fits = (h: number): boolean => {
    const area = textArea({ ...o, h, w: widthAt(h) });
    return area.h >= heightIn(area) - 1e-6;
  };
  if (fits(o.h)) return o.h;
  let low = o.h;
  let high = Math.max(o.h, LINE_HEIGHT * size + 2 * TEXT_MARGIN) * 2;
  while (!fits(high) && high < 1e6) high *= 2;
  for (let i = 0; i < 30 && high - low > 0.5; i++) {
    const middle = (low + high) / 2;
    if (fits(middle)) high = middle;
    else low = middle;
  }
  return Math.ceil(high);
}

/** The width `o` has at the height `h`: its own, or in its ratio when it keeps its proportions. */
export function widthFor(o: ShapeObject): (h: number) => number {
  return o.keepRatio && o.h > 0 ? (h) => (o.w * h) / o.h : () => o.w;
}

/** `o` at least as tall as its text needs, if it grows, from its top left corner. */
export function grown(o: ShapeObject, measure: Measure): ShapeObject {
  const h = grownHeight(o, measure);
  return h === o.h ? o : { ...o, h, w: widthFor(o)(h) };
}
