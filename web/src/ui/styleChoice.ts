// Which colours and widths the quick bar and the inspector offer, and which of them look
// selected (drawing-style, sticky-notes and quick-bar specs).
import { WIDTHS, type BoardObject, type EngineState } from "../engine";

/** The objects that take a line colour and a width. */
const STYLED_TYPES = new Set<BoardObject["type"]>(["stroke", "line", "arrow", "rect", "ellipse", "text"]);

/** The objects that keep their look when the selection is restyled (drawing-style spec, "Style
 * applies to the selection"; images spec, "Style leaves images alone"). */
const KEEP_LOOK = new Set<BoardObject["type"]>(["mermaid", "image"]);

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

/** For objects on the board: line colours and widths when some take them and the others are
 * diagrams or images, which keep their look; note colours when all are notes; otherwise nothing.
 * With the colour and width the styled objects share. */
export function objectsStyle(objects: BoardObject[]): StyleChoice {
  if (objects.length === 0) return NOTHING;
  if (objects.every((o) => o.type === "note")) {
    return { kind: "note", color: shared(objects.map((o) => (o.type === "note" ? o.color : null))), width: null };
  }
  const styled = objects.filter((o) => STYLED_TYPES.has(o.type));
  if (styled.length === 0 || !objects.every((o) => STYLED_TYPES.has(o.type) || KEEP_LOOK.has(o.type))) return NOTHING;
  return {
    kind: "line",
    color: shared(styled.map((o) => ("color" in o ? o.color : null))),
    width: shared(styled.map(widthOf)),
  };
}

/** For new objects of the active tool: its line colour and width, the note colour for the note
 * tool, nothing for the tools that draw no styled objects. */
export function toolStyle(state: Pick<EngineState, "tool" | "color" | "width" | "noteColor">): StyleChoice {
  if (state.tool === "note") return { kind: "note", color: state.noteColor, width: null };
  if (STYLED_TOOLS.has(state.tool)) return { kind: "line", color: state.color, width: state.width };
  return NOTHING;
}
