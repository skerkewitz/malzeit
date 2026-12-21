// Snapping (layout spec): what is moved, resized or drawn lines up with the objects around it
// and with the grid. Objects win over the grid, since lining up with a box that is off the grid
// is what the pointer near its edge asks for.
import { Groups } from "./groups";
import type { Measure } from "./text";
import { boundsOf, type Box } from "./transform";
import type { BoardObject } from "./types";

/** Within this many screen pixels an edge or middle lines up with another. */
export const SNAP_REACH = 6;
/** A pen stroke at least this many screen pixels wide and high is something to snap to: a drawn
 * circle is, a letter of handwriting is not. */
export const MIN_STROKE_TARGET = 40;
/** The least the side of the grid's squares takes on screen, in pixels. */
const MIN_GRID_PIXELS = 10;

/** The side of the squares shown at `zoom` for a grid of `step`: doubled until they are large
 * enough to see, so that things snap to the lines on screen and to no others. */
export function gridStep(step: number, zoom: number): number {
  while (step * zoom < MIN_GRID_PIXELS) step *= 2;
  return step;
}

/** A line shown while something lines up on it: at x or y `at`, from `from` to `to`. */
export interface Guide {
  axis: "x" | "y";
  at: number;
  from: number;
  to: number;
}

/** A grid as it shows: the side of its squares, and a corner of one. */
export interface GridLines {
  step: number;
  x: number;
  y: number;
}

/** The grids at a point: the squares to round to, the board's or the finest of the frame there,
 * or null for none; and the edges of the frame's columns (x) and rows (y), which pull what comes
 * within `reach` canvas units of them (frames spec, "Snap to columns and rows"). */
export interface GridsAt {
  squares: GridLines | null;
  lines: { x: readonly number[]; y: readonly number[] };
  reach: number;
}

/** What to snap to: the boxes of the objects around, and the grids at a point. */
export interface SnapTargets {
  boxes: Box[];
  grid(x: number, y: number): GridsAt;
}

/** Edges line up with edges and middles with middles. */
type Kind = "edge" | "middle";
interface Line {
  at: number;
  kind: Kind;
}

const SIZE = { x: "w", y: "h" } as const;
const OTHER = { x: "y", y: "x" } as const;

function linesOf(box: Box, axis: "x" | "y"): Line[] {
  const [from, size] = [box[axis], box[SIZE[axis]]];
  return [
    { at: from, kind: "edge" },
    { at: from + size / 2, kind: "middle" },
    { at: from + size, kind: "edge" },
  ];
}

/** How far to move `lines` so that the one nearest to a line of `boxes` lies on it; null when
 * none is within `reach`. */
function toObjects(lines: Line[], boxes: readonly Box[], axis: "x" | "y", reach: number): number | null {
  let best: number | null = null;
  for (const box of boxes) {
    for (const target of linesOf(box, axis)) {
      for (const line of lines) {
        if (line.kind !== target.kind) continue;
        const by = target.at - line.at;
        if (Math.abs(by) <= reach && (best === null || Math.abs(by) < Math.abs(best))) best = by;
      }
    }
  }
  return best;
}

const toGrid = (at: number, axis: "x" | "y", grid: GridLines | null) => (grid ? Math.round((at - grid[axis]) / grid.step) * grid.step + grid[axis] - at : 0);

/** How far to move the edges `at` so that the one nearest to a column or row edge lies on it;
 * null when none is within the grids' reach. */
function toBands(at: readonly number[], axis: "x" | "y", grids: GridsAt): number | null {
  let best: number | null = null;
  for (const line of grids.lines[axis]) {
    for (const a of at) {
      const by = line - a;
      if (Math.abs(by) <= grids.reach && (best === null || Math.abs(by) < Math.abs(best))) best = by;
    }
  }
  return best;
}

/** How far to move `box` further so that it snaps, within `reach` canvas units of an object:
 * to an object, else to a column or row, else onto the squares. */
export function snapBox(box: Box, targets: SnapTargets, reach: number): { x: number; y: number } {
  const grids = targets.grid(box.x + box.w / 2, box.y + box.h / 2);
  const by = (axis: "x" | "y") =>
    toObjects(linesOf(box, axis), targets.boxes, axis, reach) ?? toBands([box[axis], box[axis] + box[SIZE[axis]]], axis, grids) ?? toGrid(box[axis], axis, grids.squares);
  return { x: by("x"), y: by("y") };
}

/** Where the corner (x, y) of something being drawn or resized snaps to. */
export function snapCorner(p: { x: number; y: number }, targets: SnapTargets, reach: number): { x: number; y: number } {
  const grids = targets.grid(p.x, p.y);
  const to = (axis: "x" | "y") =>
    p[axis] + (toObjects([{ at: p[axis], kind: "edge" }], targets.boxes, axis, reach) ?? toBands([p[axis]], axis, grids) ?? toGrid(p[axis], axis, grids.squares));
  return { x: to("x"), y: to("y") };
}

/** The lines `box` shares with `boxes`, each as long as the boxes on it reach. */
export function guidesOf(box: Box, boxes: readonly Box[]): Guide[] {
  const guides: Guide[] = [];
  for (const axis of ["x", "y"] as const) {
    const along = OTHER[axis];
    for (const line of linesOf(box, axis)) {
      const on = boxes.filter((b) => linesOf(b, axis).some((l) => l.kind === line.kind && Math.abs(l.at - line.at) < 1e-3));
      if (on.length === 0) continue;
      const all = [box, ...on];
      guides.push({ axis, at: line.at, from: Math.min(...all.map((b) => b[along])), to: Math.max(...all.map((b) => b[along] + b[SIZE[along]])) });
    }
  }
  return guides;
}

/**
 * The boxes things snap to: each object or group in `area` that has none of `moving`.
 * Connectors are left out, and so are pen strokes less than `minStroke` wide or high, or every
 * letter of handwriting would pull; locked objects are in, as a screenshot is worth lining up
 * with. With something picked inside a group, the other members count one by one.
 */
export function snapBoxes(objects: readonly BoardObject[], moving: ReadonlySet<string>, area: Box, minStroke: number, measure: Measure): Box[] {
  const groups = new Groups(objects);
  const context = groups.context(moving);
  const byId = new Map(objects.map((o) => [o.id, o] as [string, BoardObject]));
  const seen = new Set<string>();
  const out: Box[] = [];
  for (const o of objects) {
    if (moving.has(o.id) || seen.has(o.id)) continue;
    const unit = groups.unit(o.id, context);
    for (const id of unit) seen.add(id);
    if ([...unit].some((id) => moving.has(id))) continue;
    if (unit.size === 1 && o.type === "connector") continue;
    const box = boundsOf([...unit].map((id) => byId.get(id)!), measure)!;
    if (unit.size === 1 && o.type === "stroke" && Math.min(box.w, box.h) < minStroke) continue;
    if (box.x <= area.x + area.w && box.x + box.w >= area.x && box.y <= area.y + area.h && box.y + box.h >= area.y) out.push(box);
  }
  return out;
}

const GUIDE_COLOR = "#e64980";

export function drawGuides(ctx: CanvasRenderingContext2D, guides: readonly Guide[], zoom: number): void {
  if (guides.length === 0) return;
  ctx.save();
  ctx.strokeStyle = GUIDE_COLOR;
  ctx.lineWidth = 1 / zoom;
  ctx.beginPath();
  for (const { axis, at, from, to } of guides) {
    ctx.moveTo(...(axis === "x" ? ([at, from] as const) : ([from, at] as const)));
    ctx.lineTo(...(axis === "x" ? ([at, to] as const) : ([to, at] as const)));
  }
  ctx.stroke();
  ctx.restore();
}

const GRID_COLOR = "#e9ecef";

/** Draws the grid over `area`, one device pixel thin, in the board's grey or in `color` at
 * `opacity`, as a frame's grid of squares is. */
export function drawGrid(ctx: CanvasRenderingContext2D, area: Box, { step, x: left, y: top }: GridLines, zoom: number, dpr: number, color = GRID_COLOR, opacity = 1): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.globalAlpha = opacity;
  ctx.lineWidth = 1 / (zoom * dpr);
  ctx.beginPath();
  for (let x = left + Math.ceil((area.x - left) / step) * step; x <= area.x + area.w; x += step) {
    ctx.moveTo(x, area.y);
    ctx.lineTo(x, area.y + area.h);
  }
  for (let y = top + Math.ceil((area.y - top) / step) * step; y <= area.y + area.h; y += step) {
    ctx.moveTo(area.x, y);
    ctx.lineTo(area.x + area.w, y);
  }
  ctx.stroke();
  ctx.restore();
}
