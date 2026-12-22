// The dots around a shape or note and what is added from them (connect-from-dots spec), and the
// connection points that ends of connectors snap to (connectors spec): where they are, and how they
// are drawn. connecting.ts holds what the user does with the dots.
import { connectorGeometry, headsOf, keepGeometry, routeOf } from "../connectorPath";
import { outlinesIn, STICK_REACH, targetAt, type Target } from "../connectors";
import { Groups } from "../groups";
import { newId } from "../ids";
import { NOTE_SIZE } from "../note";
import { drawObject } from "../render";
import { reconnected, reshaped, type Style } from "../style";
import type { Measure } from "../text";
import { bounds, outlinePoints, type Box } from "../transform";
import type { BoardObject, ConnectorObject, NoteObject, ShapeEntry, ShapeObject, TextObject } from "../types";
import { SELECTION_COLOR } from "./handles";
import type { Point, ToolContext } from "./tool";

export type Side = "right" | "bottom" | "left" | "top";
/** Where on an object the ends of connectors snap to: a connection point, or its centre. */
type Spot = Side | "centre";
/** What can be added at the end of an arrow drawn to the empty board. */
export type ConnectChoice = "same" | "text" | "note" | ShapeEntry;

const SIDES: readonly Side[] = ["right", "bottom", "left", "top"];
const SPOTS: readonly Spot[] = [...SIDES, "centre"];
const OUT: Record<Side, Point> = { right: { x: 1, y: 0 }, bottom: { x: 0, y: 1 }, left: { x: -1, y: 0 }, top: { x: 0, y: -1 } };

/** From the object's box to a dot, how near a press takes it, and the smallest side of an object
 * that shows dots, all in screen pixels. */
const DOT_GAP = 18;
const DOT_REACH = 9;
const DOT_MIN = 24;
/** Not the frame's blue, so that the dots do not look like its handles. */
const DOT_COLOR = "#4c6ef5";
/** Within this many screen pixels of a connection point or the centre an end goes there, and within
 * NEAR of an object they show. */
const MAGNET = 12;
const NEAR = 24;
/** From an object to its copy, and what a copy keeps clear of others, in canvas units. */
const COPY_GAP = 100;
const CLEAR = 20;

export type Source = ShapeObject | NoteObject;

export interface Dot extends Point {
  side: Side;
}

/** The selected shape or note that shows dots: the only selected object, not locked, not tiny. */
export function dotSource(objects: readonly BoardObject[], selection: ReadonlySet<string>, zoom: number): Source | null {
  if (selection.size !== 1) return null;
  const only = objects.find((o) => selection.has(o.id));
  if (only?.type !== "shape" && only?.type !== "note") return null;
  if (Math.min(only.w, only.h) * zoom < DOT_MIN || new Groups([...objects]).locked(only.id)) return null;
  return only;
}

/** The dots sit around the box, whatever the outline is. */
export function dotsOf(o: Source, zoom: number): Dot[] {
  const gap = DOT_GAP / zoom;
  return SIDES.map((side) => ({
    side,
    x: o.x + o.w / 2 + OUT[side].x * (o.w / 2 + gap),
    y: o.y + o.h / 2 + OUT[side].y * (o.h / 2 + gap),
  }));
}

export function dotAt(o: Source, p: Point, zoom: number): Dot | null {
  return dotsOf(o, zoom).find((d) => Math.hypot(d.x - p.x, d.y - p.y) * zoom <= DOT_REACH) ?? null;
}

/** Where a connector meets the outline of `o` on `side`: the outermost point of the outline on the
 * way from the dot to the middle, so that it is on a cloud's bulge and not in the air beside it. */
export function connectionPoint(o: Target, side: Side, measure: Measure): Point {
  const b = bounds(o, measure);
  const [cx, cy] = [b.x + b.w / 2, b.y + b.h / 2];
  const across = OUT[side].x !== 0;
  const loop = outlinePoints(o, measure);
  const found: number[] = [];
  for (let i = 0; i + 1 < loop.length; i += 2) {
    const j = (i + 2) % loop.length;
    // Each corner as its place across the way and along it.
    const [a, b0, c, d] = across ? [loop[i + 1], loop[i], loop[j + 1], loop[j]] : [loop[i], loop[i + 1], loop[j], loop[j + 1]];
    const at = across ? cy : cx;
    if (at < Math.min(a, c) || at > Math.max(a, c)) continue;
    if (a === c) found.push(b0, d);
    else found.push(b0 + ((d - b0) * (at - a)) / (c - a));
  }
  const out = across ? OUT[side].x : OUT[side].y;
  if (!found.length) return { x: cx + (OUT[side].x * b.w) / 2, y: cy + (OUT[side].y * b.h) / 2 };
  const edge = out > 0 ? Math.max(...found) : Math.min(...found);
  return across ? { x: edge, y: cy } : { x: cx, y: edge };
}

function spotPoint(o: Target, spot: Spot, measure: Measure): Point {
  if (spot !== "centre") return connectionPoint(o, spot, measure);
  const b = bounds(o, measure);
  return { x: b.x + b.w / 2, y: b.y + b.h / 2 };
}

/** What an end at `p` sticks to and where: the connection point or the centre it is close to, else
 * `p` itself. `near` is the object whose points show. */
export interface Stick {
  point: Point;
  target: Target | null;
  near: Target | null;
  spot: Spot | null;
}

export function stickAt(ctx: ToolContext, p: Point, freely: boolean, skip: ReadonlySet<string> = new Set()): Stick {
  const { zoom } = ctx.view();
  const without = new Set([...skip, ...ctx.editing]);
  const at = (reach: number) => targetAt(ctx.board.objects, p.x, p.y, reach / zoom, ctx.measure, without);
  const target = at(STICK_REACH);
  const near = freely ? null : (target ?? at(NEAR));
  if (near) {
    let best = MAGNET;
    let spot: Spot | null = null;
    for (const s of SPOTS) {
      const q = spotPoint(near, s, ctx.measure);
      const d = Math.hypot(q.x - p.x, q.y - p.y) * zoom;
      if (d <= best) [best, spot] = [d, s];
    }
    if (spot) return { point: spotPoint(near, spot, ctx.measure), target: near, near, spot };
  }
  return { point: p, target, near, spot: null };
}

/** A new connector that looks like `look`, the one created last, or as the style says without one. */
export function connectorLike(look: ConnectorObject | null, style: Style, id: string, from: Point, to: Point): ConnectorObject {
  const as = look ?? { color: style.color, width: style.width, markdown: style.textMarkdown || undefined, textSize: undefined };
  const line: ConnectorObject = {
    id,
    type: "connector",
    x1: from.x,
    y1: from.y,
    x2: to.x,
    y2: to.y,
    color: as.color,
    width: as.width,
    ...(as.markdown && { markdown: true as const }),
    ...(as.textSize !== undefined && { textSize: as.textSize }),
  };
  const heads = look && headsOf(look);
  const how = look && heads ? { startHead: heads.start, endHead: heads.end, dash: look.dash ?? ("solid" as const), route: routeOf(look) } : style.connector;
  return reconnected(line, how) as ConnectorObject;
}

/** An empty shape or note that looks like `o`, on its own, with its top left corner at (x, y). */
function blank(o: Source, x: number, y: number): Source {
  const next = { ...o, id: newId(), x, y };
  delete next.groups;
  delete next.locked;
  delete next.frame;
  delete next.order;
  if (next.type === "note") next.text = "";
  else delete next.text;
  return next;
}

/** The copy a click on the dot at `side` adds: beside `o`, slid along until it covers nothing. */
export function copyBeside(o: Source, side: Side, objects: readonly BoardObject[], measure: Measure): Source {
  const out = OUT[side];
  const x = o.x + out.x * (o.w + COPY_GAP);
  const y = o.y + out.y * (o.h + COPY_GAP);
  const taken: Box[] = [];
  for (const other of objects) {
    if (other.type === "connector" || other.type === "frame" || other.type === "stroke") continue;
    const b = bounds(other, measure);
    // A large shape around the object, such as a system around its parts, is no obstacle.
    if (b.x <= o.x && b.y <= o.y && b.x + b.w >= o.x + o.w && b.y + b.h >= o.y + o.h) continue;
    taken.push(b);
  }
  const free = (bx: number, by: number) => taken.every((b) => bx + o.w + CLEAR <= b.x || b.x + b.w + CLEAR <= bx || by + o.h + CLEAR <= b.y || b.y + b.h + CLEAR <= by);
  const step = { x: out.y !== 0 ? o.w + 2 * CLEAR : 0, y: out.x !== 0 ? o.h + 2 * CLEAR : 0 };
  for (let i = 0; i < 60; i++) {
    // 0, 1, -1, 2, -2, ...: to either side in turn, so that branches spread evenly.
    const k = i % 2 ? (i + 1) / 2 : -i / 2;
    if (free(x + k * step.x, y + k * step.y)) return blank(o, x + k * step.x, y + k * step.y);
  }
  return blank(o, x, y);
}

const OPPOSITE: Record<Side, Side> = { right: "left", left: "right", top: "bottom", bottom: "top" };
export const opposite = (side: Side): Side => OPPOSITE[side];

/** What `choice` adds at the end `to` of an arrow from `from`, and the side the arrow meets it on. */
export function addedAt(choice: ConnectChoice, source: Source, from: Point, to: Point, style: Style, measure: Measure): { object: Source | TextObject; side: Side } {
  const [dx, dy] = [to.x - from.x, to.y - from.y];
  const side: Side = Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? "left" : "right") : dy >= 0 ? "top" : "bottom";
  const object = madeFor(choice, source, style);
  const at = connectionPoint(object, side, measure);
  return { object: { ...object, x: object.x + to.x - at.x, y: object.y + to.y - at.y }, side };
}

function madeFor(choice: ConnectChoice, source: Source, style: Style): Source | TextObject {
  if (choice === "same") return blank(source, 0, 0);
  if (choice === "text") return { id: newId(), type: "text", x: 0, y: 0, text: "", size: style.textSize, color: style.color, ...(style.textMarkdown && { markdown: true as const }) };
  if (choice === "note") {
    if (source.type === "note") return blank(source, 0, 0);
    return { id: newId(), type: "note", x: 0, y: 0, w: NOTE_SIZE, h: NOTE_SIZE, text: "", color: style.noteColor, ...(style.noteMarkdown && { markdown: true as const }) };
  }
  if (source.type === "shape") return reshaped(blank(source, 0, 0), choice) as ShapeObject;
  const shape: ShapeObject = { id: newId(), type: "shape", shape: "rect", x: 0, y: 0, w: source.w, h: source.h, color: style.color, width: style.width };
  if (style.fill !== null) shape.fill = style.fill;
  if (style.outline !== "solid") shape.outline = style.outline;
  if (style.textMarkdown) shape.markdown = true;
  return reshaped(shape, choice) as ShapeObject;
}

// --- drawing ----------------------------------------------------------------------------

/** Draws `line`, which is not on the board, cut at the outlines of what it sticks to in `objects`. */
export function drawLine(c: CanvasRenderingContext2D, line: ConnectorObject, objects: readonly BoardObject[], measure: Measure): void {
  keepGeometry(line, connectorGeometry(line, outlinesIn(line, objects, measure)));
  drawObject(c, line, measure);
}

function disc(c: CanvasRenderingContext2D, p: Point, r: number): void {
  c.beginPath();
  c.arc(p.x, p.y, r, 0, Math.PI * 2);
  c.fill();
  c.stroke();
}

/** The dots around `o`; the one under the pointer is large, with an arrow in it. */
export function drawDots(c: CanvasRenderingContext2D, o: Source, hovered: Side | null, zoom: number): void {
  const px = 1 / zoom;
  c.save();
  for (const dot of dotsOf(o, zoom)) {
    c.fillStyle = DOT_COLOR;
    c.strokeStyle = "#fff";
    c.lineWidth = 1.5 * px;
    disc(c, dot, (dot.side === hovered ? 9 : 4) * px);
    if (dot.side !== hovered) continue;
    const { x: ux, y: uy } = OUT[dot.side];
    const at = (along: number, beside: number): [number, number] => [dot.x + (ux * along - uy * beside) * px, dot.y + (uy * along + ux * beside) * px];
    c.lineCap = "round";
    c.lineJoin = "round";
    c.beginPath();
    c.moveTo(...at(-4, 0));
    c.lineTo(...at(4, 0));
    c.moveTo(...at(1, -3));
    c.lineTo(...at(4, 0));
    c.lineTo(...at(1, 3));
    c.stroke();
  }
  c.restore();
}

/** The connection points and the centre of the object an end is near, the one it goes to filled. */
export function drawPoints(c: CanvasRenderingContext2D, stick: Stick, measure: Measure, zoom: number): void {
  if (!stick.near) return;
  const px = 1 / zoom;
  c.save();
  c.lineWidth = 2 * px;
  c.strokeStyle = SELECTION_COLOR;
  for (const spot of SPOTS) {
    c.fillStyle = spot === stick.spot ? SELECTION_COLOR : "#fff";
    disc(c, spotPoint(stick.near, spot, measure), (spot === stick.spot ? 6 : 4) * px);
  }
  c.restore();
}
