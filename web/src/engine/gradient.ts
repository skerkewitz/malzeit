// A gradient as the fill of a shape (ADR-6J4WBMCP; drawing-style spec, "Gradient as a fill"): the shape's `fill` is its
// first colour, and `gradient` says how it goes on from there. Its two places are shares of the shape's box, so
// that it follows when the shape is resized, and turns with it.
import type { Box } from "./box";
import { colorIn } from "./color";
import { relooked } from "./frameLook";
import type { Fill } from "./painter";
import { FILL_COLORS } from "./palette";
import type { BoardObject, Gradient, GradientKind, ShapeObject } from "./types";

type Point = { x: number; y: number };
type Share = Gradient["from"];

/** How far outside the box a place can be, in shares of it. */
export const MAX_SHARE = 10;
/** What can be typed: the centre from -200% to 200% of the box, the reach from 1% to 500%. */
const CENTRE = 2;
const REACH = { min: 0.01, max: 5 };

export const FILL_KINDS = [
  { value: "plain", name: "Plain" },
  { value: "linear", name: "Linear" },
  { value: "radial", name: "Radial" },
] as const;
export type FillKind = "plain" | GradientKind;

/** Where a new gradient runs: from the top to the bottom, or from the middle to the edges. */
const STARTS: Record<GradientKind, Pick<Gradient, "from" | "to">> = {
  linear: { from: [0.5, 0], to: [0.5, 1] },
  radial: { from: [0.5, 0.5], to: [1, 0.5] },
};

/** The gradient `o` is filled with. One without a fill, as when one person takes the fill away while another turns
 * the gradient, is kept and not drawn. */
export const gradientOf = (o: Pick<ShapeObject, "fill" | "gradient">): Gradient | null => (o.fill === undefined ? null : (o.gradient ?? null));

/** The colour it ends with. */
export const secondOf = (g: Gradient): string => g.stops[g.stops.length - 1][1];

const isShare = (v: unknown): v is Share => Array.isArray(v) && v.length === 2 && v.every((n) => typeof n === "number" && Math.abs(n) <= MAX_SHARE);
const apart = (a: Share, b: Share) => a[0] !== b[0] || a[1] !== b[1];

/** The gradient in `raw` as a shape holds it, or null when it is none. For now it has one stop after the first
 * colour, at its end. */
export function checkedGradient(raw: unknown): Gradient | null {
  if (typeof raw !== "object" || raw === null) return null;
  const { kind, from, to, stops } = raw as Record<string, unknown>;
  if ((kind !== "linear" && kind !== "radial") || !isShare(from) || !isShare(to) || !apart(from, to)) return null;
  if (!Array.isArray(stops) || stops.length !== 1) return null;
  const [stop] = stops as unknown[];
  if (!Array.isArray(stop) || stop.length !== 2 || stop[0] !== 1) return null;
  const color = colorIn(stop[1]);
  return color === null ? null : { kind, from: [from[0], from[1]], to: [to[0], to[1]], stops: [[1, color]] };
}

/** A clearly darker tone of `color`, which a new gradient ends with; a lighter one where it is nearly black. */
export function toneOf(color: string): string {
  const channels = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16) / 255);
  const dark = Math.max(...channels) < 0.3;
  // The power keeps the tone: of light blue it takes more red than blue.
  const next = channels.map((c) => (dark ? c + (1 - c) * 0.35 : 0.8 * c ** 1.5));
  return `#${next.map((c) => Math.round(c * 255).toString(16).padStart(2, "0")).join("")}${color.slice(7)}`;
}

/** The place `share` of `box` stands for. */
export const placeOf = ({ x, y, w, h }: Box, [fx, fy]: Share): Point => ({ x: x + fx * w, y: y + fy * h });

// The sum makes 0 of -0, which a file does not hold.
const rounded = (share: number) => Math.min(MAX_SHARE, Math.max(-MAX_SHARE, Math.round(share * 1e4) / 1e4)) + 0;
/** The share of `box` that `p` lies at. */
export const shareOf = ({ x, y, w, h }: Box, p: Point): Share => [rounded((p.x - x) / (w || 1)), rounded((p.y - y) / (h || 1))];

/** `g` between other places, or null where these are one. */
export const between = (g: Gradient, from: Share, to: Share): Gradient | null => (apart(from, to) ? { ...g, from, to } : null);

/** `g` with its centre at `from`; it reaches as far as before. */
export const centred = (g: Gradient, from: Share): Gradient => between(g, from, [rounded(g.to[0] + from[0] - g.from[0]), rounded(g.to[1] + from[1] - g.from[1])]) ?? g;

/** Where a linear gradient in `box` runs to, in degrees from the top, clockwise. */
export function directionOf(box: Box, g: Gradient): number {
  const [a, b] = [placeOf(box, g.from), placeOf(box, g.to)];
  return ((Math.atan2(b.x - a.x, a.y - b.y) * 180) / Math.PI + 360) % 360;
}

/** How far a radial gradient reaches, as a share of the box. */
export const reachOf = (g: Gradient): number => Math.hypot(g.to[0] - g.from[0], g.to[1] - g.from[1]);

/** How long a line in the direction `degrees` is that takes in all of `box`. */
function across({ w, h }: Box, degrees: number): number {
  const t = (degrees * Math.PI) / 180;
  return Math.abs(w * Math.sin(t)) + Math.abs(h * Math.cos(t));
}

/** `g` turned to `degrees` about its middle; it takes in as much of the box as before. */
function directed(box: Box, g: Gradient, degrees: number): Gradient {
  const [a, b] = [placeOf(box, g.from), placeOf(box, g.to)];
  const before = across(box, directionOf(box, g));
  const half = ((before ? Math.hypot(b.x - a.x, b.y - a.y) / before : 1) * across(box, degrees)) / 2;
  const t = (degrees * Math.PI) / 180;
  const [dx, dy] = [half * Math.sin(t), -half * Math.cos(t)];
  const [x, y] = [(a.x + b.x) / 2, (a.y + b.y) / 2];
  return between(g, shareOf(box, { x: x - dx, y: y - dy }), shareOf(box, { x: x + dx, y: y + dy })) ?? g;
}

/** What the controls set of a gradient; what is left out stays. */
export interface GradientChanges {
  kind?: FillKind;
  /** The second colour. */
  second?: string;
  /** The two colours change places. */
  swap?: true;
  /** Of a linear one: its direction, in degrees from the top, clockwise. */
  angle?: number;
  /** Of a radial one: its centre and how far it reaches, in shares of the box. */
  centreX?: number;
  centreY?: number;
  reach?: number;
}

const within = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/** A shape or a frame whose gradient is changed by `changes`; anything else, and a plain fill that is not made a gradient, is left as
 * it is. A shape without a fill gets one with the gradient. */
export function regraded<T extends BoardObject>(object: T, changes: GradientChanges): T {
  if (object.type === "frame") return relooked(object, (rect) => regraded(rect, changes)) as BoardObject as T;
  if (object.type !== "shape") return object;
  const o: ShapeObject = object;
  const { kind, second, swap, angle, centreX, centreY, reach } = changes;
  if (kind === "plain") {
    const { gradient, ...plain } = o;
    return gradient ? (plain as T) : object;
  }
  let fill = o.fill ?? FILL_COLORS[0].value;
  let g = gradientOf(o);
  if (kind && kind !== g?.kind) g = { kind, ...STARTS[kind], stops: g?.stops ?? [[1, toneOf(fill)]] };
  if (!g) return object;
  const color = colorIn(second);
  if (color) g = { ...g, stops: [[1, color]] };
  if (swap) [fill, g] = [secondOf(g), { ...g, stops: [[1, fill]] }];
  if (g.kind === "linear") {
    if (angle !== undefined && Number.isFinite(angle)) g = directed(o, g, angle);
  } else {
    const [x = g.from[0], y = g.from[1]] = [centreX, centreY];
    if (Number.isFinite(x) && Number.isFinite(y) && (x !== g.from[0] || y !== g.from[1])) g = centred(g, [rounded(within(x, -CENTRE, CENTRE)), rounded(within(y, -CENTRE, CENTRE))]);
    if (reach !== undefined && Number.isFinite(reach)) {
      const by = within(reach, REACH.min, REACH.max) / reachOf(g);
      const { from, to } = g;
      g = between(g, from, [rounded(from[0] + (to[0] - from[0]) * by), rounded(from[1] + (to[1] - from[1]) * by)]) ?? g;
    }
  }
  return { ...o, fill, gradient: g } as T;
}

/** What `o` is filled with, in canvas units. */
export function fillOf(o: ShapeObject): Fill | undefined {
  const g = gradientOf(o);
  if (!g) return o.fill;
  const [from, to] = [placeOf(o, g.from), placeOf(o, g.to)];
  const reach = reachOf(g);
  const radii = { x: reach * o.w, y: reach * o.h };
  // A shape as flat as a line leaves no room for it.
  if (g.kind === "linear" ? from.x === to.x && from.y === to.y : !radii.x || !radii.y) return secondOf(g);
  const stops: [number, string][] = [[0, o.fill!], ...g.stops];
  return g.kind === "linear" ? { kind: "linear", from, to, stops } : { kind: "radial", centre: from, radii, stops };
}
