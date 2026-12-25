// A pen stroke.
import { boxOf, distanceToPolyline } from "../box";
import { curveSegments, isDot } from "../curve";
import { kindName } from "../kindNames";
import { onTenth, pointsOnTenth } from "../strokes";
import { turnedPoints } from "../turn";
import type { Stroke } from "../types";
import { isNumber, lineOf } from "./checks";
import type { ObjectDefinition } from "./definition";

export const stroke: ObjectDefinition<Stroke> = {
  check(raw) {
    const { id, points } = raw;
    const line = lineOf(raw);
    if (!line || !Array.isArray(points) || points.length < 2 || points.length % 2 || !points.every(isNumber)) return null;
    // On the tenth, as every stroke is kept (ADR-6HRH9JCS): the step from older versions.
    return { id, type: "stroke", points: pointsOnTenth(points), ...line };
  },
  bounds: (o) => boxOf(o.points),
  outline: (o) => o.points,
  distance: (o, px, py) => distanceToPolyline(px, py, o.points),
  halfWidth: (o) => o.width / 2,
  // Kept on the tenth, as strokes are stored (ADR-6HRH9JCS).
  transform: (o, t) => ({ ...o, points: o.points.map((v, i) => onTenth(i % 2 === 0 ? v * t.sx + t.tx : v * t.sy + t.ty)) }),
  turn: (o, about, by) => ({ ...o, points: turnedPoints(o.points, about, by).map(onTenth) }),
  draw(painter, o) {
    if (isDot(o.points)) painter.dot(o.points[0], o.points[1], o.width / 2, o.color);
    else painter.path(curveSegments(o.points), { line: o });
  },
  look: "line",
  holdsEnds: false,
  keepsRatio: false,
  opens: false,
  name: () => kindName("pen stroke"),
  words: () => "",
};
