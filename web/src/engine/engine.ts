// The canvas engine: two stacked canvases, the view, the board, the tools and the input.
// Plain TypeScript; the Svelte UI uses it only through the Engine interface (ADR-6HK9Y68F).
import { applyOp, Board, touchedIds, type Change, type Op } from "./board";
import { align, alignable, fixedUnit, type AlignCommand } from "./align";
import { arrange, type ArrangeCommand } from "./arrange";
import { copiesAt, duplicatesOf, fromHtml, toClipboard } from "./clipboard";
import { add, type FrameChanges, label, reframe, remove, replaceAll, restyle, type StyleChanges } from "./commands";
import { connectorTexts, type ConnectorLabel, type Writing } from "./connectorText";
import { bindTo, deriveConnectors, followUps, placeBoundEnds, STICK_REACH, targetAt } from "./connectors";
import { EditSession } from "./editSession";
import { frameAt, isFrame, joins, withContents } from "./frames";
import type { Grid } from "./grid";
import { Groups } from "./groups";
import { newId } from "./ids";
import { keyOnTop } from "./order";
import { clampZoom, panBy, toCanvas, toScreen, wheelPixels, wheelZoomFactor, zoomAt, zoomTo } from "./camera";
import { TITLE_HEIGHT } from "./objects/frame";
import { croppedTo, fitOf, MAX_IMAGE_DESCRIPTION, MAX_IMAGE_NAME, pictureBox } from "./objects/image";
import { Diagrams, fitInto, MAX_SOURCE, redrawn, STARTER_SOURCE, worthAsking, type Drawing, type DrawingShift } from "./mermaid";
import { DEFAULT_PICTURE_SETTINGS, encodePicture, MAX_PASTED_PIXELS, newImageSize, Pictures, type EncodeReport, type PictureSettings } from "./picture";
import type { DiagramLook } from "./painter";
import { drawObject, type PictureLook } from "./render";
import { DEFAULT_RECOGNITION } from "./recognize";
import { tidy } from "./tidy";
import { DEFAULT_PEN, type PenSettings } from "./smoothing";
import { Selection } from "./selection";
import { drawGrid, gridStep, MIN_STROKE_TARGET, SNAP_REACH, snapBoxes, type GridLines, type GridsAt, type SnapTargets } from "./snap";
import { bands, shown, type LayoutGrid } from "./layoutGrid";
import { FILL_PATTERN, isShapeEntry, TEXT_SIZES } from "./shapes";
import { COLORS, DEFAULT_STYLE, headsFor, NOTE_COLORS, rewidened, widthOf, type ConnectorStyle, type RadiusChange, type Style } from "./style";
import { fontFor, type Measure } from "./text";
import { EraserTool } from "./tools/eraser";
import { FrameNamer } from "./tools/frameName";
import { drawSelection } from "./tools/handles";
import { NoteTool } from "./tools/note";
import { PenTool } from "./tools/pen";
import { SelectTool } from "./tools/select";
import { ShapeTool } from "./tools/shape";
import { ConnectorWriter } from "./tools/connectorText";
import { ShapeWriter } from "./tools/shapeText";
import { TextTool } from "./tools/text";
import { bounds, boundsOf, type Box } from "./transform";
import { resolvedText, type TextConflict } from "./tools/textWatch";
import { drawPng, toSvg, type Ascent, type Background } from "./export";
import type { Patch } from "./patch";
import { definitionOf } from "./objects";
import type { PlacedText } from "./richText";
import { drawPointer, drawWriting, POINTER_GLIDE, progressChanged } from "./presence";
import type { Point, Recognition, TextTarget, Tool, ToolContext, ToolName } from "./tools/tool";
import type { BoardEntry, BoardObject, FrameObject, ImageFit, ImageObject, ConnectorObject, MermaidObject, OutlineStyle, ShapeEntry, TextAlign, TextFit, TextObject, TextPlace, View } from "./types";

/** Whether `o` is opened for writing by Enter: a shape, a note, a text or a frame's name. */
function holdsText(o: BoardObject): boolean {
  return o.type === "shape" || o.type === "note" || o.type === "text" || o.type === "frame" || o.type === "connector";
}

export interface EngineState {
  tool: ToolName;
  color: string;
  width: number;
  /** The size of new texts, one of TEXT_SIZES. */
  textSize: number;
  /** The colour of new notes, and of the note that is open. */
  noteColor: string;
  /** Whether new notes, and the note that is open, read their text as Markdown. */
  noteMarkdown: boolean;
  /** Whether new shapes, connectors and texts read their text as Markdown. */
  textMarkdown: boolean;
  /** The fill of new shapes, null for none; their outline style; the kind the shape tool draws. */
  fill: string | null;
  outline: OutlineStyle;
  shapeKind: ShapeEntry;
  /** The heads, dash and route of new connectors. */
  connector: ConnectorStyle;
  /** Whether the connector tool was last chosen as Line or as Arrow. */
  connectorKind: "line" | "arrow";
  canUndo: boolean;
  canRedo: boolean;
  /** Whether things snap to objects, kept by the UI (layout spec). */
  snapToObjects: boolean;
  /** Whether aligning leaves the object picked first in place, kept by the UI (layout spec). */
  keepFirst: boolean;
  /** The board's grid, the same for everybody in a room. */
  grid: Grid;
  /** How many objects are selected, and whether all of them are notes. */
  /** `strokes`: the selection holds at least one pen stroke, which Tidy up can turn into a
   * shape (inspector spec). */
  /** `locked`: the selection is locked; `groupable`: it is more than one object or group;
   * `grouped`: it holds a group (arranging spec). `alignable`: how many objects and groups in
   * it align and distribute can move (layout spec). */
  /** `onlyFrames`: it is nothing but frames, which Ungroup removes. */
  selection: { count: number; onlyNotes: boolean; onlyFrames: boolean; strokes: boolean; locked: boolean; groupable: boolean; grouped: boolean; alignable: number };
  /** The diagram when it is the only selected object: its source, and Mermaid's error while
   * the source cannot be drawn (inspector spec). */
  diagram: { id: string; source: string; error: string | null } | null;
  /** The frame when it is the only selected object: its name and its grids (frames spec). */
  frame: { id: string; name: string; grids: readonly LayoutGrid[] } | null;
  /** The image when it is the only selected object, with its picture's size, format and bytes
   * once the picture is there (inspector spec, "Image details"). */
  image: ImageInfo | null;
  /** What encoding the last pasted or dropped picture found, for the tuning panel. */
  lastPicture: EncodeReport | null;
  /** The arrow drawn last while words are offered for it, or null (connector-text spec, "Words for a
   * new arrow"). */
  offeredArrow: string | null;
}

/** What Ctrl+click acts on under the pointer, a link or a box of a checklist, and where it is in
 * the page. */
export interface TargetHover {
  target: TextTarget;
  rect: Box;
}

export interface ImageInfo {
  id: string;
  name: string;
  description: string;
  /** How its picture sits in its box (images spec). */
  fit: ImageFit;
  /** Whether it is being cropped (images spec, "Cropping"). */
  cropping: boolean;
  picture: { width: number; height: number; type: string; bytes: number } | null;
}

/** The kinds of picture file malzeit takes (images spec, "Drop a picture"). */
export const PICTURE_FILE_TYPES: readonly string[] = ["image/png", "image/jpeg", "image/gif", "image/webp", "image/bmp"];

/** The gap between pictures dropped together, in board units. */
const PICTURE_GAP = 24;

/** What a person shows on screen in place of the shared board while they draw, drag or erase:
 * objects new or changed, and the ids of objects taken away (shared-board spec). */
export interface Progress {
  objects: BoardObject[];
  hidden: string[];
}

/** Someone else in the room, as the board shows them (presence spec). */
export interface Other {
  id: string;
  name: string;
  color: string;
  /** Where their pointer is on the board, or null while it is off their board. */
  pointer: { x: number; y: number } | null;
  /** Keep the same object while it does not change: a new one draws the board again. */
  progress: Progress;
  /** The object they are writing in, or null (presence spec, "Who is writing"). */
  editing: string | null;
}

/** A part of the board, in canvas units. */
export interface Area {
  x: number;
  y: number;
  w: number;
  h: number;
}

type DiagramEditorListener = (id: string, at: Point | null) => void;

export interface Engine {
  /** Changes the pen settings; they apply from the next stroke on. */
  setSettings(settings: Partial<PenSettings>): void;
  getSettings(): PenSettings;
  /** Switches live shape recognition on or off, and changes how it works; from the next
   * stroke on (shape-recognition spec). */
  setRecognition(recognition: Partial<Recognition>): void;
  getRecognition(): Recognition;
  /** Turns the selected strokes that look like shapes into those shapes, as one change, and
   * selects the results; returns how many objects it replaced, 0 when it changed nothing
   * (shape-recognition spec, "Tidy up a selection"). */
  tidyUp(): number;
  /** Switches snapping to objects on or off (layout spec). */
  setSnapToObjects(on: boolean): void;
  /** Switches whether aligning leaves the object picked first in place (layout spec). */
  setKeepFirst(on: boolean): void;
  /** Changes the board's grid, as one change that can be undone (layout spec). */
  setGrid(changes: Partial<Grid>): void;
  /** Gives the frames `ids` a name or a grid of their own as one change (frames spec). */
  setFrame(ids: string[], changes: FrameChanges): void;
  setTool(tool: ToolName): void;
  /** One of the values of COLORS, or of NOTE_COLORS for notes; other values are ignored. */
  setColor(color: string): void;
  /** The width of the selected lines and shapes and of new ones, rounded to a tenth and kept
   * between MIN_WIDTH and MAX_WIDTH (drawing-style spec, "Line widths"). */
  setWidth(width: number): void;
  /** Shows the selected lines and shapes, or the objects `ids`, at `width` without changing
   * them, as while the width control is dragged; null ends it. */
  previewWidth(width: number | null, ids?: string[]): void;
  /** The fill of the selected shapes and of new ones: a colour "#rrggbb" or "#rrggbbaa", or
   * null for none (drawing-style spec, "Fill colours"). */
  setFill(fill: string | null): void;
  /** The outline style of the selected shapes and of new ones. */
  setOutline(outline: OutlineStyle): void;
  /** The kind of the selected shapes, and the kind the shape tool draws (shape-tools spec). */
  setShapeKind(kind: ShapeEntry): void;
  /** The corners of the selected rectangles; new shapes keep theirs (shape-tools spec, "Corner
   * radius"). */
  setRadius(radius: RadiusChange): void;
  /** Keep proportions for the selected shapes, images and notes, as one change (inspector spec,
   * "Keep proportions in the inspector"). */
  setKeepRatio(on: boolean): void;
  /** The heads, dash or route of the selected connectors and of new ones (prototype, #77). */
  setConnector(changes: Partial<ConnectorStyle>): void;
  /** The text size of the selected texts, shapes and connectors and of new texts, one of the values of
   * TEXT_SIZES. */
  setTextSize(size: number): void;
  /** How the text of the selected shapes fits. */
  setTextFit(fit: TextFit): void;
  /** Markdown on or off for the selected notes, the open note and new notes (sticky-notes spec). */
  setNoteMarkdown(on: boolean): void;
  /** Markdown on or off for the selected shapes, connectors and texts and for new ones, a text being written
   * for the first time included (shape-text and text-tool specs). */
  setTextMarkdown(on: boolean): void;
  /** Whether the text of the selected shapes is centred or aligned left. */
  setTextAlign(align: TextAlign): void;
  undo(): void;
  redo(): void;
  /** Sets the zoom back to 100% around the centre of the window. */
  resetZoom(): void;
  /** The box around the objects `ids` that are on the board, in screen pixels from the
   * canvas's top left corner; null when none is. Read-only, for controls placed beside them. */
  boxOf(ids: string[]): Area | null;
  /** What the objects `ids` are, as EngineState says it of the selection. */
  describe(ids: string[]): Pick<EngineState, "selection" | "diagram" | "image" | "frame">;
  /** The formatted text of the object `id` in its place, in canvas units; null while its text
   * shows as typed or it has none. For the browser tests, which read no glyphs. */
  formattedText(id: string): PlacedText | null;
  /** The texts of the connector `id` where they lie, in canvas units. */
  connectorLabels(id: string): ConnectorLabel[];
  /** Gives the objects `ids` a colour, width, fill, outline style or kind as one change, as the
   * setters do for the selection, without changing the style of new objects. */
  restyleObjects(ids: string[], changes: StyleChanges): void;
  /** Removes the objects `ids` as one change, as the Delete key does for the selection. */
  deleteObjects(ids: string[]): void;
  /** Groups, orders or locks the objects `ids` as one change, or the selection without them
   * (arranging spec). */
  arrange(command: ArrangeCommand, ids?: string[]): void;
  /** Aligns or distributes the objects `ids` as one change, or the selection without them
   * (layout spec). */
  align(command: AlignCommand, ids?: string[]): void;
  /** Adds copies of the objects `ids` to the right of them as one change and selects only the
   * copies, with Select, as Ctrl+D does for the selection (clipboard spec, "Duplicate"). */
  duplicate(ids: string[]): void;
  /** Writes the objects `ids` to the system clipboard, and with `cut` removes them, as Ctrl+C
   * and Ctrl+X do for the selection. Goes through the document's copy command, so it works only
   * inside a click or a key press (quick-bar spec, "The More menu"). */
  copyObjects(ids: string[], cut: boolean): void;
  /** Opens the shape, note, text or frame's name `id` for writing, as Enter does (selection spec);
   * of a connector the text at `place`, the one on the line without it. */
  writeText(id: string, place?: TextPlace): void;
  /** Selects the objects `ids` that are on the board, alone, with the Select tool. */
  select(ids: string[]): void;
  /** Puts `text` on the line of the connectors `ids`, as one change. */
  labelConnectors(ids: string[], text: string): void;
  /** Opens the arrow words are offered for to write one's own; its tool stays active. */
  writeOffered(): void;
  /** Whether a text or note is open for writing. */
  writing(): boolean;
  /** The id of the object whose text or name is open for writing, or null; the others in a
   * room see it outlined (presence spec, "Who is writing"). */
  writingObject(): string | null;
  /** Calls `listener` when a text the user finished would replace a text someone else wrote
   * meanwhile; the text stays theirs until resolveText. Returns a function to stop
   * (shared-board spec, "Asked before a text is replaced"). */
  onTextConflict(listener: (conflict: TextConflict) => void): () => void;
  /** Keeps the user's text of `conflict`, the other text, or both, the user's text then in a
   * copy of the object next to it; one step in the history ("What keeping both and keeping one
   * leave"). */
  resolveText(conflict: TextConflict, keep: "mine" | "theirs" | "both"): void;
  /** Calls `listener` now and whenever the view changes. Returns a function to stop. */
  onViewChange(listener: (view: View) => void): () => void;
  /** Calls `listener` now and whenever the tool, the style or what can be undone changes. */
  onStateChange(listener: (state: EngineState) => void): () => void;
  /** A copy of the objects on the board, in drawing order. It takes long on a large board: for
   * some of the objects there is objectsOf, for which there are getObjectIds. */
  getObjects(): BoardObject[];
  /** A copy of those of the objects `ids` that are on the board, in drawing order. */
  objectsOf(ids: Iterable<string>): BoardObject[];
  /** The ids of the objects on the board, in drawing order. */
  getObjectIds(): string[];
  /** A copy of what a file or a new room holds of the board: its objects and its grid. */
  getEntries(): BoardEntry[];
  /** The ids of the selected objects, in drawing order. */
  getSelection(): string[];
  /** Puts `objects` in place of the board, with nothing selected and an empty history
   * (board-files spec, "Open a file"). */
  load(objects: BoardEntry[]): void;
  /** Puts `objects` in place of the board as one change that can be undone, with nothing
   * selected (board-files spec, "Open a file in a room"). */
  replaceBoard(objects: BoardEntry[]): void;
  /** Shows all objects, centred, at the zoom that fits them but not above 100%; an empty board
   * at 100% from the origin (board-files spec, "The view after opening"). */
  showAll(): void;
  getView(): View;
  setView(view: View): void;
  /** Finishes a text or note that is open for writing, as a click outside it would. */
  finishWriting(): void;
  /** Whether a drag is in progress. */
  busy(): boolean;
  /** Calls `listener` after every change to the board's objects: each recorded change, undo
   * and redo. Live steps of a drag are not changes. Returns a function to stop. */
  onBoardChange(listener: () => void): () => void;
  /** Calls `listener` after every frame the engine draws: when the view, the objects, a drag,
   * the selection or the others' work in progress changed what is on screen, never on an idle
   * page. For controls that stay beside objects. Returns a function to stop. */
  onDrawn(listener: () => void): () => void;
  /** An image of the selected objects, or of the whole board when nothing is selected, after
   * finishing an open text or note; null when there is nothing to export (board-export spec). */
  exportImage(format: "png" | "svg", background: Background): Promise<Blob> | null;
  /** Adds a diagram of `source`, by default the starter flowchart, under the pointer, or in the
   * middle of the board, selects it and asks for its editor (mermaid-diagrams spec, "Insert a
   * diagram"). */
  insertDiagram(source?: string): Promise<void>;
  /** Calls `listener` with the patches of each change the user makes: every recorded change,
   * undo and redo, in the order made. Returns a function to stop. */
  onChange(listener: (patches: Patch[]) => void): () => void;
  /** Puts the shared board of a room in place: what everyone agreed on plus the user's own
   * changes on their way. A drag keeps going; a drag on an object that is gone ends, and a
   * field or source edit of an object that is gone closes (shared-board spec). The history
   * stays. The engine keeps the objects: the caller must not change them afterwards.
   * `changedBy` names, by object id, the people whose changes in it touched the object; an
   * open field whose text someone changed says who. */
  receive(objects: BoardEntry[], changedBy?: ReadonlyMap<string, string>): void;
  /** What the user shows in place of the shared board right now: the object being drawn,
   * dragged or written in a diagram's source, and the objects being erased. Texts and notes
   * being written are left out until they are finished. */
  progress(): Progress;
  /** Draws the others in the room: their work in progress on the board, and their pointers. */
  setOthers(others: Other[]): void;
  /** Where the pointer is on the board, or null while it is not over the board. */
  pointerPosition(): { x: number; y: number } | null;
  /** The part of the board the canvas shows. */
  visibleArea(): Area;
  /** Shows all of `area`, centred, at the zoom that fits it (presence spec, "Follow a person"). */
  showArea(area: Area): void;
  /** Calls `listener` when the user pans or zooms; not for setView, showAll or showArea.
   * Returns a function to stop. */
  onUserView(listener: () => void): () => void;
  /** Calls `listener` with a diagram's id when its editor should open: after inserting, and on
   * a double-click with the place of it, in pixels from the board's corner. Returns a function
   * to stop. */
  onOpenDiagramEditor(listener: DiagramEditorListener): () => void;
  /** Tells the link or the box of a checklist the pointer rests on, with its place in the page's
   * coordinates, or null when it leaves it, for the tooltip (sticky-notes spec, "Opening a
   * link" and "What the pointer shows on a box"). */
  onTargetHover(listener: (hover: TargetHover | null) => void): () => void;
  /** Starts editing the source of the diagram `id`; the changes up to endEdit are one step. */
  editSource(id: string): void;
  /** Sets the source of the diagram being edited; the board shows it once Mermaid drew it. */
  setSource(source: string): void;
  /** Sets the source of the diagram being edited once Mermaid drew it, together with its size
   * and place, so that nothing jumps in between: `shift` says how far its corner moves, in the
   * drawing's units, to keep a part of it in place. False when nothing changed, as for a source
   * that cannot be drawn. */
  drawSource(source: string, shift: DrawingShift): Promise<boolean>;
  /** Puts back what the open edit changed; ending it then records nothing. */
  revertEdit(): void;
  /** The drawing the diagram `id` shows, and its box on the screen from the board's corner. */
  drawingOf(id: string): { drawing: Drawing; box: Box } | null;
  /** Ends editing a source and records what changed as one step. */
  endEdit(): void;
  /** What the diagram `id` shows: its drawing, a grey box while it is drawn, or the error box;
   * null for no diagram. */
  diagramState(id: string): "drawn" | "pending" | "failed" | null;
  /** The pictures of the images, kept once each (picture.ts). The UI keeps them in the
   * browser's storage and the room session sends them to the server. */
  readonly pictures: Pictures;
  /** Makes images of picture files or clipboard pictures, as one change, and selects them:
   * centred at the page point `at` (one) or in a row from it (several), else under the
   * pointer or in the middle of the board (images spec). Pictures that cannot be read or are
   * too large are left out with a message. */
  addPictures(files: Blob[], at?: { clientX: number; clientY: number }): Promise<void>;
  setPictureSettings(settings: Partial<PictureSettings>): void;
  getPictureSettings(): PictureSettings;
  /** Starts editing the name and description of the image `id`; the changes up to endEdit are
   * one step (undo-history spec, "Image changes in the history"). */
  editImage(id: string): void;
  /** Sets the name or description of the image being edited, cut to their longest length. */
  setImageFields(fields: { name?: string; description?: string }): void;
  /** Sets how the pictures of the images `ids` sit in their boxes, as one change; Crop starts from
   * what was seen, and with one image opens cropping (images spec, "How a picture
   * sits in its box"). */
  setImageFit(fit: ImageFit, ids: string[]): void;
  /** Opens cropping of the image `id`, with it selected (images spec, "Cropping"). */
  cropImage(id: string): void;
  /** While cropping: fits the whole picture into the box again, as Fit and then Crop would. */
  resetCrop(): void;
  /** Calls `listener` with a message for the user, such as why a picture was not added.
   * Returns a function to stop. */
  onMessage(listener: (message: string) => void): () => void;
  destroy(): void;
}

/** The space left around the objects by showAll(), in screen pixels. */
export const SHOW_ALL_MARGIN = 40;

/** The single-letter keys that pick a tool (tool-selection spec). */
export const TOOL_KEYS: Record<string, ToolName> = {
  v: "select",
  s: "lasso",
  p: "pen",
  l: "line",
  r: "shape",
  a: "arrow",
  t: "text",
  n: "note",
  f: "frame",
  e: "eraser",
};

type Gesture =
  | { kind: "none" }
  | { kind: "tool"; pointerId: number }
  | { kind: "pan"; pointerId: number; lastX: number; lastY: number };

export function createEngine(container: HTMLElement, settings: Partial<PenSettings> = {}): Engine {
  let pen: PenSettings = { ...DEFAULT_PEN, ...settings };
  let recognition: Recognition = { on: false, settings: { ...DEFAULT_RECOGNITION } };
  /** The user's own changes so far, undo and redo included (ToolContext.changeCount). */
  let ownChanges = 0;
  let snapToObjects = true;
  let keepFirst = false;
  let style: Style = { ...DEFAULT_STYLE };
  let view: View = { x: 0, y: 0, zoom: 1 };
  const board = new Board((objects) => {
    const moved = placeBoundEnds(objects, measure);
    deriveConnectors(objects, measure);
    return moved;
  });
  const editing = new Set<string>();
  const selection = new Selection();
  const viewListeners = new Set<(view: View) => void>();
  const stateListeners = new Set<(state: EngineState) => void>();
  const boardListeners = new Set<() => void>();
  const drawnListeners = new Set<() => void>();
  const editorListeners = new Set<DiagramEditorListener>();
  const targetListeners = new Set<(hover: TargetHover | null) => void>();
  /** What was last told to targetListeners, as text, "" for nothing. */
  let hoveredTarget = "";
  const conflictListeners = new Set<(conflict: TextConflict) => void>();
  const changeListeners = new Set<(patches: Patch[]) => void>();
  const userViewListeners = new Set<() => void>();
  let others: Other[] = [];
  /** Where each other person's pointer is drawn: it glides towards where it is. */
  const glide = new Map<string, { x: number; y: number }>();
  let lastLiveFrame = 0;
  let gesture: Gesture = { kind: "none" };
  let spaceDown = false;
  /** Where the pointer is over the canvas, in screen pixels, or null when it is elsewhere. */
  let pointer: [number, number] | null = null;
  let altDown = false;
  let width = 0;
  let height = 0;
  let dpr = 1;
  let left = 0;
  let top = 0;
  let sceneDirty = true;
  let liveDirty = true;
  let frame = 0;

  const scene = makeCanvas();
  const live = makeCanvas();
  live.style.touchAction = "none";
  container.append(scene, live);
  const sceneCtx = scene.getContext("2d")!;
  // desynchronized lowers the delay between drawing and the screen where browsers support it.
  const liveCtx = (live.getContext("2d", { desynchronized: true }) ?? live.getContext("2d"))!;

  // One context for measuring text, shared by hit testing and the text field.
  const measureCtx = document.createElement("canvas").getContext("2d")!;
  const measure: Measure = (line, size, style) => {
    const font = fontFor(size, style);
    if (measureCtx.font !== font) measureCtx.font = font;
    return measureCtx.measureText(line).width;
  };
  // How far the canvas puts the alphabetic baseline below the top it draws text from, so that
  // SVG text, which is placed by its baseline, lines up with the board.
  const ascent: Ascent = (size) => {
    const font = fontFor(size);
    if (measureCtx.font !== font) measureCtx.font = font;
    measureCtx.textBaseline = "alphabetic";
    const fromBaseline = measureCtx.measureText("Hg").fontBoundingBoxAscent;
    measureCtx.textBaseline = "top";
    const fromTop = measureCtx.measureText("Hg").fontBoundingBoxAscent;
    measureCtx.textBaseline = "alphabetic";
    const offset = fromBaseline - fromTop;
    return Number.isFinite(offset) ? offset : 0.8 * size;
  };

  function makeCanvas(): HTMLCanvasElement {
    const canvas = document.createElement("canvas");
    Object.assign(canvas.style, { position: "absolute", inset: "0", width: "100%", height: "100%", display: "block" });
    return canvas;
  }

  // --- tools --------------------------------------------------------------------------

  /** See EngineState. */
  let offeredArrow: string | null = null;

  function endOffer(): void {
    if (offeredArrow === null) return;
    offeredArrow = null;
    emitState();
  }

  const context: ToolContext = {
    board,
    view: () => view,
    style: () => style,
    pen: () => pen,
    recognition: () => recognition,
    snapTargets: (moving, frame = false) => ({
      boxes: snapToObjects ? snapBoxes(board.objects, moving, visibleArea(), MIN_STROKE_TARGET / view.zoom, measure) : [],
      grid: gridFor(frame || board.objects.some((o) => isFrame(o) && moving.has(o.id))),
    }),
    changeCount: () => ownChanges,
    commit(op: Op) {
      applyOp(board.objects, op);
      recordWithFollowUps(op);
    },
    record(op: Op) {
      recordWithFollowUps(op);
    },
    sceneChanged,
    previewChanged() {
      liveDirty = true;
      schedule();
    },
    measure,
    editing,
    container,
    selection,
    selectionChanged() {
      liveDirty = true;
      schedule();
      emitState();
    },
    openForWriting(type, p) {
      const writer = type === "text" ? textTool : noteTool;
      writer.open(p);
      return writer;
    },
    openShapeText(id) {
      shapeWriter.open(id);
      return shapeWriter;
    },
    openConnectorText(id, place) {
      connectorWriter.open(id, place);
      return connectorWriter;
    },
    offerWords(id) {
      offeredArrow = id;
      emitState();
    },
    openFrameName(id) {
      frameNamer.open(id);
      return frameNamer;
    },
    textConflict(conflict) {
      for (const listener of conflictListeners) listener(conflict);
    },
    selectNew(id) {
      setTool("select");
      selection.clear();
      selection.pick(new Set([id]));
      context.selectionChanged();
    },
    openDiagramEditor(id, at) {
      const [x, y] = at ? toScreen(view, at.x, at.y) : [0, 0];
      for (const listener of editorListeners) listener(id, at ? { x, y } : null);
    },
    openLink(href) {
      window.open(href, "_blank", "noopener,noreferrer");
    },
    tick(id, line) {
      const patches = board.tick(id, line);
      if (patches.length === 0) return;
      changed(patches);
      boardChanged();
      notifyBoard();
    },
    targetHovered(target) {
      const key = target ? JSON.stringify(target) : "";
      if (key === hoveredTarget) return;
      hoveredTarget = key;
      let hover: TargetHover | null = null;
      if (target) {
        const { x, y, w, h } = target.box;
        const [sx, sy] = toScreen(view, x, y);
        hover = { target, rect: { x: sx + left, y: sy + top, w: w * view.zoom, h: h * view.zoom } };
      }
      for (const listener of targetListeners) listener(hover);
    },
    pictureOf(o) {
      return pictureLook(o);
    },
  };
  const shapeWriter = new ShapeWriter(context);
  const connectorWriter = new ConnectorWriter(context);
  const frameNamer = new FrameNamer(context);
  const textTool = new TextTool(context);
  const noteTool = new NoteTool(context);
  const tools: Record<ToolName, Tool> = {
    select: new SelectTool(context, false),
    lasso: new SelectTool(context, true),
    pen: new PenTool(context),
    line: new ShapeTool(context, "line"),
    shape: new ShapeTool(context, "shape"),
    arrow: new ShapeTool(context, "arrow"),
    text: textTool,
    note: noteTool,
    frame: new ShapeTool(context, "frame"),
    eraser: new EraserTool(context),
  };
  let toolName: ToolName = "pen";
  let tool: Tool = tools.pen;

  function setTool(name: ToolName): void {
    if (!(name in tools) || name === toolName) return;
    if (gesture.kind === "tool") return;
    tool.finish?.();
    context.targetHovered(null);
    toolName = name;
    offeredArrow = null;
    tool = tools[name];
    // Line and Arrow are one connector tool; the choice sets the heads of new connectors and
    // is kept, as the shape tool keeps its kind.
    if ((name === "line" || name === "arrow") && name !== style.connectorKind) {
      style = { ...style, connectorKind: name, connector: { ...style.connector, ...headsFor(name) } };
    }
    tool.altChanged?.(altDown);
    if (name !== "select" && name !== "lasso") clearSelection();
    updateCursor();
    liveDirty = true;
    schedule();
    emitState();
  }

  function updateCursor(): void {
    if (gesture.kind === "pan") live.style.cursor = "grabbing";
    else if (spaceDown && gesture.kind === "none") live.style.cursor = "grab";
    else live.style.cursor = tool.cursor;
  }

  function state(): EngineState {
    const { color, width, noteColor, noteMarkdown, textMarkdown, fill, outline, shapeKind, connector, connectorKind, textSize } = style;
    return {
      textSize,
      connectorKind,
      connector,
      tool: toolName,
      color,
      width,
      noteColor,
      noteMarkdown,
      textMarkdown,
      fill,
      outline,
      shapeKind,
      snapToObjects,
      keepFirst,
      grid: board.grid(),
      canUndo: board.canUndo,
      canRedo: board.canRedo,
      ...summary(board.objects.filter((o) => selection.has(o.id))),
      lastPicture,
      offeredArrow,
    };
  }

  /** What `selected` is, for EngineState and describe(). */
  function summary(selected: BoardObject[]): Pick<EngineState, "selection" | "diagram" | "image" | "frame"> {
    const groups = new Groups(board.objects);
    const units = groups.units(new Set(selected.filter((o) => !isFrame(o)).map((o) => o.id)));
    const only = selected.length === 1 ? selected[0] : null;
    return {
      selection: {
        count: selected.length,
        onlyNotes: selected.length > 0 && selected.every((o) => o.type === "note"),
        onlyFrames: selected.length > 0 && selected.every(isFrame),
        strokes: selected.some((o) => o.type === "stroke"),
        locked: selected.some((o) => groups.locked(o.id)),
        groupable: units.length > 1,
        grouped: units.some((u) => u.size > 1),
        alignable: alignable(board.objects, groups, new Set(selected.map((o) => o.id))).length,
      },
      diagram: only?.type === "mermaid" ? diagramInfo(only) : null,
      image: only?.type === "image" ? imageInfo(only) : null,
      frame: only?.type === "frame" ? { id: only.id, name: only.name, grids: only.grids ?? [] } : null,
    };
  }

  /** Records `op`, already applied, together with the changes that keep connectors stuck to
   * what it changed and that put it into the frame it is in now, as one step (connectors, frames and
   * undo-history specs). */
  function recordWithFollowUps(op: Op): void {
    if (op.kind === "add") op = onTop(op);
    op = withUpdate(op, followUps(board.objects, touchedIds(op), measure));
    record(withUpdate(op, joins(board.objects, op, measure)));
  }

  /** `op`, already applied, and `items` as one step, applying those too. */
  function withUpdate(op: Op, items: Change[]): Op {
    if (items.length === 0) return op;
    const update: Op = { kind: "update", items };
    applyOp(board.objects, update);
    return { kind: "batch", ops: [op, update] };
  }

  /** Records `op`, already applied, and tells everyone. */
  function record(op: Op): void {
    changed(board.record(op));
    boardChanged();
    notifyBoard();
  }

  /** The add `op` with a place above every object that was brought to the front, so that what
   * is drawn last covers the rest (arranging spec, "New objects go on top"). */
  function onTop(op: Extract<Op, { kind: "add" }>): Op {
    const added = touchedIds(op);
    const others = board.objects.filter((o) => !added.has(o.id));
    const items = op.items.map((item) => {
      const order = keyOnTop(others);
      const object = order === undefined ? item.object : { ...item.object, order };
      others.push(object);
      return { ...item, object };
    });
    return { kind: "add", items };
  }

  function changed(patches: Patch[]): void {
    if (patches.length === 0) return;
    ownChanges++;
    for (const listener of changeListeners) listener(patches);
  }

  /** Whether nothing holds objects changed on screen only: no drag, no open field, no source
   * edit. Then the screen shows the shared board as it is. */
  function idle(): boolean {
    return gesture.kind === "none" && !tool.busy() && editing.size === 0 && edit.id === null;
  }

  /** After a gesture ended without a change, such as a cancelled drag: show the shared board,
   * so that what others changed during the gesture shows. */
  function settle(): void {
    if (!idle()) return;
    const live = board.live();
    if (live.objects.length === 0 && live.hidden.length === 0) return;
    board.reset();
    boardChanged();
  }

  function notifyBoard(): void {
    for (const listener of boardListeners) listener();
  }

  /** After a change to the board: drop selected ids that are gone, redraw, report. */
  function boardChanged(): void {
    // The outline of someone writing follows the object (presence spec, "Who is writing").
    if (others.some((o) => o.editing !== null)) liveDirty = true;
    const present = new Set(board.objects.map((o) => o.id));
    for (const id of selection) if (!present.has(id)) selection.delete(id);
    // The arrow that words are offered for is gone, or someone locked it.
    if (offeredArrow !== null && (!present.has(offeredArrow) || new Groups(board.objects).locked(offeredArrow))) offeredArrow = null;
    // Someone locked a part of the selection: the rest stays selected.
    const free = new Groups(board.objects).free(selection);
    if (free.size > 0) for (const id of selection) if (!free.has(id)) selection.delete(id);
    sceneChanged();
    liveDirty = true;
    emitState();
  }

  function clearSelection(): void {
    if (selection.size === 0) return;
    selection.clear();
    context.selectionChanged();
  }

  function selectAll(): void {
    setTool("select");
    // A locked object that was selected goes out of the selection.
    selection.clear();
    for (const id of new Groups(board.objects).free(board.objects.map((o) => o.id))) selection.add(id);
    context.selectionChanged();
  }

  /** Applies and records what a command gives, as one step; false when it gives nothing or a
   * drag is in progress. */
  function run(op: Op | null): boolean {
    if (!op || gesture.kind !== "none") return false;
    context.commit(op);
    return true;
  }

  /** The width the width control shows while it is dragged, and on what. */
  let widthShown: { width: number; ids: Set<string> } | null = null;

  function previewWidth(width: number | null, ids?: string[]): void {
    const next = width === null ? null : widthOf(width);
    if (next === null && widthShown === null) return;
    widthShown = next === null ? null : { width: next, ids: new Set(ids ?? selection) };
    sceneChanged();
  }

  function restyleSelection(changes: StyleChanges): void {
    run(restyle(board.objects, selection, changes, measure));
  }

  function arrangeObjects(command: ArrangeCommand, ids?: string[]): void {
    const op = arrange(command, board.objects, ids ? new Set(ids) : selection, measure);
    if (!run(op) || !op || ids) return;
    // Grouping and locking take whole groups; the selection shows what they took.
    if (command === "group" || command === "lock") for (const id of touchedIds(op)) selection.add(id);
    context.selectionChanged();
  }

  function alignObjects(command: AlignCommand, ids?: string[]): void {
    const wanted = ids ? new Set(ids) : selection;
    // Other objects than the selection, of a pinned bar, were not picked one by one.
    const selected = wanted.size === selection.size && [...wanted].every((id) => selection.has(id));
    run(align(command, board.objects, wanted, measure, keepFirst && selected ? selection.first : null));
  }

  function setSnapToObjects(on: boolean): void {
    snapToObjects = on;
    emitState();
  }

  function setKeepFirst(on: boolean): void {
    keepFirst = on;
    context.selectionChanged();
  }

  function setGrid(changes: Partial<Grid>): void {
    run({ kind: "grid", changes });
  }

  /** The board's grid as it shows, or null while it is off. */
  function boardGrid(): GridLines | null {
    const grid = board.grid();
    return grid.on ? { step: gridStep(grid.step, view.zoom), x: 0, y: 0 } : null;
  }

  /** The visible grids of `frame` to snap to: its finest squares, from its top left corner, and
   * the edges of its columns and rows (frames spec). */
  function frameGrids(frame: FrameObject): GridsAt {
    const grids = shown(frame.grids);
    const steps = grids.flatMap((g) => (g.kind === "squares" ? [g.step] : []));
    const edges = (kind: "columns" | "rows") =>
      grids.flatMap((g) => (g.kind === kind ? bands(g, kind === "columns" ? frame.x : frame.y, kind === "columns" ? frame.w : frame.h).flat() : []));
    return {
      squares: steps.length ? { step: gridStep(Math.min(...steps), view.zoom), x: frame.x, y: frame.y } : null,
      lines: { x: edges("columns"), y: edges("rows") },
      reach: SNAP_REACH / view.zoom,
    };
  }

  /** The grids at a point: those of the frame there, or the board's, which is also that of
   * frames themselves (`ofBoard`). */
  function gridFor(ofBoard: boolean): SnapTargets["grid"] {
    return (x, y) => {
      const frame = ofBoard ? null : frameAt(board.objects, x, y);
      return frame ? frameGrids(frame) : { squares: boardGrid(), lines: { x: [], y: [] }, reach: 0 };
    };
  }

  /** The part of the board the canvas shows. */
  function visibleArea(): Area {
    return { x: view.x, y: view.y, w: width / view.zoom, h: height / view.zoom };
  }

  /** Escape: from inside a group back to the whole group, else nothing selected. */
  function selectOutwards(): void {
    const around = new Groups(board.objects).context(selection);
    if (!around) {
      clearSelection();
      return;
    }
    for (const id of around) selection.add(id);
    context.selectionChanged();
  }

  function deleteSelection(): void {
    run(remove(board.objects, selection));
  }

  /** Makes `kind` the kind the shape tool draws. */
  function chooseShape(kind: ShapeEntry): void {
    if (kind === style.shapeKind) return;
    style = { ...style, shapeKind: kind };
    emitState();
  }

  function emitState(): void {
    const current = state();
    for (const listener of stateListeners) listener(current);
  }

  function tidyUp(): number {
    if (gesture.kind === "tool") return 0;
    tool.finish?.();
    const reach = STICK_REACH / view.zoom;
    const stick = (line: ConnectorObject): ConnectorObject => {
      const out = { ...line };
      const start = targetAt(board.objects, line.x1, line.y1, reach, measure, editing);
      const end = targetAt(board.objects, line.x2, line.y2, reach, measure, editing);
      if (start) out.start = bindTo(start, line.x1, line.y1, measure);
      if (end) out.end = bindTo(end, line.x2, line.y2, measure);
      return out;
    };
    const { op, selection: next } = tidy(board.objects, new Groups(board.objects).free(selection), view.zoom, recognition.settings, stick, style.textMarkdown);
    if (!op || op.kind !== "batch") return 0;
    context.commit(op);
    selection.clear();
    for (const id of next) selection.add(id);
    context.selectionChanged();
    return op.ops.filter((o) => o.kind === "remove").length;
  }

  function undo(): void {
    if (gesture.kind === "tool") return;
    tool.finish?.();
    endEdit();
    const patches = board.undo();
    boardChanged();
    if (patches.length) {
      changed(patches);
      notifyBoard();
    }
  }

  function redo(): void {
    if (gesture.kind === "tool") return;
    tool.finish?.();
    endEdit();
    const patches = board.redo();
    boardChanged();
    if (patches.length) {
      changed(patches);
      notifyBoard();
    }
  }

  // --- Mermaid diagrams (mermaid-diagrams spec) ----------------------------------------

  const diagrams = new Diagrams(diagramDrawn);
  /** The drawing each diagram showed last: it stays while the source has an error, or while
   * a new source is being drawn (spec "Sources with errors"). */
  const lastDrawn = new Map<string, Drawing>();
  /** The edit of a diagram's source or an image's name and description. */
  const edit = new EditSession(board.objects, measure);

  const look: DiagramLook = (o) => {
    const state = diagrams.state(o.source);
    if (state.kind === "drawn") {
      lastDrawn.set(o.id, state.drawing);
      return state;
    }
    const last = lastDrawn.get(o.id);
    return last ? { kind: "drawn", drawing: last } : state;
  };

  function diagramInfo(o: MermaidObject): EngineState["diagram"] {
    const state = diagrams.state(o.source);
    return { id: o.id, source: o.source, error: state.kind === "failed" ? state.error : null };
  }

  function diagramDrawn(source: string): void {
    sceneChanged();
    const o = edit.object("mermaid");
    if (o?.source === source) sizeToDrawing(o);
    emitState();
  }

  function objectById(id: string): BoardObject | undefined {
    return board.objects.find((o) => o.id === id);
  }

  /** Puts `after` on the board during an edit. */
  function liveChange(after: BoardObject): void {
    if (!edit.change(after)) return;
    sceneChanged();
    liveDirty = true;
    emitState();
  }

  /** Gives a diagram whose new source is drawn the size of the new drawing at the scale it
   * was shown at, keeping its top left corner (spec "Size follows the source"). */
  function sizeToDrawing(o: MermaidObject): void {
    const state = diagrams.state(o.source);
    const shown = lastDrawn.get(o.id);
    if (state.kind !== "drawn" || !shown || shown === state.drawing) return;
    const scale = Math.min(o.w / shown.width, o.h / shown.height);
    lastDrawn.set(o.id, state.drawing);
    const w = state.drawing.width * scale;
    const h = state.drawing.height * scale;
    if (w !== o.w || h !== o.h) liveChange({ ...o, w, h });
    else sceneChanged();
  }

  /** Starts editing the fields of the object `id`, when it is of type `type`. */
  function beginEdit(id: string, type: BoardObject["type"]): void {
    if (edit.id === id) return;
    endEdit();
    if (objectById(id)?.type !== type || new Groups(board.objects).locked(id)) return;
    tool.finish?.();
    edit.begin(id);
  }

  function setSource(source: string): void {
    const o = edit.object("mermaid");
    if (!o || o.source === source || source.length > MAX_SOURCE) return;
    const next = { ...o, source };
    liveChange(next);
    sizeToDrawing(next);
  }

  async function drawSource(source: string, shift: DrawingShift): Promise<boolean> {
    const { id } = edit;
    if (id === null || source.length > MAX_SOURCE) return false;
    const state = await diagrams.whenDone(source);
    const o = edit.object("mermaid");
    const shown = o?.id === id ? lastDrawn.get(id) : undefined;
    if (!o || !shown || o.source === source || state.kind !== "drawn") return false;
    lastDrawn.set(id, state.drawing);
    liveChange(redrawn(o, source, shown, state.drawing, shift));
    return true;
  }

  function revertEdit(): void {
    if (edit.id === null) return;
    edit.revert();
    sceneChanged();
    liveDirty = true;
    emitState();
  }

  function endEdit(): void {
    if (edit.id === null) return;
    const op = edit.end();
    diagrams.keepOnly(new Set(board.objects.flatMap((o) => (o.type === "mermaid" ? [o.source] : []))));
    if (!op) {
      settle();
      return;
    }
    record(op);
  }

  /** Adds `added` at the end of the board as one step and selects only them, with Select. */
  function addSelected(added: BoardObject[]): void {
    setTool("select");
    // Not through `run`: a paste that had to wait for Mermaid lands also while a drag goes on.
    const op = add(board.objects, added);
    if (op) context.commit(op);
    selection.clear();
    for (const o of added) selection.add(o.id);
    context.selectionChanged();
  }

  /** A diagram of `source` centred at (cx, cy), at the size Mermaid draws it. */
  async function diagramAt(source: string, cx: number, cy: number): Promise<MermaidObject> {
    const state = await diagrams.whenDone(source);
    const { width, height } = state.kind === "drawn" ? state.drawing : { width: 240, height: 120 };
    return { id: newId(), type: "mermaid", x: cx - width / 2, y: cy - height / 2, w: width, h: height, source };
  }

  /** Where new things go: under the pointer when it is over the board, else the middle. */
  function placeForNew(): [number, number] {
    const [sx, sy] = pointer ?? [width / 2, height / 2];
    return toCanvas(view, sx, sy);
  }

  async function insertDiagram(source = STARTER_SOURCE): Promise<void> {
    if (gesture.kind !== "none") return;
    tool.finish?.();
    endEdit();
    const [x, y] = placeForNew();
    const diagram = await diagramAt(source, x, y);
    if (gesture.kind !== "none") return;
    addSelected([diagram]);
    context.openDiagramEditor(diagram.id);
  }

  /** A text object with `text` in the style of new texts. */
  function newText(text: string, x: number, y: number): TextObject {
    return { id: newId(), type: "text", x, y, text, size: style.textSize, color: style.color, ...(style.textMarkdown && { markdown: true }) };
  }

  /** Pasted text becomes a diagram when Mermaid reads it as one, else a text (clipboard spec). */
  async function pasteText(text: string, x: number, y: number): Promise<void> {
    const isDiagram = text.length <= MAX_SOURCE && (await diagrams.isDiagram(text));
    addSelected([
      isDiagram ? await diagramAt(text, x, y) : newText(text, x, y),
    ]);
  }

  // --- images (images spec) ---------------------------------------------------------------

  const pictures = new Pictures(() => {
    sceneChanged();
    emitState();
  });
  let pictureSettings: PictureSettings = { ...DEFAULT_PICTURE_SETTINGS };
  let lastPicture: EncodeReport | null = null;
  const messageListeners = new Set<(message: string) => void>();

  const pictureLook: PictureLook = (o) => {
    const state = pictures.state(o.picture);
    return state.kind === "ready" ? state.image : null;
  };

  function say(message: string): void {
    for (const listener of messageListeners) listener(message);
  }

  function imageInfo(o: ImageObject): ImageInfo {
    const picture = pictures.get(o.picture);
    return {
      id: o.id,
      name: o.name ?? "",
      description: o.description ?? "",
      fit: fitOf(o),
      cropping: tool instanceof SelectTool && tool.croppingId() === o.id,
      picture: picture ? { width: picture.width, height: picture.height, type: picture.type, bytes: picture.bytes.length } : null,
    };
  }

  async function addPictures(files: Blob[], at?: { clientX: number; clientY: number }): Promise<void> {
    if (files.length === 0 || gesture.kind !== "none") return;
    tool.finish?.();
    endEdit();
    const [cx, cy] = at ? toCanvas(view, at.clientX - left, at.clientY - top) : placeForNew();
    const made: { name: string; w: number; h: number }[] = [];
    let unreadable = 0;
    let tooLarge = 0;
    let tooManyPixels = 0;
    for (const file of files) {
      const result = await encodePicture(file, pictureSettings);
      if (result.report) lastPicture = result.report;
      if ("error" in result) {
        if (result.error === "unreadable") unreadable++;
        else if (result.error === "too-many-pixels") tooManyPixels++;
        else tooLarge++;
        continue;
      }
      pictures.add(result.picture);
      const { original } = result.report!;
      made.push({ name: result.picture.name, ...newImageSize(original.width, original.height, dpr, view.zoom, width, height) });
    }
    emitState();
    if (unreadable) say(unreadable === 1 && files.length === 1 ? "The picture cannot be read." : "Some pictures cannot be read.");
    if (tooManyPixels) say(`The picture has more than ${MAX_PASTED_PIXELS / 1_000_000} million pixels, so it was not added.`);
    if (tooLarge) say(`The picture is larger than ${Math.floor(pictureSettings.maxBytes / 1048576)} MB, even made smaller, so it was not added.`);
    if (made.length === 0 || gesture.kind !== "none") return;
    // One picture centred on the point; several in a row from it, centred on it vertically.
    let x = made.length === 1 ? cx - made[0].w / 2 : cx;
    const added: ImageObject[] = made.map((m) => {
      // A new image keeps its proportions (images spec, "New images keep their proportions").
      const image: ImageObject = { id: newId(), type: "image", x, y: cy - m.h / 2, w: m.w, h: m.h, picture: m.name, keepRatio: true };
      x += m.w + PICTURE_GAP;
      return image;
    });
    addSelected(added);
  }

  /** Where the picture of `o` is seen now, for Crop to start from. */
  function seenPicture(o: ImageObject): Box {
    const picture = pictures.get(o.picture);
    return pictureBox(o, picture?.width ?? 0, picture?.height ?? 0);
  }

  function setImageFit(fit: ImageFit, ids: string[]): void {
    endCrop();
    const wanted = new Set(ids);
    const groups = new Groups(board.objects);
    const items = board.objects.flatMap((o) => {
      if (o.type !== "image" || !wanted.has(o.id) || groups.locked(o.id) || fitOf(o) === fit) return [];
      const after: ImageObject = fit === "crop" ? croppedTo(o, seenPicture(o)) : { ...o };
      if (fit !== "crop") delete after.crop;
      if (fit === "fit") after.fit = "fit";
      else if (fit === "fill") delete after.fit;
      return [{ before: o, after }];
    });
    if (items.length) run({ kind: "update", items });
    if (fit === "crop" && ids.length === 1) cropImage(ids[0]);
  }

  function cropImage(id: string): void {
    const o = objectById(id);
    if (o?.type !== "image" || new Groups(board.objects).locked(id)) return;
    setTool("select");
    if (tool instanceof SelectTool) tool.crop(id);
  }

  function resetCrop(): void {
    if (tool instanceof SelectTool) tool.resetCrop();
  }

  function setImageFields(fields: { name?: string; description?: string }): void {
    const o = edit.object("image");
    if (!o) return;
    const next: ImageObject = { ...o };
    if (fields.name !== undefined) next.name = fields.name.slice(0, MAX_IMAGE_NAME);
    if (fields.description !== undefined) next.description = fields.description.slice(0, MAX_IMAGE_DESCRIPTION);
    if (next.name === o.name && next.description === o.description) return;
    liveChange(next);
  }

  // --- size and drawing ---------------------------------------------------------------

  function resize(): void {
    const rect = container.getBoundingClientRect();
    left = rect.left;
    top = rect.top;
    width = rect.width;
    height = rect.height;
    dpr = window.devicePixelRatio || 1;
    for (const canvas of [scene, live]) {
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
    }
    sceneDirty = liveDirty = true;
    schedule();
  }

  function schedule(): void {
    if (!frame) frame = requestAnimationFrame(render);
  }

  function sceneChanged(): void {
    sceneDirty = true;
    schedule();
  }

  function render(): void {
    frame = 0;
    const drew = sceneDirty || liveDirty;
    draw();
    if (drew) for (const listener of drawnListeners) listener();
  }

  function draw(): void {
    if (sceneDirty) {
      sceneDirty = false;
      prepare(sceneCtx);
      const grid = boardGrid();
      if (grid) drawGrid(sceneCtx, visibleArea(), grid, view.zoom, dpr);
      // What the others are drawing, dragging or erasing shows in place (shared-board spec).
      const replaced = new Map<string, BoardObject>();
      const hidden = new Set<string>();
      for (const other of others) {
        for (const o of other.progress.objects) replaced.set(o.id, o);
        for (const id of other.progress.hidden) hidden.add(id);
      }
      // How connectors are drawn follows from the objects as drawn, also while they are dragged.
      deriveConnectors(
        board.objects.map((o) => replaced.get(o.id) ?? o).concat([...replaced.values()].filter((o) => !board.objects.some((b) => b.id === o.id))),
        measure,
      );
      const drawIt = (shown: BoardObject, withoutText: boolean | Writing = false) => {
        const o = widthShown && widthShown.ids.has(shown.id) ? rewidened(shown, widthShown.width) : shown;
        drawObject(sceneCtx, o, measure, withoutText, look, pictureLook, view.zoom);
        if (isFrame(o)) drawFrameGrid(o);
      };
      const drawAll = (objects: readonly BoardObject[]) => {
        for (const object of objects) {
          const theirs = replaced.get(object.id);
          replaced.delete(object.id);
          if (hidden.has(object.id)) continue;
          // An object being written in a field: a text is left out, the others drawn without theirs.
          if (!editing.has(object.id)) drawIt(theirs ?? object);
          else if (object.type !== "text") drawIt(object, connectorWriter.writing(object.id) ?? true);
        }
      };
      // The frames first, those the others are drawing included: they lie below everything.
      const above = board.objects.findIndex((o) => !isFrame(o));
      const frames = above < 0 ? board.objects.length : above;
      drawAll(board.objects.slice(0, frames));
      for (const o of [...replaced.values()].filter(isFrame)) {
        replaced.delete(o.id);
        drawIt(o);
      }
      drawAll(board.objects.slice(frames));
      for (const o of replaced.values()) drawIt(o);
    }
    if (liveDirty) {
      liveDirty = false;
      prepare(liveCtx);
      tool.preview(liveCtx);
      drawSelection(liveCtx, board.objects, selection, keepFirst ? fixedUnit(board.objects, selection, selection.first) : null, measure, view.zoom);
      drawPointers();
    }
  }

  /** Draws the visible grids of `o` in their order over what of it is in view, inside its edge:
   * squares as lines, columns and rows as bands (frames spec, "How a frame's grids look"). */
  function drawFrameGrid(o: FrameObject): void {
    const grids = shown(o.grids);
    if (!grids.length) return;
    const area = visibleArea();
    const inset = 1 / view.zoom;
    const x = Math.max(area.x, o.x + inset);
    const y = Math.max(area.y, o.y + inset);
    const w = Math.min(area.x + area.w, o.x + o.w - inset) - x;
    const h = Math.min(area.y + area.h, o.y + o.h - inset) - y;
    if (w > 0 && h > 0) for (const grid of grids) drawLayoutGrid(o, grid, { x, y, w, h });
  }

  function drawLayoutGrid(o: FrameObject, grid: LayoutGrid, clip: Area): void {
    if (grid.kind === "squares") {
      drawGrid(sceneCtx, clip, { step: gridStep(grid.step, view.zoom), x: o.x, y: o.y }, view.zoom, dpr, grid.color, grid.opacity);
      return;
    }
    const ctx = sceneCtx;
    ctx.save();
    ctx.beginPath();
    ctx.rect(clip.x, clip.y, clip.w, clip.h);
    ctx.clip();
    ctx.fillStyle = grid.color;
    ctx.globalAlpha = grid.opacity;
    if (grid.kind === "columns") for (const [a, b] of bands(grid, o.x, o.w)) ctx.fillRect(a, o.y, b - a, o.h);
    else for (const [a, b] of bands(grid, o.y, o.h)) ctx.fillRect(o.x, a, o.w, b - a);
    ctx.restore();
  }

  /** Draws the others' pointers in screen pixels, gliding each towards its latest place, and
   * asks for another frame while one is still on its way. */
  function drawPointers(): void {
    const now = performance.now();
    const dt = lastLiveFrame ? Math.min(100, now - lastLiveFrame) : 16;
    lastLiveFrame = now;
    const step = 1 - Math.exp(-dt / POINTER_GLIDE);
    let moving = false;
    liveCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (const other of others) {
      const o = other.editing === null ? undefined : objectById(other.editing);
      if (!o) continue;
      const box = bounds(o, measure);
      drawWriting(liveCtx, { x: (box.x - view.x) * view.zoom, y: (box.y - view.y) * view.zoom, w: box.w * view.zoom, h: box.h * view.zoom }, other.name, other.color);
    }
    for (const other of others) {
      if (!other.pointer) {
        glide.delete(other.id);
        continue;
      }
      let at = glide.get(other.id);
      if (!at) glide.set(other.id, (at = { ...other.pointer }));
      at.x += (other.pointer.x - at.x) * step;
      at.y += (other.pointer.y - at.y) * step;
      if (Math.hypot(other.pointer.x - at.x, other.pointer.y - at.y) * view.zoom > 0.5) moving = true;
      else Object.assign(at, other.pointer);
      drawPointer(liveCtx, (at.x - view.x) * view.zoom, (at.y - view.y) * view.zoom, other.name, other.color);
    }
    if (moving) {
      liveDirty = true;
      schedule();
    } else lastLiveFrame = 0;
  }

  /** Clears the context and maps canvas units to device pixels for the current view. */
  function prepare(ctx: CanvasRenderingContext2D): void {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    const scale = dpr * view.zoom;
    ctx.setTransform(scale, 0, 0, scale, -view.x * scale, -view.y * scale);
  }

  function setView(next: View, byUser = false): void {
    view = next;
    sceneDirty = liveDirty = true;
    schedule();
    tool.viewChanged?.();
    for (const listener of viewListeners) listener(view);
    if (byUser) for (const listener of userViewListeners) listener();
  }

  // --- input --------------------------------------------------------------------------

  function screenPoint(e: PointerEvent | WheelEvent): [number, number] {
    return [e.clientX - left, e.clientY - top];
  }

  function canvasPoint(e: PointerEvent): Point {
    const [x, y] = toCanvas(view, ...screenPoint(e));
    return { x, y };
  }

  function onPointerDown(e: PointerEvent): void {
    if (gesture.kind !== "none") return;
    context.targetHovered(null);
    const pan = e.button === 1 || (e.button === 0 && spaceDown);
    if (!pan && e.button !== 0) return;
    e.preventDefault();
    live.setPointerCapture(e.pointerId);
    if (pan) {
      const [sx, sy] = screenPoint(e);
      gesture = { kind: "pan", pointerId: e.pointerId, lastX: sx, lastY: sy };
      updateCursor();
      return;
    }
    endOffer();
    gesture = { kind: "tool", pointerId: e.pointerId };
    tool.down(canvasPoint(e), e);
  }

  function onPointerMove(e: PointerEvent): void {
    pointer = screenPoint(e);
    if (gesture.kind === "none" && tool.hover) {
      tool.hover(canvasPoint(e));
      updateCursor();
    }
    if (gesture.kind === "none" || e.pointerId !== gesture.pointerId) return;
    if (gesture.kind === "pan") {
      const [sx, sy] = screenPoint(e);
      const dx = sx - gesture.lastX;
      const dy = sy - gesture.lastY;
      gesture.lastX = sx;
      gesture.lastY = sy;
      setView(panBy(view, dx, dy), true);
      return;
    }
    // Coalesced events hold the positions the browser merged into this one event.
    const events = typeof e.getCoalescedEvents === "function" ? e.getCoalescedEvents() : [];
    tool.move((events.length ? events : [e]).map(canvasPoint), e);
  }

  function onPointerUp(e: PointerEvent): void {
    // On Linux, releasing the middle button pastes the primary selection: a pan would drop the
    // text selected last onto the board. Text fields are not the canvas and still take it.
    if (e.button === 1) e.preventDefault();
    if (gesture.kind === "none" || e.pointerId !== gesture.pointerId) return;
    const ended = gesture;
    gesture = { kind: "none" };
    if (ended.kind === "tool") {
      if (e.type === "pointercancel") tool.cancel();
      else tool.up(canvasPoint(e), e);
      settle();
    }
    updateCursor();
    // A frame after every drag, also a pan that changed nothing at its end, so that controls
    // that step aside during a drag come back (onDrawn).
    liveDirty = true;
    schedule();
  }

  function onWheel(e: WheelEvent): void {
    // Also stops Ctrl+wheel from zooming the page; the listener is not passive for this.
    e.preventDefault();
    // The link moves away from under its tooltip; the next move finds it again.
    context.targetHovered(null);
    const pixels = wheelPixels(e.deltaY, e.deltaMode, height);
    if (pixels === 0) return;
    setView(zoomAt(view, ...screenPoint(e), wheelZoomFactor(pixels)), true);
  }

  /** Whether a key or clipboard event belongs to something other than the board: a text field,
   * or a dialog, where Escape, Delete or a letter must not change the board (board-export
   * spec, "Keys in the dialog"). */
  function notForBoard(target: EventTarget | null): boolean {
    if (!(target instanceof HTMLElement)) return false;
    if (target.closest("dialog")) return true;
    if (target.isContentEditable || target instanceof HTMLTextAreaElement) return true;
    return target instanceof HTMLInputElement && !["range", "checkbox", "radio", "button"].includes(target.type);
  }

  // --- clipboard (clipboard spec) ---------------------------------------------------------
  // The document's copy, cut and paste events work without a secure context, unlike
  // navigator.clipboard, and a paste from the Windows clipboard history arrives as one too.

  function selectedObjects(): BoardObject[] {
    return board.objects.filter((o) => selection.has(o.id));
  }

  /** The objects `ids` and what the frames among them hold, in drawing order. */
  function wholeObjects(ids: Iterable<string>): BoardObject[] {
    const all = withContents(board.objects, ids);
    return board.objects.filter((o) => all.has(o.id));
  }

  /** The objects copyObjects asks the copy event to write in place of the selection, until it
   * has written them. */
  let copying: Set<string> | null = null;

  /** Writes the selection, or the objects of copyObjects, to the clipboard of `e`; false when
   * there is nothing to copy. */
  function copy(e: ClipboardEvent): boolean {
    const wanted = copying;
    copying = null;
    if ((!wanted && notForBoard(e.target)) || !e.clipboardData || gesture.kind !== "none") return false;
    const objects = wholeObjects(wanted ?? selection);
    if (objects.length === 0) return false;
    const { text, html } = toClipboard(new Groups(board.objects).forCopy(objects), (name) => pictures.get(name));
    e.clipboardData.setData("text/plain", text);
    e.clipboardData.setData("text/html", html);
    e.preventDefault();
    return true;
  }

  function onCopy(e: ClipboardEvent): void {
    copy(e);
  }

  function onCut(e: ClipboardEvent): void {
    if (copy(e)) deleteSelection();
  }

  /** Copies the objects `ids` from a click: the copy command fires the copy event, which works
   * without a secure context, unlike navigator.clipboard. A cut command is not used, since
   * browsers fire no cut event without text to cut; removing the objects does that part. */
  function copyObjects(ids: string[], cut: boolean): void {
    if (gesture.kind !== "none") return;
    const wanted = new Set(ids);
    copying = wanted;
    document.execCommand("copy");
    const copied = copying === null;
    copying = null;
    if (copied && cut) run(remove(board.objects, wanted));
  }

  /** Copies of the objects `ids` to the right of them, selected (clipboard spec, "Duplicate").
   * An image's copy uses the same picture, which the picture store and the room have already. */
  function duplicate(ids: string[]): void {
    if (gesture.kind !== "none") return;
    tool.finish?.();
    const copies = duplicatesOf(new Groups(board.objects).forCopy(wholeObjects(ids)), measure);
    if (copies.length) addSelected(copies);
  }

  function onPaste(e: ClipboardEvent): void {
    // A field takes the paste itself (spec: "Paste while writing").
    if (notForBoard(e.target) || !e.clipboardData || gesture.kind !== "none") return;
    const [x, y] = placeForNew();
    const content = fromHtml(e.clipboardData.getData("text/html"));
    if (content) {
      e.preventDefault();
      for (const picture of content.pictures) pictures.add(picture);
      addSelected(copiesAt(content.objects, x, y, measure));
      return;
    }
    // A picture wins over text; a picture given only as an address in HTML is not loaded
    // (images spec, "Paste a picture"; ADR-6HK9Y204).
    const files = [...e.clipboardData.files].filter((f) => PICTURE_FILE_TYPES.includes(f.type));
    if (files.length) {
      e.preventDefault();
      void addPictures(files);
      return;
    }
    const text = e.clipboardData.getData("text/plain").replace(/\r\n?/g, "\n").replace(/\s+$/, "");
    if (!text.trim()) return;
    e.preventDefault();
    // Only text of more than one word goes to Mermaid, which takes a moment; a word is added at once.
    if (worthAsking(text)) void pasteText(text, x, y);
    else addSelected([newText(text, x, y)]);
  }

  function setAlt(alt: boolean): void {
    if (alt === altDown) return;
    altDown = alt;
    tool.altChanged?.(alt);
    updateCursor();
  }

  /** What a key does; false leaves the key to the browser. */
  type KeyCommand = (e: KeyboardEvent) => false | void;

  /** The keys with Ctrl on Windows and Linux or Command on macOS, with "shift+" for Shift. */
  const chordKeys: Record<string, KeyCommand> = {
    z: undo,
    "shift+z": redo,
    y: redo,
    a: () => (gesture.kind === "none" ? selectAll() : false),
    d: () => duplicate([...selection]),
    // Taken as Ctrl+D is, so the browser's bookmark dialog never opens over the board
    // (clipboard spec, "Duplicate").
    "shift+d": () => {},
    g: () => arrangeObjects("group"),
    "shift+g": () => arrangeObjects("ungroup"),
    "shift+l": () => arrangeObjects(state().selection.locked ? "unlock" : "lock"),
  };

  /** Ends cropping (images spec), and shows the shared board if it changed nothing; false when
   * nothing was being cropped. */
  function endCrop(): boolean {
    if (!(tool instanceof SelectTool && tool.endCrop())) return false;
    settle();
    return true;
  }

  /** The keys without Ctrl, besides those of the tools; Shift makes no difference but where the
   * command reads it. */
  const plainKeys: Record<string, KeyCommand> = {
    escape: () => {
      if (endCrop()) return;
      endOffer();
      selectOutwards();
      return false;
    },
    delete: deleteSelection,
    backspace: deleteSelection,
    m: () => void insertDiagram(),
    g: () => setGrid({ on: !board.grid().on }),
    pageup: (e) => arrangeObjects(e.shiftKey ? "forward" : "front"),
    pagedown: (e) => arrangeObjects(e.shiftKey ? "backward" : "back"),
    enter: (e) => (e.shiftKey ? false : endCrop() ? undefined : offeredArrow !== null ? writeOffered(e) : writeSelected()),
    // The shape tool with the ellipse (tool-selection spec, "A key for each tool").
    o: () => {
      chooseShape("ellipse");
      setTool("shape");
    },
  };

  /** The keys with Alt that align, and with Shift distribute, by the letter on the key; on macOS
   * Option changes what the key types, so there its place on the keyboard counts. */
  const altKeys: Record<string, AlignCommand> = {
    a: "left",
    h: "center",
    d: "right",
    w: "top",
    v: "middle",
    s: "bottom",
    "shift+h": "across",
    "shift+v": "down",
  };

  function altCommand(e: KeyboardEvent): AlignCommand | undefined {
    const typed = e.key.toLowerCase();
    const key = /^[a-z]$/.test(typed) ? typed : e.code.replace("Key", "").toLowerCase();
    return altKeys[e.shiftKey ? `shift+${key}` : key];
  }

  /** Opens the one selected shape, connector, note, text or frame's name for writing (selection spec, "Enter to write");
   * false when there is none. */
  function writeSelected(): false | void {
    const selected = selectedObjects();
    if (!(tool instanceof SelectTool) || selected.length !== 1 || !holdsText(selected[0]) || selected[0].locked) return false;
    tool.writeText(selected[0].id);
  }

  /** Opens the arrow that words are offered for; false for Enter on a button, such as one of the
   * words, which presses it. */
  function writeOffered(e?: KeyboardEvent): false | void {
    const id = offeredArrow;
    if (id === null || !(tool instanceof ShapeTool) || gesture.kind !== "none") return false;
    if (e?.target instanceof HTMLButtonElement) return false;
    endOffer();
    tool.write(id);
  }

  function onKeyDown(e: KeyboardEvent): void {
    if (notForBoard(e.target)) return;
    if (e.key === "Shift") tool.shiftChanged?.(true);
    if (e.key === "Alt") {
      // Keeps Firefox from showing its menu bar when Alt is released.
      e.preventDefault();
      setAlt(true);
      return;
    }
    if (e.code === "Space") {
      e.preventDefault();
      if (!spaceDown) {
        spaceDown = true;
        updateCursor();
      }
      return;
    }
    if (e.altKey && !e.ctrlKey && !e.metaKey && selection.size > 0) {
      const command = altCommand(e);
      if (command) {
        // Also with nothing to align, so that the browser's own Alt keys stay out of it.
        e.preventDefault();
        alignObjects(command);
        return;
      }
    }
    const key = e.key.toLowerCase();
    const chord = (e.ctrlKey || e.metaKey) && !e.altKey;
    if (!chord && (e.altKey || e.ctrlKey || e.metaKey || gesture.kind !== "none")) return;
    const command = chord ? chordKeys[e.shiftKey ? `shift+${key}` : key] : plainKeys[key];
    if (command) {
      if (command(e) !== false) e.preventDefault();
      return;
    }
    if (!chord && TOOL_KEYS[key]) {
      e.preventDefault();
      setTool(TOOL_KEYS[key]);
    }
  }

  function onKeyUp(e: KeyboardEvent): void {
    if (e.key === "Shift") tool.shiftChanged?.(false);
    if (e.key === "Alt") setAlt(false);
    if (e.code !== "Space") return;
    spaceDown = false;
    updateCursor();
  }

  function onBlur(): void {
    spaceDown = false;
    tool.shiftChanged?.(false);
    setAlt(false);
    updateCursor();
  }

  const preventDefault = (e: Event) => e.preventDefault();
  // A middle-button press would start the browser's autoscroll on Windows.
  const onMouseDown = (e: MouseEvent) => {
    if (e.button === 1) e.preventDefault();
  };

  live.addEventListener("pointerdown", onPointerDown);
  live.addEventListener("pointermove", onPointerMove);
  live.addEventListener("pointerup", onPointerUp);
  live.addEventListener("pointercancel", onPointerUp);
  live.addEventListener("contextmenu", preventDefault);
  live.addEventListener("mousedown", onMouseDown);
  live.addEventListener("auxclick", preventDefault);
  const onDoubleClick = (e: MouseEvent) => {
    const [x, y] = toCanvas(view, e.clientX - left, e.clientY - top);
    tool.doubleClick?.({ x, y });
  };
  live.addEventListener("dblclick", onDoubleClick);
  const onPointerLeave = () => {
    pointer = null;
    context.targetHovered(null);
  };
  live.addEventListener("pointerleave", onPointerLeave);
  document.addEventListener("copy", onCopy);
  document.addEventListener("cut", onCut);
  document.addEventListener("paste", onPaste);
  // On the container, so the wheel also zooms over the text field.
  container.addEventListener("wheel", onWheel, { passive: false });
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", onBlur);
  const observer = new ResizeObserver(resize);
  observer.observe(container);
  // The device pixel ratio changes with the browser's zoom and when the window moves to
  // another screen; the container's size does not always change with it.
  window.addEventListener("resize", resize);
  resize();
  updateCursor();

  return {
    setSettings(next) {
      pen = { ...pen, ...next };
    },
    getSettings() {
      return { ...pen };
    },
    setRecognition(next) {
      recognition = { ...recognition, ...next, settings: { ...recognition.settings, ...next.settings } };
    },
    getRecognition() {
      return { ...recognition, settings: { ...recognition.settings } };
    },
    setTool,
    setColor(color) {
      // The two lists share no value, so the colour says which one it is.
      if (NOTE_COLORS.some((c) => c.value === color)) {
        restyleSelection({ color });
        if (color === style.noteColor) return;
        style = { ...style, noteColor: color };
      } else {
        if (!COLORS.some((c) => c.value === color)) return;
        restyleSelection({ color });
        if (color === style.color) return;
        style = { ...style, color };
      }
      tool.styleChanged?.();
      emitState();
    },
    setWidth(value) {
      const next = widthOf(value);
      if (next === null) return;
      previewWidth(null);
      restyleSelection({ width: next });
      if (next === style.width) return;
      style = { ...style, width: next };
      tool.styleChanged?.();
      emitState();
    },
    setFill(fill) {
      if (fill !== null && !FILL_PATTERN.test(fill)) return;
      restyleSelection({ fill });
      const next = fill === null ? null : fill.toLowerCase();
      if (next === style.fill) return;
      style = { ...style, fill: next };
      emitState();
    },
    setOutline(outline) {
      if (!["solid", "dashed", "dotted"].includes(outline)) return;
      restyleSelection({ outline });
      if (outline === style.outline) return;
      style = { ...style, outline };
      emitState();
    },
    setShapeKind(kind) {
      if (!isShapeEntry(kind)) return;
      restyleSelection({ shapeKind: kind });
      chooseShape(kind);
    },
    setRadius(radius) {
      restyleSelection({ radius });
    },
    setKeepRatio(on) {
      restyleSelection({ keepRatio: on });
    },
    setConnector(changes) {
      restyleSelection({ connector: changes });
      style = { ...style, connector: { ...style.connector, ...changes } };
      tool.styleChanged?.();
      emitState();
    },
    previewWidth,
    setTextSize(size) {
      if (!TEXT_SIZES.some((s) => s.value === size)) return;
      restyleSelection({ textSize: size });
      if (size === style.textSize) return;
      style = { ...style, textSize: size };
      tool.styleChanged?.();
      emitState();
    },
    setTextFit(fit) {
      restyleSelection({ textFit: fit });
    },
    setTextAlign(align) {
      restyleSelection({ textAlign: align });
    },
    setTextMarkdown(on) {
      restyleSelection({ markdown: on });
      if (on === style.textMarkdown) return;
      style = { ...style, textMarkdown: on };
      tool.styleChanged?.();
      emitState();
    },
    setNoteMarkdown(on) {
      restyleSelection({ markdown: on });
      // Also when new notes have it already: the open note may be an older one without it.
      style = { ...style, noteMarkdown: on };
      tool.styleChanged?.();
      emitState();
    },
    undo,
    redo,
    resetZoom() {
      setView(zoomTo(view, width / 2, height / 2, 1), true);
    },
    onViewChange(listener) {
      viewListeners.add(listener);
      listener(view);
      return () => viewListeners.delete(listener);
    },
    onStateChange(listener) {
      stateListeners.add(listener);
      listener(state());
      return () => stateListeners.delete(listener);
    },
    getObjects() {
      return structuredClone(board.objects);
    },
    objectsOf(ids) {
      const wanted = new Set(ids);
      return structuredClone(board.objects.filter((o) => wanted.has(o.id)));
    },
    getObjectIds() {
      return board.objects.map((o) => o.id);
    },
    getEntries() {
      return structuredClone(board.entries());
    },
    getSelection() {
      return board.objects.filter((o) => selection.has(o.id)).map((o) => o.id);
    },
    load(objects) {
      tool.finish?.();
      endEdit();
      lastDrawn.clear();
      board.replace(structuredClone(objects));
      selection.clear();
      boardChanged();
      notifyBoard();
    },
    replaceBoard(objects) {
      tool.finish?.();
      endEdit();
      selection.clear();
      // As it is: every object says itself which frame it is in.
      const op = replaceAll(board.objects, structuredClone(objects));
      applyOp(board.objects, op);
      record(op);
    },
    showAll() {
      const box = boundsOf(board.objects, measure);
      if (!box) {
        setView({ x: 0, y: 0, zoom: 1 });
        return;
      }
      const fit = (room: number, size: number) => (size > 0 ? (room - 2 * SHOW_ALL_MARGIN) / size : Infinity);
      const zoom = clampZoom(Math.min(1, fit(width, box.w), fit(height, box.h)));
      setView({ x: box.x + box.w / 2 - width / 2 / zoom, y: box.y + box.h / 2 - height / 2 / zoom, zoom });
    },
    getView() {
      return { ...view };
    },
    setView(next) {
      if (![next.x, next.y, next.zoom].every(Number.isFinite) || next.zoom <= 0) return;
      setView({ x: next.x, y: next.y, zoom: clampZoom(next.zoom) });
    },
    finishWriting() {
      if (gesture.kind === "none") tool.finish?.();
      endEdit();
    },
    busy() {
      return gesture.kind !== "none";
    },
    boxOf(ids) {
      const wanted = new Set(ids);
      const objects = board.objects.filter((o) => wanted.has(o.id));
      const box = boundsOf(objects, measure);
      if (!box) return null;
      // A frame's title is above its box.
      const title = objects.some((o) => isFrame(o) && o.y === box.y) ? TITLE_HEIGHT : 0;
      return { x: (box.x - view.x) * view.zoom, y: (box.y - view.y) * view.zoom - title, w: box.w * view.zoom, h: box.h * view.zoom + title };
    },
    describe(ids) {
      const wanted = new Set(ids);
      return summary(board.objects.filter((o) => wanted.has(o.id)));
    },
    formattedText(id) {
      const o = objectById(id);
      return (o && definitionOf(o).formatted?.(o, measure)[0]) ?? null;
    },
    connectorLabels(id) {
      const o = objectById(id);
      return o?.type === "connector" ? connectorTexts(o, measure).labels : [];
    },
    restyleObjects(ids, changes) {
      if (changes.width !== undefined) previewWidth(null);
      run(restyle(board.objects, new Set(ids), changes, measure));
    },
    deleteObjects(ids) {
      run(remove(board.objects, new Set(ids)));
    },
    arrange: arrangeObjects,
    align: alignObjects,
    duplicate,
    copyObjects,
    writeText(id, place) {
      const target = objectById(id);
      if (gesture.kind !== "none" || !target || !holdsText(target) || new Groups(board.objects).locked(id)) return;
      setTool("select");
      if (tool instanceof SelectTool) tool.writeText(id, place);
    },
    labelConnectors(ids, text) {
      run(label(board.objects, new Set(ids), text));
      if (offeredArrow !== null && ids.includes(offeredArrow)) endOffer();
    },
    writeOffered() {
      writeOffered();
    },
    select(ids) {
      if (gesture.kind !== "none") return;
      setTool("select");
      selection.clear();
      for (const id of ids) if (objectById(id)) selection.add(id);
      context.selectionChanged();
    },
    writing() {
      return editing.size > 0;
    },
    writingObject() {
      return editing.values().next().value ?? null;
    },
    onTextConflict(listener) {
      conflictListeners.add(listener);
      return () => conflictListeners.delete(listener);
    },
    resolveText(conflict, keep) {
      if (keep === "theirs" || gesture.kind !== "none") return;
      tool.finish?.();
      run(resolvedText(board.objects, conflict, keep, measure));
    },
    onBoardChange(listener) {
      boardListeners.add(listener);
      return () => boardListeners.delete(listener);
    },
    onDrawn(listener) {
      drawnListeners.add(listener);
      return () => drawnListeners.delete(listener);
    },
    exportImage(format, background) {
      if (gesture.kind === "none") tool.finish?.();
      endEdit();
      const objects = selection.size ? wholeObjects(selection) : [...board.objects];
      if (objects.length === 0) return null;
      // Every diagram is drawn, or has failed, and every picture is there or missing, before
      // the image is made.
      const drawn = Promise.all(
        objects.flatMap((o): Promise<unknown>[] => (o.type === "mermaid" ? [diagrams.whenDone(o.source)] : o.type === "image" ? [pictures.whenSettled(o.picture)] : [])),
      );
      if (format === "svg")
        return drawn.then(() => new Blob([toSvg(objects, measure, ascent, background, look, (name) => pictures.get(name))!], { type: "image/svg+xml" }));
      return drawn.then(() => {
        const canvas = drawPng(objects, measure, background, look, pictureLook)!;
        return new Promise<Blob>((resolve, reject) =>
          canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("The browser could not draw the image."))), "image/png"),
        );
      });
    },
    insertDiagram,
    setSnapToObjects,
    setKeepFirst,
    setGrid,
    setFrame(ids, changes) {
      run(reframe(board.objects, new Set(ids), changes));
    },
    tidyUp,
    onChange(listener) {
      changeListeners.add(listener);
      return () => changeListeners.delete(listener);
    },
    receive(objects, changedBy = new Map()) {
      const { lost } = board.receive(objects);
      const present = new Set(board.objects.map((o) => o.id));
      // Someone deleted what the user is dragging: the drag ends (shared-board spec).
      if (lost.length && gesture.kind === "tool") {
        gesture = { kind: "none" };
        tool.cancel();
        updateCursor();
      }
      if ([...editing].some((id) => !present.has(id))) tool.finish?.();
      for (const writer of [noteTool, shapeWriter, connectorWriter, textTool]) writer.received(changedBy);
      if (edit.id !== null && !present.has(edit.id)) endEdit();
      if (lost.length) settle();
      boardChanged();
      notifyBoard();
    },
    progress() {
      const live = board.live();
      return {
        objects: [...live.objects.filter((o) => !editing.has(o.id)), ...(tool.previewObjects?.() ?? [])],
        hidden: live.hidden,
      };
    },
    setOthers(next) {
      // A pointer that moved redraws only the live layer; the board waits for work in progress.
      if (progressChanged(others, next)) sceneDirty = true;
      others = next;
      for (const id of glide.keys()) if (!others.some((o) => o.id === id)) glide.delete(id);
      liveDirty = true;
      schedule();
    },
    pointerPosition() {
      if (!pointer) return null;
      const [x, y] = toCanvas(view, ...pointer);
      return { x, y };
    },
    visibleArea,
    showArea(area) {
      if (![area.x, area.y, area.w, area.h].every(Number.isFinite) || area.w <= 0 || area.h <= 0 || width <= 0 || height <= 0) return;
      const zoom = clampZoom(Math.min(width / area.w, height / area.h));
      setView({ x: area.x + area.w / 2 - width / 2 / zoom, y: area.y + area.h / 2 - height / 2 / zoom, zoom });
    },
    onUserView(listener) {
      userViewListeners.add(listener);
      return () => userViewListeners.delete(listener);
    },
    onOpenDiagramEditor(listener) {
      editorListeners.add(listener);
      return () => editorListeners.delete(listener);
    },
    onTargetHover(listener) {
      targetListeners.add(listener);
      return () => targetListeners.delete(listener);
    },
    editSource: (id) => beginEdit(id, "mermaid"),
    setSource,
    drawSource,
    revertEdit,
    drawingOf(id) {
      const o = objectById(id);
      const shown = o?.type === "mermaid" ? look(o) : null;
      if (o?.type !== "mermaid" || shown?.kind !== "drawn") return null;
      const at = fitInto(o, shown.drawing.width, shown.drawing.height);
      const [x, y] = toScreen(view, at.x, at.y);
      return { drawing: shown.drawing, box: { x, y, w: at.w * view.zoom, h: at.h * view.zoom } };
    },
    endEdit,
    diagramState(id) {
      const o = objectById(id);
      return o?.type === "mermaid" ? look(o).kind : null;
    },
    pictures,
    addPictures,
    setPictureSettings(next) {
      pictureSettings = { ...pictureSettings, ...next };
    },
    getPictureSettings() {
      return { ...pictureSettings };
    },
    editImage: (id) => beginEdit(id, "image"),
    setImageFields,
    setImageFit,
    cropImage,
    resetCrop,
    onMessage(listener) {
      messageListeners.add(listener);
      return () => messageListeners.delete(listener);
    },
    destroy() {
      tool.finish?.();
      cancelAnimationFrame(frame);
      observer.disconnect();
      container.removeEventListener("wheel", onWheel);
      window.removeEventListener("resize", resize);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("copy", onCopy);
      document.removeEventListener("cut", onCut);
      document.removeEventListener("paste", onPaste);
      scene.remove();
      live.remove();
      viewListeners.clear();
      stateListeners.clear();
      boardListeners.clear();
      editorListeners.clear();
      targetListeners.clear();
      changeListeners.clear();
      userViewListeners.clear();
      messageListeners.clear();
    },
  };
}
