// How the selection shows and where its handles are (selection spec). Sizes are in screen
// pixels, starting values for the owner's test (design of add-selection).
import { controlPoints, elbowHandles, segmentHandles, type ElbowHandle, type SegmentHandle } from "../connectorPath";
import { outlinesIn } from "../connectors";
import type { Measure } from "../text";
import { bounds, boundsOf, outlinePoints, type Box } from "../transform";
import type { BoardObject, ConnectorObject } from "../types";
import type { Point } from "./tool";

export const SELECTION_COLOR = "#1971c2";
/** Gap between an object and its frame. */
export const FRAME_GAP = 4;
export const HANDLE_SIZE = 8;
/** How far from a handle's middle a press still grabs it. */
export const HANDLE_REACH = 6;
/** The shortest drawn segment of a connector that shows a segment handle (move-and-resize
 * spec, "Where a connector's handles sit"). */
export const MIN_SEGMENT_HANDLE = 32;

/** The handles of a single selected connector besides its ends: its control points, the
 * segment handles long enough to show, and those of an elbow's segments. */
export interface ConnectorHandles {
  points: Point[];
  segments: SegmentHandle[];
  elbow: ElbowHandle[];
}

export function connectorHandles(line: ConnectorObject, objects: BoardObject[], measure: Measure, zoom: number): ConnectorHandles {
  const outlines = outlinesIn(line, objects, measure);
  return {
    points: controlPoints(line),
    segments: segmentHandles(line, outlines).filter((h) => h.length * zoom >= MIN_SEGMENT_HANDLE),
    // An inner segment of an elbow keeps its handle however short it is: it has no other.
    elbow: elbowHandles(line, outlines).filter((h) => !h.adds || h.length * zoom >= MIN_SEGMENT_HANDLE),
  };
}

export function selectedObjects(objects: BoardObject[], selection: Set<string>): BoardObject[] {
  return objects.filter((o) => selection.has(o.id));
}

/** The selected line or arrow when it is the only selected object, else null. */
export function singleLine(objects: BoardObject[], selection: Set<string>): ConnectorObject | null {
  if (selection.size !== 1) return null;
  const only = objects.find((o) => selection.has(o.id));
  return only && only.type === "connector" ? only : null;
}

/** `box` widened by `gap` screen pixels on every side. */
export function widen(box: Box, gap: number, zoom: number): Box {
  const g = gap / zoom;
  return { x: box.x - g, y: box.y - g, w: box.w + 2 * g, h: box.h + 2 * g };
}

/** The selection's frame, in canvas units, or null when the selection shows end handles or
 * is empty. */
export function selectionFrame(objects: BoardObject[], selection: Set<string>, measure: Measure, zoom: number): Box | null {
  if (singleLine(objects, selection)) return null;
  const box = boundsOf(selectedObjects(objects, selection), measure);
  return box && widen(box, FRAME_GAP, zoom);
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

export function drawSelection(ctx: CanvasRenderingContext2D, objects: BoardObject[], selection: Set<string>, measure: Measure, zoom: number): void {
  if (selection.size === 0) return;
  const px = 1 / zoom;
  ctx.save();
  ctx.strokeStyle = SELECTION_COLOR;
  ctx.lineWidth = px;
  ctx.fillStyle = "#fff";
  const line = singleLine(objects, selection);
  if (line) {
    for (const [x, y] of [[line.x1, line.y1], [line.x2, line.y2]]) {
      ctx.beginPath();
      ctx.arc(x, y, (HANDLE_SIZE / 2) * px, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    const handles = connectorHandles(line, objects, measure, zoom);
    // Handles that add a point or segments: small and light, so they do not look like the ends
    // or the points.
    ctx.fillStyle = "#d0ebff";
    for (const h of [...handles.segments, ...handles.elbow.filter((e) => e.adds)]) {
      ctx.beginPath();
      ctx.arc(h.x, h.y, (HANDLE_SIZE / 2 - 1) * px, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    // Control points and an elbow's inner segments, which only move: small diamonds.
    ctx.fillStyle = "#fff";
    for (const mid of [...handles.points, ...handles.elbow.filter((e) => !e.adds)]) {
      const r = (HANDLE_SIZE / 2 + 1) * px;
      ctx.beginPath();
      ctx.moveTo(mid.x, mid.y - r);
      ctx.lineTo(mid.x + r, mid.y);
      ctx.lineTo(mid.x, mid.y + r);
      ctx.lineTo(mid.x - r, mid.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
    return;
  }
  const selected = selectedObjects(objects, selection);
  if (selected.length > 1) {
    ctx.setLineDash([4 * px, 3 * px]);
    for (const o of selected) {
      const box = widen(bounds(o, measure), FRAME_GAP, zoom);
      ctx.strokeRect(box.x, box.y, box.w, box.h);
    }
    ctx.setLineDash([]);
  }
  const frame = selectionFrame(objects, selection, measure, zoom);
  if (frame) {
    ctx.strokeRect(frame.x, frame.y, frame.w, frame.h);
    const half = (HANDLE_SIZE / 2) * px;
    for (const c of cornersOf(frame)) {
      ctx.fillRect(c.x - half, c.y - half, 2 * half, 2 * half);
      ctx.strokeRect(c.x - half, c.y - half, 2 * half, 2 * half);
    }
  }
  ctx.restore();
}

/** Marks the object an end of a line or arrow would stick to (connectors spec). */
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
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}
