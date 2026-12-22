// A sticky note.
import { noteLayout, noteTextTop, NOTE_TEXT_COLOR } from "../note";
import type { NoteObject } from "../types";
import { boxed } from "./boxed";
import { boxIn, isPaperColor, keptIn } from "./checks";
import type { ObjectDefinition } from "./definition";

export const note: ObjectDefinition<NoteObject> = {
  ...boxed,
  check(raw) {
    const { id, color, text } = raw;
    const box = boxIn(raw);
    const kept = keptIn(raw);
    return box && kept && isPaperColor(color) && typeof text === "string" ? { id, type: "note", ...box, text, color, ...kept } : null;
  },
  draw(painter, o, measure, withoutText) {
    const { x, y, w, h } = o;
    painter.paper({ x, y, w, h }, o.color);
    if (withoutText || o.text === "") return;
    const { size, lines } = noteLayout(o, measure);
    painter.text({ lines, x: x + w / 2, top: noteTextTop(o, size, lines.length), size, color: NOTE_TEXT_COLOR, centred: true, within: { x, y, w, h } });
  },
  look: "paper",
  keepsRatio: false,
  opens: true,
  words: (o) => o.text,
};
