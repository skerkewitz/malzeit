// The colours and widths new objects are drawn with, and the fill, outline and kind of new
// shapes (drawing-style and shape-tools specs).
import { DEFAULT_TEXT_SIZE, FILL_PATTERN, isShapeKind, TEXT_SIZES } from "./shapes";
import { CURVE_DEPTH, headsOf, routeOf, viaOf } from "./connectorPath";
import type { BoardObject, ConnectorObject, DashStyle, HeadShape, OutlineStyle, Route, ShapeKind, TextFit } from "./types";

export const COLORS = [
  { name: "Black", value: "#1e1e1e" },
  { name: "Red", value: "#e03131" },
  { name: "Blue", value: "#1971c2" },
  { name: "Green", value: "#2f9e44" },
  { name: "Orange", value: "#f08c00" },
  { name: "Grey", value: "#868e96" },
] as const;

export const WIDTHS = [
  { name: "Thin", value: 1.5, textSize: 16 },
  { name: "Medium", value: 3, textSize: 24 },
  { name: "Thick", value: 6, textSize: 36 },
] as const;

/** The colours of sticky notes (sticky-notes spec); light, so dark text stays readable. */
export const NOTE_COLORS = [
  { name: "Yellow", value: "#ffec99" },
  { name: "Orange", value: "#ffd8a8" },
  { name: "Pink", value: "#fcc2d7" },
  { name: "Purple", value: "#d0bfff" },
  { name: "Blue", value: "#a5d8ff" },
  { name: "Green", value: "#b2f2bb" },
] as const;

/** A connector's heads, line style and route (drawing-style spec, "Connector style"). */
export interface ConnectorStyle {
  startHead: HeadShape;
  endHead: HeadShape;
  dash: DashStyle;
  route: Route;
}

/** The eight heads, in the order the inspector and the quick bar offer them. */
export const HEAD_SHAPES: { value: HeadShape; name: string }[] = [
  { value: "none", name: "No head" },
  { value: "arrow", name: "Arrow" },
  { value: "triangle", name: "Triangle" },
  { value: "hollow-triangle", name: "Hollow triangle" },
  { value: "diamond", name: "Diamond" },
  { value: "hollow-diamond", name: "Hollow diamond" },
  { value: "circle", name: "Circle" },
  { value: "bar", name: "Bar" },
];

export const DASH_STYLES: { value: DashStyle; name: string }[] = [
  { value: "solid", name: "Solid" },
  { value: "dashed", name: "Dashed" },
  { value: "dotted", name: "Dotted" },
];

export const ROUTES: { value: Route; name: string }[] = [
  { value: "straight", name: "Straight" },
  { value: "elbow", name: "Elbow" },
  { value: "curve", name: "Curved" },
];

export function isHeadShape(v: unknown): v is HeadShape {
  return HEAD_SHAPES.some((h) => h.value === v);
}

/** The heads of new connectors after choosing Line or Arrow (shape-tools spec). */
export function headsFor(kind: "line" | "arrow"): Pick<ConnectorStyle, "startHead" | "endHead"> {
  return { startHead: "none", endHead: kind === "arrow" ? "arrow" : "none" };
}

/** `connector` with the head `head` at `which`: left out for none, or "none" where it had a head,
 * because a missing end head on an old arrow in a room means an open arrow (ADR-6HRP3AY2). */
function withHead(connector: ConnectorObject, which: "startHead" | "endHead", head: HeadShape): ConnectorObject {
  const next = { ...connector };
  if (head !== "none") next[which] = head;
  else if (connector[which] !== undefined && connector[which] !== "none") next[which] = "none";
  return next;
}

/** A connector changed by `changes`; anything else is left as it is. Straight and curve keep
 * the control points; an elbow has none and starts as it is computed; a curve without points gets
 * one, a fifth of its length off the middle, so that it shows as a curve (connectors spec,
 * "Control points and the route"). */
export function reconnected(object: BoardObject, changes: Partial<ConnectorStyle>): BoardObject {
  if (object.type !== "connector") return object;
  let next: ConnectorObject = object;
  if (changes.startHead !== undefined && isHeadShape(changes.startHead) && changes.startHead !== headsOf(next).start) next = withHead(next, "startHead", changes.startHead);
  if (changes.endHead !== undefined && isHeadShape(changes.endHead) && changes.endHead !== headsOf(next).end) next = withHead(next, "endHead", changes.endHead);
  if (changes.dash !== undefined && changes.dash !== (next.dash ?? "solid") && DASH_STYLES.some((d) => d.value === changes.dash)) {
    next = { ...next };
    if (changes.dash === "solid") delete next.dash;
    else next.dash = changes.dash;
  }
  if (changes.route !== undefined && changes.route !== routeOf(next) && ROUTES.some((r) => r.value === changes.route)) {
    const via = viaOf(next);
    next = { ...next };
    delete next.bend;
    delete next.via;
    delete next.legs;
    if (changes.route === "straight") delete next.route;
    else next.route = changes.route;
    if (changes.route !== "elbow" && via.length) next.via = via;
    else if (changes.route === "curve") {
      const dx = next.x2 - next.x1;
      const dy = next.y2 - next.y1;
      // To the left of the way from start to end, as a new curve bent before.
      next.via = [{ t: 0.5, dx: -dy * CURVE_DEPTH, dy: dx * CURVE_DEPTH }];
    }
  }
  return next;
}

export interface Style {
  color: string;
  width: number;
  noteColor: string;
  /** The fill of new shapes, null for none. */
  fill: string | null;
  outline: OutlineStyle;
  /** The kind the shape tool draws. */
  shapeKind: ShapeKind;
  connector: ConnectorStyle;
  connectorKind: "line" | "arrow";
}

export const DEFAULT_STYLE: Style = { color: COLORS[0].value, width: WIDTHS[1].value, noteColor: NOTE_COLORS[0].value, fill: null, outline: "solid", shapeKind: "rect", connector: { startHead: "none", endHead: "arrow", dash: "solid", route: "straight" }, connectorKind: "arrow" };

/** The font size of text written with `width` selected. */
export function textSizeFor(width: number): number {
  return (WIDTHS.find((w) => w.value === width) ?? WIDTHS[1]).textSize;
}

/** `object` in `color`: a note colour recolours notes, a line colour every other object but
 * diagrams and images, which keep their look; anything else is left as it is (drawing-style
 * spec, "Style applies to the selection"). */
export function recoloured(object: BoardObject, color: string): BoardObject {
  if (NOTE_COLORS.some((c) => c.value === color)) return object.type === "note" ? { ...object, color } : object;
  if (!COLORS.some((c) => c.value === color)) return object;
  return object.type === "note" || object.type === "mermaid" || object.type === "image" ? object : { ...object, color };
}

/** `object` at `width`: lines and shapes take the width, a text the size that goes with it;
 * notes, diagrams and images are left as they are, and so is everything for another value. */
export function rewidened(object: BoardObject, width: number): BoardObject {
  if (!WIDTHS.some((w) => w.value === width)) return object;
  if (object.type === "note" || object.type === "mermaid" || object.type === "image") return object;
  if (object.type === "text") return { ...object, size: textSizeFor(width) };
  return { ...object, width };
}

/** A shape turned into `kind`, keeping its box, colours, outline and text; anything else is
 * left as it is (shape-tools spec, "Change a shape's kind"). */
export function reshaped(object: BoardObject, kind: ShapeKind): BoardObject {
  return object.type === "shape" && isShapeKind(kind) ? { ...object, shape: kind } : object;
}

/** A shape with the fill `fill`, or none for null; anything else is left as it is. */
export function refilled(object: BoardObject, fill: string | null): BoardObject {
  if (object.type !== "shape" || (fill !== null && !FILL_PATTERN.test(fill))) return object;
  const next = { ...object };
  if (fill === null) delete next.fill;
  else next.fill = fill.toLowerCase();
  return next;
}

/** A shape with the outline style `outline`; anything else is left as it is. */
export function reoutlined(object: BoardObject, outline: OutlineStyle): BoardObject {
  if (object.type !== "shape" || !["solid", "dashed", "dotted"].includes(outline)) return object;
  const next = { ...object };
  if (outline === "solid") delete next.outline;
  else next.outline = outline;
  return next;
}

/** A shape whose text has the size `size`, one of TEXT_SIZES; anything else is left as it is. */
export function retextSized(object: BoardObject, size: number): BoardObject {
  if (object.type !== "shape" || !TEXT_SIZES.some((s) => s.value === size)) return object;
  const next = { ...object };
  if (size === DEFAULT_TEXT_SIZE) delete next.textSize;
  else next.textSize = size;
  return next;
}

/** A shape whose text fits as `fit`; anything else is left as it is. */
export function refitted(object: BoardObject, fit: TextFit): BoardObject {
  if (object.type !== "shape" || !["shrink", "grow", "overflow"].includes(fit)) return object;
  const next = { ...object };
  if (fit === "shrink") delete next.fit;
  else next.fit = fit as "grow" | "overflow";
  return next;
}
