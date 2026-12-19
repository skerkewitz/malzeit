// Which colours and widths the quick bar and the inspector offer, and which of them look
// selected (drawing-style, sticky-notes and quick-bar specs).
import { WIDTHS, type BoardObject, type EngineState } from "../engine";

/** The objects that take a line colour and a width. */
const STYLED_TYPES = new Set<BoardObject["type"]>(["stroke", "line", "arrow", "rect", "ellipse", "text"]);

/** The tools whose new objects take a line colour and a width. */
const STYLED_TOOLS = new Set<EngineState["tool"]>(["pen", "line", "rect", "ellipse", "arrow", "text"]);

/** What to offer: line colours with widths, note colours, or nothing; and the colour and width
 * that look selected, null when there is none to show. */
export interface StyleChoice {
  kind: "line" | "note" | null;
  color: string | null;
  width: number | null;
}

const NOTHING: StyleChoice = { kind: null, color: null, width: null };

/** The value every item has, or null. */
function shared<T>(values: T[]): T | null {
  return values.length > 0 && values.every((v) => v === values[0]) ? values[0] : null;
}

/** The width an object shows: its line width, or for a text the width its size belongs to. */
function widthOf(object: BoardObject): number | null {
  if (object.type === "text") return WIDTHS.find((w) => w.textSize === object.size)?.value ?? null;
  return "width" in object ? object.width : null;
}

/** For objects on the board: line colours and widths when every object takes them, note colours
 * when all are notes, otherwise nothing; with the colour and width they all share. */
export function objectsStyle(objects: BoardObject[]): StyleChoice {
  if (objects.length === 0) return NOTHING;
  if (objects.every((o) => o.type === "note")) {
    return { kind: "note", color: shared(objects.map((o) => (o.type === "note" ? o.color : null))), width: null };
  }
  if (!objects.every((o) => STYLED_TYPES.has(o.type))) return NOTHING;
  return {
    kind: "line",
    color: shared(objects.map((o) => ("color" in o ? o.color : null))),
    width: shared(objects.map(widthOf)),
  };
}

/** For new objects of the active tool: its line colour and width, the note colour for the note
 * tool, nothing for the tools that draw no styled objects. */
export function toolStyle(state: Pick<EngineState, "tool" | "color" | "width" | "noteColor">): StyleChoice {
  if (state.tool === "note") return { kind: "note", color: state.noteColor, width: null };
  if (STYLED_TOOLS.has(state.tool)) return { kind: "line", color: state.color, width: state.width };
  return NOTHING;
}
