// The connect dots around a shape or note and what is added from them (connect-from-dots spec), and the
// connection points that ends of connectors snap to (connectors spec): where they are, and how they
// are drawn. connecting.ts holds what the user does with the dots.
import { connectorGeometry, headsOf, keepGeometry, routeOf } from "../connectorPath";
import { holeOf, isArcLine } from "../arc";
import { isTarget, onEdge, onForm, outlinesIn, STICK_REACH, targetAt, type Target } from "../connectors";
import { isFrame, uncovered, type OnTab } from "../frames";
import { tabsOf } from "../hidden";
import { constrainLine } from "../geometry";
import { Groups } from "../groups";
import { newId } from "../ids";
import { endsOf } from "../lineEnds";
import { NOTE_SIZE } from "../note";
import { PENTAGON } from "../polygon";
import { drawObject } from "../render";
import { guidesOfEnd, snapEnd, type Guide, type SnapTargets } from "../snap";
import { newEndsIn, newFormIn, newTextIn, newTextOn, reconnected, reshaped, type Style } from "../style";
import type { Measure } from "../text";
import { bounds, drawnBounds, outlinePoints, ownBox, type Box } from "../transform";
import { angleOf, boardPlace, middleOf, turnedPlace, upright } from "../turn";
import type { BoardObject, ConnectorObject, FrameObject, NoteObject, ShapeEntry, ShapeObject, TextObject } from "../types";
import { SELECTION_COLOR } from "./handles";
import { snapHints, type KeyHint } from "./keyHints";
import type { Point, ToolContext } from "./tool";

export type Side = "right" | "bottom" | "left" | "top";
/** Where on an object the ends of connectors snap to: a connection point, or its centre. */
type Spot = Side | "centre";
/** What can be added at the end of an arrow drawn to the empty board. */
export type ConnectChoice = "same" | "text" | "note" | ShapeEntry;

const SIDES: readonly Side[] = ["right", "bottom", "left", "top"];
const SPOTS: readonly Spot[] = [...SIDES, "centre"];
/** The middle of a frame is no place on it, nor is that of an arc that is a line or has a hole. */
const spotsOf = (o: Target): readonly Spot[] => (isFrame(o) || (o.type === "shape" && o.shape === "arc" && (isArcLine(o) || holeOf(o) > 0)) ? SIDES : SPOTS);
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
/** Places closer than this, in canvas units, are one. */
const SAME = 1e-6;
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

/** The dots sit around the box, whatever the outline is, and turn with it. */
export function dotsOf(o: Source, zoom: number): Dot[] {
  const gap = DOT_GAP / zoom;
  const { x, y } = middleOf(o);
  return SIDES.map((side) => ({ side, ...boardPlace({ x: x + OUT[side].x * (o.w / 2 + gap), y: y + OUT[side].y * (o.h / 2 + gap) }, o) }));
}

export function dotAt(o: Source, p: Point, zoom: number): Dot | null {
  return dotsOf(o, zoom).find((d) => Math.hypot(d.x - p.x, d.y - p.y) * zoom <= DOT_REACH) ?? null;
}

/** Where a connector meets the outline of `o` on `side`: the outermost point of the outline on the
 * way from the dot to the middle, so that it is on a cloud's bulge and not in the air beside it. Of an arc, whose
 * outline can be missing there, it is the nearest place of what is drawn. The sides are its own ones, which turn
 * with it. */
export function connectionPoint(turned: Target, side: Side, measure: Measure): Point {
  const o = upright(turned);
  return turnedPlace(sidePoint(o, side, measure), middleOf(ownBox(o, measure)), angleOf(turned));
}

function sidePoint(o: Target, side: Side, measure: Measure): Point {
  const b = bounds(o, measure);
  const [cx, cy] = [b.x + b.w / 2, b.y + b.h / 2];
  const across = OUT[side].x !== 0;
  if (o.type === "shape" && o.shape === "arc") return onForm(o, cx + (OUT[side].x * b.w) / 2, cy + (OUT[side].y * b.h) / 2, measure);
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
  return middleOf(ownBox(o, measure));
}

/** What an end at `p` sticks to and where: the connection point or the centre it is close to, else
 * `p` itself. `near` is the object whose points show. */
export interface Stick {
  point: Point;
  target: Target | null;
  near: Target | null;
  spot: Spot | null;
}

/** Whether an end that sticks as `stick` says is drawn at that very place, when Ctrl is held, and not at the
 * outline (connectors spec, "Ends at their place"). */
export const endsExactly = ({ target }: Pick<Stick, "target">, ctrl: boolean): boolean => ctrl && target !== null && !isFrame(target);

/** Whether a frame above `objects[index]`, or its tab, hides `q`, a place on it; at the frame's very edge it still shows. */
const hiddenAt = (objects: readonly BoardObject[], index: number, q: Point, onTab: OnTab): boolean =>
  objects.some((f, i) => i > index && isFrame(f) && ((q.x > f.x + SAME && q.x < f.x + f.w - SAME && q.y > f.y + SAME && q.y < f.y + f.h - SAME) || (q.y < f.y - SAME && onTab(f, q.x, q.y))));

/** The spot nearest to `p` within MAGNET, of whichever object that is not in `without`. Of spots at one
 * place, as the centres of two boxes in each other, that of `on` goes first, then that of the object drawn last. */
function nearestSpot(ctx: ToolContext, p: Point, without: ReadonlySet<string>, on: Target | null, onTab: OnTab): (Stick & { target: Target }) | null {
  const { objects } = ctx.board;
  const reach = MAGNET / ctx.view().zoom;
  let best = Infinity;
  let found: (Stick & { target: Target }) | null = null;
  for (let i = objects.length - 1; i >= 0; i--) {
    const o = objects[i];
    if (!isTarget(o) || without.has(o.id)) continue;
    const b = drawnBounds(o, ctx.measure);
    // No spot is outside the box, and finding them costs an outline.
    if (p.x < b.x - reach || p.x > b.x + b.w + reach || p.y < b.y - reach || p.y > b.y + b.h + reach) continue;
    for (const spot of spotsOf(o)) {
      const point = spotPoint(o, spot, ctx.measure);
      const d = Math.hypot(point.x - p.x, point.y - p.y);
      const first = d < best - SAME || (d <= best + SAME && o === on && found?.target !== on);
      if (d > reach || !first || hiddenAt(objects, i, point, onTab)) continue;
      best = d;
      found = { point, target: o, near: o, spot };
    }
  }
  return found;
}

/** Where the line from `from` to `p`, kept at its angle, meets the edge of `frame` close to `p`;
 * null when it runs beside the edge. */
function alongToEdge(frame: FrameObject, from: Point, p: Point, reach: number): Point | null {
  const [dx, dy] = [p.x - from.x, p.y - from.y];
  const length = Math.hypot(dx, dy);
  if (!length) return null;
  const { x, y, w, h } = frame;
  const inY = (q: Point) => q.y >= y && q.y <= y + h;
  const inX = (q: Point) => q.x >= x && q.x <= x + w;
  const crossings = [
    ...(dx ? [x, x + w].map((at) => ({ x: at, y: p.y + ((at - p.x) * dy) / dx })).filter(inY) : []),
    ...(dy ? [y, y + h].map((at) => ({ x: p.x + ((at - p.y) * dx) / dy, y: at })).filter(inX) : []),
  ];
  const away = (q: Point) => Math.hypot(q.x - p.x, q.y - p.y);
  const near = crossings.filter((q) => away(q) <= reach).sort((a, b) => away(a) - away(b));
  return near[0] ?? null;
}

/** `freely`: to no spot. With `from`, the other end, the line keeps its angle. */
export function stickAt(ctx: ToolContext, p: Point, freely: boolean, skip: ReadonlySet<string> = new Set(), from?: Point): Stick {
  const { zoom } = ctx.view();
  const { objects } = ctx.board;
  const without = new Set([...skip, ...ctx.editing]);
  const onTab = tabsOf(objects, ctx.measure, zoom);
  const at = (reach: number) => targetAt(objects, p.x, p.y, reach / zoom, ctx.measure, without, onTab);
  const target = at(STICK_REACH);
  if (!freely) {
    const nearest = nearestSpot(ctx, p, without, target, onTab);
    if (nearest) return nearest;
    // The name of a frame stands for the edge below it.
    const frame = target ?? uncovered(objects, p.x, p.y, onTab).filter((o) => isFrame(o) && !without.has(o.id) && onTab(o, p.x, p.y)).at(-1);
    if (frame && isFrame(frame)) return { point: onEdge(frame, p.x, p.y), target: frame, near: frame, spot: null };
    return { point: target ? onForm(target, p.x, p.y, ctx.measure) : p, target, near: target ?? at(NEAR), spot: null };
  }
  if (!target || !isFrame(target)) return { point: p, target, near: null, spot: null };
  const point = from ? alongToEdge(target, from, p, (2 * STICK_REACH) / zoom) : onEdge(target, p.x, p.y);
  return { point: point ?? p, target: point && target, near: null, spot: null };
}

/** Where an end that is drawn or dragged goes: what it sticks to, and the lines it lies on when that
 * is nothing. */
export interface Ending extends Stick {
  guides: Guide[];
  /** It ends at that very place and not at the outline. */
  exact: boolean;
}

/** Where the end at `p` of a line from `from` goes: onto what it sticks to, else onto the grid
 * (layout spec). With `shift` the line keeps its angle, and `freely` it snaps to nothing and ends at its
 * very place. */
export function endingAt(ctx: ToolContext, p: Point, from: Point, shift: boolean, freely: boolean, targets: () => SnapTargets, skip: ReadonlySet<string> = new Set()): Ending {
  if (shift) {
    const [dx, dy] = constrainLine(p.x - from.x, p.y - from.y);
    const stick = stickAt(ctx, { x: from.x + dx, y: from.y + dy }, true, skip, from);
    return { ...stick, guides: [], exact: endsExactly(stick, freely) };
  }
  const stick = stickAt(ctx, p, freely, skip);
  if (stick.target || freely) return { ...stick, guides: [], exact: endsExactly(stick, freely) };
  const lines = targets();
  const point = snapEnd(p, lines);
  // The grid can bring it onto something, such as the edge of a frame.
  const { target } = stickAt(ctx, point, true, skip);
  if (target) return { ...stick, point, target, guides: [], exact: false };
  return { ...stick, point, guides: guidesOfEnd(point, lines), exact: false };
}

/** What the keys do that endingAt reads, for an end at `p`: Ctrl as far as there is something to stick or snap to. */
export function endingHints(ctx: ToolContext, p: Point, targets: () => SnapTargets, skip: ReadonlySet<string> = new Set()): KeyHint[] {
  const sticks = ctx.board.objects.some((o) => isTarget(o) && !skip.has(o.id) && !ctx.editing.has(o.id));
  const free = sticks || snapHints({ ...targets(), boxes: [] }, p).length > 0;
  return [{ keys: ["shift"], does: "steps of 45°" }, ...(free ? [{ keys: ["ctrl"], does: "end exactly here" } satisfies KeyHint] : [])];
}

/** A new connector that looks like `look`, the one created last, or as the style says without one. */
export function connectorLike(look: ConnectorObject | null, style: Style, id: string, from: Point, to: Point): ConnectorObject {
  const as = look ?? { color: style.color, width: style.width, textSize: undefined, ...newTextOn("connector", style) };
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
    ...(as.font && { font: as.font }),
    ...(as.textSize !== undefined && { textSize: as.textSize }),
  };
  const heads = look && headsOf(look);
  const how = look && heads ? { startHead: heads.start, endHead: heads.end, dash: look.dash ?? ("solid" as const), route: routeOf(look) } : style.connector;
  return { ...(reconnected(line, how) as ConnectorObject), ...newEndsIn({ ends: look ? endsOf(look) : style.ends }, line) };
}

/** An empty shape or note that looks like `o`, on its own and not faded, with its top left corner at (x, y). */
function blank(o: Source, x: number, y: number): Source {
  const next = { ...o, id: newId(), x, y };
  delete next.groups;
  delete next.opacity;
  delete next.groupOpacity;
  delete next.locked;
  delete next.frame;
  delete next.order;
  if (next.type === "note") next.text = "";
  else delete next.text;
  return next;
}

/** The direction (x, y) of `o` before it turns, on the board. */
const directed = (o: Source, x: number, y: number): Point => turnedPlace({ x, y }, { x: 0, y: 0 }, angleOf(o));

/** The copy a click on the dot at `side` adds: beside `o` and at its angle, slid along until it covers nothing. */
export function copyBeside(o: Source, side: Side, objects: readonly BoardObject[], measure: Measure): Source {
  const out = OUT[side];
  const beside = directed(o, out.x * (o.w + COPY_GAP), out.y * (o.h + COPY_GAP));
  const [x, y] = [o.x + beside.x, o.y + beside.y];
  const around = bounds(o, measure);
  const taken: Box[] = [];
  for (const other of objects) {
    if (other.type === "connector" || other.type === "frame" || other.type === "stroke") continue;
    const b = bounds(other, measure);
    // A large shape around the object, such as a system around its parts, is no obstacle.
    if (b.x <= around.x && b.y <= around.y && b.x + b.w >= around.x + around.w && b.y + b.h >= around.y + around.h) continue;
    taken.push(b);
  }
  const free = (atX: number, atY: number) => {
    const [bx, by] = [around.x + atX - o.x, around.y + atY - o.y];
    return taken.every((b) => bx + around.w + CLEAR <= b.x || b.x + b.w + CLEAR <= bx || by + around.h + CLEAR <= b.y || b.y + b.h + CLEAR <= by);
  };
  const step = directed(o, out.y !== 0 ? o.w + 2 * CLEAR : 0, out.x !== 0 ? o.h + 2 * CLEAR : 0);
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
  const facing: Side = Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? "left" : "right") : dy >= 0 ? "top" : "bottom";
  const object = madeFor(choice, source, style);
  // Its own side that faces the arrow: SIDES go clockwise, as it turns.
  const side = SIDES[(SIDES.indexOf(facing) + 4 - Math.round(angleOf(object) / 90)) % 4];
  const at = connectionPoint(object, side, measure);
  return { object: { ...object, x: object.x + to.x - at.x, y: object.y + to.y - at.y }, side };
}

/** A new polygon in the box of `o`. One with the corners of a rectangle would not look like what was
 * picked. */
const pentagon = (o: ShapeObject): ShapeObject => ({ ...(reshaped(o, "polygon") as ShapeObject), corners: [...PENTAGON] });

function madeFor(choice: ConnectChoice, source: Source, style: Style): Source | TextObject {
  if (choice === "same") return blank(source, 0, 0);
  if (choice === "text") return { id: newId(), type: "text", x: 0, y: 0, text: "", size: style.textSize, color: style.color, ...newTextIn(style) };
  if (choice === "note") {
    if (source.type === "note") return blank(source, 0, 0);
    return { id: newId(), type: "note", x: 0, y: 0, w: NOTE_SIZE, h: NOTE_SIZE, text: "", color: style.noteColor, ...(style.noteMarkdown && { markdown: true as const }), font: style.font };
  }
  if (source.type === "shape") {
    // Another kind is a new shape, which starts upright.
    const made = reshaped(upright(blank(source, 0, 0)), choice) as ShapeObject;
    return choice === "polygon" && source.shape !== "polygon" ? pentagon(made) : made;
  }
  const shape: ShapeObject = { id: newId(), type: "shape", shape: "rect", x: 0, y: 0, w: source.w, h: source.h, color: style.color, width: style.width, ...newTextOn("shape", style), ...newFormIn(style) };
  const made = choice === "polygon" ? pentagon(shape) : (reshaped(shape, choice) as ShapeObject);
  return { ...made, ...newEndsIn(style, made) };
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

/** The connect dots around `o`; the one under the pointer is large, with an arrow in it. */
export function drawDots(c: CanvasRenderingContext2D, o: Source, hovered: Side | null, zoom: number): void {
  const px = 1 / zoom;
  c.save();
  for (const dot of dotsOf(o, zoom)) {
    c.fillStyle = DOT_COLOR;
    c.strokeStyle = "#fff";
    c.lineWidth = 1.5 * px;
    disc(c, dot, (dot.side === hovered ? 9 : 4) * px);
    if (dot.side !== hovered) continue;
    const { x: ux, y: uy } = directed(o, OUT[dot.side].x, OUT[dot.side].y);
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
  for (const spot of spotsOf(stick.near)) {
    c.fillStyle = spot === stick.spot ? SELECTION_COLOR : "#fff";
    disc(c, spotPoint(stick.near, spot, measure), (spot === stick.spot ? 6 : 4) * px);
  }
  c.restore();
}

/** The place an end sticks to: a ring around an end that is drawn there, and a small dot inside the object
 * for one that is drawn at the outline (connectors spec, "Show where an end will stick"). A connection
 * point or the centre is marked by drawPoints. */
export function drawPlace(c: CanvasRenderingContext2D, stick: Stick, exact: boolean, zoom: number): void {
  if (!stick.target || stick.spot || isFrame(stick.target)) return;
  const { x, y } = stick.point;
  c.save();
  c.strokeStyle = SELECTION_COLOR;
  c.fillStyle = SELECTION_COLOR;
  c.lineWidth = 2 / zoom;
  c.beginPath();
  c.arc(x, y, (exact ? 10 : 2.5) / zoom, 0, Math.PI * 2);
  if (exact) c.stroke();
  else c.fill();
  c.restore();
}
