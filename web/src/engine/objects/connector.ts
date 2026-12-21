// A connector: a line with or without heads whose ends can stick to other objects.
import { boxOf, distanceToPolyline, pointInLoop } from "../box";
import { connectorDash, geometryOf } from "../connectorPath";
import { isHeadShape } from "../palette";
import { polySegs } from "../path";
import type { Binding, ConnectorObject, ElbowLeg, HeadShape, ViaPoint } from "../types";
import { isNumber, isRecord, lineOf, numbers } from "./checks";
import type { ObjectDefinition } from "./definition";

/** The most control points a connector may have. */
const MAX_VIA = 200;

function binding(v: unknown): Binding | undefined | null {
  if (v === undefined) return undefined;
  if (!isRecord(v) || typeof v.id !== "string" || !numbers(v, ["fx", "fy"])) return null;
  return { id: v.id, fx: v.fx as number, fy: v.fy as number };
}

/** The control points of `v`: undefined when there are none, null when it is not a list of
 * points ordered by `t` with 0 < t < 1 (ADR-6HRZN130). */
function via(v: unknown): ViaPoint[] | undefined | null {
  if (v === undefined) return undefined;
  if (!Array.isArray(v) || v.length > MAX_VIA) return null;
  const out: ViaPoint[] = [];
  for (const p of v) {
    if (!isRecord(p) || !numbers(p, ["t", "dx", "dy"])) return null;
    const t = p.t as number;
    if (t <= 0 || t >= 1 || (out.length && t < out[out.length - 1].t)) return null;
    out.push({ t, dx: p.dx as number, dy: p.dy as number });
  }
  return out.length ? out : undefined;
}

/** The legs of `v`: undefined when there are none, null when it is not a list of them whose axes
 * take turns (ADR-6HS6GHSY). */
function legs(v: unknown): ElbowLeg[] | undefined | null {
  if (v === undefined) return undefined;
  if (!Array.isArray(v) || v.length > MAX_VIA) return null;
  const out: ElbowLeg[] = [];
  for (const l of v) {
    if (!isRecord(l) || !numbers(l, ["t", "d"]) || (l.axis !== "x" && l.axis !== "y")) return null;
    const t = l.t as number;
    if (t < 0 || t > 1 || l.axis === out[out.length - 1]?.axis) return null;
    out.push({ axis: l.axis, t, d: l.d as number });
  }
  return out.length ? out : undefined;
}

/** A head of `raw`: undefined when it has none, null when it is not a head. */
function head(v: unknown): HeadShape | undefined | null {
  if (v === undefined) return undefined;
  return isHeadShape(v) ? v : null;
}

export const connector: ObjectDefinition<ConnectorObject> = {
  /** Lines and arrows of format 4 and older, in files and in rooms an older malzeit began,
   * become connectors: a line without heads, an arrow with an open arrow at its end unless it
   * holds an end head of its own (ADR-6HRP3AY2). A head of "none" is left out. */
  check(raw) {
    const line = lineOf(raw);
    if (!line || !numbers(raw, ["x1", "y1", "x2", "y2"])) return null;
    const start = binding(raw.start);
    const end = binding(raw.end);
    const startHead = head(raw.startHead);
    const endHead = raw.type === "arrow" && raw.endHead === undefined ? "arrow" : head(raw.endHead);
    const { dash, route, bend } = raw;
    const points = via(raw.via);
    const inner = legs(raw.legs);
    if (start === null || end === null || startHead === null || endHead === null || points === null || inner === null) return null;
    if (dash !== undefined && dash !== "solid" && dash !== "dashed" && dash !== "dotted") return null;
    if (route !== undefined && route !== "straight" && route !== "elbow" && route !== "curve") return null;
    if (bend !== undefined && !isNumber(bend)) return null;
    const { id, x1, y1, x2, y2 } = raw;
    const c: ConnectorObject = { id, type: "connector", x1, y1, x2, y2, ...line };
    if (start) c.start = start;
    if (end) c.end = end;
    if (startHead && startHead !== "none") c.startHead = startHead;
    if (endHead && endHead !== "none") c.endHead = endHead;
    if (dash === "dashed" || dash === "dotted") c.dash = dash;
    if (route === "elbow" || route === "curve") c.route = route;
    if (points) c.via = points;
    if (inner) c.legs = inner;
    if (bend !== undefined) c.bend = bend;
    return c;
  },
  bounds: (o) => boxOf(geometryOf(o).outline),
  outline: (o) => geometryOf(o).outline,
  distance(o, px, py) {
    const geometry = geometryOf(o);
    let best = distanceToPolyline(px, py, geometry.line);
    for (const h of geometry.heads) {
      const pts = h.closed ? [...h.points, h.points[0], h.points[1]] : h.points;
      best = Math.min(best, h.filled && pointInLoop(px, py, h.points) ? 0 : distanceToPolyline(px, py, pts));
    }
    return best;
  },
  halfWidth: (o) => o.width / 2,
  transform(o, t) {
    const x = (v: number) => v * t.sx + t.tx;
    const y = (v: number) => v * t.sy + t.ty;
    const next = { ...o, x1: x(o.x1), y1: y(o.y1), x2: x(o.x2), y2: y(o.y2) };
    // Control points keep their share of the way and scale their offsets (ADR-6HRZN130).
    if (o.via) next.via = o.via.map((v) => ({ t: v.t, dx: v.dx * t.sx, dy: v.dy * t.sy }));
    if (o.legs) next.legs = o.legs.map((l) => ({ ...l, d: l.d * (l.axis === "x" ? t.sx : t.sy) }));
    if (o.bend !== undefined) next.bend = (o.bend * (t.sx + t.sy)) / 2;
    return next;
  },
  draw(painter, o) {
    const { line, heads } = geometryOf(o);
    const { color, width } = o;
    painter.path(polySegs(line), { line: { color, width, dash: connectorDash(o) } });
    // The heads are solid whatever the line's dash.
    for (const h of heads) painter.path(polySegs(h.points, h.closed), { ...(h.filled && { fill: color }), line: { color, width } });
  },
  look: "line",
  holdsEnds: false,
  keepsRatio: false,
  opens: false,
  words: () => "",
};
