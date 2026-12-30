// A shape of any kind, with its fill and text, and a rectangle's corners (shapes.ts holds the
// kinds).
import { checkedArc } from "../arc";
import { colorIn, opacityOf, opaque } from "../color";
import { around, boxOf, corners as cornersAround, distanceToBox, distanceToLoop, distanceToPolyline, placed, pointInLoop, type Box } from "../box";
import { alignOf, checkedCorners, cornerRadius, cornersOf, dashPattern, DEFAULT_TEXT_SIZE, edgeOf, entryOf, isFilled, isFormMeaning, isSeeThrough, isShapeKind, MAX_RADIUS, MAX_TEXT_SIZE, MIN_TEXT_SIZE, outlineOf, outlineWidth, shapeFormatted, shapeName, shapePaths, shapePolygon, shapeTextLayout, type ShapeTextLayout, wholePolygon } from "../shapes";
import { checkedGradient, fillOf } from "../gradient";
import { isFlat } from "../lineEnds";
import { readable } from "../markdown";
import { LEFT_OF_X, lineLeft, type Painter } from "../painter";
import { checkedPolygon, checkedSmooth, isCurved } from "../polygon";
import { drawRich, type PlacedText } from "../richText";
import type { TypedLines } from "../search";
import { shaded, SHADOW_LENGTH, shadowsOf } from "../shadow";
import { MAX_WIDTH, MIN_WIDTH } from "../style";
import { faceOf, LINE_HEIGHT, measureIn, type Measure } from "../text";
import type { Corners, ShapeObject } from "../types";
import { boxIn, cutCodeIn, endsIn, fontIn, isNumber, keptIn, letteredIn, lineOf, markdownIn, shadowIn } from "./checks";
import { timesWithin, within } from "./lengths";
import { turnable } from "./turnable";

/** The box of `o` with the curves of a polygon that run out of it. */
function formOf(o: ShapeObject): Box {
  return isCurved(o) ? boxOf([...cornersAround(o), ...shapePolygon(o).outline]) : o;
}

/** The same with its text, which may stick out at the top and bottom and, a long word, at the
 * side. */
function withText(o: ShapeObject, text: PlacedText | ShapeTextLayout): Box {
  const [left, w, h] = "layout" in text ? [text.x, text.layout.width, text.layout.height] : [text.area.x, text.area.w, text.lines.length * LINE_HEIGHT * text.size];
  const form = formOf(o);
  const x = Math.min(form.x, left);
  const y = Math.min(form.y, text.top);
  return { x, y, w: Math.max(form.x + form.w, left + w) - x, h: Math.max(form.y + form.h, text.top + h) - y };
}

/** The box around the words of `o`, as they are laid out in it. */
function wordsOf(o: ShapeObject, measure: Measure): Box {
  const rich = shapeFormatted(o, measure);
  if (rich) {
    const { lines, panels, rules, width, height } = rich.layout;
    const left = Math.min(width, ...lines.flatMap(({ runs, marker }) => [...runs, ...(marker ? [marker] : [])]).map((r) => r.x), ...panels.map((p) => p.x), ...rules.map((r) => r.x));
    return { x: rich.x + left, y: rich.top, w: width - left, h: height };
  }
  const typed = typedLines(o, shapeTextLayout(o, measure));
  const { lines, size, top } = typed;
  const wide = measureIn(measure, faceOf(o, o.text ?? ""));
  const w = Math.max(...lines.map((line) => wide(line, size)));
  return { x: lineLeft(typed, w), y: top, w, h: lines.length * LINE_HEIGHT * size };
}

/** The lines of a text that shows as typed, as `text` lays them out in `o`. */
function typedLines(o: ShapeObject, { size, lines, top, area }: ShapeTextLayout): TypedLines {
  const align = alignOf(o);
  return { lines, x: area.x + LEFT_OF_X[align] * area.w, top, size, ...faceOf(o, o.text ?? ""), align };
}

function drawWords(painter: Painter, o: ShapeObject, text: PlacedText | ShapeTextLayout, color: string): void {
  if ("layout" in text) {
    drawRich(painter, text, color);
    return;
  }
  painter.text({ ...typedLines(o, text), color });
}

/** The largest radius stands for corners as round as the sides allow, as in a pill, and stays that at every size. */
function cornersTimes(radius: Corners, by: number): Corners {
  const times = (r: number) => (r === MAX_RADIUS ? r : timesWithin(r, by, 0, MAX_RADIUS));
  return typeof radius === "number" ? times(radius) : (radius.map(times) as [number, number, number, number]);
}

export const shape = turnable<ShapeObject>({
  /** The `rect` and `ellipse` objects of 0.2.0 and older become shapes this way (ADR-6J5CE0X0),
   * and a rounded box of format 12 and older a rectangle with the radius it was drawn with
   * (ADR-6HVT8MTV). Only rectangles draw a radius; one left on another kind, as by a change of
   * kind and a change of radius meeting in a room, is kept and not drawn. So is a meaning whose
   * form the shape does not have; it does not count (`meaningOf`). And so are the corners of a polygon
   * and which of them are smooth, left on another kind; a polygon without them is none. And so are the angles and the hole of an arc, and its flat
   * ends. */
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
    const lettered = letteredIn(raw);
    const shadow = shadowIn(raw);
    if (!line || !box || !kept || !marked || !cut || !font || !lettered || !shadow || !isShapeKind(kind)) return null;
    const shape: ShapeObject = { id: raw.id, type: "shape", shape: kind, ...box, ...line, ...kept, ...marked, ...cut, ...font, ...lettered, ...shadow };
    const { meaning, fill, gradient, outline, text, textColor, textSize, fit, textAlign } = raw;
    const radius = old && raw.radius === undefined ? cornerRadius(box.w, box.h) : checkedCorners(raw.radius);
    if (radius === null) return null;
    if (radius !== undefined) shape.radius = radius;
    const corners = checkedPolygon(raw.corners);
    if (corners === null || (kind === "polygon" && !corners)) return null;
    if (corners) shape.corners = corners;
    const smooth = checkedSmooth(raw.smooth);
    if (smooth === null) return null;
    if (smooth) shape.smooth = smooth;
    const arc = checkedArc({ arcStart: raw.arcStart, arcEnd: raw.arcEnd, hole: raw.hole });
    if (!arc) return null;
    Object.assign(shape, arc);
    const ends = endsIn(raw);
    if (!ends) return null;
    Object.assign(shape, ends);
    if (meaning !== undefined) {
      if (!isFormMeaning(meaning)) return null;
      shape.meaning = meaning;
    }
    if (fill !== undefined) {
      const color = colorIn(fill);
      if (!color) return null;
      shape.fill = color;
    }
    if (gradient !== undefined) {
      const checked = checkedGradient(gradient);
      if (!checked) return null;
      shape.gradient = checked;
    }
    if (outline !== undefined && outline !== "solid") {
      if (outline !== "dashed" && outline !== "dotted" && outline !== "none") return null;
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
      if (textAlign !== "left" && textAlign !== "right") return null;
      shape.textAlign = textAlign;
    }
    return shape;
  },
  bounds: ({ x, y, w, h }) => ({ x, y, w, h }),
  outline: (o) => shapePolygon(o).outline,
  whole: wholePolygon,
  /** Without fill and outline only its words are there to be hit (selection spec, "Click on a shape without an outline"). */
  distance(o, px, py, measure) {
    const { outline, detail } = shapePolygon(o);
    const lined = outlineOf(o) !== "none";
    if (isFilled(o) && pointInLoop(px, py, outline)) return 0;
    if (!isFilled(o) && !lined) return distanceToBox(px, py, wordsOf(o, measure));
    const d = distanceToLoop(px, py, outline);
    if (!lined) return d;
    return detail.length >= 4 ? Math.min(d, distanceToPolyline(px, py, detail)) : d;
  },
  halfWidth: (o) => outlineWidth(o) / 2,
  transform: (o, t) => ({ ...o, ...placed(o, t) }),
  lengths: { width: within(() => [MIN_WIDTH, MAX_WIDTH]), textSize: within(() => [MIN_TEXT_SIZE, MAX_TEXT_SIZE], () => DEFAULT_TEXT_SIZE), radius: { times: cornersTimes }, shadow: SHADOW_LENGTH },
  /** Its shadows around it and in it, with its fill between them, then its outline and details if it has one, then its text in its own colour or the outline's
   * (design of add-shapes, "Fill, outline style and drawing order"; ADR-6HZFWS02). */
  draw(painter, o, measure, withoutText) {
    const paths = shapePaths(o);
    const color = opaque(o.color);
    const line = { color, width: o.width, dash: dashPattern(o), flat: isFlat(o) };
    const { x, y, w, h } = o;
    // Where a polygon crosses itself, it is filled where it is hit (pointInLoop).
    const evenOdd = o.shape === "polygon" && { evenOdd: true };
    const as = ((o.shape === "rect" && !cornersOf(o).some((r) => r > 0)) || o.shape === "ellipse") && { as: { kind: o.shape, box: { x, y, w, h } } };
    const opacity = opacityOf(o.color);
    const lined = outlineOf(o) !== "none";
    const fill = fillOf(o);
    // The fill has an opacity of its own, so it is drawn apart where the line's is another, or there is none.
    // A shadow in the shape lies between the two. Without a fill nothing throws one.
    const shadow = isFilled(o) && o.shadow;
    const apart = (opacity < 1 || !lined || shadow) && fill;
    const filled = () => painter.path(paths.outline, { fill: fill!, ...as, ...evenOdd });
    if (shadow) shaded(painter, { owner: o, segs: paths.outline, evenOdd: o.shape === "polygon", box: formOf(o), seeThrough: isSeeThrough(o) || (lined && opacity < 1), ...(lined && { line: { ...line, seeThrough: opacity < 1 }, edge: (by) => edgeOf(o, by) }) }, shadowsOf(shadow, o), filled);
    else if (apart) filled();
    const text = withoutText || !o.text ? null : (shapeFormatted(o, measure) ?? shapeTextLayout(o, measure));
    // A text in a colour of its own has the opacity of that colour, and is drawn after the outline.
    const along = text && !o.textColor ? text : null;
    // One stroke needs no `faded`, which is slow (connector.ts).
    if (!lined) {
      if (along) painter.faded(opacity, around(withText(o, along), 0), (p) => drawWords(p, o, along, color));
    } else if (opacity < 1 && !along) painter.path([...paths.outline, ...paths.detail], { line: { ...line, color: o.color }, ...(!paths.detail.length && as) });
    else {
      painter.faded(opacity, around(along ? withText(o, along) : formOf(o), o.width), (p) => {
        p.path(paths.outline, { ...(fill && !apart && { fill }), line, ...as, ...evenOdd });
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
  reads: ({ text = "", markdown }) => [{ place: "text", text: markdown ? readable(text) : text }],
  laid: (o, measure) => (o.text ? (shapeFormatted(o, measure) ?? typedLines(o, shapeTextLayout(o, measure))) : null),
});
