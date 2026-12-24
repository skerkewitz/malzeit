// A shape of any kind, with its fill and text, and a rectangle's corners (shapes.ts holds the
// kinds).
import { colorIn, opacityOf, opaque } from "../color";
import { around, distanceToPolyline, placed, pointInLoop, type Box } from "../box";
import { alignOf, checkedCorners, cornerRadius, cornersOf, dashPattern, DEFAULT_TEXT_SIZE, entryOf, isFilled, isFormMeaning, isShapeKind, shapeFormatted, shapeName, shapePaths, shapePolygon, shapeTextLayout, type ShapeTextLayout } from "../shapes";
import type { Painter } from "../painter";
import { checkedPolygon } from "../polygon";
import { drawRich, type PlacedText } from "../richText";
import { LINE_HEIGHT } from "../text";
import type { ShapeObject } from "../types";
import { boxIn, cutCodeIn, fontIn, isNumber, keptIn, lineOf, markdownIn } from "./checks";
import type { ObjectDefinition } from "./definition";

/** The box of `o` with its text, which may stick out at the top and bottom and, a long word, at the
 * side. */
function withText(o: ShapeObject, text: PlacedText | ShapeTextLayout): Box {
  const [left, w, h] = "layout" in text ? [text.x, text.layout.width, text.layout.height] : [text.area.x, text.area.w, text.lines.length * LINE_HEIGHT * text.size];
  const x = Math.min(o.x, left);
  const y = Math.min(o.y, text.top);
  return { x, y, w: Math.max(o.x + o.w, left + w) - x, h: Math.max(o.y + o.h, text.top + h) - y };
}

function drawWords(painter: Painter, o: ShapeObject, text: PlacedText | ShapeTextLayout, color: string): void {
  if ("layout" in text) {
    drawRich(painter, text, color);
    return;
  }
  const { size, lines, top, area } = text;
  if (alignOf(o) === "left") painter.text({ lines, x: area.x, top, size, family: o.font, color });
  else painter.text({ lines, x: area.x + area.w / 2, top, size, family: o.font, color, centred: true });
}

export const shape: ObjectDefinition<ShapeObject> = {
  /** The `rect` and `ellipse` objects of 0.2.0 and older become shapes this way (ADR-6HPC35GD),
   * and a rounded box of format 12 and older a rectangle with the radius it was drawn with
   * (ADR-6HVT8MTV). Only rectangles draw a radius; one left on another kind, as by a change of
   * kind and a change of radius meeting in a room, is kept and not drawn. So is a meaning whose
   * form the shape does not have; it does not count (`meaningOf`). And so are the corners of a polygon
   * left on another kind; a polygon without them is none. */
  check(raw) {
    const held = raw.type === "shape" ? raw.shape : raw.type;
    const old = held === "roundrect";
    const kind = old ? "rect" : held;
    const line = lineOf(raw);
    const box = boxIn(raw, true);
    const kept = keptIn(raw);
    const marked = markdownIn(raw);
    const cut = cutCodeIn(raw);
    const font = fontIn(raw);
    if (!line || !box || !kept || !marked || !cut || !font || !isShapeKind(kind)) return null;
    const shape: ShapeObject = { id: raw.id, type: "shape", shape: kind, ...box, ...line, ...kept, ...marked, ...cut, ...font };
    const { meaning, fill, outline, text, textColor, textSize, fit, textAlign } = raw;
    const radius = old && raw.radius === undefined ? cornerRadius(box.w, box.h) : checkedCorners(raw.radius);
    if (radius === null) return null;
    if (radius !== undefined) shape.radius = radius;
    const corners = checkedPolygon(raw.corners);
    if (corners === null || (kind === "polygon" && !corners)) return null;
    if (corners) shape.corners = corners;
    if (meaning !== undefined) {
      if (!isFormMeaning(meaning)) return null;
      shape.meaning = meaning;
    }
    if (fill !== undefined) {
      const color = colorIn(fill);
      if (!color) return null;
      shape.fill = color;
    }
    if (outline !== undefined && outline !== "solid") {
      if (outline !== "dashed" && outline !== "dotted") return null;
      shape.outline = outline;
    }
    if (text !== undefined) {
      if (typeof text !== "string") return null;
      if (text !== "") shape.text = text;
    }
    if (textColor !== undefined) {
      const color = colorIn(textColor);
      if (!color) return null;
      shape.textColor = color;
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
  /** Its fill, then its outline and details, then its text in its own colour or the outline's
   * (design of add-shapes, "Fill, outline style and drawing order"; ADR-6HZFWS02). */
  draw(painter, o, measure, withoutText) {
    const paths = shapePaths(o);
    const color = opaque(o.color);
    const line = { color, width: o.width, dash: dashPattern(o) };
    const { x, y, w, h } = o;
    // Where a polygon crosses itself, it is filled where it is hit (pointInLoop).
    const evenOdd = o.shape === "polygon" && { evenOdd: true };
    const as = ((o.shape === "rect" && !cornersOf(o).some((r) => r > 0)) || o.shape === "ellipse") && { as: { kind: o.shape, box: { x, y, w, h } } };
    const opacity = opacityOf(o.color);
    // The fill has an opacity of its own, so it is drawn apart where the line's is another.
    const apart = opacity < 1 && o.fill;
    if (apart) painter.path(paths.outline, { fill: o.fill!, ...as, ...evenOdd });
    const text = withoutText || !o.text ? null : (shapeFormatted(o, measure) ?? shapeTextLayout(o, measure));
    // A text in a colour of its own has the opacity of that colour, and is drawn after the outline.
    const along = text && !o.textColor ? text : null;
    // One stroke needs no `faded`, which is slow (connector.ts).
    if (opacity < 1 && !along) painter.path([...paths.outline, ...paths.detail], { line: { ...line, color: o.color }, ...(!paths.detail.length && as) });
    else {
      painter.faded(opacity, around(along ? withText(o, along) : o, o.width), (p) => {
        p.path(paths.outline, { ...(o.fill && !apart && { fill: o.fill }), line, ...as, ...evenOdd });
        if (paths.detail.length) p.path(paths.detail, { line });
        if (along) drawWords(p, o, along, color);
      });
    }
    if (text && o.textColor) painter.faded(opacityOf(o.textColor), around(withText(o, text), 0), (p) => drawWords(p, o, text, opaque(o.textColor!)));
  },
  formatted(o, measure) {
    const formatted = shapeFormatted(o, measure);
    return formatted ? [formatted] : [];
  },
  look: "line",
  holdsEnds: true,
  keepsRatio: false,
  opens: true,
  name: (o) => shapeName(entryOf(o)),
  words: (o) => o.text ?? "",
};
