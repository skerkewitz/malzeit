// The shadow of a shape or an image (object-shadows spec, ADR-6J5JK3YK): what each look is made of,
// how a pick changes it, and how far it reaches. shadowPictures.ts draws it on a canvas, export.ts writes it as SVG.
import { around, boxOf, type Box } from "./box";
import { colorIn, opacityOf, opaque, withOpacity } from "./color";
import { timesWithin, type Length } from "./objects/lengths";
import type { Painter } from "./painter";
import type { Seg } from "./path";
import type { BoardObject, Shadow, ShadowLook } from "./types";

/** One shadow of a look, as it is on the smallest objects. It gets larger with the object, and its colour goes up to `darkest`. */
interface Layer {
  shadow: Shadow;
  /** Is the wide shadow of the look, which grows more than the thin edges. */
  wide?: true;
  darkest?: string;
}

/** What Raised and Sunken are made of. The first of a list lies on top, as in CSS. A thin light edge and a thin dark one
 * keep them to be told from flat ones when they are small. */
const RAISED: readonly Layer[] = [
  { shadow: { x: 0, y: 1, blur: 0, color: "#ffffff66", inside: true } },
  { shadow: { x: 0, y: 1, blur: 1, color: "#00000038" }, darkest: "#00000047" },
  { shadow: { x: 0, y: 6, blur: 7, color: "#0000003d" }, wide: true, darkest: "#00000052" },
];
const SUNKEN: readonly Layer[] = [
  { shadow: { x: 0, y: 1, blur: 1, color: "#00000047", inside: true }, darkest: "#0000005c" },
  { shadow: { x: 0, y: 3, blur: 4, color: "#00000033", inside: true }, wide: true, darkest: "#00000052" },
  { shadow: { x: 0, y: 1, blur: 0, color: "#ffffff59" } },
];

/** The size of what has a shadow; its shorter side says how large a look is. */
type Size = Pick<Box, "w" | "h">;
/** The shorter side up to which a look is smallest, and from which it is largest. */
const SMALL = 100;
const LARGE = 300;
/** How many times as large the wide shadow is then. */
const GROWTH = 3;
const SMALLEST: Size = { w: SMALL, h: SMALL };

/** `layer` on an object of the size `size`. */
function grown({ shadow, wide, darkest }: Layer, { w, h }: Size): Shadow {
  const large = Math.min(1, Math.max(0, (Math.min(w, h) - SMALL) / (LARGE - SMALL)));
  const growth = 1 + (GROWTH - 1) * large;
  // The edges grow too, or they are lost once the board is zoomed out, but less, so that they stay thin.
  const by = wide ? growth : Math.sqrt(growth);
  const from = opacityOf(shadow.color);
  const color = darkest ? withOpacity(shadow.color, from + (opacityOf(darkest) - from) * large) : shadow.color;
  return { ...shadow, x: shadow.x * by, y: shadow.y * by, blur: shadow.blur * by, color };
}

/** What the inspector offers. */
export type ShadowKind = "none" | "raised" | "sunken" | "custom";
export const SHADOW_KINDS: { value: ShadowKind; name: string }[] = [
  { value: "none", name: "None" },
  { value: "raised", name: "Raised" },
  { value: "sunken", name: "Sunken" },
  { value: "custom", name: "Custom…" },
];

/** The furthest a custom shadow lies to a side, and its largest blur, in canvas units. */
export const MAX_SHADOW_OFFSET = 200;
export const MAX_SHADOW_BLUR = 100;

export const kindOfShadow = (look: ShadowLook | null | undefined): ShadowKind => (!look ? "none" : typeof look === "string" ? look : "custom");

/** The shadows `look` is made of on an object of the size `size`. A custom one is the same on every object. */
export function shadowsOf(look: ShadowLook, size: Size): readonly Shadow[] {
  if (typeof look === "object") return [look];
  return (look === "raised" ? RAISED : SUNKEN).map((layer) => grown(layer, size));
}

/** Custom starts with the wide shadow of the look it is chosen from, as the object shows it, and from None with that of Raised. */
function customFrom(look: ShadowLook | null, size: Size): Shadow {
  if (look && typeof look === "object") return look;
  const { x, y, blur, ...rest } = grown((look === "sunken" ? SUNKEN : RAISED).find((layer) => layer.wide)!, size);
  return { x: tenth(x, -MAX_SHADOW_OFFSET, MAX_SHADOW_OFFSET), y: tenth(y, -MAX_SHADOW_OFFSET, MAX_SHADOW_OFFSET), blur: tenth(blur, 0, MAX_SHADOW_BLUR), ...rest };
}

/** A pick in the inspector: one of the looks, or parts of a custom shadow, which leave every other look as it is. */
export type ShadowChanges = ShadowKind | (Partial<Omit<Shadow, "inside">> & { inside?: boolean });

const tenth = (value: number, least: number, most: number) => Math.min(most, Math.max(least, Math.round(value * 10) / 10)) || 0;

/** `look` after `change`, on an object of the size `size`; null for None. Numbers go to the next that is allowed, and what is none changes nothing. */
export function changedShadow(look: ShadowLook | null, change: ShadowChanges, size = SMALLEST): ShadowLook | null {
  if (change === "none") return null;
  if (change === "custom") return customFrom(look, size);
  if (typeof change === "string") return change === "raised" || change === "sunken" ? change : look;
  if (!look || typeof look === "string") return look;
  const { x, y, blur, color, inside } = change;
  const next: Shadow = { ...look };
  if (Number.isFinite(x)) next.x = tenth(x!, -MAX_SHADOW_OFFSET, MAX_SHADOW_OFFSET);
  if (Number.isFinite(y)) next.y = tenth(y!, -MAX_SHADOW_OFFSET, MAX_SHADOW_OFFSET);
  if (Number.isFinite(blur)) next.blur = tenth(blur!, 0, MAX_SHADOW_BLUR);
  next.color = colorIn(color) ?? look.color;
  if (inside === true) next.inside = true;
  else if (inside === false) delete next.inside;
  return next;
}

/** The look `o` has, null for None, or undefined for what cannot have a shadow. */
export const shadowLookOf = (o: BoardObject): ShadowLook | null | undefined => (o.type === "shape" || o.type === "image" ? (o.shadow ?? null) : undefined);

/** A shape or image with the look `look`, None for null; anything else is left as it is. */
export function withShadow(o: BoardObject, look: ShadowLook | null): BoardObject {
  if (o.type !== "shape" && o.type !== "image") return o;
  const next = { ...o };
  if (look) next.shadow = look;
  else delete next.shadow;
  return next;
}

/** A shape or image after `change`. */
export function reshadowed(o: BoardObject, change: ShadowChanges): BoardObject {
  if (o.type !== "shape" && o.type !== "image") return o;
  return withShadow(o, changedShadow(o.shadow ?? null, change, o));
}

/** The offset and the blur of a custom shadow are lengths. Raised and Sunken go by the size of the object. */
export const SHADOW_LENGTH: Length<ShadowLook> = {
  times(look, by) {
    if (typeof look === "string") return look;
    const offset = (v: number) => timesWithin(v, by, -MAX_SHADOW_OFFSET, MAX_SHADOW_OFFSET);
    return { ...look, x: offset(look.x), y: offset(look.y), blur: timesWithin(look.blur, by, 0, MAX_SHADOW_BLUR) };
  },
};

/** What throws a shadow. */
export interface Caster {
  /** The object it belongs to: a new one with every change. */
  owner: { id: string };
  segs: readonly Seg[];
  evenOdd: boolean;
  /** The box the outline fills. */
  box: Box;
  /** The line along the outline, if there is one: a shadow outside is thrown by its outer edge, and one inside by its inner edge. */
  line?: { width: number; dash: number[]; flat: boolean; seeThrough: boolean };
  /** The path `by` further out than the outline, or further in for less than 0, if a path says it. */
  edge?: (by: number) => Pick<Caster, "segs" | "box"> | null;
  /** Where a shadow inside is cut off, if not at the edge that throws it: it goes on below a line that covers it, or the fill would show between the two. */
  within?: readonly Seg[];
  /** Its fill or its line lets something through, so a shadow outside is cut out where it is. */
  seeThrough: boolean;
}

/** How far the line of `of` reaches beyond the outline. */
export const beyond = ({ line }: Caster): number => (line ? line.width / 2 : 0);

/** Draws what `body` draws of `caster` between its `shadows`: those outside lie below it, those inside on it. */
export function shaded(painter: Painter, caster: Caster, shadows: readonly Shadow[], body: () => void): void {
  const reach = beyond(caster);
  // The edge of the line itself throws the shadow where it is a path: that takes less than half the time.
  const from = (by: number): Caster => {
    const { line, edge, ...rest } = caster;
    const path = line && !line.dash.length && edge?.(by);
    return path ? { ...rest, ...path } : caster;
  };
  const outside = shadows.filter((s) => !s.inside);
  const inside = shadows.filter((s) => s.inside);
  if (outside.length) painter.shadows(from(reach), outside);
  body();
  if (inside.length) painter.shadows({ ...from(-reach), ...(caster.line && !caster.line.seeThrough && { within: caster.segs }) }, inside);
}

/** How many times its blur, which is a standard deviation, a shadow is seen beyond its outline. */
const REACH = 3;

/** How far `shadows` reach at most beyond the outline, to any side. */
export const reachOfShadows = (shadows: readonly Shadow[]): number => Math.max(...shadows.map((s) => REACH * s.blur + Math.hypot(s.x, s.y)));

/** The boxes around the shadows outside that `of` throws, whose outline has `points` where it lies on the board. */
export function shadowBoxes(of: Caster, points: readonly number[], shadows: readonly Shadow[]): Box[] {
  const box = around(boxOf([...points]), beyond(of));
  return shadows
    .filter((s) => !s.inside)
    .map((s) => {
      const { x, y, w, h } = around(box, REACH * s.blur);
      return { x: x + s.x, y: y + s.y, w, h };
    });
}

/** The colours of the fill and of the line that an SVG filter for a shadow inside is given: only the first throws it, less where the line lies. */
export const THROWS = "#ff0000";
export const HOLDS = "#000000";

/** An SVG filter that makes of a filled outline, with its line, its `shadows`, which all lie on one side of it, for one that is turned by
 * `angle` degrees: the light stays where it is. `n` writes a number. */
export function shadowFilter(id: string, of: Caster, shadows: readonly Shadow[], angle: number, n: (v: number) => string): string {
  const { box, seeThrough } = of;
  const { x, y, w, h } = around(box, beyond(of) + reachOfShadows(shadows) + 2);
  const back = (-angle * Math.PI) / 180;
  const [cos, sin] = [Math.cos(back), Math.sin(back)];
  // What the line leaves of the fill is as opaque as it is red.
  const inLine = of.line && shadows[0].inside;
  const form = inLine ? "form" : "SourceAlpha";
  const formed = inLine ? '<feColorMatrix in="SourceGraphic" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 1 -1" result="form"/>' : "";
  const steps = shadows.map((s, i) => {
    const blurred = s.blur ? `<feGaussianBlur in="${form}" stdDeviation="${n(s.blur)}"/>` : "";
    const moved = `<feOffset${s.blur ? "" : ` in="${form}"`} dx="${n(s.x * cos - s.y * sin)}" dy="${n(s.x * sin + s.y * cos)}" result="moved${i}"/>`;
    const coloured = `<feFlood flood-color="${opaque(s.color)}" flood-opacity="${n(opacityOf(s.color))}"/><feComposite in2="moved${i}" operator="${s.inside ? "out" : "in"}"/>`;
    const cut = s.inside ? (of.within ? null : "in") : seeThrough ? "out" : null;
    return `${blurred}${moved}${coloured}${cut ? `<feComposite in2="${form}" operator="${cut}" result="shadow${i}"/>` : `<feOffset result="shadow${i}"/>`}`;
  });
  const nodes = shadows.map((_, i) => `<feMergeNode in="shadow${i}"/>`).reverse();
  return `<filter id="${id}" filterUnits="userSpaceOnUse" x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" color-interpolation-filters="sRGB">${formed}${steps.join("")}<feMerge>${nodes.join("")}</feMerge></filter>`;
}
