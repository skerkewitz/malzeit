// Which colours, widths and shape controls the quick bar and the inspector offer, and which of
// them look selected (drawing-style, sticky-notes, shape-tools, shape-text and quick-bar specs).
import { areaOf, canLackOutline, connectorTextSize, cornersOf, directionOf, endOf, endsOf, isArcLine, isThin, kindOfShadow, shadowLookOf, isMark, showsEnds, smoothness, startOf, DEFAULT_TEXT_SIZE, definitionOf, entryOf, gradientOf, keepsRatio, meaningOf, outlineOf, reachOf, secondOf, wrapsCode, type BoardObject, type DashStyle, type EngineState, type FillKind, type Gradient, type HeadShape, type LineEnds, type OutlineStyle, type Route, type Shadow, type ShadowKind, type ShadowLook, type ShapeEntry, type ShapeObject, type TextAlign, type TextFit, type TextWeight } from "../engine";
import { SYSTEM_FONT, type FontChoice } from "./styleLists";

/** What the connector controls show; null for a value the connectors do not share. */
export interface ConnectorChoice {
  startHead: HeadShape | null;
  endHead: HeadShape | null;
  dash: DashStyle | null;
  route: Route | null;
  /** Whether the ends that stick to an object, except to a frame, are drawn at their place in it, null when
   * they differ; no entry where none sticks. */
  startExact?: { on: boolean | null };
  endExact?: { on: boolean | null };
}

/** The object with an id, for what the ends of connectors stick to. */
type Lookup = (id: string) => BoardObject | undefined;

type Lineish = Extract<BoardObject, { type: "connector" }>;

function connectorsChoice(lines: Lineish[], find: Lookup): ConnectorChoice | null {
  if (lines.length === 0) return null;
  const exact = (which: "start" | "end") => {
    const ends = lines.flatMap((l) => l[which] ?? []).filter((b) => (find(b.id)?.type ?? "frame") !== "frame");
    return ends.length ? { on: shared(ends.map((b) => !!b.exact)) } : null;
  };
  const [startExact, endExact] = [exact("start"), exact("end")];
  return {
    startHead: shared(lines.map((l) => l.startHead ?? "none")),
    endHead: shared(lines.map((l) => l.endHead ?? "none")),
    dash: shared(lines.map((l) => l.dash ?? "solid")),
    route: shared(lines.map((l) => l.route ?? "straight")),
    ...(startExact && { startExact }),
    ...(endExact && { endExact }),
  };
}

/** The tools whose new objects take a line colour and a width. */
const STYLED_TOOLS = new Set<EngineState["tool"]>(["pen", "highlighter", "line", "shape", "arrow", "text"]);

/** How the shapes are filled, "none" for those without a fill; null for a value they do not share. */
export interface GradientChoice {
  kind: FillKind | "none" | null;
  /** The second colour of those with a gradient; no entry without one, as with the others. */
  second: { value: string | null } | null;
  /** The direction of linear ones, in degrees from the top, clockwise; and the centre and reach of radial ones, in percent of the
   * box. For shapes on the board only. */
  linear: { angle: number | null } | null;
  radial: { x: number | null; y: number | null; reach: number | null } | null;
}

/** The kinds of outline: none, the thin edge of frames, and one with a width. */
export type Edge = "none" | "thin" | "plain";

/** What the controls for the fill and the outline of shapes and frames show; null for a value they do not share. */
export interface AreaChoice {
  /** The fill: a colour, "none", or null when they differ. */
  fill: string | null;
  gradient: GradientChoice;
  /** The line style of those with an outline of a width, null also while a frame has its thin edge; "none" when none has an outline. */
  outline: OutlineStyle | null;
  edge: Edge | null;
  /** Whether a frame has its thin edge. */
  thin: boolean;
  /** Whether None can be picked for the outline or the fill: one of them has something else to be seen by. */
  canLackOutline: boolean;
  canLackFill: boolean;
  /** Whether frames are among them, and whether nothing else is. */
  frames: boolean;
  onlyFrames: boolean;
}

/** What the shape controls show; null for a value the shapes do not share. */
export interface ShapeChoice {
  kind: ShapeEntry | null;
  /** The size of their text and of all texts selected with them, null when they differ. */
  textSize: number | null;
  /** Text fit and alignment, for shapes on the board only; new shapes always start at the defaults. */
  text: { fit: TextFit | null; align: TextAlign | null } | null;
  /** The colour of the texts in the shapes, "outline" for that of the outline, null when they differ; no
   * entry when no shape has a text. */
  textColor: { value: string | null } | null;
  /** The angles of the arcs and, while one is filled, the hole in those that are, each null where they differ; for
   * arcs on the board only. */
  arc: { start: number | null; end: number | null; hole: { share: number | null } | null } | null;
  /** Whether the corners of the polygons are sharp or smooth, null when they differ; for polygons on the board only. */
  bends: { value: "sharp" | "smooth" | null } | null;
  /** The rectangles' corners, top left first and clockwise, each null where they differ; for
   * rectangles on the board only. */
  corners: (number | null)[] | null;
  /** Whether one of those rectangles has a meaning, which other corners take away (shape-meanings spec). */
  cornersMean: boolean;
  /** Whether every shape is a rectangle, which the quick bar's corners need. */
  onlyRects: boolean;
}

/** What the shadow controls show; null for a value that differs. */
export interface ShadowChoice {
  kind: ShadowKind | null;
  /** The parts of the custom shadows, no entry while none is custom. */
  custom: { x: number | null; y: number | null; blur: number | null; color: string | null; side: "outside" | "inside" | null } | null;
  /** None of the shadows is drawn, as those of shapes without a fill. */
  unseen: boolean;
}

/** What to offer: line colours with widths, note colours, or nothing; the colour and width that
 * look selected, null when there is none to show; and the shape controls when shapes take part. */
export interface StyleChoice {
  /** Which colours the quick bar offers: it has one place for them, so none for notes together with what has a line. */
  kind: "line" | "note" | null;
  /** The colour of lines, outlines and texts. */
  color: string | null;
  /** The colour of the notes, null when they differ; no entry without any. */
  paper: { value: string | null } | null;
  /** Whether the notes, or the shapes, connectors and texts, read their text as Markdown, null when they
   * differ; no entry without any. */
  markdown: { on: boolean | null } | null;
  /** The font of the notes, shapes, connectors and texts, null when they differ; no entry without any. */
  font: { value: FontChoice | null } | null;
  /** The weight and the letter spacing of the texts and of the text in shapes, each null when they differ; no entry without
   * any. */
  lettered: { weight: TextWeight | "regular" | null; spacing: number | null } | null;
  /** Whether long lines wrap in the code blocks of the objects, null when they differ; no entry where
   * none shows a code block. */
  wrapCode: { on: boolean | null } | null;
  /** Whether it is for strokes of the highlighter alone, whose colours are then offered. */
  highlights: boolean;
  /** Whether it is for strokes of the highlighter and nothing else at all, whose widths are then offered. */
  marks: boolean;
  /** Whether something it is for shows the colour of lines: not shapes and frames alone that all have no outline or the thin edge. */
  colors: boolean;
  /** Whether a width is offered: something it is for has one. */
  widths: boolean;
  width: number | null;
  /** The ends of the arcs and connectors that show one, null when they differ; no entry without any. */
  ends: { value: LineEnds | null } | null;
  /** The size the texts and the texts of connectors share, null when they differ; no entry without
   * either. */
  texts: { size: number | null } | null;
  /** The width the texts on the board share: "auto" when none has one, null when they differ; no entry
   * without a text. */
  textWidth: { value: number | "auto" | null } | null;
  /** For shapes and frames. */
  area: AreaChoice | null;
  shape: ShapeChoice | null;
  connector: ConnectorChoice | null;
  /** For shapes and images. */
  shadow: ShadowChoice | null;
  /** Whether connectors or strokes are among what it is for. */
  lines: boolean;
  /** Whether the shapes, images, notes, texts and diagrams on the board keep their proportions, null when they
   * differ; `always` for texts and diagrams alone, which have no choice. No entry without any of them. */
  keepRatio: { on: boolean | null; always: boolean } | null;
  /** Whether everything it is for is a connector, which the quick bar's connector menus need. */
  onlyConnectors: boolean;
  /** Whether everything it is for is a shape, which the quick bar's kind and fill need. */
  onlyShapes: boolean;
}

const NOTHING: StyleChoice = { kind: null, color: null, paper: null, markdown: null, font: null, lettered: null, wrapCode: null, highlights: false, marks: false, colors: false, widths: false, width: null, ends: null, texts: null, textWidth: null, area: null, shape: null, onlyShapes: false, connector: null, shadow: null, lines: false, keepRatio: null, onlyConnectors: false };

/** The value every item has, or null. */
function shared<T>(values: T[]): T | null {
  return values.length > 0 && values.every((v) => v === values[0]) ? values[0] : null;
}


function bendsOf(polygons: ShapeObject[]): "sharp" | "smooth" | null {
  const all = shared(polygons.map(smoothness));
  return all === "all" ? "smooth" : all === "none" ? "sharp" : null;
}

const percent = (share: number) => Math.round(share * 1e3) / 10;

function gradientsChoice(shapes: ShapeObject[]): GradientChoice {
  const all = shapes.flatMap((s) => {
    const g = gradientOf(s);
    return g ? [{ s, g }] : [];
  });
  const linear = all.filter(({ g }) => g.kind === "linear");
  const radial = all.filter(({ g }) => g.kind === "radial").map(({ g }) => g);
  return {
    kind: shared<FillKind | "none">(shapes.map((s) => (s.fill === undefined ? "none" : (gradientOf(s)?.kind ?? "plain")))),
    second: secondChoice(all.map(({ g }) => g)),
    linear: linear.length ? { angle: shared(linear.map(({ s, g }) => (Math.round(directionOf(s, g) * 10) / 10) % 360)) } : null,
    radial: radial.length ? { x: shared(radial.map((g) => percent(g.from[0]))), y: shared(radial.map((g) => percent(g.from[1]))), reach: shared(radial.map((g) => percent(reachOf(g)))) } : null,
  };
}

const secondChoice = (gradients: Gradient[]): GradientChoice["second"] => (gradients.length ? { value: shared(gradients.map(secondOf)) } : null);

function areaChoice(objects: BoardObject[]): AreaChoice | null {
  const all = objects.flatMap((o) => {
    const area = areaOf(o);
    if (!area) return [];
    const edge: Edge = outlineOf(area) === "none" ? "none" : hasThinEdge(o) ? "thin" : "plain";
    return [{ area, edge, frame: o.type === "frame" }];
  });
  if (!all.length) return null;
  const areas = all.map(({ area }) => area);
  const lined = all.filter(({ edge }) => edge !== "none");
  return {
    fill: shared(areas.map((a) => a.fill ?? "none")),
    gradient: gradientsChoice(areas),
    outline: lined.length ? shared(lined.map(({ area, edge }) => (edge === "thin" ? null : outlineOf(area)))) : "none",
    edge: shared(all.map(({ edge }) => edge)),
    thin: all.some(({ edge }) => edge === "thin"),
    canLackOutline: areas.some(canLackOutline),
    canLackFill: all.some(({ frame, edge }) => !frame || edge !== "none"),
    frames: all.some(({ frame }) => frame),
    onlyFrames: all.length === objects.length && all.every(({ frame }) => frame),
  };
}

/** `sizes` are those of the other texts selected, which take a size picked for the shapes too. */
function shapesChoice(shapes: ShapeObject[], sizes: number[]): ShapeChoice | null {
  if (shapes.length === 0) return null;
  const written = shapes.filter((s) => s.text);
  const rects = shapes.filter((s) => s.shape === "rect");
  const arcs = shapes.filter((s) => s.shape === "arc");
  const holed = arcs.filter((s) => !isArcLine(s));
  const polygons = shapes.filter((s) => s.shape === "polygon");
  return {
    kind: shared(shapes.map(entryOf)),
    textSize: shared([...shapes.map((s) => s.textSize ?? DEFAULT_TEXT_SIZE), ...sizes]),
    text: { fit: shared(shapes.map((s) => s.fit ?? "shrink")), align: shared(shapes.map((s) => s.textAlign ?? "center")) },
    textColor: written.length ? { value: shared(written.map((s) => s.textColor ?? "outline")) } : null,
    arc: arcs.length ? { start: shared(arcs.map(startOf)), end: shared(arcs.map(endOf)), hole: holed.length ? { share: shared(holed.map((s) => s.hole ?? 0)) } : null } : null,
    bends: polygons.length ? { value: bendsOf(polygons) } : null,
    corners: rects.length ? [0, 1, 2, 3].map((i) => shared(rects.map((r) => cornersOf(r)[i]))) : null,
    cornersMean: rects.some((r) => meaningOf(r) !== null),
    onlyRects: rects.length === shapes.length,
  };
}

/** `seen` are those of `looks` that are drawn. */
function shadowChoice(looks: (ShadowLook | null)[], seen: (ShadowLook | null)[]): ShadowChoice | null {
  if (looks.length === 0) return null;
  const custom = looks.filter((l): l is Shadow => typeof l === "object" && l !== null);
  const all = <T>(of: (s: Shadow) => T) => shared(custom.map(of));
  return {
    kind: shared(looks.map(kindOfShadow)),
    custom: custom.length ? { x: all((s) => s.x), y: all((s) => s.y), blur: all((s) => s.blur), color: all((s) => s.color), side: all((s) => (s.inside ? "inside" : "outside")) } : null,
    unseen: looks.some(Boolean) && !seen.some(Boolean),
  };
}

/** What of `objects` has a font. */
function fontChoice(objects: BoardObject[]): StyleChoice["font"] {
  const fonts = objects.flatMap((o) => (o.type === "note" || o.type === "shape" || o.type === "connector" || o.type === "text" ? [o.font ?? SYSTEM_FONT.value] : []));
  return fonts.length ? { value: shared<FontChoice>(fonts) } : null;
}

function letteredChoice(objects: BoardObject[]): StyleChoice["lettered"] {
  const lettered = objects.filter((o) => o.type === "shape" || o.type === "text");
  return lettered.length ? { weight: shared(lettered.map((o) => o.weight ?? "regular")), spacing: shared(lettered.map((o) => o.letterSpacing ?? 0)) } : null;
}

function codeChoice(objects: BoardObject[]): StyleChoice["wrapCode"] {
  const wraps = objects.map(wrapsCode).filter((on) => on !== null);
  return wraps.length ? { on: shared(wraps) } : null;
}

const looksOf = (objects: BoardObject[]) => objects.map(shadowLookOf).filter((look) => look !== undefined);

const hasThinEdge = (o: BoardObject) => o.type === "frame" && isThin(o);

/** For objects on the board: every setting that at least one of them has, with what those that have it
 * share. `find` looks up what
 * connectors stick to; without it nothing is offered for their stuck ends. */
export function objectsStyle(objects: BoardObject[], find: Lookup = () => undefined): StyleChoice {
  if (objects.length === 0) return NOTHING;
  const always = objects.filter((o) => definitionOf(o).keepsRatio);
  const keeping = [...always, ...objects.filter((o) => o.type === "shape" || o.type === "image" || o.type === "note")];
  const notes = objects.filter((o) => o.type === "note");
  const styled = objects.filter((o) => definitionOf(o).look === "line");
  const shapes = objects.filter((o): o is ShapeObject => o.type === "shape");
  const lines = objects.filter((o): o is Lineish => o.type === "connector");
  // The colour and the width of an outline say nothing where there is none; the objects keep them.
  const area = areaChoice(objects);
  const lined = objects.flatMap((o) => {
    if (hasThinEdge(o)) return [];
    const seen = areaOf(o) ?? (definitionOf(o).look === "line" ? o : null);
    return seen && !(seen.type === "shape" && outlineOf(seen) === "none") ? [seen] : [];
  });
  const wide = lined.flatMap((o) => ("width" in o && o.width !== undefined ? [o.width] : []));
  const ended = objects.filter(showsEnds);
  const texts = objects.flatMap((o) => (o.type === "text" ? [o.size] : o.type === "connector" ? [connectorTextSize(o)] : []));
  const textWidths = objects.flatMap((o) => (o.type === "text" ? [o.w ?? ("auto" as const)] : []));
  const marked = objects.flatMap((o) => (o.type === "note" || o.type === "text" || o.type === "shape" || o.type === "connector" ? [!!o.markdown] : []));
  const kind = notes.length === 0 ? (styled.length ? "line" : null) : styled.length ? null : "note";
  return {
    keepRatio: keeping.length ? { on: shared(keeping.map(keepsRatio)), always: always.length === keeping.length } : null,
    connector: connectorsChoice(lines, find),
    shadow: shadowChoice(looksOf(objects), looksOf(objects.filter((o) => o.type !== "shape" || o.fill !== undefined))),
    lines: styled.some((o) => o.type === "connector" || o.type === "stroke"),
    onlyConnectors: lines.length === objects.length,
    kind,
    highlights: styled.length > 0 && styled.every(isMark),
    marks: objects.every(isMark),
    // The thin edge differs from every line with a colour and a width.
    color: area?.thin ? null : shared((lined.length ? lined : styled).map((o) => ("color" in o ? o.color : null))),
    paper: notes.length ? { value: shared(notes.map((o) => o.color)) } : null,
    colors: lined.length > 0,
    widths: wide.length > 0 || !!area?.thin,
    width: area?.thin ? null : shared(wide),
    ends: ended.length ? { value: shared(ended.map(endsOf)) } : null,
    texts: texts.length ? { size: shared(texts) } : null,
    textWidth: textWidths.length ? { value: shared(textWidths) } : null,
    markdown: marked.length ? { on: shared(marked) } : null,
    font: fontChoice(objects),
    lettered: letteredChoice(objects),
    wrapCode: codeChoice(objects),
    area,
    shape: shapesChoice(shapes, texts),
    onlyShapes: shapes.length === objects.length,
  };
}

/** For the quick bar, which has the note colours for notes alone (quick-bar spec, "What the quick bar
 * holds"). Frames count only when they are alone, for their fill: nothing in the bar is for the outline of a frame, so with others it
 * shows and changes those (`barTargets`). */
export function barStyle(objects: BoardObject[]): StyleChoice {
  const targets = barTargets(objects);
  const alone = targets.length === objects.length;
  const all = objectsStyle(targets);
  const style = alone ? all : { ...all, onlyShapes: false, onlyConnectors: false, marks: false };
  return style.kind === "note" && objects.some((o) => o.type !== "note") ? { ...style, kind: null } : style;
}

/** What of `objects` the style in the quick bar is for. */
export function barTargets(objects: BoardObject[]): BoardObject[] {
  const others = objects.filter((o) => o.type !== "frame");
  return others.length ? others : objects;
}

/** For new objects of the active tool: its line colour and width, the note colour for the note
 * tool, nothing for the tools that draw no styled objects; the size of their text; for the shape tool
 * also its kind, fill, outline and shadow. */
export function toolStyle(state: Pick<EngineState, "tool" | "font" | "weight" | "letterSpacing" | "color" | "width" | "highlightColor" | "highlightWidth" | "textSize" | "shapeTextSize" | "connectorTextSize" | "noteColor" | "noteMarkdown" | "textMarkdown" | "fill" | "gradient" | "outline" | "shadow" | "ends" | "shapeKind" | "connector">): StyleChoice {
  if (state.tool === "note") return { ...NOTHING, kind: "note", paper: { value: state.noteColor }, markdown: { on: state.noteMarkdown }, font: { value: state.font } };
  if (!STYLED_TOOLS.has(state.tool)) return NOTHING;
  if (state.tool === "highlighter") return { ...NOTHING, kind: "line", highlights: true, marks: true, color: state.highlightColor, colors: true, widths: true, width: state.highlightWidth, lines: true };
  // Without a fill a new shape has an outline, whatever was picked last (newFormIn).
  const outline = state.outline === "none" && state.fill === null ? "solid" : state.outline;
  const lined = state.tool !== "shape" || outline !== "none";
  const gradient: GradientChoice = { kind: state.fill === null ? "none" : (state.gradient?.kind ?? "plain"), second: secondChoice(state.gradient ? [state.gradient] : []), linear: null, radial: null };
  const shape = state.tool === "shape" ? { kind: state.shapeKind, textSize: state.shapeTextSize, text: null, textColor: null, arc: null, bends: null, corners: null, cornersMean: false, onlyRects: false } : null;
  const area: AreaChoice | null = shape && { fill: state.fill ?? "none", gradient, outline, edge: outline === "none" ? "none" : "plain", thin: false, canLackOutline: state.fill !== null, canLackFill: true, frames: false, onlyFrames: false };
  const connector = state.tool === "line" || state.tool === "arrow" ? { ...state.connector } : null;
  const text = state.tool === "text";
  const ended = connector ? connector.dash !== "dotted" && (connector.startHead === "none" || connector.endHead === "none") : shape?.kind === "arc" && state.fill === null && outline !== "dotted";
  return { ...NOTHING, kind: "line", color: state.color, colors: lined, widths: !text && lined, width: text || !lined ? null : state.width, ends: ended ? { value: state.ends } : null, texts: text ? { size: state.textSize } : connector ? { size: state.connectorTextSize } : null, markdown: text || shape || connector ? { on: state.textMarkdown } : null, font: text || shape || connector ? { value: state.font } : null, lettered: text || shape ? { weight: state.weight, spacing: state.letterSpacing } : null, area, shape, shadow: shape && shadowChoice([state.shadow], state.fill === null ? [] : [state.shadow]), onlyShapes: shape !== null, connector, lines: connector !== null || state.tool === "pen", onlyConnectors: connector !== null };
}
