// The colours and widths new objects are drawn with, and the fill, outline and kind of new
// shapes (drawing-style and shape-tools specs).
import { cornersOf, DEFAULT_TEXT_SIZE, isEven, isRadius, formOf, isFormMeaning, isShapeEntry, kindOf, meaningOf, OUTLINE_STYLES, pickedTextSize, outlineOf, ROUNDED_RADIUS, shapePaths, storedCorners } from "./shapes";
import { CURVE_DEPTH, headsOf, routeOf, viaOf } from "./connectorPath";
import { CONNECTOR_TEXT_SIZE } from "./connectorText";
import { colorIn } from "./color";
import { asRect, relooked } from "./frameLook";
import { holdsEnds } from "./lineEnds";
import { hasCodeBlock } from "./markdown";
import { definitionOf } from "./objects";
import { PENTAGON, polygonThrough } from "./polygon";
import { COLORS, HIGHLIGHT_COLORS, isHeadShape, isLetterSpacing, isTextFont, isTextWeight, NOTE_COLORS } from "./palette";
import { withTextWidth } from "./textObject";
import type { BoardObject, ConnectorObject, DashStyle, Gradient, HeadShape, Lettered, LineEnds, NoteObject, OutlineStyle, PolygonCorner, Route, ShadowLook, ShapeEntry, ShapeObject, TextAlign, TextFit, TextFont, TextObject, TextWeight } from "./types";

/** The widths to pick from (drawing-style spec, "Line widths"): each step looks as large as the
 * last, since widths are seen in ratios, and the three widths of before are among them. */
const WIDTH_STOPS = [1, 1.5, 2, 3, 4, 6, 8, 12, 16, 24] as const;
export const MIN_WIDTH = 0.5;
export const MAX_WIDTH = 50;
export const DEFAULT_WIDTH = 3;

/** The widths something can have: the stops of the width control, the most, and the one at first. The least is
 * MIN_WIDTH for all. */
export interface WidthRange {
  stops: readonly number[];
  most: number;
  usual: number;
}

export const LINE_WIDTHS: WidthRange = { stops: WIDTH_STOPS, most: MAX_WIDTH, usual: DEFAULT_WIDTH };
/** Those of the highlighter (highlighter spec, "Widths for marks"): the heights of a line in the five text sizes are among
 * the stops, and that of the usual size is the first. */
export const MARK_WIDTHS: WidthRange = { stops: [16, 20, 24, 30, 45, 60, 80, 120], most: 200, usual: 30 };

/** Whether `o` is a stroke of the highlighter. */
export const isMark = (o: BoardObject): boolean => o.type === "stroke" && !!o.highlight;

export const widthsFor = (o: BoardObject): WidthRange => (isMark(o) ? MARK_WIDTHS : LINE_WIDTHS);

/** `value` as a width: rounded to a tenth and kept between MIN_WIDTH and `most`; null for
 * what is no number. */
export function widthOf(value: number, most = MAX_WIDTH): number | null {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  return Math.min(most, Math.max(MIN_WIDTH, Math.round(value * 10) / 10));
}

/** A connector's heads, line style and route (drawing-style spec, "Connector style"). */
export interface ConnectorStyle {
  startHead: HeadShape;
  endHead: HeadShape;
  dash: DashStyle;
  route: Route;
}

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

/** The heads of new connectors after choosing Line or Arrow (shape-tools spec). */
export function headsFor(kind: "line" | "arrow"): Pick<ConnectorStyle, "startHead" | "endHead"> {
  return { startHead: "none", endHead: kind === "arrow" ? "arrow" : "none" };
}

/** `connector` with the head `head` at `which`: left out for none, or "none" where it had a head,
 * because a missing end head on an old arrow in a room means an open arrow (ADR-6J5CE00R). */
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

/** A connector whose stuck end `which` is drawn at the very place it sticks to when `on`, else at the
 * outline there; a loose end, and anything else, is left as it is (connectors spec, "Ends at their
 * place"). */
export function reended(object: BoardObject, which: "start" | "end", on: boolean): BoardObject {
  const binding = object.type === "connector" && object[which];
  if (!binding) return object;
  const next = { ...binding };
  if (on) next.exact = true;
  else delete next.exact;
  return { ...object, [which]: next };
}

export { COLORS, FILL_COLORS, HEAD_SHAPES, HIGHLIGHT_COLORS, LETTER_SPACING, NOTE_COLORS, TEXT_COLORS, TEXT_FONTS, TEXT_WEIGHTS } from "./palette";

export interface Style {
  color: string;
  width: number;
  /** The colour and width of the highlighter, apart from those of all other lines. */
  highlightColor: string;
  highlightWidth: number;
  noteColor: string;
  /** Whether new notes read their text as Markdown (formatted-text spec). */
  noteMarkdown: boolean;
  /** Whether new shapes, connectors and texts read their text as Markdown (formatted-text
   * spec). */
  textMarkdown: boolean;
  /** The fill of new shapes, null for none. */
  fill: string | null;
  /** How it goes on when it is a gradient, null for a plain one. */
  gradient: Gradient | null;
  outline: OutlineStyle;
  /** The shadow of new shapes, null for none. */
  shadow: ShadowLook | null;
  /** The ends of new arcs and connectors where they have no head. */
  ends: LineEnds;
  /** The entry of the chooser the shape tool draws. */
  shapeKind: ShapeEntry;
  connector: ConnectorStyle;
  connectorKind: "line" | "arrow";
  /** The size of new texts, and of the text in new shapes and on new connectors. */
  textSize: number;
  shapeTextSize: number;
  connectorTextSize: number;
  /** The font of whatever is new and can hold text. */
  font: TextFont;
  /** The weight and the letter spacing of new texts and of the text in new shapes. */
  weight: TextWeight | "regular";
  letterSpacing: number;
}

export interface NewText extends Lettered {
  markdown?: true;
  font?: TextFont;
}

/** How new text is set in `style`: what shapes, connectors and texts have in common. */
const newWordsIn = ({ textMarkdown, font }: Style): NewText => ({ ...(textMarkdown && { markdown: true }), font });

/** The same for a new text, with its weight and letter spacing. */
export const newTextIn = (style: Style): NewText => ({ ...newWordsIn(style), ...(style.weight !== "regular" && { weight: style.weight }), ...(style.letterSpacing && { letterSpacing: style.letterSpacing }) });

/** The same for the text in a new shape or on a new connector, with its size. */
export function newTextOn(type: "shape" | "connector", style: Style): NewText & { textSize?: number } {
  const [size, usual] = type === "shape" ? [style.shapeTextSize, DEFAULT_TEXT_SIZE] : [style.connectorTextSize, CONNECTOR_TEXT_SIZE];
  return { ...(type === "shape" ? newTextIn(style) : newWordsIn(style)), ...(size !== usual && { textSize: size }) };
}

export const DEFAULT_STYLE: Style = { textSize: DEFAULT_TEXT_SIZE, shapeTextSize: DEFAULT_TEXT_SIZE, connectorTextSize: CONNECTOR_TEXT_SIZE, font: "sans", weight: "regular", letterSpacing: 0, color: COLORS[0].value, width: DEFAULT_WIDTH, highlightColor: HIGHLIGHT_COLORS[0].value, highlightWidth: MARK_WIDTHS.usual, noteColor: NOTE_COLORS[0].value, noteMarkdown: true, textMarkdown: true, fill: null, gradient: null, outline: "solid", shadow: null, ends: "round", shapeKind: "rect", connector: { startHead: "none", endHead: "arrow", dash: "solid", route: "straight" }, connectorKind: "arrow" };

/** The fill, the outline and the shadow of a new shape in `style`. Without a fill it starts with an outline also after
 * None was picked: it has no text yet, and the outline would go with the first word. */
export function newFormIn({ fill, gradient, outline, shadow }: Style): Pick<ShapeObject, "fill" | "gradient" | "outline" | "shadow"> {
  return { ...(fill !== null && { fill, ...(gradient && { gradient }) }), ...(outline !== "solid" && (outline !== "none" || fill !== null) && { outline }), ...(shadow && { shadow }) };
}

/** The ends of a new object like `o` in `style`; nothing for one of a kind without any. */
export function newEndsIn({ ends }: Pick<Style, "ends">, o: BoardObject): { ends?: "flat" } {
  return ends === "flat" && holdsEnds(o) ? { ends } : {};
}

/** `object` with the line colour `color`, a frame as its outline; notes, diagrams and images are left as they are,
 * and so is everything for what is no colour (drawing-style spec, "Style applies to the
 * selection"). */
export function recoloured(object: BoardObject, color: string): BoardObject {
  if (object.type === "frame") return relooked(object, (rect) => recoloured(rect, color), true);
  const next = colorIn(color);
  return next && definitionOf(object).look === "line" ? ({ ...object, color: next } as BoardObject) : object;
}

/** A note in `color`; anything else is left as it is. */
export function repapered(object: BoardObject, color: string): BoardObject {
  const next = colorIn(color);
  return next && object.type === "note" ? { ...object, color: next } : object;
}

/** A note, shape, connector or text with Markdown on or off; anything else is left as it is
 * (formatted-text spec, "Markdown switch"). */
export function remarked(object: BoardObject, on: boolean): BoardObject {
  if ((object.type !== "note" && object.type !== "shape" && object.type !== "connector" && object.type !== "text") || !!object.markdown === on) return object;
  const next = { ...object };
  if (on) next.markdown = true;
  else delete next.markdown;
  return next;
}

/** A note, shape, connector or text in the font `font`, or in the system's for null; anything else is left
 * as it is (drawing-style spec, "Fonts"). */
export function refonted(object: BoardObject, font: TextFont | null): BoardObject {
  if ((object.type !== "note" && object.type !== "shape" && object.type !== "connector" && object.type !== "text") || (font !== null && !isTextFont(font))) return object;
  const next = { ...object };
  if (font === null) delete next.font;
  else next.font = font;
  return next;
}

/** A text, or a shape with its text, in the weight `weight`; anything else is left as it is (drawing-style spec,
 * "Weights"). */
export function reweighted(object: BoardObject, weight: TextWeight | "regular"): BoardObject {
  if ((object.type !== "shape" && object.type !== "text") || (weight !== "regular" && !isTextWeight(weight))) return object;
  const next = { ...object };
  if (weight === "regular") delete next.weight;
  else next.weight = weight;
  return next;
}

/** The same with `letterSpacing` between its letters, a share of the text size (drawing-style spec, "Letter spacing"). */
export function respaced(object: BoardObject, letterSpacing: number): BoardObject {
  if ((object.type !== "shape" && object.type !== "text") || !isLetterSpacing(letterSpacing)) return object;
  const next = { ...object };
  if (letterSpacing === 0) delete next.letterSpacing;
  else next.letterSpacing = letterSpacing;
  return next;
}

/** A text at the width `width`, or without one for null; anything else is left as it is (text-tool spec,
 * "The width of a text"). */
export function retextWidened(object: BoardObject, width: number | null): BoardObject {
  return object.type === "text" && (width === null || Number.isFinite(width)) ? withTextWidth(object, width) : object;
}

/** Whether `object` can hold a line of code that is too long for it: a text without a width cannot. */
const boundsCode = (object: BoardObject): object is NoteObject | ShapeObject | ConnectorObject | TextObject =>
  object.type === "note" || object.type === "shape" || object.type === "connector" || (object.type === "text" && object.w !== undefined);

/** Whether the long lines of code in `object` wrap; null when it shows no code block that they could
 * be long for. */
export function wrapsCode(object: BoardObject): boolean | null {
  if (!boundsCode(object) || !object.markdown) return null;
  const texts = object.type === "connector" ? [object.text, object.startText, object.endText] : [object.text];
  return texts.some((text) => text && hasCodeBlock(text)) ? !object.cutCode : null;
}

/** A note, shape, connector or text with a width whose long lines of code wrap, or are cut off; anything
 * else is left as it is (formatted-text spec, "Long lines of code" and "Long lines of code in a text"). */
export function rewrapped(object: BoardObject, wrap: boolean): BoardObject {
  if (!boundsCode(object) || !object.cutCode === wrap) return object;
  const next = { ...object };
  if (wrap) delete next.cutCode;
  else next.cutCode = true;
  return next;
}

/** `object` at `width`: lines, shapes and frames take the width; texts, notes, diagrams and images are
 * left as they are, and so is everything for what is no width. */
export function rewidened(object: BoardObject, width: number): BoardObject {
  if (object.type === "frame") return relooked(object, (rect) => rewidened(rect, width), true);
  const next = widthOf(width, widthsFor(object).most);
  if (next === null || !("width" in object) || definitionOf(object).look !== "line") return object;
  return { ...object, width: next } as BoardObject;
}

/** A shape turned into the chooser's entry `kind`, keeping its box, colours, outline and text;
 * anything else is left as it is (shape-tools spec, "Change a shape's kind"). The rounded box is
 * a rectangle with ROUNDED_RADIUS, unless it is a rectangle with round corners already; every
 * other plain entry has sharp corners (ADR-6HVT8MTV). An entry with a meaning gives its form and is
 * kept as the meaning; a plain one takes the meaning away (shape-meanings spec). Square, Circle and the double circle make both sides the shorter
 * one, about the centre, and keep the proportions; the other rectangles and the ellipse
 * do not keep them; the other kinds leave that as it is ("Square or Circle for a selected
 * shape"). The polygon starts with the corners the shape had ("Turn a shape into a polygon"), and an arc has the angles
 * of a new one ("Turn a shape into an arc"). */
export function reshaped(object: BoardObject, kind: ShapeEntry): BoardObject {
  if (object.type !== "shape" || !isShapeEntry(kind)) return object;
  const next = { ...object, shape: kindOf(kind) };
  if (kind === "roundrect") {
    if (!(object.shape === "rect" && object.radius !== undefined)) next.radius = ROUNDED_RADIUS;
  } else {
    const radius = formOf(kind)?.radius;
    if (radius) next.radius = radius;
    else delete next.radius;
  }
  if (kind === "polygon") next.corners = cornersFrom(object);
  else delete next.corners;
  // As its corners, kept only from polygon to polygon.
  if (kind !== "polygon" || object.shape !== "polygon") delete next.smooth;
  if (kind !== "arc") {
    delete next.arcStart;
    delete next.arcEnd;
    delete next.hole;
    delete next.ends;
  }
  if (isFormMeaning(kind)) next.meaning = kind;
  else delete next.meaning;
  if (isEven(kind)) {
    const side = Math.min(object.w, object.h);
    Object.assign(next, { x: object.x + (object.w - side) / 2, y: object.y + (object.h - side) / 2, w: side, h: side, keepRatio: true });
  } else if (next.shape === "rect" || kind === "ellipse") delete next.keepRatio;
  return next;
}

/** The corners `o` begins with as a polygon: its own, or where its straight sides meet, without the
 * rounding of a rectangle; a pentagon's for a shape with curves. */
function cornersFrom(o: ShapeObject): PolygonCorner[] {
  if (o.shape === "polygon" && o.corners) return o.corners;
  const sharp = { ...o };
  delete sharp.radius;
  const { outline } = shapePaths(sharp);
  const points = outline.flatMap((s) => (s.op === "M" || s.op === "L" ? [{ x: s.p[0], y: s.p[1] }] : []));
  const straight = o.shape !== "polygon" && outline.every((s) => s.op !== "C" && s.op !== "Q");
  return straight && o.w > 0 && o.h > 0 ? polygonThrough(points).corners : [...PENTAGON];
}

/** A polygon with all its corners `smooth`, or sharp; anything else is left as it is. */
export function smoothed(object: BoardObject, smooth: boolean): BoardObject {
  if (object.type !== "shape" || object.shape !== "polygon" || !object.corners) return object;
  const { smooth: _, ...sharp } = object;
  return smooth ? { ...sharp, smooth: object.corners.map((_, i) => i) } : sharp;
}

/** A shape, image or note that keeps its proportions when `on`, without changing its size;
 * anything else is left as it is (move-and-resize spec, "Keep proportions"). */
export function rekept(object: BoardObject, on: boolean): BoardObject {
  if (object.type !== "shape" && object.type !== "image" && object.type !== "note") return object;
  const next = { ...object };
  if (on) next.keepRatio = true;
  else delete next.keepRatio;
  return next;
}

/** A change of a rectangle's corners: one radius for all, or one per corner, top left first and
 * clockwise, with null for a corner that stays as it is. */
export type RadiusChange = number | readonly (number | null)[];

/** A rectangle with the corners of `change`; anything else is left as it is, and so is
 * everything for a change that holds what is no radius (shape-tools spec, "Corner radius"). Other
 * corners than those of its meaning take the meaning away. */
export function reradiused(object: BoardObject, change: RadiusChange): BoardObject {
  if (object.type !== "shape" || object.shape !== "rect") return object;
  const wanted = typeof change === "number" ? [change, change, change, change] : change;
  if (wanted.length !== 4 || !wanted.every((r) => r === null || isRadius(r))) return object;
  const now = cornersOf(object);
  const radius = storedCorners(now.map((r, i) => wanted[i] ?? r) as [number, number, number, number]);
  const next = { ...object };
  if (radius === undefined) delete next.radius;
  else next.radius = radius;
  if (!meaningOf(next)) delete next.meaning;
  return next;
}

/** A shape or a frame with the fill `fill`, or none for null. A gradient goes on from the new colour, and goes with the fill; anything else is
 * left as it is, and so is a frame that would have neither a fill nor an outline. */
export function refilled(object: BoardObject, fill: string | null): BoardObject {
  if (object.type === "frame") return fill === null && outlineOf(asRect(object)) === "none" ? object : relooked(object, (rect) => refilled(rect, fill));
  if (object.type !== "shape") return object;
  const color = fill === null ? undefined : colorIn(fill);
  if (color === null) return object;
  const next = { ...object };
  if (color === undefined) {
    delete next.fill;
    delete next.gradient;
  } else next.fill = color;
  return next;
}

/** A shape whose text has the colour `textColor`, or that of its outline for null; anything else is
 * left as it is (shape-text spec, "Text colour"). */
export function rewritten(object: BoardObject, textColor: string | null): BoardObject {
  if (object.type !== "shape") return object;
  const color = textColor === null ? undefined : colorIn(textColor);
  if (color === null) return object;
  const next = { ...object };
  if (color === undefined) delete next.textColor;
  else next.textColor = color;
  return next;
}

/** A shape or a frame with the outline style `outline`; anything else is left as it is. */
export function reoutlined(object: BoardObject, outline: OutlineStyle): BoardObject {
  if (object.type === "frame") return relooked(object, (rect) => reoutlined(rect, outline), outline !== "none");
  if (object.type !== "shape" || !OUTLINE_STYLES.some((o) => o.value === outline)) return object;
  const next = { ...object };
  if (outline === "solid") delete next.outline;
  else next.outline = outline;
  return next;
}

/** A text, or a shape or connector whose text has the size `size`, kept within the limits for a picked
 * one; anything else is left as it is, and so is everything for what is no size. */
export function retextSized(object: BoardObject, size: number): BoardObject {
  const next = pickedTextSize(size);
  return next === null ? object : retextSizedTo(object, next);
}

/** The same at exactly `size`, such as that of a text that was made larger by its handles. */
export function retextSizedTo(object: BoardObject, size: number): BoardObject {
  if (object.type === "text") return { ...object, size };
  if (object.type !== "shape" && object.type !== "connector") return object;
  const next = { ...object };
  if (size === (object.type === "shape" ? DEFAULT_TEXT_SIZE : CONNECTOR_TEXT_SIZE)) delete next.textSize;
  else next.textSize = size;
  return next;
}

/** A shape whose text is centred or aligned left or right; anything else is left as it is. */
export function realigned(object: BoardObject, align: TextAlign): BoardObject {
  if (object.type !== "shape" || !["left", "center", "right"].includes(align)) return object;
  const next = { ...object };
  if (align === "center") delete next.textAlign;
  else next.textAlign = align;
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
