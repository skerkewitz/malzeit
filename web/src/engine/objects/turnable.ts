// What makes a type of object one that can turn (ADR-6J3VPXSA). The type itself is written as if
// every object of it were upright, and `turnable` puts the angle around that: a new type that can turn needs
// nothing but this.
import { boxOf, type Box } from "../box";
import { angleOf, changedInOwnTerms, isAskew, middleOf, movedAbout, quarterTurned, turnedPlace, turnedPoints, withAngle } from "../turn";
import type { Measure } from "../text";
import type { BoardObject, Turned } from "../types";
import { isNumber } from "./checks";
import type { ObjectDefinition } from "./definition";

export function turnable<T extends BoardObject & Turned & { x: number; y: number }>(type: Omit<ObjectDefinition<T>, "angled" | "turn" | "ownBox">): ObjectDefinition<T> {
  const ownBox: ObjectDefinition<T>["bounds"] = (o, measure) => type.bounds(o, measure);
  const onBoard = (points: number[], o: T, measure: Measure): number[] => (angleOf(o) ? turnedPoints(points, middleOf(ownBox(o, measure)), angleOf(o)) : points);
  const outline: ObjectDefinition<T>["outline"] = (o, measure) => onBoard(type.outline(o, measure), o, measure);
  // Its box is that around the whole form, as it is while it is upright.
  const whole: ObjectDefinition<T>["outline"] = (o, measure) => onBoard(type.whole?.(o, measure) ?? type.outline(o, measure), o, measure);
  return {
    ...type,
    check(raw) {
      const { angle = 0 } = raw;
      if (!isNumber(angle) || angle < 0 || angle >= 360) return null;
      const checked = type.check(raw);
      return checked && angle ? { ...checked, angle } : checked;
    },
    bounds: (o, measure) => (isAskew(angleOf(o)) ? boxOf(whole(o, measure)) : quarterTurned(ownBox(o, measure), angleOf(o))),
    ownBox,
    outline,
    whole,
    distance(o, px, py, measure) {
      const angle = angleOf(o);
      const { x, y } = angle ? turnedPlace({ x: px, y: py }, middleOf(ownBox(o, measure)), -angle) : { x: px, y: py };
      return type.distance(o, x, y, measure);
    },
    transform(o, t) {
      // Scaled alike in both directions, or only moved, it stays what it is about its middle. What always
      // keeps its proportions is never scaled in another way, and need not hold its width and height.
      if (t.sx === t.sy || type.keepsRatio) return type.transform(o, t);
      return changedInOwnTerms(o as T & Box, t, (own, by) => type.transform(own, by) as T & Box);
    },
    draw(painter, o, measure, withoutText) {
      const angle = angleOf(o);
      if (!angle) type.draw(painter, o, measure, withoutText);
      else painter.turned(angle, middleOf(ownBox(o, measure)), (p) => type.draw(p, o, measure, withoutText));
    },
    angled: true,
    turn: (o, about, by, measure) => withAngle(movedAbout(o, about, by, ownBox(o, measure)), angleOf(o) + by),
  };
}
