// A shape of any of the six kinds, with its fill and text (shapes.ts holds the kinds).
import { distanceToPolyline, placed, pointInLoop } from "../box";
import { dashPattern, DEFAULT_TEXT_SIZE, FILL_PATTERN, isFilled, isShapeKind, shapePaths, shapePolygon, shapeTextLayout } from "../shapes";
import type { ShapeObject } from "../types";
import { boxIn, isNumber, lineOf } from "./checks";
import type { ObjectDefinition } from "./definition";

export const shape: ObjectDefinition<ShapeObject> = {
  /** The `rect` and `ellipse` objects of 0.2.0 and older become shapes this way (ADR-6HPC35GD). */
  check(raw) {
    const kind = raw.type === "shape" ? raw.shape : raw.type;
    const line = lineOf(raw);
    const box = boxIn(raw, true);
    if (!line || !box || !isShapeKind(kind)) return null;
    const shape: ShapeObject = { id: raw.id, type: "shape", shape: kind, ...box, ...line };
    const { fill, outline, text, textSize, fit } = raw;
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
    painter.path(paths.outline, { ...(o.fill && { fill: o.fill }), line, ...((o.shape === "rect" || o.shape === "ellipse") && { as: { kind: o.shape, box: { x, y, w, h } } }) });
    if (paths.detail.length) painter.path(paths.detail, { line });
    if (withoutText || !o.text) return;
    const { size, lines, top, area } = shapeTextLayout(o, measure);
    painter.text({ lines, x: area.x + area.w / 2, top, size, color: o.color, centred: true });
  },
  look: "line",
  holdsEnds: true,
  keepsRatio: false,
  opens: true,
  words: (o) => o.text ?? "",
};
