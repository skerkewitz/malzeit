// Copying the style of objects and pasting it onto others (copy-style spec, ADR-6HYAVKDV): a copied
// style is a set of attributes, and each object takes those it has. The commands that change one
// attribute are style.ts's; what is particular here is which attributes there are and how one
// object's attribute becomes another's.
import type { Change, Op } from "./board";
import { connectorTextSize } from "./connectorText";
import { headsOf, routeOf } from "./connectorPath";
import { gradientOf, regraded } from "./gradient";
import { Groups } from "./groups";
import { endsOf, holdsEnds, showsEnds, withEnds } from "./lineEnds";
import { lookOf, withLook, type Look } from "./diagramLooks";
import { definitionOf } from "./objects";
import { canLackOutline, cornersOf, grown, meaningOf, outlineOf, textSizeOf } from "./shapes";
import { reconnected, recoloured, refilled, refonted, reoutlined, repapered, reradiused, retextSizedTo, retextWidened, rewidened, rewritten } from "./style";
import type { Measure } from "./text";
import { keptInPlace } from "./transform";
import type { BoardObject, Gradient, HeadShape, LineEnds, MermaidObject, OutlineStyle, Route, ShapeObject, TextFont } from "./types";

/** What a style can hold; the values as the objects keep them, with "no fill", a text in the
 * colour of the outline and the system's font as null. */
export interface CopiedStyle {
  color?: string;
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
  textSize?: number;
  /** The width of a text that has one. */
  textWidth?: number;
  /** One of malzeit's fonts; null for the system's. */
  font?: TextFont | null;
  /** The colour of the text in a shape. */
  textColor?: string | null;
  noteColor?: string;
  /** The look of a whole diagram. */
  look?: Look;
}
export type StyleAttribute = keyof CopiedStyle;

type Value<K extends StyleAttribute> = NonNullable<CopiedStyle[K]> | (K extends "fill" | "gradient" | "textColor" | "font" ? null : never);
interface Attribute<K extends StyleAttribute> {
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

/** `o` with what of `style` decides whether its ends show. */
function ended(o: BoardObject, { fill, dash, startHead, endHead }: CopiedStyle): BoardObject {
  const line = reconnected(o, { ...(dash !== undefined && dash !== "none" && { dash }), ...(startHead !== undefined && { startHead }), ...(endHead !== undefined && { endHead }) });
  const filled = fill === undefined ? line : refilled(line, fill);
  return dash === undefined ? filled : reoutlined(filled, dash);
}

function withGradient(o: BoardObject, gradient: Gradient | null): BoardObject {
  return gradient && o.type === "shape" ? { ...o, gradient } : regraded(o, { kind: "plain" });
}

/** Every attribute, in the order they are listed in. Markdown, the kind of a shape and Keep proportions
 * are no part of the look. */
const ATTRIBUTES: { [K in StyleAttribute]-?: Attribute<K> } = {
  color: { of: (o) => (isLine(o) && "color" in o ? o.color : undefined), on: recoloured },
  width: { of: (o) => (isLine(o) && "width" in o ? o.width : undefined), on: rewidened },
  dash: {
    of: (o) => (o.type === "connector" ? (o.dash ?? "solid") : o.type === "shape" ? outlineOf(o) : undefined),
    on: (o, dash) => (o.type === "shape" ? reoutlined(o, dash) : dash === "none" ? o : reconnected(o, { dash })),
    // A connector has no None, nor has a shape that would then not be seen, with the fill the style gives it.
    keeps: (o, { dash, fill }) => dash === "none" && !(o.type === "shape" && canLackOutline(fill === undefined ? o : (refilled(o, fill) as ShapeObject))),
  },
  startHead: { of: (o) => (o.type === "connector" ? headsOf(o).start : undefined), on: (o, startHead) => reconnected(o, { startHead }) },
  endHead: { of: (o) => (o.type === "connector" ? headsOf(o).end : undefined), on: (o, endHead) => reconnected(o, { endHead }) },
  route: { of: (o) => (o.type === "connector" ? routeOf(o) : undefined), on: (o, route) => reconnected(o, { route }) },
  fill: { of: (o) => (o.type === "shape" ? (o.fill ?? null) : undefined), on: refilled },
  gradient: {
    of: (o) => (o.type === "shape" ? gradientOf(o) : undefined),
    on: withGradient,
    // It goes on from a fill, which the style may give or take.
    keeps: (o, { fill, gradient }) => gradient !== null && (fill === undefined ? o.type === "shape" && o.fill === undefined : fill === null),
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
  textSize: {
    of: (o) => (o.type === "text" ? o.size : o.type === "shape" ? textSizeOf(o) : o.type === "connector" ? connectorTextSize(o) : undefined),
    on: retextSizedTo,
  },
  textWidth: { of: (o) => (o.type === "text" ? o.w : undefined), on: retextWidened },
  font: { of: (o) => (o.type === "note" || o.type === "shape" || o.type === "connector" || o.type === "text" ? (o.font ?? null) : undefined), on: refonted },
  textColor: { of: (o) => (o.type === "shape" ? (o.textColor ?? null) : undefined), on: rewritten },
  noteColor: { of: (o) => (o.type === "note" ? o.color : undefined), on: repapered },
  look: { of: (o) => (o.type === "mermaid" ? lookOf(o) : undefined), on: (o, look) => (o.type === "mermaid" ? withLook(o, look) : o) },
};
const NAMES = Object.keys(ATTRIBUTES) as StyleAttribute[];

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const valueOf = (o: BoardObject, name: StyleAttribute) => ATTRIBUTES[name].of(o);

/** Whether `o` has a style to copy or change: images and frames have none. */
export const hasStyle = (o: BoardObject): boolean => NAMES.some((name) => valueOf(o, name) !== undefined);

/** The style of `objects`: each attribute that all of them that have it share; null for none. */
export function styleOf(objects: readonly BoardObject[]): CopiedStyle | null {
  const out: Record<string, unknown> = {};
  for (const name of NAMES) {
    const values = objects.map((o) => (ATTRIBUTES[name].shows?.(o) === false ? undefined : valueOf(o, name))).filter((v) => v !== undefined);
    if (values.length && values.every((v) => same(v, values[0]))) out[name] = values[0];
  }
  return Object.keys(out).length ? (out as CopiedStyle) : null;
}

/** Whether `o` takes the attribute `name` of `style`. */
function takes(o: BoardObject, style: CopiedStyle, name: StyleAttribute): boolean {
  return style[name] !== undefined && valueOf(o, name) !== undefined && !ATTRIBUTES[name].keeps?.(o, style);
}

function withAttribute<K extends StyleAttribute>(o: BoardObject, style: CopiedStyle, name: K): BoardObject {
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
  for (const name of NAMES) {
    const values = targets.filter((o) => takes(o, style, name)).map((o) => valueOf(o, name));
    if (values.length) fits = true;
    if (values.every((v) => same(v, style[name]))) continue;
    changes.push({ name, from: values.every((v) => same(v, values[0])) ? values[0] : "mixed", to: style[name] });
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
  const picked = Object.fromEntries(only.map((name) => [name, style[name]])) as CopiedStyle;
  const items: Change[] = [];
  for (const before of objects) {
    if (!free.has(before.id)) continue;
    let after = before;
    for (const name of only) if (takes(before, picked, name) && !same(valueOf(after, name), style[name])) after = withAttribute(after, style, name);
    if (after === before) continue;
    after = keptInPlace(before, after, measure);
    // A shape that grows stays as tall as its text needs, as after any change of style.
    if (after.type === "shape") after = grown(after, measure);
    else if (before.type === "mermaid" && after.type === "mermaid") after = resized(before, after);
    items.push({ before, after });
  }
  return items.length ? { kind: "update", items } : null;
}
