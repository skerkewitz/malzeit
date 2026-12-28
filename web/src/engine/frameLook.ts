// How a frame looks (frames spec, "The fill of a frame", "The outline of a frame", ADR-6J68EGTA). It holds the properties of a rectangle, but looks
// different without them: white, with a thin edge. So everything that asks for the look of a frame, or changes it, does so
// with the rectangle it looks like, and the rules for shapes hold for frames too.
import { colorIn } from "./color";
import { checkedGradient } from "./gradient";
import { isNumber, type Raw } from "./objects/checks";
import { outlineWidth } from "./shapes";
import type { BoardObject, FrameObject, ShapeObject } from "./types";

/** The colour of the edge, also of an outline that was given no other. */
export const EDGE_COLOR = "#adb5bd";
/** The width of an outline that was given no other: at 100% as wide as the thin edge. */
const FIRST_WIDTH = 1;
export const WHITE = "#ffffff";

type Look = Pick<FrameObject, "fill" | "gradient" | "outline" | "color" | "width">;

/** What of the look `raw` holds, without what is as in every new frame, or null for a value it cannot have. One with a colour or a line
 * style has a width too, also after one person took the outline away while another coloured it. */
export function frameLookIn({ fill, gradient, outline, color, width }: Raw): Look | null {
  const look: Look = {};
  if (fill !== undefined) {
    const checked = fill === "none" ? fill : colorIn(fill);
    if (!checked) return null;
    if (checked !== WHITE) look.fill = checked;
  }
  if (gradient !== undefined) {
    const checked = checkedGradient(gradient);
    if (!checked) return null;
    look.gradient = checked;
  }
  if (outline !== undefined && outline !== "solid") {
    if (outline !== "dashed" && outline !== "dotted" && outline !== "none") return null;
    look.outline = outline;
  }
  if (color !== undefined) {
    const checked = colorIn(color);
    if (!checked) return null;
    look.color = checked;
  }
  if (width !== undefined) {
    if (!isNumber(width) || width <= 0) return null;
    look.width = width;
  } else if (look.color || look.outline === "dashed" || look.outline === "dotted") look.width = FIRST_WIDTH;
  return look;
}

/** Whether the line of `o`, if it has one, is the thin edge, which is a pixel wide at every zoom. */
export const isThin = (o: FrameObject): boolean => o.width === undefined;

/** The rectangle `o` looks like. */
export function asRect(o: FrameObject): ShapeObject {
  const { id, x, y, w, h, fill = WHITE, gradient, outline, color = EDGE_COLOR, width = FIRST_WIDTH } = o;
  return { id, type: "shape", shape: "rect", x, y, w, h, color, width, ...(fill !== "none" && { fill }), ...(gradient && { gradient }), ...(outline && { outline }) };
}

/** The shape `o` is or looks like, null for what has no fill and outline. */
export const areaOf = (o: BoardObject): ShapeObject | null => (o.type === "shape" ? o : o.type === "frame" ? asRect(o) : null);

/** `o` with the look that `change` gives the rectangle it looks like; with `lined` that is a change of its line, which is then
 * no thin edge any more. */
export function relooked(o: FrameObject, change: (rect: ShapeObject) => BoardObject, lined = false): FrameObject {
  const rect = asRect(o);
  const after = change(rect);
  if (after.type !== "shape" || (after === rect && !(lined && isThin(o)))) return o;
  const next = { ...o };
  delete next.fill;
  delete next.gradient;
  delete next.outline;
  if (after.fill !== WHITE) next.fill = after.fill ?? "none";
  if (after.gradient) next.gradient = after.gradient;
  if (after.outline) next.outline = after.outline;
  if (after.color !== rect.color) next.color = after.color;
  if (lined) next.width = after.width;
  return next;
}

/** A frame with the thin edge again; anything else is left as it is. */
export function thinned(o: BoardObject): BoardObject {
  if (o.type !== "frame") return o;
  const { outline: _, color: __, width: ___, ...thin } = o;
  return thin;
}

/** How wide the line around `o` is in canvas units: 0 for the thin edge, which has no width there, and for none. */
export const frameLineWidth = (o: FrameObject): number => (isThin(o) ? 0 : outlineWidth(asRect(o)));
