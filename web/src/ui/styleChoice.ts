// Which colours, widths and shape controls the quick bar and the inspector offer, and which of
// them look selected (drawing-style, sticky-notes, shape-tools, shape-text and quick-bar specs).
import { connectorTextSize, cornersOf, DEFAULT_TEXT_SIZE, definitionOf, entryOf, meaningOf, type BoardObject, type DashStyle, type EngineState, type HeadShape, type OutlineStyle, type Route, type ShapeEntry, type ShapeObject, type TextAlign, type TextFit } from "../engine";

/** What the connector controls show; null for a value the connectors do not share. */
export interface ConnectorChoice {
  startHead: HeadShape | null;
  endHead: HeadShape | null;
  dash: DashStyle | null;
  route: Route | null;
}

type Lineish = Extract<BoardObject, { type: "connector" }>;

function connectorsChoice(lines: Lineish[]): ConnectorChoice | null {
  if (lines.length === 0) return null;
  return {
    startHead: shared(lines.map((l) => l.startHead ?? "none")),
    endHead: shared(lines.map((l) => l.endHead ?? "none")),
    dash: shared(lines.map((l) => l.dash ?? "solid")),
    route: shared(lines.map((l) => l.route ?? "straight")),
  };
}

/** The tools whose new objects take a line colour and a width. */
const STYLED_TOOLS = new Set<EngineState["tool"]>(["pen", "line", "shape", "arrow", "text"]);

/** What the shape controls show; null for a value the shapes do not share. */
export interface ShapeChoice {
  kind: ShapeEntry | null;
  /** The fill: a colour, "none", or null when the shapes differ. */
  fill: string | null;
  outline: OutlineStyle | null;
  /** Text size, fit and alignment, for shapes on the board only; new shapes always start at the defaults. */
  text: { size: number | null; fit: TextFit | null; align: TextAlign | null } | null;
  /** The colour of the texts in the shapes, "outline" for that of the outline, null when they differ; no
   * entry when no shape has a text. */
  textColor: { value: string | null } | null;
  /** The rectangles' corners, top left first and clockwise, each null where they differ; for
   * rectangles on the board only. */
  corners: (number | null)[] | null;
  /** Whether one of those rectangles has a meaning, which other corners take away (shape-meanings spec). */
  cornersMean: boolean;
  /** Whether every shape is a rectangle, which the quick bar's corners need. */
  onlyRects: boolean;
}

/** What to offer: line colours with widths, note colours, or nothing; the colour and width that
 * look selected, null when there is none to show; and the shape controls when shapes take part. */
export interface StyleChoice {
  kind: "line" | "note" | null;
  color: string | null;
  /** Whether the notes, or the shapes, connectors and texts, read their text as Markdown, null when they
   * differ; no entry without any. */
  markdown: { on: boolean | null } | null;
  /** Whether a width is offered: something it is for has one. */
  widths: boolean;
  width: number | null;
  /** The size the texts and the texts of connectors share, null when they differ; no entry without
   * either. */
  texts: { size: number | null } | null;
  shape: ShapeChoice | null;
  connector: ConnectorChoice | null;
  /** Whether connectors or pen strokes are among what it is for. */
  lines: boolean;
  /** Whether the shapes, images and notes on the board keep their proportions, null when they differ; no
   * entry without any. */
  keepRatio: { on: boolean | null } | null;
  /** Whether everything it is for is a connector, which the quick bar's connector menus need. */
  onlyConnectors: boolean;
  /** Whether everything it is for is a shape, which the quick bar's kind and fill need. */
  onlyShapes: boolean;
}

const NOTHING: StyleChoice = { kind: null, color: null, markdown: null, widths: false, width: null, texts: null, shape: null, onlyShapes: false, connector: null, lines: false, keepRatio: null, onlyConnectors: false };

/** The value every item has, or null. */
function shared<T>(values: T[]): T | null {
  return values.length > 0 && values.every((v) => v === values[0]) ? values[0] : null;
}


function shapesChoice(shapes: ShapeObject[]): ShapeChoice | null {
  if (shapes.length === 0) return null;
  const written = shapes.filter((s) => s.text);
  const rects = shapes.filter((s) => s.shape === "rect");
  return {
    kind: shared(shapes.map(entryOf)),
    fill: shared(shapes.map((s) => s.fill ?? "none")),
    outline: shared(shapes.map((s) => s.outline ?? "solid")),
    text: { size: shared(shapes.map((s) => s.textSize ?? DEFAULT_TEXT_SIZE)), fit: shared(shapes.map((s) => s.fit ?? "shrink")), align: shared(shapes.map((s) => s.textAlign ?? "center")) },
    textColor: written.length ? { value: shared(written.map((s) => s.textColor ?? "outline")) } : null,
    corners: rects.length ? [0, 1, 2, 3].map((i) => shared(rects.map((r) => cornersOf(r)[i]))) : null,
    cornersMean: rects.some((r) => meaningOf(r) !== null),
    onlyRects: rects.length === shapes.length,
  };
}

/** For objects on the board: line colours and widths when some take them and the others are
 * diagrams or images, which keep their look; note colours when all are notes; otherwise nothing.
 * With the colour and width the styled objects share, and what their shapes share. */
export function objectsStyle(objects: BoardObject[]): StyleChoice {
  if (objects.length === 0) return NOTHING;
  const boxes = objects.filter((o) => o.type === "shape" || o.type === "image" || o.type === "note");
  const base: StyleChoice = { ...NOTHING, keepRatio: boxes.length ? { on: shared(boxes.map((o) => !!o.keepRatio)) } : null };
  if (objects.every((o) => o.type === "note")) {
    const notes = objects.filter((o) => o.type === "note");
    return { ...base, kind: "note", color: shared(notes.map((o) => o.color)), markdown: { on: shared(notes.map((o) => !!o.markdown)) } };
  }
  const styled = objects.filter((o) => definitionOf(o).look === "line");
  if (styled.length === 0 || objects.some((o) => definitionOf(o).look === "paper")) return base;
  const shapes = objects.filter((o): o is ShapeObject => o.type === "shape");
  const lines = objects.filter((o): o is Lineish => o.type === "connector");
  const wide = styled.flatMap((o) => ("width" in o ? [o.width] : []));
  const texts = objects.flatMap((o) => (o.type === "text" ? [o.size] : o.type === "connector" ? [connectorTextSize(o)] : []));
  const marked = objects.flatMap((o) => (o.type === "text" || o.type === "shape" || o.type === "connector" ? [!!o.markdown] : []));
  return {
    ...base,
    connector: connectorsChoice(lines),
    lines: styled.some((o) => o.type === "connector" || o.type === "stroke"),
    onlyConnectors: lines.length === objects.length,
    kind: "line",
    color: shared(styled.map((o) => ("color" in o ? o.color : null))),
    widths: wide.length > 0,
    width: shared(wide),
    texts: texts.length ? { size: shared(texts) } : null,
    markdown: marked.length ? { on: shared(marked) } : null,
    shape: shapesChoice(shapes),
    onlyShapes: shapes.length === objects.length,
  };
}

/** For new objects of the active tool: its line colour and width, the note colour for the note
 * tool, nothing for the tools that draw no styled objects; for the shape tool also its kind,
 * fill and outline. */
export function toolStyle(state: Pick<EngineState, "tool" | "color" | "width" | "textSize" | "noteColor" | "noteMarkdown" | "textMarkdown" | "fill" | "outline" | "shapeKind" | "connector">): StyleChoice {
  if (state.tool === "note") return { ...NOTHING, kind: "note", color: state.noteColor, markdown: { on: state.noteMarkdown } };
  if (!STYLED_TOOLS.has(state.tool)) return NOTHING;
  const shape = state.tool === "shape" ? { kind: state.shapeKind, fill: state.fill ?? "none", outline: state.outline, text: null, textColor: null, corners: null, cornersMean: false, onlyRects: false } : null;
  const connector = state.tool === "line" || state.tool === "arrow" ? { ...state.connector } : null;
  const text = state.tool === "text";
  return { ...NOTHING, kind: "line", color: state.color, widths: !text, width: text ? null : state.width, texts: text ? { size: state.textSize } : null, markdown: text || shape || connector ? { on: state.textMarkdown } : null, shape, onlyShapes: shape !== null, connector, lines: connector !== null || state.tool === "pen", onlyConnectors: connector !== null };
}
