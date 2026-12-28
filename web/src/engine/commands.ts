// The commands on objects: each takes the board's objects and gives the operation that does it,
// or null when there is nothing to do, as tidy.ts does. The engine runs what they return as one
// step (`run` in engine.ts), so a new command is a function here and a key or a method there.
// Locked objects are left as they are (arranging spec, "Locked objects stay as they are").
import { aboutOf } from "./about";
import { rearced } from "./arc";
import { colorIn } from "./color";
import type { Change, Op } from "./board";
import { refaded } from "./fades";
import { deletedWith, isFrame, without } from "./frames";
import { paletteOf } from "./boardPalette";
import { areaOf, isThin, thinned } from "./frameLook";
import { gradientOf, regraded, type GradientChanges } from "./gradient";
import { gridOf, isObject } from "./grid";
import { checkedGrids, type LayoutGrid } from "./layoutGrid";
import { Groups } from "./groups";
import { MAX_FRAME_NAME } from "./objects/frame";
import { withConnectorText } from "./connectorText";
import { headsOf } from "./connectorPath";
import { keptOnOutline } from "./connectors";
import { LINE_ENDS, showsEnds, withEnds } from "./lineEnds";
import { isLetterSpacing, isTextFont, isTextWeight } from "./palette";
import { canLackOutline, grown, isShapeEntry, OUTLINE_STYLES, pickedTextSize } from "./shapes";
import { newFormIn, realigned, reconnected, recoloured, reended, refilled, refitted, refonted, rekept, remarked, reoutlined, repapered, reradiused, reshaped, respaced, retextSized, retextWidened, reweighted, rewidened, rewrapped, rewritten, smoothed, widthOf, isMark, MARK_WIDTHS, type ConnectorStyle, type RadiusChange, type Style } from "./style";
import { changedShadow, reshadowed, type ShadowChanges } from "./shadow";
import type { Measure } from "./text";
import { keptInPlace } from "./transform";
import type { Binding, BoardEntry, BoardObject, LineEnds, OutlineStyle, ShapeEntry, ShapeObject, TextAlign, TextFit, TextFont, TextWeight } from "./types";

/** What a change of style sets; what is left out stays. Values an object cannot take leave it
 * as it is. */
export interface StyleChanges {
  /** The colour of lines, outlines and text. */
  color?: string;
  /** The colour of notes. */
  noteColor?: string;
  width?: number;
  /** null for no fill. */
  fill?: string | null;
  /** What makes the fill of shapes a gradient, and changes one. */
  gradient?: GradientChanges;
  /** "none" leaves shapes that have nothing else to be seen by as they are. */
  outline?: OutlineStyle;
  /** Gives shapes and frames without an outline a solid one, frames with the thin edge too, and leaves the others theirs. */
  outlined?: true;
  /** Gives frames the thin edge of a new one in place of their outline. */
  thin?: true;
  /** The shadow of shapes and images. */
  shadow?: ShadowChanges;
  /** The ends of arcs and connectors where one shows. */
  ends?: LineEnds;
  shapeKind?: ShapeEntry;
  /** Where arcs start and end, and the hole in them (arc.ts). */
  arcStart?: number;
  arcEnd?: number;
  hole?: number;
  /** The corners of rectangles. */
  radius?: RadiusChange;
  /** Whether all corners of polygons are smooth, or sharp. */
  smooth?: boolean;
  connector?: Partial<ConnectorStyle>;
  /** Whether the stuck start, or end, of connectors is drawn at the very place it sticks to. */
  startExact?: boolean;
  endExact?: boolean;
  /** The colour of the text in shapes; null for that of their outline. */
  textColor?: string | null;
  textSize?: number;
  /** The width of texts; null for none. */
  textWidth?: number | null;
  /** The font of notes, shapes, connectors and texts. */
  font?: TextFont;
  /** The weight and the letter spacing, a share of the text size, of texts and of the text in shapes. */
  weight?: TextWeight | "regular";
  letterSpacing?: number;
  textFit?: TextFit;
  textAlign?: TextAlign;
  /** Whether notes, shapes, connectors and texts read their text as Markdown. */
  markdown?: boolean;
  /** Whether long lines in the code blocks of notes, shapes, connectors and texts with a width wrap, or are cut off. */
  wrapCode?: boolean;
  /** Keep proportions, for shapes, images and notes. */
  keepRatio?: boolean;
  /** How much shows, from 0 to 1, of each group and each object outside one that the change is for (fades.ts). */
  opacity?: number;
}

/** What gives the objects `ids` of `objects` the style of `changes`, also for showing a style before it is one. */
export function restyling(objects: readonly BoardObject[], ids: ReadonlySet<string>, changes: StyleChanges, measure: Measure): (o: BoardObject) => BoardObject {
  const { opacity } = changes;
  const styled = (o: BoardObject) => {
    const after = restyledInPlace(o, changes, measure);
    // A shape that grows stays as tall as its text needs, also in another kind or size.
    return after.type === "shape" && after !== o ? grown(after, measure) : after;
  };
  if (opacity === undefined) return styled;
  const fade = refaded(objects, ids, opacity);
  return (o) => fade(styled(o));
}

/** `o` after `changes`, without an opacity, which goes by the group. */
export function restyledObject(o: BoardObject, changes: StyleChanges): BoardObject {
  const { color, noteColor, width, fill, gradient, outline, outlined, thin, shadow, ends, shapeKind, arcStart, arcEnd, hole, radius, smooth, connector, startExact, endExact, textColor, textSize, textWidth, font, weight, letterSpacing, textFit, textAlign, markdown, wrapCode, keepRatio } = changes;
  let out = color === undefined ? o : recoloured(o, color);
  if (noteColor !== undefined) out = repapered(out, noteColor);
  if (width !== undefined) out = rewidened(out, width);
  if (fill !== undefined) out = refilled(out, fill);
  if (gradient !== undefined) out = regraded(out, gradient);
  // After the fill, which decides whether the shape can do without an outline.
  if (outline !== undefined && (outline !== "none" || canDoWithoutLine(out))) out = reoutlined(out, outline);
  if (outlined && (areaOf(out)?.outline === "none" || (isFrame(out) && isThin(out)))) out = reoutlined(out, "solid");
  if (thin) out = thinned(out);
  if (shadow !== undefined) out = reshadowed(out, shadow);
  if (shapeKind !== undefined) out = reshaped(out, shapeKind);
  if (arcStart !== undefined || arcEnd !== undefined || hole !== undefined) out = rearced(out, { ...(arcStart !== undefined && { arcStart }), ...(arcEnd !== undefined && { arcEnd }), ...(hole !== undefined && { hole }) });
  if (radius !== undefined) out = reradiused(out, radius);
  if (smooth !== undefined) out = smoothed(out, smooth);
  if (connector !== undefined) out = reconnected(out, connector);
  // After what decides whether it has an open end.
  if (ends !== undefined && showsEnds(out)) out = withEnds(out, ends);
  if (startExact !== undefined) out = reended(out, "start", startExact);
  if (endExact !== undefined) out = reended(out, "end", endExact);
  if (textColor !== undefined) out = rewritten(out, textColor);
  if (textSize !== undefined) out = retextSized(out, textSize);
  if (textWidth !== undefined) out = retextWidened(out, textWidth);
  if (font !== undefined) out = refonted(out, font);
  if (weight !== undefined) out = reweighted(out, weight);
  if (letterSpacing !== undefined) out = respaced(out, letterSpacing);
  if (textFit !== undefined) out = refitted(out, textFit);
  if (textAlign !== undefined) out = realigned(out, textAlign);
  if (markdown !== undefined) out = remarked(out, markdown);
  if (wrapCode !== undefined) out = rewrapped(out, wrapCode);
  if (keepRatio !== undefined) out = rekept(out, keepRatio);
  return out;
}

function canDoWithoutLine(o: BoardObject): boolean {
  const area = areaOf(o);
  return !!area && canLackOutline(area);
}

/** The same with `o` where it was: what grows or shrinks at an angle does so from its own upper left corner. */
function restyledInPlace(o: BoardObject, changes: StyleChanges, measure: Measure): BoardObject {
  return keptInPlace(o, restyledObject(o, changes), measure);
}

/** What a style is picked for: a type of object, or a stroke of the highlighter, which has a colour and a width of its
 * own (highlighter spec, "Its own colour and width"). */
export type StyledKind = BoardObject["type"] | "highlight";
export const styledKind = (o: BoardObject): StyledKind => (isMark(o) ? "highlight" : o.type);
/** What takes the colour and width of lines besides the highlighter. */
const LINED: readonly StyledKind[] = ["stroke", "connector", "shape", "text"];

/** The style of new objects after `changes` were picked for objects of the kinds `of`; `style` itself when it
 * stays the same (drawing-style spec, "What new objects take over"). Colour, width, fill, its gradient, outline, the ends of lines, the kind of
 * shape, the shadow of shapes, the style of connectors, the font, and the weight and letter spacing of texts and shapes are one for all, but the highlighter has a colour and a width of its own. Markdown is remembered for notes, and for shapes,
 * connectors and texts together; the text size for each of those three. Corners, the angles and the hole of an arc, text colour, text width,
 * text fit, text alignment, the wrapping of code, opacity, where ends are drawn and Keep proportions belong to the objects they
 * are set on, and no new object starts with them. `shape` is the first shape that took the changes: a new shape has the fill and the
 * gradient of that one, so that the two belong together. A pick for frames alone is for them only. */
export function styleAfter(style: Style, changes: StyleChanges, of: ReadonlySet<StyledKind>, shape?: ShapeObject): Style {
  const { width, fill, gradient, outline, outlined, shadow, ends, shapeKind, connector, textSize, font, weight, letterSpacing, markdown } = changes;
  if (of.size === 1 && of.has("frame")) return style;
  const next: Style = { ...style };
  const color = colorIn(changes.color);
  const wide = (most?: number) => (width === undefined ? null : widthOf(width, most));
  const marks = of.has("highlight");
  if (marks) {
    next.highlightColor = color ?? style.highlightColor;
    next.highlightWidth = wide(MARK_WIDTHS.most) ?? style.highlightWidth;
  }
  if (!marks || LINED.some((kind) => of.has(kind))) {
    next.color = color ?? style.color;
    next.width = wide() ?? style.width;
  }
  next.noteColor = colorIn(changes.noteColor) ?? style.noteColor;
  next.fill = fill === null ? null : (colorIn(fill) ?? style.fill);
  if (fill === null) next.gradient = null;
  if (gradient !== undefined || (shape && fill !== undefined)) {
    // Without a shape on the board, that of the next one, whose box nobody knows yet.
    const taken = shape ?? regraded<ShapeObject>({ id: "", type: "shape", shape: "rect", x: 0, y: 0, w: 1, h: 1, color: next.color, width: next.width, ...newFormIn(next) }, gradient!);
    next.gradient = gradientOf(taken);
    if (next.gradient) next.fill = taken.fill!;
  }
  if (OUTLINE_STYLES.some((o) => o.value === outline)) next.outline = outline!;
  if (outlined && next.outline === "none") next.outline = "solid";
  // Images can have a shadow too, but one picked for a picture is not meant for the next shape.
  if (shadow !== undefined && of.has("shape")) next.shadow = shape ? (shape.shadow ?? null) : changedShadow(style.shadow, shadow);
  if (LINE_ENDS.some((e) => e.value === ends)) next.ends = ends!;
  if (shapeKind !== undefined && isShapeEntry(shapeKind)) next.shapeKind = shapeKind;
  if (connector !== undefined) next.connector = { ...style.connector, ...connector };
  const size = textSize === undefined ? null : pickedTextSize(textSize);
  if (size !== null) {
    if (of.has("text")) next.textSize = size;
    if (of.has("shape")) next.shapeTextSize = size;
    if (of.has("connector")) next.connectorTextSize = size;
  }
  if (isTextFont(font)) next.font = font;
  if (weight === "regular" || isTextWeight(weight)) next.weight = weight;
  if (isLetterSpacing(letterSpacing)) next.letterSpacing = letterSpacing;
  if (markdown !== undefined) {
    if (of.has("note")) next.noteMarkdown = markdown;
    if (of.has("shape") || of.has("connector") || of.has("text")) next.textMarkdown = markdown;
  }
  return JSON.stringify(next) === JSON.stringify(style) ? style : next;
}

/** Changes the objects `ids` with `change`, leaving out those it leaves as they are. */
function updated(objects: readonly BoardObject[], ids: ReadonlySet<string>, change: (o: BoardObject) => BoardObject): Op | null {
  const items: Change[] = [];
  const free = new Groups(objects).free(ids);
  for (const before of objects) {
    if (!free.has(before.id)) continue;
    const after = change(before);
    if (after !== before && JSON.stringify(after) !== JSON.stringify(before)) items.push({ before, after });
  }
  return items.length ? { kind: "update", items } : null;
}

/** Gives the objects `ids` the style of `changes` (drawing-style spec, "Style applies to the
 * selection"). */
export function restyle(objects: readonly BoardObject[], ids: ReadonlySet<string>, changes: StyleChanges, measure: Measure): Op | null {
  const op = updated(objects, ids, restyling(objects, ids, changes, measure));
  return op?.kind === "update" && changes.smooth !== undefined ? { ...op, items: withEndsKept(objects, op.items, measure) } : op;
}

/** `items`, which give polygons another outline, with the connectors whose ends would be outside it. */
function withEndsKept(objects: readonly BoardObject[], items: readonly Change[], measure: Measure): Change[] {
  const after = new Map(items.map((item) => [item.before.id, item.after] as [string, BoardObject]));
  for (const { after: polygon } of items) {
    if (polygon.type !== "shape") continue;
    for (const o of objects) {
      const line = after.get(o.id) ?? o;
      if (line.type !== "connector") continue;
      const kept = keptOnOutline(line, polygon, measure);
      if (!sameEnd(line.start, kept.start) || !sameEnd(line.end, kept.end)) after.set(o.id, kept);
    }
  }
  return objects.flatMap((before) => (after.has(before.id) ? [{ before, after: after.get(before.id)! }] : []));
}

const sameEnd = (a: Binding | undefined, b: Binding | undefined) => a === b || (!!a && !!b && Math.abs(a.fx - b.fx) + Math.abs(a.fy - b.fy) < 1e-9);

/** Lets the shapes `ids` that grow with their text be as tall as it needs. */
export function regrow(objects: readonly BoardObject[], ids: ReadonlySet<string>, measure: Measure): Op | null {
  return updated(objects, ids, (o) => (o.type === "shape" ? grown(o, measure) : o));
}

/** Puts `text` on the line of the connectors `ids`, in place of the one there (connector-text spec,
 * "Words for a new arrow"). */
export function label(objects: readonly BoardObject[], ids: ReadonlySet<string>, text: string): Op | null {
  return updated(objects, ids, (o) => (o.type === "connector" ? withConnectorText(o, "text", text) : o));
}

/** Whether `objects` are only connectors, and one of them has two different heads: when Swap heads is offered. */
export function canSwapHeads(objects: readonly BoardObject[]): boolean {
  return objects.every((o) => o.type === "connector") && objects.some((o) => headsOf(o).start !== headsOf(o).end);
}

/** Gives the start of each of the connectors `ids` the head of its end, and the end that of its start
 * (drawing-style spec, "Swap heads"). */
export function swapHeads(objects: readonly BoardObject[], ids: ReadonlySet<string>): Op | null {
  return updated(objects, ids, (o) => (o.type === "connector" ? reconnected(o, { startHead: headsOf(o).end, endHead: headsOf(o).start }) : o));
}

/** Takes the objects `ids` off the board, frames with everything in them that is not locked. */
export function remove(objects: readonly BoardObject[], ids: ReadonlySet<string>): Op | null {
  return without(objects, deletedWith(objects, ids, new Groups(objects)));
}

/** What a frame can be given: a name, its whole list of grids, or whether its title is hidden. */
export interface FrameChanges {
  name?: string;
  grids?: readonly LayoutGrid[];
  hideTitle?: boolean;
}

/** Gives the frames `ids` what `changes` says (frames spec). An empty name is none. */
export function reframe(objects: readonly BoardObject[], ids: ReadonlySet<string>, changes: FrameChanges): Op | null {
  return updated(objects, ids, (before) => reframed(before, changes));
}

/** `o` after `changes` when it is a frame. */
export function reframed(o: BoardObject, { name, grids, hideTitle }: FrameChanges): BoardObject {
  if (!isFrame(o)) return o;
  const text = name?.trim().slice(0, MAX_FRAME_NAME);
  const after = { ...o };
  if (text) after.name = text;
  if (hideTitle) after.hideTitle = true;
  else if (hideTitle === false) delete after.hideTitle;
  if (grids) {
    const checked = checkedGrids({ grids });
    if (checked?.length) after.grids = checked;
    else if (checked) delete after.grids;
  }
  return after;
}

/** Adds `added` on top of the board. */
export function add(objects: readonly BoardObject[], added: readonly BoardObject[]): Op | null {
  return added.length ? { kind: "add", items: added.map((object, i) => ({ object, index: objects.length + i })) } : null;
}

/** Puts `fresh` in place of everything on the board, its grid, palette and description included. */
export function replaceAll(objects: readonly BoardObject[], fresh: readonly BoardEntry[]): Op {
  return {
    kind: "batch",
    ops: [
      { kind: "remove", items: objects.map((object, index) => ({ object, index })) },
      { kind: "add", items: fresh.filter(isObject).map((object, index) => ({ object, index })) },
      { kind: "grid", changes: gridOf(fresh) },
      { kind: "palette", to: paletteOf(fresh) },
      { kind: "about", to: aboutOf(fresh) },
    ],
  };
}
