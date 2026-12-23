// Text written straight on the board.
import { corners, distanceToBox } from "../box";
import { kindName } from "../kindNames";
import { drawRich } from "../richText";
import { splitLines } from "../text";
import { textBox, textFormatted } from "../textObject";
import type { TextObject } from "../types";
import { colorIn, opacityOf, opaque } from "../color";
import { fontIn, markdownIn, numbers } from "./checks";
import type { ObjectDefinition } from "./definition";

export const text: ObjectDefinition<TextObject> = {
  check(raw) {
    const { id, text } = raw;
    const color = colorIn(raw.color);
    const marked = markdownIn(raw);
    const font = fontIn(raw);
    if (!marked || !font || !color || typeof text !== "string" || !numbers(raw, ["x", "y", "size"]) || raw.size <= 0) return null;
    return { id, type: "text", x: raw.x, y: raw.y, text, size: raw.size, color, ...marked, ...font };
  },
  bounds: (o, measure) => textBox(o, measure),
  outline: (o, measure) => corners(textBox(o, measure)),
  distance: (o, px, py, measure) => distanceToBox(px, py, textBox(o, measure)),
  halfWidth: () => 0,
  transform: (o, t) => ({ ...o, x: o.x * t.sx + t.tx, y: o.y * t.sy + t.ty, size: o.size * t.sx }),
  draw(painter, o, measure) {
    const formatted = textFormatted(o, measure);
    if (formatted) painter.faded(opacityOf(o.color), textBox(o, measure), (p) => drawRich(p, formatted, opaque(o.color)));
    else painter.text({ lines: splitLines(o.text), x: o.x, top: o.y, size: o.size, family: o.font, color: o.color });
  },
  formatted(o, measure) {
    const formatted = textFormatted(o, measure);
    return formatted ? [formatted] : [];
  },
  look: "line",
  holdsEnds: true,
  keepsRatio: true,
  opens: true,
  name: () => kindName("text"),
  words: (o) => o.text,
};
