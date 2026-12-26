// Copying the style of objects and pasting it onto others (copy-style spec, ADR-6J5CE1DV): a copied
// style is a set of attributes, and each object takes those it has. The commands that change one
// attribute are style.ts's; what is particular here is which attributes there are and how one
// object's attribute becomes another's.
import type { Change, Op } from "./board";
import { connectorTextSize } from "./connectorText";
import { headsOf, routeOf } from "./connectorPath";
import { opacitiesOf, refaded } from "./fades";
import { areaOf, isThin, thinned } from "./frameLook";
import { gradientOf, regraded } from "./gradient";
import { Groups } from "./groups";
import { endsOf, holdsEnds, showsEnds, withEnds } from "./lineEnds";
import { lookOf, withLook, type Look } from "./diagramLooks";
import { definitionOf } from "./objects";
import { canLackOutline, cornersOf, grown, meaningOf, outlineOf, textSizeOf } from "./shapes";
import { reconnected, recoloured, refilled, refonted, reoutlined, repapered, reradiused, respaced, retextSizedTo, retextWidened, reweighted, rewidened, rewritten } from "./style";
import { shadowLookOf, withShadow } from "./shadow";
import type { Measure } from "./text";
import { keptInPlace } from "./transform";
import type { BoardObject, Gradient, HeadShape, LineEnds, MermaidObject, OutlineStyle, Route, ShadowLook, ShapeObject, TextFont, TextWeight } from "./types";

/** What a style can hold; the values as the objects keep them, with "no fill", no shadow, a text in the
 * colour of the outline and the system's font as null. */
export interface CopiedStyle {
  color?: string;
  /** 0 for the thin edge of a frame, which only frames take. */
  width?: number;
  /** A connector's line style and a shape's outline style. */
  dash?: OutlineStyle;
  startHead?: HeadShape;
  endHead?: HeadShape;
  route?: Route;
  /** The ends of a line that has one without a head. */
  ends?: LineEnds;
  fill?: string | null;
  /** How the fill goes on when it is a gradient; null for a plain one. */
  gradient?: Gradient | null;
  corners?: readonly number[];
  /** The shadow of a shape or an image; null for none. */
  shadow?: ShadowLook | null;
  textSize?: number;
  /** The width of a text that has one. */
  textWidth?: number;
  /** One of malzeit's fonts; null for the system's. */
  font?: TextFont | null;
  /** The weight and the letter spacing of a text or of the text in a shape. */
  weight?: TextWeight | "regular";
  letterSpacing?: number;
  /** The colour of the text in a shape. */
  textColor?: string | null;
  noteColor?: string;
  /** The look of a whole diagram. */
  look?: Look;
  /** How much shows of an object or a group as a whole, from 0 to 1. */
  opacity?: number;
}
export type StyleAttribute = keyof CopiedStyle;
/** The attributes an object has by itself; the opacity can be that of its group (fades.ts). */
type OwnAttribute = Exclude<StyleAttribute, "opacity">;

type Value<K extends OwnAttribute> = NonNullable<CopiedStyle[K]> | (K extends "fill" | "gradient" | "shadow" | "textColor" | "font" ? null : never);
interface Attribute<K extends OwnAttribute> {
  /** The value `o` has, or undefined when it has no such attribute. */
  of(o: BoardObject): Value<K> | undefined;
  /** `o` with the value; only for objects that have the attribute. */
  on(o: BoardObject, value: Value<K>): BoardObject;
  /** Whether the value of `o` is seen, so that it is copied; left out when it always is. */
  shows?(o: BoardObject): boolean;
  /** Whether `o` keeps its own value although it has the attribute and `style` another one. */
  keeps?(o: BoardObject, style: CopiedStyle): boolean;
}

const isLine = (o: BoardObject) => definitionOf(o).look === "line";

/** What `of` says of a shape, or of the rectangle a frame looks like. */
const ofArea = <T>(o: BoardObject, of: (area: ShapeObject) => T): T | undefined => {
  const area = areaOf(o);
  return area ? of(area) : undefined;
};
/** Whether `o` is a frame with the thin edge, whose colour and width nobody picked. */
const hasThinEdge = (o: BoardObject) => o.type === "frame" && isThin(o);
/** Whether `o` would have neither an outline nor anything else to be seen by with the fill `style` gives it. */
const needsLine = (o: BoardObject, { fill }: CopiedStyle) => !ofArea(o, (area) => canLackOutline(fill === undefined ? area : (refilled(area, fill) as ShapeObject)));

/** `o` with what of `style` decides whether its ends show. */
function ended(o: BoardObject, { fill, dash, startHead, endHead }: CopiedStyle): BoardObject {
  const line = reconnected(o, { ...(dash !== undefined && dash !== "none" && { dash }), ...(startHead !== undefined && { startHead }), ...(endHead !== undefined && { endHead }) });
  const filled = fill === undefined ? line : refilled(line, fill);
  return dash === undefined ? filled : reoutlined(filled, dash);
}

function withGradient(o: BoardObject, gradient: Gradient | null): BoardObject {
  return gradient && (o.type === "shape" || o.type === "frame") ? { ...o, gradient } : regraded(o, { kind: "plain" });
}

/** Every attribute, in the order they are listed in. Markdown, the kind of a shape and Keep proportions
 * are no part of the look. */
const ATTRIBUTES: { [K in OwnAttribute]: Attribute<K> } = {
  color: { of: (o) => (o.type === "frame" ? areaOf(o)!.color : isLine(o) && "color" in o ? o.color : undefined), on: recoloured, shows: (o) => !hasThinEdge(o), keeps: (o, { width }) => o.type === "frame" && width === 0 },
  width: {
    of: (o) => (o.type === "frame" ? (o.width ?? 0) : isLine(o) && "width" in o ? o.width : undefined),
    on: (o, width) => (width === 0 ? thinned(o) : rewidened(o, width)),
    keeps: (o, { width }) => width === 0 && o.type !== "frame",
  },
  dash: {
    of: (o) => (o.type === "connector" ? (o.dash ?? "solid") : ofArea(o, outlineOf)),
    on: (o, dash) => (o.type !== "connector" ? reoutlined(o, dash) : dash === "none" ? o : reconnected(o, { dash })),
    // The thin edge has no line style, but a frame can have none in its place.
    shows: (o) => !hasThinEdge(o) || ofArea(o, outlineOf) === "none",
    // A connector has no None, nor has a shape or a frame that would then not be seen, with the fill the style gives it.
    keeps: (o, style) => style.dash === "none" && needsLine(o, style),
  },
  startHead: { of: (o) => (o.type === "connector" ? headsOf(o).start : undefined), on: (o, startHead) => reconnected(o, { startHead }) },
  endHead: { of: (o) => (o.type === "connector" ? headsOf(o).end : undefined), on: (o, endHead) => reconnected(o, { endHead }) },
  route: { of: (o) => (o.type === "connector" ? routeOf(o) : undefined), on: (o, route) => reconnected(o, { route }) },
  fill: {
    of: (o) => ofArea(o, (area) => area.fill ?? null),
    on: refilled,
    // A frame has nothing else to be seen by than its fill and its line, which the style may give.
    keeps: (o, { fill, dash = "none", width }) => fill === null && o.type === "frame" && ofArea(o, outlineOf) === "none" && dash === "none" && width !== 0,
  },
  gradient: {
    of: (o) => ofArea(o, gradientOf),
    on: withGradient,
    // It goes on from a fill, which the style may give or take.
    keeps: (o, { fill, gradient }) => gradient !== null && (fill === undefined ? ofArea(o, (area) => area.fill === undefined) === true : fill === null),
  },
  // After what it depends on.
  ends: {
    of: (o) => (holdsEnds(o) ? endsOf(o) : undefined),
    on: withEnds,
    shows: showsEnds,
    keeps: (o, style) => !showsEnds(ended(o, style)),
  },
  corners: {
    of: (o) => (o.type === "shape" && o.shape === "rect" ? cornersOf(o) : undefined),
    on: reradiused,
    // Its corners are part of what a shape with a meaning is known by, and others would take the
    // meaning away (shape-meanings spec).
    keeps: (o) => o.type === "shape" && meaningOf(o) !== null,
  },
  shadow: {
    of: shadowLookOf,
    on: withShadow,
    // An image without one has no style of its own to copy.
    shows: (o) => o.type !== "image" || o.shadow !== undefined,
  },
  textSize: {
    of: (o) => (o.type === "text" ? o.size : o.type === "shape" ? textSizeOf(o) : o.type === "connector" ? connectorTextSize(o) : undefined),
    on: retextSizedTo,
  },
  textWidth: { of: (o) => (o.type === "text" ? o.w : undefined), on: retextWidened },
  font: { of: (o) => (o.type === "note" || o.type === "shape" || o.type === "connector" || o.type === "text" ? (o.font ?? null) : undefined), on: refonted },
  weight: { of: (o) => (o.type === "shape" || o.type === "text" ? (o.weight ?? "regular") : undefined), on: reweighted },
  letterSpacing: { of: (o) => (o.type === "shape" || o.type === "text" ? (o.letterSpacing ?? 0) : undefined), on: respaced },
  textColor: { of: (o) => (o.type === "shape" ? (o.textColor ?? null) : undefined), on: rewritten },
  noteColor: { of: (o) => (o.type === "note" ? o.color : undefined), on: repapered },
  look: { of: (o) => (o.type === "mermaid" ? lookOf(o) : undefined), on: (o, look) => (o.type === "mermaid" ? withLook(o, look) : o) },
};
const OWN = Object.keys(ATTRIBUTES) as OwnAttribute[];
const NAMES: readonly StyleAttribute[] = [...OWN, "opacity"];

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const valueOf = (o: BoardObject, name: OwnAttribute) => ATTRIBUTES[name].of(o);
const shownValue = (o: BoardObject, name: OwnAttribute) => (ATTRIBUTES[name].shows?.(o) === false ? undefined : valueOf(o, name));

/** Whether `o` has a style to copy or change: images only when they have a shadow or are faded. */
export const hasStyle = (o: BoardObject): boolean => OWN.some((name) => shownValue(o, name) !== undefined) || o.opacity !== undefined || o.groupOpacity !== undefined;

/** The style of `objects`: each attribute that all of them that have it share; null for none. `opacities` are
 * those of the groups and single objects they are (opacitiesOf in fades.ts). */
export function styleOf(objects: readonly BoardObject[], opacities: readonly number[] = []): CopiedStyle | null {
  const out: Record<string, unknown> = {};
  for (const name of OWN) {
    const values = objects.map((o) => shownValue(o, name)).filter((v) => v !== undefined);
    if (values.length && values.every((v) => same(v, values[0]))) out[name] = values[0];
  }
  const [opacity] = opacities;
  const faded = opacities.some((v) => v < 1);
  if (opacity !== undefined && opacities.every((v) => v === opacity) && (faded || Object.keys(out).length)) out.opacity = opacity;
  return Object.keys(out).length ? (out as CopiedStyle) : null;
}

/** Whether `o` takes the attribute `name` of `style`. */
function takes(o: BoardObject, style: CopiedStyle, name: OwnAttribute): boolean {
  return style[name] !== undefined && valueOf(o, name) !== undefined && !ATTRIBUTES[name].keeps?.(o, style);
}

function withAttribute<K extends OwnAttribute>(o: BoardObject, style: CopiedStyle, name: K): BoardObject {
  return (ATTRIBUTES[name] as Attribute<K>).on(o, style[name] as Value<K>);
}

/** One attribute a paste would change: from what the objects have, "mixed" when they differ, to
 * what was copied. */
export interface StyleDifference {
  name: StyleAttribute;
  from: CopiedStyle[StyleAttribute] | "mixed";
  to: CopiedStyle[StyleAttribute];
}

/** What a paste of `style` onto the objects `ids` would do: whether anything of it fits one of
 * them, and the attributes it would change. Locked objects are left out. */
export function differences(objects: readonly BoardObject[], ids: ReadonlySet<string>, style: CopiedStyle): { fits: boolean; changes: StyleDifference[] } {
  const free = new Groups(objects).free(ids);
  const targets = objects.filter((o) => free.has(o.id));
  let fits = false;
  const changes: StyleDifference[] = [];
  for (const name of OWN) {
    const values = targets.filter((o) => takes(o, style, name)).map((o) => valueOf(o, name));
    if (values.length) fits = true;
    if (values.every((v) => same(v, style[name]))) continue;
    changes.push({ name, from: values.every((v) => same(v, values[0])) ? values[0] : "mixed", to: style[name] });
  }
  // Every object can fade, so an opacity they have already does not make a style fit.
  const now = style.opacity === undefined ? [] : opacitiesOf(objects, free);
  if (now.some((v) => v !== style.opacity)) {
    fits = true;
    changes.push({ name: "opacity", from: now.every((v) => v === now[0]) ? now[0] : "mixed", to: style.opacity });
  }
  return { fits, changes };
}

/** What a paste needs of the board: the texts' widths, and the size of a diagram in another look. */
export interface PasteContext {
  measure: Measure;
  resized(before: MermaidObject, after: MermaidObject): MermaidObject;
}

/** Gives the objects `ids` what they can take of `style`, or of its attributes `only`. */
export function pasteStyle(objects: readonly BoardObject[], ids: ReadonlySet<string>, style: CopiedStyle, { measure, resized }: PasteContext, only: readonly StyleAttribute[] = NAMES): Op | null {
  const free = new Groups(objects).free(ids);
  // What an object keeps depends on what else it is given.
  const own = OWN.filter((name) => only.includes(name));
  const fade = only.includes("opacity") && style.opacity !== undefined ? refaded(objects, free, style.opacity) : null;
  const picked = Object.fromEntries(own.map((name) => [name, style[name]])) as CopiedStyle;
  const items: Change[] = [];
  for (const before of objects) {
    if (!free.has(before.id)) continue;
    let after = before;
    for (const name of own) if (takes(before, picked, name) && !same(valueOf(after, name), style[name])) after = withAttribute(after, style, name);
    const faded = fade?.(after) ?? after;
    if (!same(faded, after)) after = faded;
    if (after === before) continue;
    after = keptInPlace(before, after, measure);
    // A shape that grows stays as tall as its text needs, as after any change of style.
    if (after.type === "shape") after = grown(after, measure);
    else if (before.type === "mermaid" && after.type === "mermaid") after = resized(before, after);
    items.push({ before, after });
  }
  return items.length ? { kind: "update", items } : null;
}
