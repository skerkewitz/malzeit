// Text written straight on the board.
import { corners, distanceToBox } from "../box";
import { kindName } from "../kindNames";
import { readable } from "../markdown";
import { drawRich } from "../richText";
import type { TypedLines } from "../search";
import { MAX_TEXT_SIZE, MIN_TEXT_SIZE } from "../shapes";
import { faceOf, type Measure } from "../text";
import { MAX_TEXT_WIDTH, textBox, textFormatted, textLines } from "../textObject";
import type { TextObject } from "../types";
import { colorIn, opacityOf, opaque } from "../color";
import { cutCodeIn, fontIn, isNumber, letteredIn, markdownIn, numbers } from "./checks";
import { within } from "./lengths";
import { turnable } from "./turnable";

/** The lines of a text that shows as typed. */
const typedLines = (o: TextObject, measure: Measure): TypedLines => ({ lines: textLines(o, measure), x: o.x, top: o.y, size: o.size, ...faceOf(o, o.text) });

export const text = turnable<TextObject>({
  check(raw) {
    const { id, text, w } = raw;
    const color = colorIn(raw.color);
    const marked = markdownIn(raw);
    const cut = cutCodeIn(raw);
    const font = fontIn(raw);
    const lettered = letteredIn(raw);
    if (w !== undefined && !(isNumber(w) && w > 0)) return null;
    if (!marked || !cut || !font || !lettered || !color || typeof text !== "string" || !numbers(raw, ["x", "y", "size"]) || raw.size <= 0) return null;
    return { id, type: "text", x: raw.x, y: raw.y, ...(w !== undefined && { w }), text, size: raw.size, color, ...marked, ...cut, ...font, ...lettered };
  },
  bounds: (o, measure) => textBox(o, measure),
  outline: (o, measure) => corners(textBox(o, measure)),
  distance: (o, px, py, measure) => distanceToBox(px, py, textBox(o, measure)),
  halfWidth: () => 0,
  transform: (o, t) => ({ ...o, x: o.x * t.sx + t.tx, y: o.y * t.sy + t.ty, size: o.size * t.sx, ...(o.w !== undefined && { w: o.w * t.sx }) }),
  lengths: { size: within(() => [MIN_TEXT_SIZE, MAX_TEXT_SIZE]), w: within(() => [MIN_TEXT_SIZE, MAX_TEXT_WIDTH]) },
  draw(painter, o, measure) {
    const formatted = textFormatted(o, measure);
    if (formatted) painter.faded(opacityOf(o.color), textBox(o, measure), (p) => drawRich(p, formatted, opaque(o.color)));
    else painter.text({ ...typedLines(o, measure), color: o.color });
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
  reads: (o) => [{ place: "text", text: o.markdown ? readable(o.text) : o.text }],
  laid: (o, measure) => textFormatted(o, measure) ?? typedLines(o, measure),
});
