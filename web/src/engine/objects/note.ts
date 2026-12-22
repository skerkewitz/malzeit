// A sticky note.
import { noteLayout, noteRichLayout, noteTextTop, richTop, NOTE_PADDING, NOTE_TEXT_COLOR } from "../note";
import { drawRich } from "../richText";
import type { NoteObject } from "../types";
import { boxed } from "./boxed";
import { boxIn, isPaperColor, keptIn } from "./checks";
import type { ObjectDefinition } from "./definition";

export const note: ObjectDefinition<NoteObject> = {
  ...boxed,
  check(raw) {
    const { id, color, text, markdown } = raw;
    const box = boxIn(raw);
    const kept = keptIn(raw);
    if (!box || !kept || !isPaperColor(color) || typeof text !== "string" || (markdown !== undefined && typeof markdown !== "boolean")) return null;
    const note: NoteObject = { id, type: "note", ...box, text, color, ...kept };
    if (markdown) note.markdown = true;
    return note;
  },
  draw(painter, o, measure, withoutText) {
    const { x, y, w, h } = o;
    painter.paper({ x, y, w, h }, o.color);
    if (withoutText || o.text === "") return;
    if (o.markdown) {
      const layout = noteRichLayout(o, measure);
      drawRich(painter, layout, x + NOTE_PADDING, richTop(o, layout), NOTE_TEXT_COLOR, { x, y, w, h });
      return;
    }
    const { size, lines } = noteLayout(o, measure);
    painter.text({ lines, x: x + w / 2, top: noteTextTop(o, size, lines.length), size, color: NOTE_TEXT_COLOR, centred: true, within: { x, y, w, h } });
  },
  look: "paper",
  keepsRatio: false,
  opens: true,
  words: (o) => o.text,
};
