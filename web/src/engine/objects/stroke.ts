// A stroke of the pen or of the highlighter.
import { boxOf, distanceToPolyline } from "../box";
import { curveSegments, isDot } from "../curve";
import { kindName } from "../kindNames";
import type { Painter } from "../painter";
import { onTenth, pointsOnTenth } from "../strokes";
import { MIN_WIDTH, widthsFor } from "../style";
import { turnedPoints } from "../turn";
import type { Stroke } from "../types";
import { highlightIn, isNumber, lineOf } from "./checks";
import type { ObjectDefinition } from "./definition";
import { within } from "./lengths";

export const stroke: ObjectDefinition<Stroke> = {
  check(raw) {
    const { id, points } = raw;
    const line = lineOf(raw);
    const highlight = highlightIn(raw);
    if (!line || !highlight || !Array.isArray(points) || points.length < 2 || points.length % 2 || !points.every(isNumber)) return null;
    // On the tenth, as every stroke is kept (ADR-6HRH9JCS): the step from older versions.
    return { id, type: "stroke", points: pointsOnTenth(points), ...line, ...highlight };
  },
  bounds: (o) => boxOf(o.points),
  outline: (o) => o.points,
  distance: (o, px, py) => distanceToPolyline(px, py, o.points),
  halfWidth: (o) => o.width / 2,
  // Kept on the tenth, as strokes are stored (ADR-6HRH9JCS).
  transform: (o, t) => ({ ...o, points: o.points.map((v, i) => onTenth(i % 2 === 0 ? v * t.sx + t.tx : v * t.sy + t.ty)) }),
  lengths: { width: within((o) => [MIN_WIDTH, widthsFor(o).most]) },
  turn: (o, about, by) => ({ ...o, points: turnedPoints(o.points, about, by).map(onTenth) }),
  draw(painter, o) {
    const line = (p: Painter) => {
      if (isDot(o.points)) p.dot(o.points[0], o.points[1], o.width / 2, o.color);
      else p.path(curveSegments(o.points), { line: o });
    };
    if (o.highlight) painter.multiplied(line);
    else line(painter);
  },
  look: "line",
  holdsEnds: false,
  keepsRatio: false,
  opens: false,
  name: (o) => kindName(o.highlight ? "highlighter stroke" : "pen stroke"),
  words: () => "",
  reads: () => [],
};
