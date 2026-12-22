// A shape of any kind, with its fill and text, and a rectangle's corners (shapes.ts holds the
// kinds).
import { distanceToPolyline, placed, pointInLoop } from "../box";
import { alignOf, checkedCorners, cornerRadius, cornersOf, dashPattern, DEFAULT_TEXT_SIZE, FILL_PATTERN, isFilled, isFormMeaning, isShapeKind, shapeFormatted, shapePaths, shapePolygon, shapeTextLayout } from "../shapes";
import { drawRich } from "../richText";
import type { ShapeObject } from "../types";
import { boxIn, isNumber, keptIn, lineOf, markdownIn } from "./checks";
import type { ObjectDefinition } from "./definition";

export const shape: ObjectDefinition<ShapeObject> = {
  /** The `rect` and `ellipse` objects of 0.2.0 and older become shapes this way (ADR-6HPC35GD),
   * and a rounded box of format 12 and older a rectangle with the radius it was drawn with
   * (ADR-6HVT8MTV). Only rectangles draw a radius; one left on another kind, as by a change of
   * kind and a change of radius meeting in a room, is kept and not drawn. So is a meaning whose
   * form the shape does not have; it does not count (`meaningOf`). */
  check(raw) {
    const held = raw.type === "shape" ? raw.shape : raw.type;
    const old = held === "roundrect";
    const kind = old ? "rect" : held;
    const line = lineOf(raw);
    const box = boxIn(raw, true);
    const kept = keptIn(raw);
    const marked = markdownIn(raw);
    if (!line || !box || !kept || !marked || !isShapeKind(kind)) return null;
    const shape: ShapeObject = { id: raw.id, type: "shape", shape: kind, ...box, ...line, ...kept, ...marked };
    const { meaning, fill, outline, text, textSize, fit, textAlign } = raw;
    const radius = old && raw.radius === undefined ? cornerRadius(box.w, box.h) : checkedCorners(raw.radius);
    if (radius === null) return null;
    if (radius !== undefined) shape.radius = radius;
    if (meaning !== undefined) {
      if (!isFormMeaning(meaning)) return null;
      shape.meaning = meaning;
    }
    if (fill !== undefined) {
      if (typeof fill !== "string" || !FILL_PATTERN.test(fill)) return null;
      shape.fill = fill.toLowerCase();
    }
    if (outline !== undefined && outline !== "solid") {
      if (outline !== "dashed" && outline !== "dotted") return null;
      shape.outline = outline;
    }
    if (text !== undefined) {
      if (typeof text !== "string") return null;
      if (text !== "") shape.text = text;
    }
    if (textSize !== undefined) {
      if (!isNumber(textSize) || textSize <= 0) return null;
      if (textSize !== DEFAULT_TEXT_SIZE) shape.textSize = textSize;
    }
    if (fit !== undefined && fit !== "shrink") {
      if (fit !== "grow" && fit !== "overflow") return null;
      shape.fit = fit;
    }
    if (textAlign !== undefined && textAlign !== "center") {
      if (textAlign !== "left") return null;
      shape.textAlign = textAlign;
    }
    return shape;
  },
  bounds: ({ x, y, w, h }) => ({ x, y, w, h }),
  outline: (o) => shapePolygon(o).outline,
  distance(o, px, py) {
    const { outline, detail } = shapePolygon(o);
    if (isFilled(o) && pointInLoop(px, py, outline)) return 0;
    const closed = outline.length >= 2 ? [...outline, outline[0], outline[1]] : outline;
    const d = distanceToPolyline(px, py, closed);
    return detail.length >= 4 ? Math.min(d, distanceToPolyline(px, py, detail)) : d;
  },
  halfWidth: (o) => o.width / 2,
  transform: (o, t) => ({ ...o, ...placed(o, t) }),
  /** Its fill, then its outline and details, then its text in the outline's colour (design of
   * add-shapes, "Fill, outline style and drawing order"). */
  draw(painter, o, measure, withoutText) {
    const paths = shapePaths(o);
    const line = { color: o.color, width: o.width, dash: dashPattern(o) };
    const { x, y, w, h } = o;
    painter.path(paths.outline, { ...(o.fill && { fill: o.fill }), line, ...(((o.shape === "rect" && !cornersOf(o).some((r) => r > 0)) || o.shape === "ellipse") && { as: { kind: o.shape, box: { x, y, w, h } } }) });
    if (paths.detail.length) painter.path(paths.detail, { line });
    if (withoutText || !o.text) return;
    const formatted = shapeFormatted(o, measure);
    if (formatted) {
      drawRich(painter, formatted, o.color);
      return;
    }
    const { size, lines, top, area } = shapeTextLayout(o, measure);
    if (alignOf(o) === "left") painter.text({ lines, x: area.x, top, size, color: o.color });
    else painter.text({ lines, x: area.x + area.w / 2, top, size, color: o.color, centred: true });
  },
  formatted(o, measure) {
    const formatted = shapeFormatted(o, measure);
    return formatted ? [formatted] : [];
  },
  look: "line",
  holdsEnds: true,
  keepsRatio: false,
  opens: true,
  words: (o) => o.text ?? "",
};
