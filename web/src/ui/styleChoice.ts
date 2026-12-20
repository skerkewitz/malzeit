// Which colours, widths and shape controls the quick bar and the inspector offer, and which of
// them look selected (drawing-style, sticky-notes, shape-tools, shape-text and quick-bar specs).
import { DEFAULT_TEXT_SIZE, WIDTHS, type BoardObject, type DashStyle, type EngineState, type HeadShape, type OutlineStyle, type Route, type ShapeKind, type ShapeObject, type TextFit } from "../engine";

/** What the connector controls show; null for a value the connectors do not share. */
export interface ConnectorChoice {
  startHead: HeadShape | null;
  endHead: HeadShape | null;
  dash: DashStyle | null;
  route: Route | null;
}

type Lineish = Extract<BoardObject, { type: "line" | "arrow" }>;

function connectorsChoice(lines: Lineish[]): ConnectorChoice | null {
  if (lines.length === 0) return null;
  return {
    startHead: shared(lines.map((l) => l.startHead ?? "none")),
    endHead: shared(lines.map((l) => l.endHead ?? (l.type === "arrow" ? "arrow" : "none"))),
    dash: shared(lines.map((l) => l.dash ?? "solid")),
    route: shared(lines.map((l) => l.route ?? "straight")),
  };
}

/** The objects that take a line colour and a width. */
const STYLED_TYPES = new Set<BoardObject["type"]>(["stroke", "line", "arrow", "shape", "text"]);

/** The objects that keep their look when the selection is restyled (drawing-style spec, "Style
 * applies to the selection"). */
const KEEP_LOOK = new Set<BoardObject["type"]>(["mermaid", "image"]);

/** The tools whose new objects take a line colour and a width. */
const STYLED_TOOLS = new Set<EngineState["tool"]>(["pen", "line", "shape", "arrow", "text"]);

/** What the shape controls show; null for a value the shapes do not share. */
export interface ShapeChoice {
  kind: ShapeKind | null;
  /** The fill: a colour, "none", or null when the shapes differ. */
  fill: string | null;
  outline: OutlineStyle | null;
  /** Text size and fit, for shapes on the board only; new shapes always start at the defaults. */
  text: { size: number | null; fit: TextFit | null } | null;
}

/** What to offer: line colours with widths, note colours, or nothing; the colour and width that
 * look selected, null when there is none to show; and the shape controls when shapes take part. */
export interface StyleChoice {
  kind: "line" | "note" | null;
  color: string | null;
  width: number | null;
  shape: ShapeChoice | null;
  connector: ConnectorChoice | null;
  /** Whether everything it is for is a connector, which the quick bar's connector menus need. */
  onlyConnectors: boolean;
  /** Whether everything it is for is a shape, which the quick bar's kind and fill need. */
  onlyShapes: boolean;
}

const NOTHING: StyleChoice = { kind: null, color: null, width: null, shape: null, onlyShapes: false, connector: null, onlyConnectors: false };

/** The value every item has, or null. */
function shared<T>(values: T[]): T | null {
  return values.length > 0 && values.every((v) => v === values[0]) ? values[0] : null;
}

/** The width an object shows: its line width, or for a text the width its size belongs to. */
function widthOf(object: BoardObject): number | null {
  if (object.type === "text") return WIDTHS.find((w) => w.textSize === object.size)?.value ?? null;
  return "width" in object ? object.width : null;
}

function shapesChoice(shapes: ShapeObject[]): ShapeChoice | null {
  if (shapes.length === 0) return null;
  return {
    kind: shared(shapes.map((s) => s.shape)),
    fill: shared(shapes.map((s) => s.fill ?? "none")),
    outline: shared(shapes.map((s) => s.outline ?? "solid")),
    text: { size: shared(shapes.map((s) => s.textSize ?? DEFAULT_TEXT_SIZE)), fit: shared(shapes.map((s) => s.fit ?? "shrink")) },
  };
}

/** For objects on the board: line colours and widths when some take them and the others are
 * diagrams or images, which keep their look; note colours when all are notes; otherwise nothing.
 * With the colour and width the styled objects share, and what their shapes share. */
export function objectsStyle(objects: BoardObject[]): StyleChoice {
  if (objects.length === 0) return NOTHING;
  if (objects.every((o) => o.type === "note")) {
    return { ...NOTHING, kind: "note", color: shared(objects.map((o) => (o.type === "note" ? o.color : null))) };
  }
  const styled = objects.filter((o) => STYLED_TYPES.has(o.type));
  if (styled.length === 0 || !objects.every((o) => STYLED_TYPES.has(o.type) || KEEP_LOOK.has(o.type))) return NOTHING;
  const shapes = objects.filter((o): o is ShapeObject => o.type === "shape");
  const lines = objects.filter((o): o is Lineish => o.type === "line" || o.type === "arrow");
  return {
    connector: connectorsChoice(lines),
    onlyConnectors: lines.length === objects.length,
    kind: "line",
    color: shared(styled.map((o) => ("color" in o ? o.color : null))),
    width: shared(styled.map(widthOf)),
    shape: shapesChoice(shapes),
    onlyShapes: shapes.length === objects.length,
  };
}

/** For new objects of the active tool: its line colour and width, the note colour for the note
 * tool, nothing for the tools that draw no styled objects; for the shape tool also its kind,
 * fill and outline. */
export function toolStyle(state: Pick<EngineState, "tool" | "color" | "width" | "noteColor" | "fill" | "outline" | "shapeKind" | "connector">): StyleChoice {
  if (state.tool === "note") return { ...NOTHING, kind: "note", color: state.noteColor };
  if (!STYLED_TOOLS.has(state.tool)) return NOTHING;
  const shape = state.tool === "shape" ? { kind: state.shapeKind, fill: state.fill ?? "none", outline: state.outline, text: null } : null;
  const connector = state.tool === "line" || state.tool === "arrow" ? { ...state.connector } : null;
  return { ...NOTHING, kind: "line", color: state.color, width: state.width, shape, onlyShapes: shape !== null, connector, onlyConnectors: connector !== null };
}
