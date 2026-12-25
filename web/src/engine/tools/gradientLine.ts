// The line of a gradient on the board, with a handle at each end (move-and-resize spec, "Set a gradient by its
// handles"): where they are, how they are drawn, and what a drag makes of the shape.
import { between, centred, gradientOf, MAX_SHARE, placeOf, shareOf } from "../gradient";
import { opaque } from "../color";
import { Groups } from "../groups";
import type { Guide } from "../snap";
import type { Measure } from "../text";
import { angleOf, middleOf, turnedPlace } from "../turn";
import type { BoardObject, Gradient, ShapeObject } from "../types";
import { dotsOf } from "./dots";
import { arcHandles, frameCorners, HANDLE_REACH, HANDLE_SIZE, polygonHandles, rotateHandle, sameSpot, SELECTION_COLOR, selectionFrame } from "./handles";
import type { Point } from "./tool";

export type GradientEnd = "from" | "to";
const ENDS: readonly GradientEnd[] = ["from", "to"];

/** The least sides, in screen pixels, of a shape that has these handles: on a smaller one they would leave no place to
 * take it and move it. */
const MIN_SIDES = { short: 4 * HANDLE_REACH, long: 8 * HANDLE_REACH };
/** How far the middle of a handle stays from that of any other, in screen pixels. */
const CLEAR = 2 * HANDLE_REACH + 3;
/** The least length of a line that is dragged, in screen pixels. */
const MIN_LINE = 2 * HANDLE_REACH;
const STEP = 15;

/** The line of a gradient on the board, and where its handles show: at its ends, or where another handle is, so far
 * along the line that both can be taken. */
export interface GradientLine {
  shape: ShapeObject;
  gradient: Gradient;
  ends: Record<GradientEnd, Point>;
  shown: Record<GradientEnd, Point>;
}

const onBoard = (o: ShapeObject, p: Point): Point => turnedPlace(p, middleOf(o), angleOf(o));

/** The line of the only selected object, when that is a shape with a gradient, not locked and not too small. */
export function gradientLine(objects: BoardObject[], selection: ReadonlySet<string>, measure: Measure, zoom: number): GradientLine | null {
  if (selection.size !== 1) return null;
  const shape = objects.find((o) => selection.has(o.id));
  const gradient = shape?.type === "shape" ? gradientOf(shape) : null;
  if (shape?.type !== "shape" || !gradient || new Groups(objects).locked(shape.id)) return null;
  if (Math.min(shape.w, shape.h) * zoom < MIN_SIDES.short || Math.max(shape.w, shape.h) * zoom < MIN_SIDES.long) return null;
  const frame = selectionFrame(objects, selection, measure, zoom);
  const polygon = shape.shape === "polygon" ? polygonHandles(shape, zoom) : { corners: [], sides: [] };
  const others = [
    ...(frame ? [...frameCorners(frame), rotateHandle(frame, zoom)] : []),
    ...[...polygon.corners, ...polygon.sides].map((p) => onBoard(shape, p)),
    ...(shape.shape === "arc" ? arcHandles(shape, zoom) : []),
    ...dotsOf(shape, zoom),
  ];
  const ends = { from: onBoard(shape, placeOf(shape, gradient.from)), to: onBoard(shape, placeOf(shape, gradient.to)) };
  return { shape, gradient, ends, shown: { from: clearOf(others, ends.from, ends.to, zoom), to: clearOf(others, ends.to, ends.from, zoom) } };
}

/** The place nearest to `p` on the way to `other` that is clear of `handles`; `p` itself when there is none in
 * the half of the way that belongs to it. */
function clearOf(handles: readonly Point[], p: Point, other: Point, zoom: number): Point {
  const length = Math.hypot(other.x - p.x, other.y - p.y) * zoom;
  for (let along = 0; along <= (length - CLEAR) / 2; along++) {
    const f = along / length;
    const at = { x: p.x + (other.x - p.x) * f, y: p.y + (other.y - p.y) * f };
    if (handles.every((h) => Math.hypot(h.x - at.x, h.y - at.y) * zoom >= CLEAR)) return at;
  }
  return p;
}

/** The end whose handle is at `p`, the nearer of two. */
export function gradientEndAt(line: GradientLine, p: Point, zoom: number): GradientEnd | null {
  const far = (end: GradientEnd) => Math.hypot(line.shown[end].x - p.x, line.shown[end].y - p.y) * zoom;
  const nearest = far("to") <= far("from") ? "to" : "from";
  return far(nearest) <= HANDLE_REACH ? nearest : null;
}

/** Draws the line, light and dark so that it is seen on any colour, and its handles in the colours they stand for. */
export function drawGradientLine(c: CanvasRenderingContext2D, { shape, gradient, ends, shown }: GradientLine, hot: Point | null, zoom: number): void {
  const px = 1 / zoom;
  const colors = { from: shape.fill!, to: gradient.stops[gradient.stops.length - 1][1] };
  c.save();
  for (const [color, width] of [["#fff", 3], [SELECTION_COLOR, 1]] as const) {
    c.strokeStyle = color;
    c.lineWidth = width * px;
    c.beginPath();
    c.moveTo(ends.from.x, ends.from.y);
    c.lineTo(ends.to.x, ends.to.y);
    c.stroke();
  }
  for (const end of ENDS) {
    const { x, y } = shown[end];
    const radius = HANDLE_SIZE / 2 + (sameSpot(shown[end], hot, zoom) ? 3 : 1);
    for (const [color, r] of [[SELECTION_COLOR, radius + 2], ["#fff", radius + 1], [opaque(colors[end]), radius - 1]] as const) {
      c.fillStyle = color;
      c.beginPath();
      c.arc(x, y, r * px, 0, Math.PI * 2);
      c.fill();
    }
  }
  c.restore();
}

interface Dragged {
  shape: ShapeObject;
  /** The edges and middles of the shape it lines up with. */
  guides: Guide[];
}

/** `original` with the end `end` of its gradient where the pointer is at `p`: a centre with all of its gradient, any
 * other end alone. With `steps` the line keeps to steps of 15°; else the end goes to the edges and middles of
 * the shape within `reach` canvas units. Null where the two ends would be too close. */
export function gradientDragged(original: ShapeObject, end: GradientEnd, p: Point, steps: boolean, reach: number, zoom: number): Dragged | null {
  const g = gradientOf(original);
  if (!g) return null;
  const about = middleOf(original);
  let to = turnedPlace(p, about, -angleOf(original));
  const guides: Guide[] = [];
  const moves = g.kind === "radial" && end === "from";
  const fixed = placeOf(original, g[end === "from" ? "to" : "from"]);
  if (steps && !moves) {
    const [dx, dy] = [to.x - fixed.x, to.y - fixed.y];
    const step = (STEP * Math.PI) / 180;
    const t = Math.round(Math.atan2(dy, dx) / step) * step;
    const length = dx * Math.cos(t) + dy * Math.sin(t);
    to = { x: fixed.x + length * Math.cos(t), y: fixed.y + length * Math.sin(t) };
  } else {
    const { x, y, w, h } = original;
    const near = (at: number, from: number, size: number) => [from, from + size / 2, from + size].find((line) => Math.abs(line - at) <= reach) ?? null;
    const [sx, sy] = [near(to.x, x, w), near(to.y, y, h)];
    to = { x: sx ?? to.x, y: sy ?? to.y };
    if (!angleOf(original)) {
      if (sx !== null) guides.push({ axis: "x", at: sx, from: Math.min(y, to.y), to: Math.max(y + h, to.y) });
      if (sy !== null) guides.push({ axis: "y", at: sy, from: Math.min(x, to.x), to: Math.max(x + w, to.x) });
    }
  }
  if (!moves && Math.hypot(to.x - fixed.x, to.y - fixed.y) * zoom < MIN_LINE) return null;
  const share = shareOf(original, to);
  const next = moves ? centred(g, share.map((s) => Math.min(MAX_SHARE / 2, Math.max(-MAX_SHARE / 2, s))) as [number, number]) : end === "from" ? between(g, share, g.to) : between(g, g.from, share);
  return next && { shape: { ...original, gradient: next }, guides };
}
