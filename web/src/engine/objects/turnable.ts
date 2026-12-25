// What makes a type of object with a box one that can turn (ADR-6J3VPXSA). The type itself is written as if
// every object of it were upright, and `turnable` puts the angle around that: a new type that can turn needs
// nothing but this.
import { boxOf, type Box } from "../box";
import { angleOf, changedInOwnTerms, isAskew, middleOf, movedAbout, quarterTurned, turnedPlace, turnedPoints, withAngle } from "../turn";
import type { BoardObject, Turned } from "../types";
import { isNumber } from "./checks";
import type { ObjectDefinition } from "./definition";

export function turnable<T extends BoardObject & Box & Turned>(type: Omit<ObjectDefinition<T>, "angled" | "turn">): ObjectDefinition<T> {
  const outline: ObjectDefinition<T>["outline"] = (o, measure) => {
    const angle = angleOf(o);
    return angle ? turnedPoints(type.outline(o, measure), middleOf(o), angle) : type.outline(o, measure);
  };
  return {
    ...type,
    check(raw) {
      const { angle = 0 } = raw;
      if (!isNumber(angle) || angle < 0 || angle >= 360) return null;
      const checked = type.check(raw);
      return checked && angle ? { ...checked, angle } : checked;
    },
    bounds: (o, measure) => (isAskew(angleOf(o)) ? boxOf(outline(o, measure)) : quarterTurned(type.bounds(o, measure), angleOf(o))),
    outline,
    distance(o, px, py, measure) {
      const { x, y } = turnedPlace({ x: px, y: py }, middleOf(o), -angleOf(o));
      return type.distance(o, x, y, measure);
    },
    transform(o, t) {
      // Only moved: what it is stays the same to the last digit.
      if (t.sx === 1 && t.sy === 1) return type.transform(o, t);
      return changedInOwnTerms(o, t, type.transform);
    },
    draw(painter, o, measure, withoutText) {
      const angle = angleOf(o);
      if (!angle) type.draw(painter, o, measure, withoutText);
      else painter.turned(angle, middleOf(o), (p) => type.draw(p, o, measure, withoutText));
    },
    angled: true,
    turn: (o, about, by) => withAngle(movedAbout(o, about, by), angleOf(o) + by),
  };
}
