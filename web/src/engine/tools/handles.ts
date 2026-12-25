// How the selection shows and where its handles are (selection spec). Sizes are in screen
// pixels, starting values for the owner's test (design of add-selection).
import { endOf, placeAt, startOf } from "../arc";
import { connectorTexts, inBox } from "../connectorText";
import { connectorGeometry, controlPoints, elbowHandles, segmentHandles, type ElbowHandle, type SegmentHandle } from "../connectorPath";
import { outlinesIn } from "../connectors";
import { Groups } from "../groups";
import { cornerPoints, MAX_CORNERS, middleOfSide, type CornerPoint } from "../polygon";
import { FONT_FAMILY, type Measure } from "../text";
import { canRotate } from "../rotate";
import { askewAlone } from "../dragged";
import { boundsOf, outlinePoints, ownBox, type Box } from "../transform";
import { angleOf, boardPlace } from "../turn";
import type { BoardObject, ConnectorObject, ShapeObject, TextObject } from "../types";
import type { Point } from "./tool";

export const SELECTION_COLOR = "#1971c2";
/** Gap between an object and its frame. */
export const FRAME_GAP = 4;
/** The same for a single polygon or arc, so that the handles of its frame are clear of those on its outline. */
const POLYGON_GAP = 12;
export const HANDLE_SIZE = 8;
/** How many screen pixels further out the handle under the pointer reaches. */
const HOT_GROWS = 2;
/** How far from a handle's middle a press still grabs it. */
export const HANDLE_REACH = 6;
/** The same for the rotate handle, which has nothing beside it. */
export const ROTATE_REACH = 9;
/** The same for the ends of a line: about the size of a head, so that a press on the head takes the end. */
export const END_REACH = 12;
/** From the selection border to the middle of the rotate handle. */
const ROTATE_GAP = 20;
/** The same from the box of a single shape, beyond the connect dot above it (dots.ts). */
const ROTATE_GAP_SHAPE = 42;
/** The smallest side a resized selection, or a cropped picture, keeps, in screen pixels. A typed size, or a
 * drag at another zoom, can have made it smaller. */
export const MIN_SIZE = 8;
/** The shortest drawn segment of a connector, or side of a polygon, that shows a handle in its middle
 * (move-and-resize spec, "Where a connector's handles sit" and "Shape a polygon by its corners"). */
export const MIN_SEGMENT_HANDLE = 32;

/** A handle, and where it shows: at its place, or just below the text that covers that
 * (move-and-resize spec, "Where a connector's handles sit"). */
type Shown<T> = T & { shown: Point };

/** The handles of a single selected connector besides its ends: its control points, the
 * segment handles long enough to show, and those of an elbow's segments. */
export interface ConnectorHandles {
  points: Shown<Point>[];
  segments: Shown<SegmentHandle>[];
  elbow: Shown<ElbowHandle>[];
}

/** Where the handles of the two ends of `line` are: at the ends, but for one that sticks further in, such as
 * at the centre of a circle, where the line is seen to end. */
export function endHandles(line: ConnectorObject, objects: BoardObject[], measure: Measure, zoom: number): [Point, Point] {
  const ends: [Point, Point] = [{ x: line.x1, y: line.y1 }, { x: line.x2, y: line.y2 }];
  if (!line.start && !line.end) return ends;
  const { path } = connectorGeometry(line, outlinesIn(line, objects, measure));
  const seen: [Point, Point] = [{ x: path[0], y: path[1] }, { x: path[path.length - 2], y: path[path.length - 1] }];
  const stuck = [line.start, line.end];
  return ends.map((end, i) => (stuck[i] && Math.hypot(end.x - seen[i].x, end.y - seen[i].y) * zoom > HANDLE_REACH ? seen[i] : end)) as [Point, Point];
}

export function connectorHandles(line: ConnectorObject, objects: BoardObject[], measure: Measure, zoom: number): ConnectorHandles {
  const outlines = outlinesIn(line, objects, measure);
  const { labels } = connectorTexts(line, measure);
  const clear = <T extends Point>(h: T): Shown<T> => {
    const over = labels.find((l) => inBox(widen(l.box, HANDLE_REACH, zoom), h));
    // Two pixels off the text, so that a press on the text is never one on the handle.
    return { ...h, shown: over ? { x: h.x, y: over.box.y + over.box.h + (HANDLE_REACH + 2) / zoom } : { x: h.x, y: h.y } };
  };
  return {
    points: controlPoints(line).map(clear),
    segments: segmentHandles(line, outlines).filter((h) => h.length * zoom >= MIN_SEGMENT_HANDLE).map(clear),
    // An inner segment of an elbow keeps its handle however short it is: it has no other.
    elbow: elbowHandles(line, outlines).filter((h) => !h.adds || h.length * zoom >= MIN_SEGMENT_HANDLE).map(clear),
  };
}

export function selectedObjects(objects: BoardObject[], selection: ReadonlySet<string>): BoardObject[] {
  return objects.filter((o) => selection.has(o.id));
}

/** The selected line or arrow when it is the only selected object and not locked, else null. */
export function singleLine(objects: BoardObject[], selection: ReadonlySet<string>): ConnectorObject | null {
  if (selection.size !== 1) return null;
  const only = objects.find((o) => selection.has(o.id));
  return only?.type === "connector" && !only.locked ? only : null;
}

/** The side of a text's frame that sets its width. */
export type TextSide = "left" | "right";
/** The lowest frame, in screen pixels, that has handles at its sides: they stay clear of the corners'. */
const MIN_SIDE = 4 * HANDLE_REACH;

/** The sides of the frame that set the width of the only selected object, when that is a text that is not
 * locked (move-and-resize spec, "The sides of a text"): each as the middle of its line; none on a frame too
 * low for them. */
export function textSides(objects: BoardObject[], selection: Set<string>, measure: Measure, zoom: number): { text: TextObject; frame: TurnedBox; sides: Record<TextSide, Point> } | null {
  if (selection.size !== 1) return null;
  const text = objects.find((o) => selection.has(o.id));
  if (text?.type !== "text" || text.locked) return null;
  // Its own box, also on its side: the lines run from its left to its right.
  const frame = { ...widen(ownBox(text, measure), FRAME_GAP, zoom), angle: angleOf(text) };
  if (frame.h * zoom < MIN_SIDE) return null;
  const y = frame.y + frame.h / 2;
  return { text, frame, sides: { left: boardPlace({ x: frame.x, y }, frame), right: boardPlace({ x: frame.x + frame.w, y }, frame) } };
}

/** The selected polygon when it is the only selected object and not locked, else null. */
export function singlePolygon(objects: BoardObject[], selection: ReadonlySet<string>): ShapeObject | null {
  if (selection.size !== 1) return null;
  const only = objects.find((o) => selection.has(o.id));
  return only?.type === "shape" && only.shape === "polygon" && !new Groups(objects).locked(only.id) ? only : null;
}

/** The handles of a polygon besides those of its frame: on its corners, and in the middle of each side
 * that is long enough, on its curve, where a drag adds a corner after the corner `side`. A polygon smaller than a drag allows
 * has only those of its frame, as its corners' would leave no place to take it and move it. All are where they are
 * before it turns. */
export function polygonHandles(o: ShapeObject, zoom: number): { corners: CornerPoint[]; sides: (CornerPoint & { side: number })[] } {
  if (Math.max(o.w, o.h) * zoom < MIN_SIZE) return { corners: [], sides: [] };
  const corners = cornerPoints(o);
  const sides = corners.flatMap((a, side) => {
    const b = corners[(side + 1) % corners.length];
    return Math.hypot(b.x - a.x, b.y - a.y) * zoom >= MIN_SEGMENT_HANDLE ? [{ ...middleOfSide(corners, side), side }] : [];
  });
  return { corners, sides: corners.length < MAX_CORNERS ? sides : [] };
}

/** The least side of an arc, in screen pixels, that has handles at its ends: on a smaller one they would leave no
 * place to take it and move it. */
const MIN_ARC = 4 * HANDLE_REACH;

export type ArcEnd = "arcStart" | "arcEnd";

/** The selected arc when it is the only selected object and not locked, else null. */
export function singleArc(objects: BoardObject[], selection: ReadonlySet<string>): ShapeObject | null {
  if (selection.size !== 1) return null;
  const only = objects.find((o) => selection.has(o.id));
  return only?.type === "shape" && only.shape === "arc" && !new Groups(objects).locked(only.id) ? only : null;
}

/** The handles of an arc besides those of its frame, on the board: where it starts and ends, on its ellipse. On a full ring they lie
 * on each other, and the end is on top; none on one that is too small. */
export function arcHandles(o: ShapeObject, zoom: number): (Point & { which: ArcEnd })[] {
  if (Math.min(o.w, o.h) * zoom < MIN_ARC) return [];
  return [
    { ...boardPlace(placeAt(o, startOf(o)), o), which: "arcStart" },
    { ...boardPlace(placeAt(o, endOf(o)), o), which: "arcEnd" },
  ];
}

/** The gap between what is selected and its frame, in screen pixels. */
export function frameGap(objects: BoardObject[], selection: ReadonlySet<string>): number {
  return singlePolygon(objects, selection) || singleArc(objects, selection) ? POLYGON_GAP : FRAME_GAP;
}

/** `box` widened by `gap` screen pixels on every side. */
export function widen(box: Box, gap: number, zoom: number): Box {
  const g = gap / zoom;
  return { x: box.x - g, y: box.y - g, w: box.w + 2 * g, h: box.h + 2 * g };
}

/** A box that is turned by `angle` degrees about its middle: that of the only selected object when it lies at an
 * angle, and an upright one around anything else. */
export interface TurnedBox extends Box {
  angle: number;
}

/** The selection border. */
export interface Frame extends TurnedBox {
  /** How far above it the rotate handle is, in screen pixels. */
  above: number;
}

/** The box around what is selected, without the gap to its frame; null for nothing. */
export function selectionBox(objects: BoardObject[], selection: ReadonlySet<string>, measure: Measure): TurnedBox | null {
  const selected = selectedObjects(objects, selection);
  const askew = askewAlone(selected, measure);
  if (askew) return { ...askew.box, angle: askew.angle };
  const box = boundsOf(selected, measure);
  return box && { ...box, angle: 0 };
}

/** The selection border, in canvas units, or null when the selection shows end handles or
 * is empty. */
export function selectionFrame(objects: BoardObject[], selection: ReadonlySet<string>, measure: Measure, zoom: number): Frame | null {
  if (singleLine(objects, selection)) return null;
  const box = selectionBox(objects, selection, measure);
  if (!box) return null;
  const gap = frameGap(objects, selection);
  const aloneShape = selection.size === 1 && selectedObjects(objects, selection)[0].type === "shape";
  return { ...widen(box, gap, zoom), angle: box.angle, above: aloneShape ? ROTATE_GAP_SHAPE - gap : ROTATE_GAP };
}

/** Where the corners of `frame` are, from the one that is its top left before it turns, clockwise. */
export function frameCorners(frame: Frame): Point[] {
  return cornersOf(frame).map((p) => boardPlace(p, frame));
}

/** Where the rotate handle of `frame` is: above the middle of its top edge, and turned with it. */
export function rotateHandle(frame: Frame, zoom: number): Point {
  return boardPlace({ x: frame.x + frame.w / 2, y: frame.y - frame.above / zoom }, frame);
}

/** The corners of a box, clockwise from the top left. */
export function cornersOf(box: Box): Point[] {
  return [
    { x: box.x, y: box.y },
    { x: box.x + box.w, y: box.y },
    { x: box.x + box.w, y: box.y + box.h },
    { x: box.x, y: box.y + box.h },
  ];
}

/** Draws the frame and the handles of the selection; `turning` is its frame while it is rotated. */
export function drawSelection(
  ctx: CanvasRenderingContext2D,
  objects: BoardObject[],
  selection: Set<string>,
  fixed: ReadonlySet<string> | null,
  measure: Measure,
  zoom: number,
  hot: Point | null = null,
  turning: Frame | null = null,
): void {
  if (selection.size === 0) return;
  const px = 1 / zoom;
  ctx.save();
  ctx.strokeStyle = SELECTION_COLOR;
  ctx.lineWidth = px;
  ctx.fillStyle = "#fff";
  /** The handle at `p`: larger and filled when it is the hot one. */
  const handle = (p: Point, size: number, fill: string, path: (r: number) => void) => {
    const isHot = sameSpot(p, hot, zoom);
    ctx.fillStyle = isHot ? SELECTION_COLOR : fill;
    ctx.beginPath();
    path((isHot ? size + HOT_GROWS : size) * px);
    ctx.fill();
    ctx.stroke();
  };
  /** Small and light, for what adds a point: unlike the ends of a line and the points. */
  const addsHandle = (p: Point) => handle(p, HANDLE_SIZE / 2 - 1, "#d0ebff", (r) => ctx.arc(p.x, p.y, r, 0, Math.PI * 2));
  /** A small diamond, for a point that only moves. */
  const pointHandle = (p: Point) =>
    handle(p, HANDLE_SIZE / 2 + 1, "#fff", (r) => {
      ctx.moveTo(p.x, p.y - r);
      ctx.lineTo(p.x + r, p.y);
      ctx.lineTo(p.x, p.y + r);
      ctx.lineTo(p.x - r, p.y);
      ctx.closePath();
    });
  /** As large as the diamond, for a smooth corner. */
  const smoothHandle = (p: Point) => handle(p, HANDLE_SIZE / 2 + 1, "#fff", (r) => ctx.arc(p.x, p.y, r, 0, Math.PI * 2));
  const groups = new Groups(objects);
  const boxOf = (ids: ReadonlySet<string>) => boundsOf(objects.filter((o) => ids.has(o.id)), measure);
  const dashed = (box: Box | null, gap: number) => {
    if (!box) return;
    const { x, y, w, h } = widen(box, gap, zoom);
    ctx.setLineDash([4 * px, 3 * px]);
    ctx.strokeRect(x, y, w, h);
    ctx.setLineDash([]);
  };
  // The group the selection is picked in.
  const context = groups.context(selection);
  if (context) {
    ctx.globalAlpha = 0.5;
    dashed(boxOf(context), 3 * FRAME_GAP);
    ctx.globalAlpha = 1;
  }
  const line = singleLine(objects, selection);
  if (line) {
    const ends = [{ x: line.x1, y: line.y1 }, { x: line.x2, y: line.y2 }];
    endHandles(line, objects, measure, zoom).forEach((h, i) => {
      if (!sameSpot(h, ends[i], zoom)) {
        // Where the end sticks, in its target.
        ctx.fillStyle = SELECTION_COLOR;
        ctx.beginPath();
        ctx.arc(ends[i].x, ends[i].y, 2.5 * px, 0, Math.PI * 2);
        ctx.fill();
      }
      handle(h, HANDLE_SIZE / 2, "#fff", (r) => ctx.arc(h.x, h.y, r, 0, Math.PI * 2));
    });
    const handles = connectorHandles(line, objects, measure, zoom);
    for (const { shown } of [...handles.segments, ...handles.elbow.filter((e) => e.adds)]) addsHandle(shown);
    // Control points and an elbow's inner segments.
    for (const { shown } of [...handles.points, ...handles.elbow.filter((e) => !e.adds)]) pointHandle(shown);
    ctx.restore();
    return;
  }
  // Each selected object or group, when there are several.
  const units = groups.units(selection);
  if (units.length > 1) for (const unit of units) dashed(boxOf(unit), FRAME_GAP);
  // The one that stays in place when the others are aligned (layout spec).
  const kept = fixed && boxOf(fixed);
  if (kept) {
    const { x, y, w, h } = widen(kept, FRAME_GAP, zoom);
    ctx.lineWidth = 3 * px;
    ctx.strokeRect(x, y, w, h);
    ctx.lineWidth = px;
  }
  const frame = turning ?? selectionFrame(objects, selection, measure, zoom);
  if (frame) {
    const around = frameCorners(frame);
    ctx.beginPath();
    around.forEach(({ x, y }) => ctx.lineTo(x, y));
    ctx.closePath();
    ctx.stroke();
    // Nothing to resize on locked objects.
    if ([...selection].some((id) => groups.locked(id))) {
      ctx.restore();
      return;
    }
    const sides = textSides(objects, selection, measure, zoom)?.sides;
    for (const c of [...around, ...(sides ? [sides.left, sides.right] : [])]) handle(c, HANDLE_SIZE / 2, "#fff", (r) => ctx.rect(c.x - r, c.y - r, 2 * r, 2 * r));
    if (canRotate(objects, selection)) {
      smoothHandle(rotateHandle(frame, zoom));
    }
    const polygon = singlePolygon(objects, selection);
    if (polygon) {
      const { corners, sides } = polygonHandles(polygon, zoom);
      for (const p of sides) addsHandle(boardPlace(p, polygon));
      for (const p of corners) (p.smooth ? smoothHandle : pointHandle)(boardPlace(p, polygon));
    }
    const arc = singleArc(objects, selection);
    if (arc) arcHandles(arc, zoom).forEach(pointHandle);
  }
  ctx.restore();
}

/** Shows `angle` beside the rotate handle at `at`, away from what turns. */
export function drawAngle(ctx: CanvasRenderingContext2D, at: Point, angle: number, zoom: number): void {
  const px = 1 / zoom;
  const words = `${angle}°`;
  ctx.save();
  ctx.font = `${12 * px}px ${FONT_FAMILY}`;
  ctx.textBaseline = "middle";
  const w = ctx.measureText(words).width + 12 * px;
  const [x, y] = [at.x + 14 * px, at.y - 10 * px];
  ctx.fillStyle = SELECTION_COLOR;
  ctx.fillRect(x, y, w, 20 * px);
  ctx.fillStyle = "#fff";
  ctx.fillText(words, x + 6 * px, y + 10.5 * px);
  ctx.restore();
}

/** Whether the handle at `p` is the one at `hot`. */
export function sameSpot(p: Point, hot: Point | null, zoom: number): boolean {
  return hot !== null && Math.hypot(p.x - hot.x, p.y - hot.y) * zoom < 0.5;
}

/** A faint circle where a drag of the line would put a new corner. */
export function drawNewCorner(ctx: CanvasRenderingContext2D, p: Point, zoom: number): void {
  ctx.save();
  ctx.globalAlpha = 0.6;
  ctx.fillStyle = "#d0ebff";
  ctx.strokeStyle = SELECTION_COLOR;
  ctx.lineWidth = 1.5 / zoom;
  ctx.beginPath();
  ctx.arc(p.x, p.y, (HANDLE_SIZE / 2 + 1) / zoom, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/** Marks an object that takes part in what the drag will do, such as the one an end of an arrow would
 * stick to (connectors spec) or one that will be in a frame (frames spec). */
export function drawHighlight(ctx: CanvasRenderingContext2D, target: BoardObject, measure: Measure, zoom: number): void {
  const points = outlinePoints(target, measure);
  ctx.save();
  ctx.strokeStyle = SELECTION_COLOR;
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = 4 / zoom;
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(points[0], points[1]);
  for (let i = 2; i + 1 < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
  // What is only a line has no side that closes it.
  if (target.type !== "stroke" && target.type !== "connector") ctx.closePath();
  ctx.stroke();
  ctx.restore();
}
