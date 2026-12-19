// The six kinds of shape, described once for a box: the outline to draw, the polygon to hit
// test and stick to, the SVG path, and the area their text is laid out in (shape-tools and
// shape-text specs, design of add-shapes, "One outline per kind").
import { LINE_HEIGHT, type Measure } from "./text";
import { blockHeight, layoutText, type TextLayout } from "./textLayout";
import type { ShapeKind, ShapeObject, TextFit } from "./types";

/** The kinds in the order the chooser shows them. */
export const SHAPE_KINDS: readonly { kind: ShapeKind; name: string }[] = [
  { kind: "rect", name: "Rectangle" },
  { kind: "ellipse", name: "Ellipse" },
  { kind: "diamond", name: "Diamond" },
  { kind: "roundrect", name: "Rounded box" },
  { kind: "cylinder", name: "Cylinder" },
  { kind: "cloud", name: "Cloud" },
];

export function isShapeKind(v: unknown): v is ShapeKind {
  return SHAPE_KINDS.some((k) => k.kind === v);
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

/** Room between a shape's text area and its text, in board units. */
export const TEXT_MARGIN = 8;

export function textSizeOf(o: ShapeObject): number {
  return o.textSize ?? DEFAULT_TEXT_SIZE;
}

export function fitOf(o: ShapeObject): TextFit {
  return o.fit ?? "shrink";
}

/** Whether a shape is hit and erased anywhere inside it, as a note is. */
export function isFilled(o: ShapeObject): boolean {
  return o.fill !== undefined;
}

/** A rectangle or ellipse with nothing malzeit 0.2.0 does not know, which files write in the
 * old form (board-files spec, "Files older malzeit can open"). */
export function isPlain(o: ShapeObject): boolean {
  return (o.shape === "rect" || o.shape === "ellipse") && o.fill === undefined && o.outline === undefined && !o.text && o.textSize === undefined && o.fit === undefined;
}

/** The dash pattern of an outline, which scales with its width. */
export function dashPattern(o: ShapeObject): number[] {
  if (o.outline === "dashed") return [4 * o.width, 3 * o.width];
  if (o.outline === "dotted") return [0, 2 * o.width];
  return [];
}

/** One step of a path: move, line, cubic curve or close. */
export type Seg = { op: "M" | "L"; p: [number, number] } | { op: "C"; p: [number, number, number, number, number, number] } | { op: "Z" };

export interface ShapePaths {
  /** The closed outline, which is filled and stroked. */
  outline: Seg[];
  /** Lines drawn over the fill only, such as the front of a cylinder's top. */
  detail: Seg[];
}

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

type ShapeBox = Pick<ShapeObject, "shape" | "x" | "y" | "w" | "h">;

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

function polygonSegs(points: number[]): Seg[] {
  const out: Seg[] = [];
  for (let i = 0; i + 1 < points.length; i += 2) out.push({ op: i === 0 ? "M" : "L", p: [points[i], points[i + 1]] });
  out.push({ op: "Z" });
  return out;
}

/** The corner radius of a rounded box. */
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
  const box = boxOfPoints(sample(raw));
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
    return { op: s.op, p: map(s.p[0], s.p[1]) };
  });
}

/** The outline and details of a shape of `o.shape` filling its box. */
export function shapePaths(o: ShapeBox): ShapePaths {
  const { x, y, w, h } = o;
  const cx = x + w / 2;
  const cy = y + h / 2;
  switch (o.shape) {
    case "rect":
      return { outline: polygonSegs([x, y, x + w, y, x + w, y + h, x, y + h]), detail: [] };
    case "diamond":
      return { outline: polygonSegs([cx, y, x + w, cy, cx, y + h, x, cy]), detail: [] };
    case "ellipse": {
      const out: Seg[] = [];
      arc(out, cx, cy, w / 2, h / 2, 0, Math.PI * 2, true);
      out.push({ op: "Z" });
      return { outline: out, detail: [] };
    }
    case "roundrect": {
      const r = cornerRadius(w, h);
      const out: Seg[] = [{ op: "M", p: [x + r, y] }, { op: "L", p: [x + w - r, y] }];
      arc(out, x + w - r, y + r, r, r, -Math.PI / 2, 0);
      out.push({ op: "L", p: [x + w, y + h - r] });
      arc(out, x + w - r, y + h - r, r, r, 0, Math.PI / 2);
      out.push({ op: "L", p: [x + r, y + h] });
      arc(out, x + r, y + h - r, r, r, Math.PI / 2, Math.PI);
      out.push({ op: "L", p: [x, y + r] });
      arc(out, x + r, y + r, r, r, Math.PI, (3 * Math.PI) / 2);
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
      if (w <= 0 || h <= 0) return { outline: polygonSegs([x, y, x + w, y, x + w, y + h, x, y + h]), detail: [] };
      const cloud = cloudFor(w / h);
      return { outline: mapSegs(cloud.outline, (u, v) => [x + u * w, y + v * h]), detail: [] };
    }
  }
}

/** Steps per cubic curve when a path is cut into a polygon. */
const CURVE_STEPS = 12;

/** The points along `segs` as a flat list x0, y0, x1, y1, ..., curves cut into short lines;
 * closing steps add no point. */
export function sample(segs: Seg[]): number[] {
  const out: number[] = [];
  let px = 0;
  let py = 0;
  for (const s of segs) {
    if (s.op === "M" || s.op === "L") {
      [px, py] = s.p;
      out.push(px, py);
    } else if (s.op === "C") {
      const [x1, y1, x2, y2, x3, y3] = s.p;
      for (let i = 1; i <= CURVE_STEPS; i++) {
        const t = i / CURVE_STEPS;
        const u = 1 - t;
        out.push(u * u * u * px + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3, u * u * u * py + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3);
      }
      px = x3;
      py = y3;
    }
  }
  return out;
}

export function boxOfPoints(points: number[]): Box {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (let i = 0; i + 1 < points.length; i += 2) {
    minX = Math.min(minX, points[i]);
    maxX = Math.max(maxX, points[i]);
    minY = Math.min(minY, points[i + 1]);
    maxY = Math.max(maxY, points[i + 1]);
  }
  return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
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

/** Draws `segs` as the current path of a canvas context (or a Path2D). */
export function tracePath(ctx: CanvasPath, segs: Seg[]): void {
  for (const s of segs) {
    if (s.op === "M") ctx.moveTo(...s.p);
    else if (s.op === "L") ctx.lineTo(...s.p);
    else if (s.op === "C") ctx.bezierCurveTo(...s.p);
    else ctx.closePath();
  }
}

/** `segs` as the `d` of an SVG path, each number written by `n`. */
export function svgPath(segs: Seg[], n: (v: number) => string): string {
  return segs.map((s) => (s.op === "Z" ? "Z" : `${s.op}${s.p.map(n).join(" ")}`)).join(" ");
}

/** The area a shape's text is laid out in: the part of the box inside its outline, less
 * TEXT_MARGIN on every side. */
export function textArea(o: ShapeBox): Box {
  const { x, y, w, h } = o;
  let area: Box;
  switch (o.shape) {
    case "rect":
    case "roundrect":
      area = { x, y, w, h };
      break;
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

/** The height a growing shape needs for `text` (its own by default): its height, or more when
 * the text needs more room; never less (shape-text spec, "Shape text and resizing"). */
export function grownHeight(o: ShapeObject, measure: Measure, text = o.text ?? ""): number {
  if (fitOf(o) !== "grow" || text.trim() === "") return o.h;
  const size = textSizeOf(o);
  const fits = (h: number): boolean => {
    const area = textArea({ ...o, h });
    return area.h >= blockHeight(layoutText(text, area.w, area.h, size, "grow", measure).lines.length, size) - 1e-6;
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

/** `o` at least as tall as its text needs, if it grows. */
export function grown(o: ShapeObject, measure: Measure): ShapeObject {
  const h = grownHeight(o, measure);
  return h === o.h ? o : { ...o, h };
}
