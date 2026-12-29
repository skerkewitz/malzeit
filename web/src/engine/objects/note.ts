// A sticky note.
import { colorIn } from "../color";
import { kindName } from "../kindNames";
import { noteFormatted, noteLayout, noteTextColor, noteTextTop } from "../note";
import { readable } from "../markdown";
import { drawRich } from "../richText";
import type { TypedLines } from "../search";
import type { Measure } from "../text";
import type { NoteObject } from "../types";
import { boxed } from "./boxed";
import { boxIn, cutCodeIn, fontIn, keptIn, markdownIn } from "./checks";
import type { ObjectDefinition } from "./definition";

/** The lines of a note that shows as typed. */
function typedLines(o: NoteObject, measure: Measure): TypedLines {
  const { x, y, w, h } = o;
  const { size, lines } = noteLayout(o, measure);
  return { lines, x: x + w / 2, top: noteTextTop(o, size, lines.length), size, family: o.font, align: "center", within: { x, y, w, h } };
}

export const note: ObjectDefinition<NoteObject> = {
  ...boxed,
  check(raw) {
    const { id, text } = raw;
    const color = colorIn(raw.color);
    const box = boxIn(raw);
    const kept = keptIn(raw);
    const marked = markdownIn(raw);
    const cut = cutCodeIn(raw);
    const font = fontIn(raw);
    if (!box || !kept || !marked || !cut || !font || !color || typeof text !== "string") return null;
    return { id, type: "note", ...box, text, color, ...kept, ...marked, ...cut, ...font };
  },
  draw(painter, o, measure, withoutText) {
    const { x, y, w, h } = o;
    painter.paper({ x, y, w, h }, o.color);
    if (withoutText || o.text === "") return;
    const formatted = noteFormatted(o, measure);
    if (formatted) {
      drawRich(painter, formatted, noteTextColor(o));
      return;
    }
    painter.text({ ...typedLines(o, measure), color: noteTextColor(o) });
  },
  formatted(o, measure) {
    const formatted = noteFormatted(o, measure);
    return formatted ? [formatted] : [];
  },
  look: "paper",
  keepsRatio: false,
  opens: true,
  name: () => kindName("note"),
  words: (o) => o.text,
  reads: (o) => [{ place: "text", text: o.markdown ? readable(o.text) : o.text }],
  laid: (o, measure) => (o.text === "" ? null : (noteFormatted(o, measure) ?? typedLines(o, measure))),
};
