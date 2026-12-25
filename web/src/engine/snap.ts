// Snapping (layout spec): what is moved, resized or drawn lines up with the objects around it
// and with the grid. Objects win over the grid, since lining up with a box that is off the grid
// is what the pointer near its edge asks for.
import { holders } from "./frameTree";
import { Groups } from "./groups";
import { FONT_FAMILY, type Measure } from "./text";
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

/** A line shown while something lines up on it: at x or y `at`, from `from` to `to`. With `gap` it is one of
 * several equal gaps, from one box to the next, and shows its length. */
export interface Guide {
  axis: "x" | "y";
  at: number;
  from: number;
  to: number;
  gap?: true;
}

/** A grid as it shows: the side of its squares, and a corner of one. */
export interface GridLines {
  step: number;
  x: number;
  y: number;
}

/** The grids at a point: the squares to round to, the board's or the finest of the frame there,
 * or null for none; and the edges and middles of the frame's columns (x) and rows (y), which pull
 * what comes within `reach` canvas units of them (frames spec, "Snap to columns and rows" and
 * "Snap to the middles of columns and rows"). */
export interface GridsAt {
  squares: GridLines | null;
  lines: { x: readonly BandLine[]; y: readonly BandLine[] };
  reach: number;
  /** The frame there, whose objects are neighbours of what lies in it. */
  frame?: string;
}

/** The box of an object or group to snap to, with the frame it is in. A pen stroke has edges and
 * middles, but is no neighbour to keep a gap to. */
export interface SnapBox extends Box {
  frame?: string;
  stroke?: true;
}

/** What to snap to: the boxes of the objects around, and the grids at a point. A frame that snaps
 * gives its middle and its `area`, as only a larger frame can be around it. */
export interface SnapTargets {
  boxes: SnapBox[];
  grid(x: number, y: number, area?: number): GridsAt;
}

/** `targets` for a frame of `area` in `box`, or for several things in `box` of which the largest frame
 * has that area: the grids around it hold for all of it (frames spec, "Frames snap to the grid around them"). */
export function withGridAround(targets: SnapTargets, box: Box, area: number): SnapTargets {
  const grids = targets.grid(box.x + box.w / 2, box.y + box.h / 2, area);
  return { boxes: targets.boxes, grid: () => grids };
}

/** Whether there is anything to snap to for something at (x, y). */
export function snapsAt(targets: SnapTargets, x: number, y: number): boolean {
  if (targets.boxes.length) return true;
  const { squares, lines } = targets.grid(x, y);
  return squares !== null || lines.x.length > 0 || lines.y.length > 0;
}

/** Edges line up with edges and middles with middles. */
type Kind = "edge" | "middle";
interface Line {
  at: number;
  kind: Kind;
}
/** An edge or the middle of a column or row, which runs across its frame from `from` to `to`. */
export interface BandLine extends Line {
  from: number;
  to: number;
}

/** Places and lengths that differ by less are the same. */
const SAME = 1e-3;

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

/** How far to move `lines` so that the one nearest to a target of its kind lies on it; null when
 * none is within `reach`. */
function toLines(lines: readonly Line[], targets: readonly Line[], reach: number): number | null {
  let best: number | null = null;
  for (const target of targets) {
    for (const line of lines) {
      if (line.kind !== target.kind) continue;
      const by = target.at - line.at;
      if (Math.abs(by) <= reach && (best === null || Math.abs(by) < Math.abs(best))) best = by;
    }
  }
  return best;
}

const toGrid = (at: number, axis: "x" | "y", grid: GridLines | null) => (grid ? Math.round((at - grid[axis]) / grid.step) * grid.step + grid[axis] - at : 0);

/** How far to move `lines` to an object, unless the middle of a column or row is nearer, so that a
 * neighbour slightly off the middle does not keep the next object off it; else to a column or row; null
 * when none is near. */
function toObjectOrBand(lines: readonly Line[], axis: "x" | "y", { boxes }: SnapTargets, grids: GridsAt, reach: number): number | null {
  const object = toLines(lines, boxes.flatMap((b) => linesOf(b, axis)), reach);
  const bands = grids.lines[axis];
  if (object === null) return toLines(lines, bands, grids.reach);
  const middle = toLines(lines.filter((l) => l.kind === "middle"), bands, grids.reach);
  return middle !== null && Math.abs(middle) < Math.abs(object) ? middle : object;
}

/** How far to move `box` further so that it snaps, within `reach` canvas units of an object: to an edge or
 * middle, or to an equal gap that is nearer, else onto the squares. */
export function snapBox(box: Box, targets: SnapTargets, reach: number): { x: number; y: number } {
  const grids = targets.grid(box.x + box.w / 2, box.y + box.h / 2);
  const line = (axis: "x" | "y") => toObjectOrBand(linesOf(box, axis), axis, targets, grids, reach);
  const lines = { x: line("x"), y: line("y") };
  const by = { x: lines.x ?? toGrid(box.x, "x", grids.squares), y: lines.y ?? toGrid(box.y, "y", grids.squares) };
  const beside = neighbours(targets, grids);
  const to = (axis: "x" | "y") => {
    // The neighbours are those beside where it goes in the other direction.
    const across = OTHER[axis];
    const gap = toEqualGap({ ...box, [across]: box[across] + by[across] }, axis, beside, reach);
    const near = lines[axis];
    return gap !== null && (near === null || Math.abs(gap) < Math.abs(near) - SAME) ? gap : by[axis];
  };
  return { x: to("x"), y: to("y") };
}

/** Where the corner (x, y) of something being drawn or resized snaps to. */
export function snapCorner(p: { x: number; y: number }, targets: SnapTargets, reach: number): { x: number; y: number } {
  const grids = targets.grid(p.x, p.y);
  const to = (axis: "x" | "y") => p[axis] + (toObjectOrBand([{ at: p[axis], kind: "edge" }], axis, targets, grids, reach) ?? toGrid(p[axis], axis, grids.squares));
  return { x: to("x"), y: to("y") };
}

/** Where a connector's loose end at `p` snaps to: to the edges and middles of columns and rows
 * and onto the squares, but to no object, since it sticks to those instead. */
export function snapEnd(p: { x: number; y: number }, targets: SnapTargets): { x: number; y: number } {
  const by = snapBox({ ...p, w: 0, h: 0 }, { ...targets, boxes: [] }, 0);
  return { x: p.x + by.x, y: p.y + by.y };
}

/** The line across the frame for each middle of a column or row that the loose end at `p` is on. */
export function guidesOfEnd(p: { x: number; y: number }, targets: SnapTargets): Guide[] {
  return guidesOf({ x: p.x, y: p.y, w: 0, h: 0 }, { ...targets, boxes: [] });
}

const same = (a: Line, b: Line) => a.kind === b.kind && Math.abs(a.at - b.at) < SAME;

/** The lines `box` shares with the objects of `targets`, each as long as the boxes on it reach,
 * and the middles of columns and rows it lies on, across the frame. */
export function guidesOf(box: Box, { boxes, grid }: SnapTargets): Guide[] {
  const guides: Guide[] = [];
  const { lines } = grid(box.x + box.w / 2, box.y + box.h / 2);
  for (const axis of ["x", "y"] as const) {
    const along = OTHER[axis];
    for (const line of linesOf(box, axis)) {
      const on = boxes.filter((b) => linesOf(b, axis).some((l) => same(l, line)));
      if (line.kind === "middle") for (const { at, from, to } of lines[axis].filter((l) => same(l, line))) guides.push({ axis, at, from, to });
      if (on.length === 0) continue;
      const all = [box, ...on];
      guides.push({ axis, at: line.at, from: Math.min(...all.map((b) => b[along])), to: Math.max(...all.map((b) => b[along] + b[SIZE[along]])) });
    }
  }
  return guides;
}

// --- equal gaps -------------------------------------------------------------------------------

/** The boxes that can be neighbours of what lies where `grids` are: those in the same frame. */
const neighbours = ({ boxes }: SnapTargets, { frame }: GridsAt): SnapBox[] => boxes.filter((b) => !b.stroke && b.frame === frame);

const endOf = (box: Box, axis: "x" | "y") => box[axis] + box[SIZE[axis]];

const holds = (outer: Box, inner: Box) => (["x", "y"] as const).every((axis) => outer[axis] <= inner[axis] + SAME && endOf(outer, axis) >= endOf(inner, axis) - SAME);

/** The boxes of `row` next to `box` along `axis`, at most two on each side, from the first to the last
 * with `box` among them, and the gaps between them. A gap with something in it counts as none, NaN; what holds
 * the boxes on both its sides, such as a panel, lies behind them and not between. `slack`: a box that
 * `box` covers by no more is still beside it. */
function chainAround(box: Box, axis: "x" | "y", row: readonly Box[], slack: number): { chain: Box[]; gaps: number[] } {
  // Of two that end at the same place the larger one: the smaller may be a text on it.
  const before = (limit: number) =>
    row.reduce<Box | null>((best, b) => {
      if (endOf(b, axis) > limit) return best;
      const further = best ? endOf(b, axis) - endOf(best, axis) : Infinity;
      return further > SAME || (further > -SAME && b[axis] < best![axis]) ? b : best;
    }, null);
  const after = (limit: number) =>
    row.reduce<Box | null>((best, b) => {
      if (b[axis] < limit) return best;
      const nearer = best ? best[axis] - b[axis] : Infinity;
      return nearer > SAME || (nearer > -SAME && endOf(b, axis) > endOf(best!, axis)) ? b : best;
    }, null);
  const left = before(box[axis] + slack);
  const right = after(endOf(box, axis) - slack);
  const chain = [left && before(left[axis] + SAME), left, box, right, right && after(endOf(right, axis) - SAME)].filter((b) => b !== null);
  const gaps = chain.slice(1).map((b, i) => {
    const a = chain[i];
    const [from, to] = [endOf(a, axis), b[axis]];
    const taken = row.some((c) => c !== a && c !== b && c[axis] < to - SAME && endOf(c, axis) > from + SAME && !(holds(c, a) && holds(c, b)));
    return to - from > SAME && !taken ? to - from : NaN;
  });
  return { chain, gaps };
}

const equal = (a: number, b: number) => Math.abs(a - b) < SAME;

/** Those of `boxes` in one row (x) or column (y) with `box`. */
function rowOf(box: Box, axis: "x" | "y", boxes: readonly Box[]): Box[] {
  const across = OTHER[axis];
  return boxes.filter((b) => b[across] < endOf(box, across) - SAME && endOf(b, across) > box[across] + SAME);
}

/** The gaps along `axis` that `box` makes equal to the one next to it, as lines from box to box. */
function gapsAlong(box: Box, axis: "x" | "y", row: readonly Box[]): Guide[] {
  const { chain, gaps } = chainAround(box, axis, row, SAME);
  // Of two gaps that follow each other, one is always beside `box`.
  const lengths = gaps.filter((g, i) => equal(g, gaps[i + 1]));
  const across = OTHER[axis];
  return gaps.flatMap((g, i) => {
    if (!lengths.some((l) => equal(l, g))) return [];
    const [a, b] = [chain[i], chain[i + 1]];
    // In the middle of what the two have in common across.
    const at = (Math.max(a[across], b[across]) + Math.min(endOf(a, across), endOf(b, across))) / 2;
    return [{ axis: across, at, from: endOf(a, axis), to: b[axis], gap: true as const }];
  });
}

/** How far to move `box` along `axis` so that its gap to a neighbour is the one beside that, or so that it is in
 * the middle between two (layout spec, "Snap to equal gaps"); null when no such place is within `reach`. */
function toEqualGap(box: Box, axis: "x" | "y", boxes: readonly Box[], reach: number): number | null {
  const row = rowOf(box, axis, boxes);
  if (row.length < 2) return null;
  const { chain, gaps } = chainAround(box, axis, row, reach);
  const me = chain.indexOf(box);
  const size = box[SIZE[axis]];
  const [left, right] = [chain[me - 1], chain[me + 1]];
  const places: number[] = [];
  if (me === 2) places.push(endOf(left, axis) + gaps[0]);
  if (chain.length - me === 3) places.push(right[axis] - gaps[me + 1] - size);
  if (left && right) places.push((endOf(left, axis) + right[axis] - size) / 2);
  const near = places
    .map((at) => at - box[axis])
    .filter((by) => Math.abs(by) <= reach && gapsAlong({ ...box, [axis]: box[axis] + by }, axis, row).length > 0);
  return near.length ? near.reduce((best, by) => (Math.abs(by) < Math.abs(best) ? by : best)) : null;
}

/** The equal gaps `box` lies at among the objects of `targets`, across and down. */
export function equalGaps(box: Box, targets: SnapTargets): Guide[] {
  const boxes = neighbours(targets, targets.grid(box.x + box.w / 2, box.y + box.h / 2));
  return (["x", "y"] as const).flatMap((axis) => gapsAlong(box, axis, rowOf(box, axis, boxes)));
}

/**
 * The boxes things snap to: each object or group in `area` that has none of `moving`.
 * Connectors are left out, and so are pen strokes less than `minStroke` wide or high, or every
 * letter of handwriting would pull; locked objects are in, as a screenshot is worth lining up
 * with. With something picked inside a group, the other members count one by one.
 */
export function snapBoxes(objects: readonly BoardObject[], moving: ReadonlySet<string>, area: Box, minStroke: number, measure: Measure): SnapBox[] {
  const groups = new Groups(objects);
  const held = holders(objects);
  const context = groups.context(moving);
  const byId = new Map(objects.map((o) => [o.id, o] as [string, BoardObject]));
  const seen = new Set<string>();
  const out: SnapBox[] = [];
  for (const o of objects) {
    if (moving.has(o.id) || seen.has(o.id)) continue;
    const unit = groups.unit(o.id, context);
    for (const id of unit) seen.add(id);
    if ([...unit].some((id) => moving.has(id))) continue;
    if (unit.size === 1 && o.type === "connector") continue;
    const box = boundsOf([...unit].map((id) => byId.get(id)!), measure)!;
    const stroke = unit.size === 1 && o.type === "stroke";
    if (stroke && Math.min(box.w, box.h) < minStroke) continue;
    const frame = held.get(o.id);
    if (box.x <= area.x + area.w && box.x + box.w >= area.x && box.y <= area.y + area.h && box.y + box.h >= area.y) out.push({ ...box, ...(frame !== undefined && { frame }), ...(stroke && { stroke }) });
  }
  return out;
}

const GUIDE_COLOR = "#e64980";
/** Half the bar at each end of the line of an equal gap, and the size of its number, in screen pixels. */
const GAP_BAR = 4;
const GAP_TEXT = 11;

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
  drawGaps(ctx, guides.filter((g) => g.gap), 1 / zoom);
  ctx.restore();
}

/** A bar at each end of the lines of equal gaps, and their length beside them; `px` is one screen pixel. */
function drawGaps(ctx: CanvasRenderingContext2D, gaps: readonly Guide[], px: number): void {
  if (gaps.length === 0) return;
  ctx.beginPath();
  for (const { axis, at, from, to } of gaps) {
    for (const end of [from, to]) {
      ctx.moveTo(...(axis === "x" ? ([at - GAP_BAR * px, end] as const) : ([end, at - GAP_BAR * px] as const)));
      ctx.lineTo(...(axis === "x" ? ([at + GAP_BAR * px, end] as const) : ([end, at + GAP_BAR * px] as const)));
    }
  }
  ctx.stroke();
  ctx.font = `${GAP_TEXT * px}px ${FONT_FAMILY}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const h = (GAP_TEXT + 5) * px;
  for (const { axis, at, from, to } of gaps) {
    const words = String(Math.round((to - from) * 10) / 10);
    const w = ctx.measureText(words).width + 8 * px;
    const middle = (from + to) / 2;
    // Below a line across and to the right of one down, where the line stays free.
    const [x, y] = axis === "x" ? [at + (GAP_BAR + 3) * px + w / 2, middle] : [middle, at + (GAP_BAR + 3) * px + h / 2];
    ctx.fillStyle = GUIDE_COLOR;
    ctx.fillRect(x - w / 2, y - h / 2, w, h);
    ctx.fillStyle = "#fff";
    ctx.fillText(words, x, y + 0.5 * px);
  }
}

const GRID_COLOR = "#dcdcdc";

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
