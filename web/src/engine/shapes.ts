// The kinds of shape, described once for a box: the outline to draw, the polygon to hit test and
// stick to, the SVG path, and the area their text is laid out in (shape-tools and shape-text
// specs, design of add-shapes, "One outline per kind"); and the corners of rectangles
// (ADR-6HVT8MTV).
import { holeOf, isArcLine, isOpenArc, startOf, sweepOf, toRadians } from "./arc";
import { around, boxOf, type Box } from "./box";
import { opacityOf } from "./color";
import { fontsReady } from "./fontsReady";
import { gradientOf } from "./gradient";
import { kindName, type KindName } from "./kindNames";
import { layoutCache } from "./layoutCache";
import { formattedText } from "./markdown";
import { polySegs, sample, type Seg } from "./path";
import { polygonPath, roomInside } from "./polygon";
import { layoutRich, type PlacedText } from "./richText";
import { faceOf, LINE_HEIGHT, measureIn, type Measure } from "./text";
import { blockHeight, layoutText, type TextLayout } from "./textLayout";
import { angleOf, middleOf, turnedAgain } from "./turn";
import type { Corners, FlowKind, FormMeaning, OutlineStyle, ShapeEntry, ShapeKind, ShapeObject, TextAlign, TextFit } from "./types";

/** The plain entries of the chooser in the order it shows them; the rounded box and Square are
 * rectangles, Circle an ellipse (shape-tools spec, "Square and Circle"). */
export const SHAPE_KINDS: readonly { kind: ShapeEntry; name: string; many?: string }[] = [
  { kind: "rect", name: "Rectangle" },
  { kind: "square", name: "Square" },
  { kind: "ellipse", name: "Ellipse" },
  { kind: "circle", name: "Circle" },
  { kind: "diamond", name: "Diamond" },
  { kind: "roundrect", name: "Rounded box", many: "rounded boxes" },
  { kind: "cylinder", name: "Cylinder" },
  { kind: "cloud", name: "Cloud" },
];

/** The other shapes of a flowchart, the polygon and the arc, under "More shapes" (shape-tools spec, "More
 * shapes", "Draw a polygon" and "Draw an arc"); each sentence says what it usually stands for there, which the board does not hold it to. */
export const MORE_SHAPES: readonly { kind: FlowKind | "polygon" | "arc"; name: string; many?: string; says?: string }[] = [
  { kind: "hexagon", name: "Hexagon", says: "In a flowchart often a preparation" },
  { kind: "parallelogram-right", name: "Parallelogram right", many: "parallelograms right", says: "In a flowchart often input or output" },
  { kind: "parallelogram-left", name: "Parallelogram left", many: "parallelograms left", says: "In a flowchart often input or output" },
  { kind: "trapezoid", name: "Trapezoid", says: "In a flowchart often a priority" },
  { kind: "trapezoid-down", name: "Trapezoid upside down", many: "trapezoids upside down", says: "In a flowchart often a manual step" },
  { kind: "double-box", name: "Double-sided box", many: "double-sided boxes", says: "In a flowchart often a subprocess, described elsewhere" },
  { kind: "double-circle", name: "Double circle", says: "In a flowchart often the end" },
  { kind: "flag", name: "Notched flag" },
  { kind: "polygon", name: "Polygon", says: "Click to set each corner" },
  { kind: "arc", name: "Arc", says: "An open line, or with a fill a pie piece or a ring" },
];

/** A shape in the help, with the text in it. */
export interface Example {
  kind: ShapeEntry;
  text: string;
}

export interface Meaning {
  kind: ShapeEntry;
  name: string;
  /** Several of them, where an "s" at the end is not enough. */
  many?: string;
  /** What it stands for, in one sentence without its full stop. */
  says: string;
  /** The text of the example in the help. */
  example: string;
}

/** The shapes with a meaning, under the headings the chooser shows them (shape-meanings spec). */
export const SHAPE_MEANINGS: readonly { name: string; shapes: readonly Meaning[] }[] = [
  {
    name: "What happens",
    shapes: [
      { kind: "start", name: "Start / end", many: "start / end shapes", says: "Where the flow begins or ends", example: "Order received" },
      { kind: "step", name: "Step", says: "Something that is done", example: "Pack the order" },
      { kind: "decision", name: "Decision", says: "A question; each arrow that leaves it is an answer", example: "In stock?" },
    ],
  },
  {
    name: "What exists",
    shapes: [
      { kind: "person", name: "Person", many: "person shapes", says: "Someone who takes part", example: "Customer" },
      { kind: "system", name: "System", says: "A program or service that does something", example: "Shop" },
      { kind: "store", name: "Data store", says: "Where data is kept", example: "Orders" },
      { kind: "document", name: "Document", says: "Something written that is read or passed on", example: "Invoice" },
    ],
  },
];

/** The radius of a new rounded box, whatever its size. */
export const ROUNDED_RADIUS = 16;
/** The largest radius a corner holds; enough for a pill of any size a board has. */
export const MAX_RADIUS = 9999;

/** The form of each meaning that a plain shape could have too. */
const FORMS: Readonly<Record<FormMeaning, { shape: ShapeKind; radius?: number }>> = {
  start: { shape: "rect", radius: MAX_RADIUS },
  step: { shape: "rect", radius: ROUNDED_RADIUS },
  decision: { shape: "diamond" },
  system: { shape: "rect" },
  store: { shape: "cylinder" },
};

export function isFormMeaning(v: unknown): v is FormMeaning {
  return typeof v === "string" && Object.hasOwn(FORMS, v);
}

/** The form of the entry `entry` when it has a meaning and that form is not its own. */
export function formOf(entry: ShapeEntry): { shape: ShapeKind; radius?: number } | null {
  return isFormMeaning(entry) ? FORMS[entry] : null;
}

/** What `o` stands for beside its form. Its meaning does not count once the form is another one, as
 * when one person in a room picks a meaning while another changes the form (ADR-6HXYHFKM). */
export function meaningOf(o: Pick<ShapeObject, "shape" | "radius" | "meaning">): FormMeaning | null {
  if (!o.meaning) return null;
  const { shape, radius = 0 } = FORMS[o.meaning];
  return o.shape === shape && (shape !== "rect" || cornersOf(o).every((r) => r === radius)) ? o.meaning : null;
}

const ENTRIES: ReadonlyMap<unknown, { name: string; many?: string }> = new Map([...SHAPE_KINDS, ...MORE_SHAPES, ...SHAPE_MEANINGS.flatMap((m) => m.shapes)].map((k) => [k.kind, k]));

/** What a shape of the chooser's entry `entry` is called, by the name the chooser has for it. */
export function shapeName(entry: ShapeEntry): KindName {
  const { name, many } = ENTRIES.get(entry)!;
  return kindName(name[0].toLowerCase() + name.slice(1), many);
}

export function isShapeEntry(v: unknown): v is ShapeEntry {
  return ENTRIES.has(v);
}

/** The plain entries that are presets of a kind, and the kind each draws. */
const PRESETS: Readonly<Record<string, ShapeKind>> = { roundrect: "rect", square: "rect", circle: "ellipse" };

/** Whether `v` is a kind a shape holds: an entry of the chooser but the presets and the meanings
 * that draw another kind. */
export function isShapeKind(v: unknown): v is ShapeKind {
  return isShapeEntry(v) && !Object.hasOwn(PRESETS, v) && !isFormMeaning(v);
}

/** The kind the entry `entry` draws. */
export function kindOf(entry: ShapeEntry): ShapeKind {
  return formOf(entry)?.shape ?? (Object.hasOwn(PRESETS, entry) ? PRESETS[entry] : (entry as ShapeKind));
}

/** The entries that draw a shape that keeps its proportions, with equal sides. */
export function isEven(entry: ShapeEntry): boolean {
  return entry === "square" || entry === "circle" || entry === "double-circle";
}

/** How far apart two sides may be and still count as equal: scaling leaves rounding. */
const EVEN = 0.01;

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

/** The entry of the chooser that `o` shows: its meaning; else the rounded box for a rectangle
 * with a round corner; Square or Circle for a rectangle or an ellipse that keeps its proportions with equal sides
 * (shape-tools spec, "The shape a square or circle shows"). */
export function entryOf(o: Pick<ShapeObject, "shape" | "meaning" | "radius" | "w" | "h" | "keepRatio">): ShapeEntry {
  const meaning = meaningOf(o);
  if (meaning) return meaning;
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

export const OUTLINE_STYLES = [
  { value: "solid", name: "Solid" },
  { value: "dashed", name: "Dashed" },
  { value: "dotted", name: "Dotted" },
  { value: "none", name: "None" },
] as const;

/** The sizes of text to pick from (drawing-style spec, "Text size"); any other from MIN_TEXT_SIZE to
 * MAX_TEXT_SIZE can be typed. */
export const TEXT_SIZES = [16, 24, 36, 64, 96] as const;
export const DEFAULT_TEXT_SIZE = 24;
export const MIN_TEXT_SIZE = 4;
export const MAX_TEXT_SIZE = 400;

/** `value` as a text size: rounded to a tenth and kept between MIN_TEXT_SIZE and MAX_TEXT_SIZE; null
 * for what is no number. */
export function pickedTextSize(value: number): number | null {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  return Math.min(MAX_TEXT_SIZE, Math.max(MIN_TEXT_SIZE, Math.round(value * 10) / 10));
}

export const TEXT_FITS = [
  { value: "shrink", name: "Shrink" },
  { value: "grow", name: "Grow" },
  { value: "overflow", name: "Overflow" },
] as const;

/** How a shape's text can lie from left to right (shape-text spec, "Text alignment"). */
export const TEXT_ALIGNS = [
  { value: "left", name: "Left" },
  { value: "center", name: "Centre" },
  { value: "right", name: "Right" },
] as const;

/** The space between a shape's edge and its text, in board units, where both sides are at least FULL_MARGIN_FROM. */
export const TEXT_MARGIN = 8;
/** The shorter side below which that space gets smaller, in proportion to it (ADR-6J5JYMNH). */
const FULL_MARGIN_FROM = 44;

/** The space between the edge of a shape with the sides `w` and `h` and its text. */
function textMargin(w: number, h: number): number {
  return Math.min(TEXT_MARGIN, (TEXT_MARGIN * Math.min(w, h)) / FULL_MARGIN_FROM);
}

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

/** Whether a filled shape lets something through what it is filled with, in one of its colours. */
export function isSeeThrough(o: ShapeObject): boolean {
  const colors = [...(o.fill === undefined ? [] : [o.fill]), ...(gradientOf(o)?.stops.map(([, color]) => color) ?? [])];
  return colors.some((color) => opacityOf(color) < 1);
}

/** Whether a shape can do without an outline: something else of it is seen. An arc without a fill is nothing but
 * its line, also around a text. */
export function canLackOutline(o: ShapeObject): boolean {
  return isFilled(o) || (!isArcLine(o) && !!o.text?.trim());
}

/** The outline a shape is drawn with. Where "none" would leave nothing to see, as after one person took the
 * fill away and another chose None, it is solid (ADR-6J3V3P0S). */
export function outlineOf(o: ShapeObject): OutlineStyle {
  return o.outline === "none" && !canLackOutline(o) ? "solid" : (o.outline ?? "solid");
}

/** The width of the line around a shape, 0 for one without an outline. */
export function outlineWidth(o: ShapeObject): number {
  return outlineOf(o) === "none" ? 0 : o.width;
}

/** The dash pattern of an outline, which scales with its width. */
export function dashPattern(o: ShapeObject): number[] {
  if (o.outline === "dashed") return [4 * o.width, 3 * o.width];
  if (o.outline === "dotted") return [0, 2 * o.width];
  return [];
}

export interface ShapePaths {
  /** The outline, which is filled and stroked; closed but for an open arc. */
  outline: Seg[];
  /** Lines drawn over the fill only, such as the front of a cylinder's top. */
  detail: Seg[];
}

type ShapeBox = Pick<ShapeObject, "shape" | "x" | "y" | "w" | "h" | "radius" | "corners" | "smooth" | "fill" | "arcStart" | "arcEnd" | "hole">;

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

/** The outline of an arc: its line without a fill; with one it goes all the way round a pie piece, or a ring
 * segment when there is a hole. A full one has no edges from the middle outwards. */
function arcOutline(o: ShapeBox): Seg[] {
  const [rx, ry] = [o.w / 2, o.h / 2];
  const [cx, cy] = [o.x + rx, o.y + ry];
  const from = toRadians(startOf(o));
  const to = from + (sweepOf(o) * Math.PI) / 180;
  const hole = holeOf(o);
  const whole = sweepOf(o) === 360;
  const out: Seg[] = [];
  if (isOpenArc(o)) {
    arc(out, cx, cy, rx, ry, from, to, true);
    return out;
  }
  if (!whole && !hole) out.push({ op: "M", p: [cx, cy] }, { op: "L", p: [cx + rx * Math.cos(from), cy + ry * Math.sin(from)] });
  arc(out, cx, cy, rx, ry, from, to, whole || hole > 0);
  if (hole) {
    if (whole) out.push({ op: "Z" });
    // Back, so that the inside of a full ring is not filled.
    else out.push({ op: "L", p: [cx + hole * rx * Math.cos(to), cy + hole * ry * Math.sin(to)] });
    arc(out, cx, cy, hole * rx, hole * ry, to, from, whole);
  }
  out.push({ op: "Z" });
  return out;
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

/** The head of a person, a circle that overlaps the top edge of the body, and the body: its top
 * and the radius of its shoulders. */
function personParts(w: number, h: number): { r: number; top: number; neck: number; shoulder: number } {
  const r = Math.min(w * 0.3, h * 0.2);
  const top = 1.8 * r;
  const neck = r * 0.6; // half as wide as the circle is at the body's top: sqrt(1 - 0.8 ** 2)
  return { r, top, neck, shoulder: Math.max(0, Math.min(w / 2 - neck, (h - top) / 2, 1.4 * r)) };
}

/** How far the wave at a document's lower edge goes up and down from its middle. */
function waveHeight(w: number, h: number): number {
  return Math.min(w / 10, h / 12);
}

/** How far the sloped sides of the flowchart shapes run sideways: a hexagon's tips, a
 * parallelogram's lean, a trapezoid's shorter edge and a flag's notch. */
function slant(w: number, h: number): number {
  return Math.min(w, h) / 4;
}

/** From the sides of a double-sided box to its inner lines. */
function doubleSide(w: number, h: number): number {
  return Math.min(w, h) / 8;
}

/** From the outer circle of a double circle to the inner one. */
function ringGap(w: number, h: number): number {
  return Math.min(w, h) / 12;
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

/** The outline `by` further out than that of `o`, or further in for less than 0, and its box, where that is a plain path: around a rectangle and
 * a circle. Null for every other shape, and where nothing is left. */
export function edgeOf(o: ShapeBox, by: number): { segs: Seg[]; box: Box } | null {
  const box = around({ x: o.x, y: o.y, w: o.w, h: o.h }, by);
  if (box.w <= 0 || box.h <= 0 || (o.shape !== "rect" && (o.shape !== "ellipse" || o.w !== o.h))) return null;
  // A line has round corners, so sharp ones are round at its outer edge.
  const radius = o.shape === "rect" && { radius: drawnCorners(o).map((r) => Math.max(0, r + by)) as Corners };
  return { segs: shapePaths({ ...o, ...box, ...radius }).outline, box };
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
    case "person": {
      const { r, top, neck, shoulder } = personParts(w, h);
      const [left, right, bottom] = [x, x + w, y + h];
      const out: Seg[] = [{ op: "M", p: [left, bottom] }, { op: "L", p: [left, y + top + shoulder] }];
      arc(out, left + shoulder, y + top + shoulder, shoulder, shoulder, Math.PI, (3 * Math.PI) / 2);
      out.push({ op: "L", p: [cx - neck, y + top] });
      // Over the head, from where it meets the body on the left to the right.
      const meets = Math.asin(0.8);
      arc(out, cx, y + r, r, r, Math.PI - meets, 2 * Math.PI + meets);
      out.push({ op: "L", p: [right - shoulder, y + top] });
      arc(out, right - shoulder, y + top + shoulder, shoulder, shoulder, -Math.PI / 2, 0);
      out.push({ op: "L", p: [right, bottom] }, { op: "Z" });
      // The chin, in front of the body.
      const detail: Seg[] = [];
      arc(detail, cx, y + r, r, r, meets, Math.PI - meets, true);
      return { outline: out, detail };
    }
    case "document": {
      const a = waveHeight(w, h);
      const edge = y + h - a;
      // A cubic curve with its handles k above and below its ends swings k * sqrt(3) / 6 each way.
      const k = a * 2 * Math.sqrt(3);
      return {
        outline: [
          ...polySegs([x, y, x + w, y, x + w, edge]),
          { op: "C", p: [x + (w * 2) / 3, edge - k, x + w / 3, edge + k, x, edge] },
          { op: "Z" },
        ],
        detail: [],
      };
    }
    case "hexagon": {
      const s = slant(w, h);
      return { outline: polySegs([x + s, y, x + w - s, y, x + w, cy, x + w - s, y + h, x + s, y + h, x, cy], true), detail: [] };
    }
    case "parallelogram-right": {
      const s = slant(w, h);
      return { outline: polySegs([x + s, y, x + w, y, x + w - s, y + h, x, y + h], true), detail: [] };
    }
    case "parallelogram-left": {
      const s = slant(w, h);
      return { outline: polySegs([x, y, x + w - s, y, x + w, y + h, x + s, y + h], true), detail: [] };
    }
    case "trapezoid": {
      const s = slant(w, h);
      return { outline: polySegs([x + s, y, x + w - s, y, x + w, y + h, x, y + h], true), detail: [] };
    }
    case "trapezoid-down": {
      const s = slant(w, h);
      return { outline: polySegs([x, y, x + w, y, x + w - s, y + h, x + s, y + h], true), detail: [] };
    }
    case "arc":
      return { outline: arcOutline(o), detail: [] };
    case "polygon":
      return { outline: polygonPath(o), detail: [] };
    case "flag":
      return { outline: polySegs([x, y, x + w, y, x + w, y + h, x, y + h, x + slant(w, h), cy], true), detail: [] };
    case "double-box": {
      const s = doubleSide(w, h);
      // Down on the left and up on the right: the hit test joins the two lines, and this way along
      // the lower edge, where a line is anyway.
      const detail = [...polySegs([x + s, y, x + s, y + h]), ...polySegs([x + w - s, y + h, x + w - s, y])];
      return { outline: polySegs([x, y, x + w, y, x + w, y + h, x, y + h], true), detail };
    }
    case "double-circle": {
      const g = ringGap(w, h);
      const out: Seg[] = [];
      arc(out, cx, cy, w / 2, h / 2, 0, Math.PI * 2, true);
      out.push({ op: "Z" });
      const detail: Seg[] = [];
      arc(detail, cx, cy, w / 2 - g, h / 2 - g, 0, Math.PI * 2, true);
      detail.push({ op: "Z" });
      return { outline: out, detail };
    }
  }
}

const polygons = new WeakMap<object, { outline: number[]; detail: number[] }>();

/** The points of `line` there and back again: a polygon with nothing inside, closed without a further side. */
function thereAndBack(line: readonly number[]): number[] {
  const out = [...line];
  for (let i = line.length - 4; i > 0; i -= 2) out.push(line[i], line[i + 1]);
  return out;
}

/** The outline of `o` as a polygon (flat list, not repeated at the end), and its details as a
 * polyline; an open arc runs back along itself, and a full ring goes in to its hole and out again at the same place; kept per object, as a changed shape is a new object. */
export function shapePolygon(o: ShapeObject): { outline: number[]; detail: number[] } {
  let known = polygons.get(o);
  if (!known) {
    const paths = shapePaths(o);
    const outline = sample(paths.outline);
    known = { outline: isOpenArc(o) ? thereAndBack(outline) : outline, detail: sample(paths.detail) };
    polygons.set(o, known);
  }
  return known;
}

/** The polygon of the whole form `o` is a part of: the ellipse of an arc, whatever its angles; else its outline. */
export function wholePolygon(o: ShapeObject): number[] {
  return o.shape === "arc" ? sample(shapePaths({ ...o, shape: "ellipse" }).outline) : shapePolygon(o).outline;
}

/** The narrowest place beside the outline of a polygon that its text is put into, without TEXT_MARGIN, in small polygons too. */
const MIN_ROOM = 24;

/** The area a shape's text is laid out in: the part of the box inside its outline, less
 * the textMargin on every side. */
export function textArea(o: ShapeBox): Box {
  const { x, y, w, h } = o;
  const margin = textMargin(w, h);
  let area: Box;
  switch (o.shape) {
    case "rect": {
      // Each side moves in so far that the area's corners lie on or inside the round corners
      // (shape-text spec, "Text in round corners"); up to a radius of 27 the full margin is enough.
      const [tl, tr, br, bl] = drawnCorners(o).map((r) => Math.max(0, r * (1 - Math.SQRT1_2) - margin));
      const [left, top, right, bottom] = [Math.max(tl, bl), Math.max(tl, tr), Math.max(tr, br), Math.max(br, bl)];
      area = { x: x + left, y: y + top, w: Math.max(0, w - left - right), h: Math.max(0, h - top - bottom) };
      break;
    }
    case "ellipse":
    case "arc":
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
    case "person": {
      // In the body, below the head and clear of the shoulders.
      const { r, shoulder } = personParts(w, h);
      const side = Math.min(w / 2, Math.max(0, shoulder * (1 - Math.SQRT1_2) - margin));
      area = { x: x + side, y: y + 2 * r, w: w - 2 * side, h: h - 2 * r };
      break;
    }
    case "document":
      area = { x, y, w, h: h - 2 * waveHeight(w, h) };
      break;
    case "hexagon":
    case "parallelogram-right":
    case "parallelogram-left":
    case "trapezoid":
    case "trapezoid-down": {
      // The slope itself leaves room beside most lines, so half the margin is enough.
      const s = Math.max(0, slant(w, h) - margin / 2);
      area = { x: x + s, y, w: w - 2 * s, h };
      break;
    }
    case "polygon": {
      const room = roomInside(o);
      const fits = room && room.w * w >= MIN_ROOM + 2 * TEXT_MARGIN;
      area = fits ? { x: x + room.x * w, y: y + room.y * h, w: room.w * w, h: room.h * h } : { x, y, w, h };
      break;
    }
    case "flag": {
      const s = slant(w, h);
      area = { x: x + s, y, w: w - s, h };
      break;
    }
    case "double-box": {
      const s = doubleSide(w, h);
      area = { x: x + s, y, w: w - 2 * s, h };
      break;
    }
    case "double-circle": {
      const g = ringGap(w, h);
      const [iw, ih] = [(w - 2 * g) / Math.SQRT2, (h - 2 * g) / Math.SQRT2];
      area = { x: x + w / 2 - iw / 2, y: y + h / 2 - ih / 2, w: iw, h: ih };
      break;
    }
  }
  return {
    x: area.x + margin,
    y: area.y + margin,
    w: Math.max(1, area.w - 2 * margin),
    h: Math.max(1, area.h - 2 * margin),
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
  const layout = layoutText(text, area.w, area.h, textSizeOf(o), fitOf(o), measureIn(measure, faceOf(o, text)), alignOf(o) === "right");
  return { ...layout, area, top: area.y + (area.h - blockHeight(layout.lines.length, layout.size)) / 2 };
}

const formatted = layoutCache<ShapeObject, PlacedText | null>();

/** The formatted text of `o` in its place, centred in its area from top to bottom, or null when it
 * shows as typed; kept per object. Like plain text it is not cut to the shape. */
export function shapeFormatted(o: ShapeObject, measure: Measure): PlacedText | null {
  if (!o.markdown || !o.text) return null;
  let placed = formatted.get(o);
  if (placed === undefined) {
    const rich = formattedText(o.text);
    const area = textArea(o);
    const face = faceOf(o, o.text);
    const layout = rich && layoutRich(rich, area.w, area.h, textSizeOf(o), fitOf(o), measureIn(measure, face), alignOf(o), o.cutCode);
    placed = layout && { layout, ...face, x: area.x, top: area.y + (area.h - layout.height) / 2 };
    formatted.set(o, placed);
  }
  return placed;
}

const layouts = layoutCache<ShapeObject, ShapeTextLayout>();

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
 * ("Growing with kept proportions"). As long as the fonts are not there, it stays as it is, so that no
 * height from another font is kept; the engine lets it grow afterwards. */
export function grownHeight(o: ShapeObject, measureAny: Measure, source?: string): number {
  const text = source ?? o.text ?? "";
  if (fitOf(o) !== "grow" || text.trim() === "" || !fontsReady()) return o.h;
  const measure = measureIn(measureAny, faceOf(o, text));
  const size = textSizeOf(o);
  const rich = source === undefined && o.markdown ? formattedText(text) : null;
  const heightIn = (area: Box) => (rich ? layoutRich(rich, area.w, area.h, size, "grow", measure, "left", o.cutCode).height : blockHeight(layoutText(text, area.w, area.h, size, "grow", measure).lines.length, size));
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
  return h === o.h ? o : resized(o, { w: widthFor(o)(h), h });
}

/** `o` with the sides `size`, its upper left corner where it is, also at an angle. */
export function resized(o: ShapeObject, size: { w: number; h: number }): ShapeObject {
  return turnedAgain({ ...o, ...size }, middleOf(o), angleOf(o));
}
