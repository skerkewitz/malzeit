// A connector: a line with or without heads whose ends can stick to other objects.
import { opacityOf, opaque } from "../color";
import { around, boxOf, distanceToBox, distanceToPolyline, pointInLoop } from "../box";
import { connectorDash, connectorTurned, geometryOf } from "../connectorPath";
import { CONNECTOR_TEXT_SIZE, connectorTexts, labelCorners, readsAsMarkdown } from "../connectorText";
import { kindName } from "../kindNames";
import { isFlat } from "../lineEnds";
import { readable } from "../markdown";
import { isHeadShape } from "../palette";
import { polySegs } from "../path";
import { drawRich } from "../richText";
import { MAX_TEXT_SIZE, MIN_TEXT_SIZE } from "../shapes";
import { MAX_WIDTH, MIN_WIDTH } from "../style";
import type { Binding, ConnectorObject, ElbowLeg, HeadShape, TextPlace, ViaPoint } from "../types";
import { cutCodeIn, endsIn, fontIn, isNumber, isRecord, lineOf, markdownIn, numbers, type Raw } from "./checks";
import type { ObjectDefinition } from "./definition";
import { within } from "./lengths";

/** The most control points a connector may have. */
const MAX_VIA = 200;

function binding(v: unknown): Binding | undefined | null {
  if (v === undefined) return undefined;
  if (!isRecord(v) || typeof v.id !== "string" || !numbers(v, ["fx", "fy"])) return null;
  if (v.exact !== undefined && v.exact !== true) return null;
  return { id: v.id, fx: v.fx as number, fy: v.fy as number, ...(v.exact && { exact: true as const }) };
}

/** The control points of `v`: undefined when there are none, null when it is not a list of
 * points ordered by `t` with 0 < t < 1 (ADR-6J5CE00R). */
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
 * take turns (ADR-6J5CE00R). */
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

const PLACES: readonly TextPlace[] = ["startText", "text", "endText"];

/** The texts of `raw` and how they are set, each left out at its default, or null for a value one
 * cannot have (ADR-6J5CE18T). */
function textsIn(raw: Raw): Pick<ConnectorObject, TextPlace | "textAt" | "textSize" | "markdown" | "cutCode" | "font"> | null {
  const marked = markdownIn(raw);
  const cut = cutCodeIn(raw);
  const font = fontIn(raw);
  if (!marked || !cut || !font) return null;
  const out: Pick<ConnectorObject, TextPlace | "textAt" | "textSize" | "markdown" | "cutCode" | "font"> = { ...marked, ...cut, ...font };
  for (const place of PLACES) {
    const text = raw[place];
    if (text === undefined) continue;
    if (typeof text !== "string") return null;
    if (text !== "") out[place] = text;
  }
  const { textAt, textSize } = raw;
  if (textAt !== undefined) {
    if (!isNumber(textAt) || textAt < 0 || textAt > 1) return null;
    if (textAt !== 0.5) out.textAt = textAt;
  }
  if (textSize !== undefined) {
    if (!isNumber(textSize) || textSize <= 0) return null;
    if (textSize !== CONNECTOR_TEXT_SIZE) out.textSize = textSize;
  }
  return out;
}

export const connector: ObjectDefinition<ConnectorObject> = {
  /** Lines and arrows of format 4 and older, in files and in rooms an older malzeit began,
   * become connectors: a line without heads, an arrow with an open arrow at its end unless it
   * holds an end head of its own (ADR-6J5CE00R). A head of "none" is left out. */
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
    const texts = textsIn(raw);
    const ends = endsIn(raw);
    if (!texts || !ends) return null;
    if (start === null || end === null || startHead === null || endHead === null || points === null || inner === null) return null;
    if (dash !== undefined && dash !== "solid" && dash !== "dashed" && dash !== "dotted") return null;
    if (route !== undefined && route !== "straight" && route !== "elbow" && route !== "curve") return null;
    if (bend !== undefined && !isNumber(bend)) return null;
    const { id, x1, y1, x2, y2 } = raw;
    const c: ConnectorObject = { id, type: "connector", x1, y1, x2, y2, ...line, ...ends, ...texts };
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
  bounds: (o, measure) => boxOf([...geometryOf(o).outline, ...labelCorners(o, measure)]),
  outline: (o, measure) => [...geometryOf(o).outline, ...labelCorners(o, measure)],
  distance(o, px, py, measure) {
    const geometry = geometryOf(o);
    let best = distanceToPolyline(px, py, geometry.line);
    for (const h of geometry.heads) {
      const pts = h.closed ? [...h.points, h.points[0], h.points[1]] : h.points;
      best = Math.min(best, h.filled && pointInLoop(px, py, h.points) ? 0 : distanceToPolyline(px, py, pts));
    }
    // The line counts in the gap around the text too, so there is no hole in it.
    for (const { box } of connectorTexts(o, measure).labels) best = Math.min(best, distanceToBox(px, py, box));
    return best;
  },
  halfWidth: (o) => o.width / 2,
  transform(o, t) {
    const x = (v: number) => v * t.sx + t.tx;
    const y = (v: number) => v * t.sy + t.ty;
    const next = { ...o, x1: x(o.x1), y1: y(o.y1), x2: x(o.x2), y2: y(o.y2) };
    // Control points keep their share of the way and scale their offsets (ADR-6J5CE00R).
    if (o.via) next.via = o.via.map((v) => ({ t: v.t, dx: v.dx * t.sx, dy: v.dy * t.sy }));
    if (o.legs) next.legs = o.legs.map((l) => ({ ...l, d: l.d * (l.axis === "x" ? t.sx : t.sy) }));
    if (o.bend !== undefined) next.bend = (o.bend * (t.sx + t.sy)) / 2;
    return next;
  },
  lengths: { width: within(() => [MIN_WIDTH, MAX_WIDTH]), textSize: within(() => [MIN_TEXT_SIZE, MAX_TEXT_SIZE], () => CONNECTOR_TEXT_SIZE) },
  turn: connectorTurned,
  draw(painter, o, measure, withoutText) {
    const { heads } = geometryOf(o);
    const { width } = o;
    const flat = isFlat(o);
    const color = opaque(o.color);
    const writing = typeof withoutText === "object" ? withoutText : null;
    const { line, labels } = connectorTexts(o, measure, writing);
    // Parts of one stroke that overlap look like one, so the usual see-through arrow needs no
    // `faded`, which is slow. Flat ends are the line's alone.
    if (opacityOf(o.color) < 1 && !(flat && heads.length) && !labels.length && !connectorDash(o).length && !heads.some((h) => h.filled)) {
      const parts = [...line.map((part) => polySegs(part)), ...heads.map((h) => polySegs(h.points, h.closed))];
      painter.path(parts.flat(), { line: { color: o.color, width, flat } });
      return;
    }
    painter.faded(opacityOf(o.color), around(connector.bounds(o, measure), width), (p) => {
      p.path(line.flatMap((part) => polySegs(part)), { line: { color, width, dash: connectorDash(o), flat } });
      // The heads are solid whatever the line's dash, and round whatever its ends.
      for (const h of heads) p.path(polySegs(h.points, h.closed), { ...(h.filled && { fill: color }), line: { color, width } });
      for (const { place, box, size, lines, formatted } of labels) {
        if (place === writing?.place) continue;
        if (formatted) drawRich(p, formatted, color);
        else p.text({ lines, x: box.x + box.w / 2, top: box.y, size, family: o.font, color, align: "center" });
      }
    });
  },
  formatted: (o, measure) => connectorTexts(o, measure).labels.flatMap((l) => l.formatted ?? []),
  look: "line",
  holdsEnds: false,
  keepsRatio: false,
  opens: false,
  name: (o) => kindName(o.startHead || o.endHead ? "arrow" : "line"),
  words: (o) => PLACES.flatMap((place) => o[place] ?? []).join("\n"),
  reads: (o) => PLACES.flatMap((place) => (o[place] ? [{ place, text: readsAsMarkdown(o, o[place]) ? readable(o[place]) : o[place] }] : [])),
  laid(o, measure, place) {
    const label = connectorTexts(o, measure).labels.find((l) => l.place === place);
    return label ? (label.formatted ?? { lines: label.lines, x: label.box.x + label.box.w / 2, top: label.box.y, size: label.size, family: o.font, align: "center" }) : null;
  },
};
