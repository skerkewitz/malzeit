// Text written straight on the board.
import { corners, distanceToBox } from "../box";
import { splitLines, textBox } from "../text";
import type { TextObject } from "../types";
import { isLineColor, numbers } from "./checks";
import type { ObjectDefinition } from "./definition";

export const text: ObjectDefinition<TextObject> = {
  check(raw) {
    const { id, color, text } = raw;
    if (!isLineColor(color) || typeof text !== "string" || !numbers(raw, ["x", "y", "size"]) || raw.size <= 0) return null;
    return { id, type: "text", x: raw.x, y: raw.y, text, size: raw.size, color };
  },
  bounds: (o, measure) => textBox(o, measure),
  outline: (o, measure) => corners(textBox(o, measure)),
  distance: (o, px, py, measure) => distanceToBox(px, py, textBox(o, measure)),
  halfWidth: () => 0,
  transform: (o, t) => ({ ...o, x: o.x * t.sx + t.tx, y: o.y * t.sy + t.ty, size: o.size * t.sx }),
  draw: (painter, o) => painter.text({ lines: splitLines(o.text), x: o.x, top: o.y, size: o.size, color: o.color }),
  look: "line",
  holdsEnds: true,
  keepsRatio: true,
  opens: true,
  words: (o) => o.text,
};
