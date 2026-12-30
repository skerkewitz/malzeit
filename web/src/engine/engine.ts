// The canvas engine: two stacked canvases, the view, the board, the tools and the input.
// Plain TypeScript; the Svelte UI uses it only through the Engine interface (ADR-6HK9Y68F).
import { moveInTree, treeOf, type TreeNode, type TreePlace } from "./boardTree";
import { applyOp, Board, touchedIds, type Change, type Op, type Step } from "./board";
import { align, alignable, type AlignCommand } from "./align";
import { arrange, framesLeftOut, type ArrangeCommand } from "./arrange";
import { createArrivals } from "./arrivals";
import { add, type FrameChanges, label, reframe, regrow, remove, replaceAll, reframed, restyle, restyling, styleAfter, styledKind, swapHeads, type StyleChanges, type StyledKind } from "./commands";
import { connectorTexts, type ConnectorLabel } from "./connectorText";
import { createBoardClipboard } from "./boardClipboard";
import { differences, pasteStyle, styleOf, type CopiedStyle, type StyleAttribute, type StyleDifference } from "./copiedStyle";
import { createBoardDiagrams } from "./boardDiagrams";
import { createBoardImages } from "./boardImages";
import { takesTyping } from "./boardEvents";
import { connected, ConnectedCheck } from "./connected";
import { deriveConnectors, followUps, placeBoundEnds } from "./connectors";
import { EditSession } from "./editSession";
import { flowchartOf, hasFlowchart, type LeftOut } from "./flowchartSource";
import { deletedWith, innerFrames, isFrame, joins, untitledFrames } from "./frames";
import type { Grid } from "./grid";
import { FONTS_WAIT, fontsReady, onFontsReady, whenFontsReady } from "./fontsReady";
import { Groups } from "./groups";
import { createKeyboard } from "./keyboard";
import { LASER_RED, OwnTrails, type TrailPiece } from "./laser";
import { legendFor } from "./legend";
import { forgetLayouts } from "./layoutCache";
import { createLayers } from "./layers";
import { keyOnTop } from "./order";
import { deadLinks, targetOf } from "./boardLinks";
import { createSearch, type BoardSearch } from "./boardSearch";
import { createOverview, type Overview, type OverviewState } from "./overview";
import { canRotate, rotate, type RotateCommand } from "./rotate";
import { scale } from "./scale";
import { place, placeOf, type Place, type PlaceField } from "./place";
import { clampZoom, panBy, type ScreenPoint, toCanvas, toScreen, viewUnderFingers, wheelPixels, wheelZoomFactor, zoomAt, zoomTo } from "./camera";
import { titleBox } from "./objects/frame";
import { besideOf } from "./beside";
import { lookOf, type Look } from "./diagramLooks";
import { flowchartObjects, type DrawnFlowchart, type FlowchartLosses } from "./flowchart";
import { cssColors } from "./color";
import { MAX_SOURCE, type Drawing, type DrawingShift } from "./mermaid";
import { Pictures, type EncodeReport, type PictureSettings } from "./picture";
import { DEFAULT_RECOGNITION } from "./recognize";
import { tidy } from "./tidy";
import { DEFAULT_PEN, type PenSettings } from "./smoothing";
import { Selection, type KeptSelection } from "./selection";
import { noteLayout } from "./note";
import { shapeTextLayout } from "./shapes";
import { MIN_STROKE_TARGET, snapBoxes } from "./snap";
import type { LayoutGrid } from "./layoutGrid";
import { DEFAULT_STYLE, headsFor, newTextOn, type ConnectorStyle, type Style } from "./style";
import { faceOf, fontFor, measureIn, type Measure } from "./text";
import { blockHeight } from "./textLayout";
import { EraserTool } from "./tools/eraser";
import { FrameNamer } from "./tools/frameName";
import { NoteTool } from "./tools/note";
import { HighlighterTool } from "./tools/highlighter";
import { LaserTool } from "./tools/laser";
import { PenTool } from "./tools/pen";
import { CLICK_DISTANCE, SelectTool } from "./tools/select";
import { ShapeTool, stuckAsDrawn } from "./tools/shape";
import { ConnectorWriter } from "./tools/connectorText";
import { ShapeWriter } from "./tools/shapeText";
import { TextTool } from "./tools/text";
import { bounds, boundsOf, ownBox, transform, translation, type Box } from "./transform";
import { resolvedText, type TextConflict } from "./tools/textWatch";
import { drawBoardPicture, type BoardPicture } from "./boardPicture";
import { opacitiesOf } from "./fades";
import { drawPng, toSvg, type Ascent, type Background, type Shown } from "./export";
import type { Patch } from "./patch";
import { definitionOf } from "./objects";
import type { PlacedText } from "./richText";
import type { ConnectChoice } from "./tools/dots";
import { givingUp, shownHints, type KeyHint, type ShownHint } from "./tools/keyHints";
import { heldBy, NONE_HELD, type Held, type Point, type CornerTarget, type Recognition, type TextTarget, type Tool, type ToolContext, type ToolName } from "./tools/tool";
import type { AboutEntry, BoardEntry, BoardObject, ImageFit, ImageObject, ConnectorObject, Gradient, MermaidObject, LineEnds, OutlineStyle, PaletteEntry, ShadowLook, ShapeEntry, ShapeObject, TextFont, TextPlace, TextWeight, View } from "./types";

/** What the tools make that keep some of their style apart: those of objects with text, and the highlighter. */
const MAKES: Partial<Record<ToolName, StyledKind>> = { highlighter: "highlight", text: "text", note: "note", shape: "shape", line: "connector", arrow: "connector" };

/** Whether `o` is opened for writing by Enter: a shape, a note, a text or a frame's name. */
function holdsText(o: BoardObject): boolean {
  return o.type === "shape" || o.type === "note" || o.type === "text" || o.type === "frame" || o.type === "connector";
}

export interface EngineState {
  tool: ToolName;
  color: string;
  width: number;
  /** The colour and width of the highlighter. */
  highlightColor: string;
  highlightWidth: number;
  /** The size of new texts, and of the text in new shapes and on new connectors. */
  textSize: number;
  shapeTextSize: number;
  connectorTextSize: number;
  /** The font of whatever is new and can hold text. */
  font: TextFont;
  /** The weight and the letter spacing of new texts and of the text in new shapes. */
  weight: TextWeight | "regular";
  letterSpacing: number;
  /** The colour of new notes, and of the note that is open. */
  noteColor: string;
  /** Whether new notes, and the note that is open, read their text as Markdown. */
  noteMarkdown: boolean;
  /** Whether new shapes, connectors and texts read their text as Markdown. */
  textMarkdown: boolean;
  /** The fill of new shapes, null for none; their outline style; the kind the shape tool draws. */
  fill: string | null;
  /** How that fill goes on when it is a gradient, null for a plain one. */
  gradient: Gradient | null;
  outline: OutlineStyle;
  /** The shadow of new shapes, null for none. */
  shadow: ShadowLook | null;
  /** The ends of new arcs and connectors. */
  ends: LineEnds;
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
  /** Whether a tool stays active after it was used, kept by the UI (tool-selection spec). */
  keepTool: boolean;
  /** The board's grid, the same for everybody in a room. */
  grid: Grid;
  /** The board's palette (drawing-style spec); the same object for as long as it does not change. */
  palette: PaletteEntry;
  /** The board's description and tags (board-description spec); the same object for as long as they do not change. */
  about: AboutEntry;
  /** How many objects are selected, and whether all of them are notes. */
  /** `strokes`: the selection holds at least one pen stroke, which Tidy up can turn into a
   * shape (inspector spec). */
  /** `locked`: the selection is locked; `groupable`: it is more than one object or group;
   * `grouped`: it holds a group (arranging spec). `alignable`: how many objects and groups in
   * it align and distribute can move (layout spec). `rotatable`: all of it can turn (move-and-resize spec). */
  /** `onlyFrames`: it is nothing but frames, which Ungroup removes. `contents`: deleting it also
   * deletes objects in its frames that are not selected. `partOfGroup`: locking it locks more than it, the
   * rest of a group. */
  selection: { count: number; onlyNotes: boolean; onlyFrames: boolean; contents: boolean; partOfGroup: boolean; strokes: boolean; locked: boolean; groupable: boolean; grouped: boolean; alignable: number; rotatable: boolean };
  /** The diagram when it is the only selected object: its source, and Mermaid's error while
   * the source cannot be drawn (inspector spec). */
  diagram: { id: string; source: string; look: Look; error: string | null } | null;
  /** The look the selected diagrams have, "mixed" when they differ, or null without one among them. */
  diagramLook: Look | "mixed" | null;
  /** The frame when it is the only selected object: its name, its grids and
   * whether it is in another frame, so that the board does not draw its name (frames spec). */
  frame: { id: string; name: string; grids: readonly LayoutGrid[]; inner: boolean; hideTitle: boolean } | null;
  /** The image when it is the only selected object, with its picture's size, format and bytes
   * once the picture is there (inspector spec, "Image details"). */
  image: ImageInfo | null;
  /** What encoding the last pasted or dropped picture found, for the tuning panel. */
  lastPicture: EncodeReport | null;
  /** The arrow drawn last while words are offered for it, or null (connector-text spec, "Words for a
   * new arrow"). */
  offeredArrow: string | null;
  /** Whether a style is copied that can be pasted (copy-style spec). */
  styleCopied: boolean;
  /** The end, on the board, of a connector drawn from a dot that waits for what comes there, or
   * null (connect-from-dots spec, "Choose what comes at the end"). */
  connecting: Point | null;
}

/** What a click with a key acts on under the pointer, a link, a box of a checklist or a corner of a polygon, and where it
 * is in the page. */
export interface TargetHover {
  target: TextTarget | CornerTarget;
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

/** Who writes the source being edited. What was typed reaches the board after a pause, so the engine
 * asks for the rest before anything reads the board or ends the edit. */
export interface SourceWriter {
  /** Hands over the text the board does not have yet, once; null when it has all of it. */
  take(): string | null;
  /** The edit is over, whatever ended it, with all that was typed on the board; also when the
   * diagram cannot be edited. */
  ended(): void;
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
  /** Switches whether a tool stays active after it was used (tool-selection spec, "Tool selection lock"). */
  setKeepTool(on: boolean): void;
  /** Changes the board's grid, as one change that can be undone (layout spec). */
  setGrid(changes: Partial<Grid>): void;
  /** Makes the board's palette `to`, made from the one in the state, as one change that can be undone
   * (drawing-style spec). */
  setPalette(to: PaletteEntry): void;
  /** Makes the board's description and tags `to`, in the same way. */
  setAbout(to: AboutEntry): void;
  /** Gives the frames `ids` a name or a grid of their own as one change (frames spec). */
  setFrame(ids: string[], changes: FrameChanges): void;
  setTool(tool: ToolName): void;
  /** Gives the selected objects the style of `changes` as one change, and new objects too, as
   * far as they start with it (drawing-style spec, "What new objects take over"). With `ids`
   * it changes those objects in place of the selected ones. */
  applyStyle(changes: StyleChanges, ids?: string[]): void;
  /** Keeps the style of the objects `ids` for pasting it onto others, for as long as the page is
   * open; false when they have none in common, and then the one kept stays (copy-style spec). */
  copyStyle(ids: string[]): boolean;
  /** What pasting the copied style onto the objects `ids` would do: whether anything of it fits, and
   * the attributes it would change; null while no style is copied. */
  styleChanges(ids: string[]): { fits: boolean; changes: StyleDifference[] } | null;
  /** Gives the objects `ids` what they can take of the copied style, or of its attributes `only`, as
   * one change. New objects keep their style. */
  pasteStyle(ids: string[], only?: StyleAttribute[]): void;
  /** Shows the selected objects, else the ones being written in, or the objects `ids`, in the style
   * of `changes` without changing them, as while the width control is dragged or a colour is picked;
   * null ends it. */
  previewStyle(changes: StyleChanges | null, ids?: string[]): void;
  /** The same for the name and grids of the frames `ids`; `changes` gets the present grids of each. */
  previewFrame(ids: string[], changes: ((grids: readonly LayoutGrid[]) => FrameChanges) | null): void;
  undo(): void;
  redo(): void;
  /** Sets the zoom back to 100% around the centre of the window. */
  resetZoom(): void;
  /** Whether the board is only looked at: every press on it moves the view, and the keys and pasting
   * change nothing (page-layout spec, "The viewing page does not change the board"). Turning it on ends what
   * is being drawn or written and selects nothing. The commands of this interface work as before. `inZen` says that
   * it is for Zen Mode, not the viewing page: the laser pointer is on at first (laser-pointer spec, "The laser pointer in
   * Zen Mode"), no grid is drawn (page-layout spec, "No grids in Zen Mode"), and Ctrl+click
   * opens a link (formatted-text spec, "Opening a link in Zen Mode"). */
  setViewOnly(on: boolean, inZen?: boolean): void;
  /** The box around the objects `ids` that are on the board, in screen pixels from the
   * canvas's top left corner; null when none is. Read-only, for controls placed beside them. */
  boxOf(ids: string[]): Area | null;
  /** Where the objects `ids` are and how large, as they show now, also while somebody drags them; null when
   * none is on the board (inspector spec, "Position and size"). */
  placeOf(ids: string[]): Place | null;
  /** Moves or scales the objects `ids` as a whole, as a drag does, so that `field` of their place becomes
   * `value`, as one change; ends cropping first. */
  setPlace(ids: string[], field: PlaceField, value: number): void;
  /** Shows that without changing anything; null ends it. */
  previewPlace(ids: string[], field: PlaceField, value: number | null): void;
  /** The opacity of each group and single object that the objects `ids` are, from 0 to 1; none for frames
   * (object-opacity spec). */
  opacitiesOf(ids: string[]): number[];
  /** What the objects `ids` are, as EngineState says it of the selection. */
  describe(ids: string[]): Pick<EngineState, "selection" | "diagram" | "image" | "frame">;
  /** The formatted text of the object `id` in its place, in canvas units; null while its text
   * shows as typed or it has none. For the browser tests, which read no glyphs. */
  formattedText(id: string): PlacedText | null;
  /** The texts of the connector `id` where they lie, in canvas units. */
  connectorLabels(id: string): ConnectorLabel[];
  /** The size at which the text of the object `id` is set, and how much room it takes; for the browser tests. */
  textSize(id: string): { size: number; w: number; h: number } | null;
  /** Removes the objects `ids` as one change, as the Delete key does for the selection. */
  deleteObjects(ids: string[]): void;
  /** Groups, orders or locks the objects `ids` as one change, or the selection without them
   * (arranging spec). */
  arrange(command: ArrangeCommand, ids?: string[]): void;
  /** Aligns or distributes the objects `ids` as one change, or the selection without them
   * (layout spec). */
  align(command: AlignCommand, ids?: string[]): void;
  /** Rotates the objects `ids`, or the selection without them, as a whole by a quarter turn, as one change
   * (move-and-resize spec, "Rotate by 90 degrees"); ends cropping first. */
  rotate(command: RotateCommand, ids?: string[]): void;
  /** Makes the objects `ids` `by` times as large about their middle, as a picture: with their line widths, text sizes and
   * corners, as one change (move-and-resize spec, "Scale by a percentage"); ends cropping first. */
  scale(ids: string[], by: number): void;
  /** Shows that without changing anything, also while the board changes; null ends it. */
  previewScale(ids: string[], by: number | null): void;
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
  /** The board as a tree, front first (hierarchy spec). */
  tree(): TreeNode[];
  /** Moves the nodes `ids` of the tree to `to` as one change and selects them, or with `dry` only looks whether that can be.
   * Gives the reason why it cannot, or null. */
  moveInTree(ids: string[], to: TreePlace, dry?: boolean): string | null;
  /** Brings the objects `ids` into view, `left` screen pixels from the left being covered; leaves the view
   * alone when they are in it. */
  reveal(ids: string[], left: number): void;
  /** Whether anything not among the objects `ids` is connected to them, so that selectConnected would
   * add it. Searches again only after a change to the board or for other objects. */
  hasConnected(ids: string[]): boolean;
  /** Adds everything that connectors link to the selection to it, with the Select tool, or selects
   * the objects `ids` and what is linked to those (selection spec, "Select connected"). */
  selectConnected(ids?: string[]): void;
  /** Puts `text` on the line of the connectors `ids`, as one change. */
  labelConnectors(ids: string[], text: string): void;
  /** Swaps the start head and the end head of each of the connectors `ids`, as one change. New connectors keep
   * their style. */
  swapHeads(ids: string[]): void;
  /** Opens the arrow words are offered for to write one's own; its tool stays active. */
  writeOffered(): void;
  /** Whether a text or note is open for writing. */
  writing(): boolean;
  /** Puts `choice` at the end of the connector that waits (EngineState.connecting); null leaves the
   * end loose. */
  connectWith(choice: ConnectChoice | null): void;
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
  /** The same as they show now, also while somebody else drags them. These are the engine's own objects and no
   * copies, so that asking after every frame costs little: only to be read. */
  drawnObjects(ids: Iterable<string>): BoardObject[];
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
  /** Shows the selected objects, centred, at the zoom that fits them but not above 200%; nothing without a
   * selection (canvas-navigation spec, "Show the selection"). */
  showSelection(): void;
  /** The search on the board (board-search spec). */
  readonly search: BoardSearch;
  /** Shows the overview map in `container`, until the returned function is called (overview-map spec). */
  showOverview(container: HTMLElement): () => void;
  /** What the overview map shows, or null while there is none; for the browser tests. */
  overviewState(): OverviewState | null;
  /** The pixels of the board as the screen shows it, `reach` on each side of the one at (x, y) in the
   * window, without the selection and what else lies over the objects; null outside the board. */
  pixelsAt(x: number, y: number, reach: number): ImageData | null;
  getView(): View;
  setView(view: View): void;
  /** Finishes a text or note that is open for writing, as a click outside it would. */
  finishWriting(): void;
  /** Whether a drag is in progress. */
  busy(): boolean;
  /** How many things asked for are ready and wait for the end of the drag, for the browser tests. */
  waitingForDrag(): number;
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
  /** A picture of `entries`, a board that need not be the one on screen, or of a part of it, for a
   * coding agent (room-agent spec, "See a picture of the board"); works in a hidden page too. */
  pictureOf(entries: readonly BoardEntry[], shown: Shown): Promise<BoardPicture | null>;
  /** Adds a diagram of `source`, by default the starter flowchart, under the pointer, or in the
   * middle of the board, selects it and asks for its editor (mermaid-diagrams spec, "Insert a
   * diagram"). */
  insertDiagram(source?: string): Promise<void>;
  /** Adds the flowchart of the diagram `id`, whose drawing is `drawn`, beside it as shapes, connectors
   * and frames, as one change, and selects them all; the diagram stays. Says what they do not show
   * as the diagram did; null when nothing was added (flowchart-conversion spec). */
  convertFlowchart(id: string, drawn: DrawnFlowchart): Promise<FlowchartLosses | null>;
  /** Adds a legend of the meanings on the board below everything on it, as one change, and brings it
   * into view; false when nothing on the board has a meaning (shape-meanings spec, "Insert a legend"). */
  insertLegend(): boolean;
  /** Whether the objects `ids`, with what the frames among them hold, have anything for a flowchart. */
  hasFlowchart(ids: string[]): boolean;
  /** Adds a Mermaid flowchart made from the objects `ids` beside them, as one change, selects it and
   * brings it into view (shapes-to-mermaid spec). Resolves with what it leaves out, with Mermaid's
   * error or "too long" when there can be no diagram, or with null when there is nothing to convert. */
  convertToMermaid(ids: string[]): Promise<{ leftOut: LeftOut } | { error: string } | null>;
  /** A canvas with `objects`, which need not be on the board, drawn as the board draws them, at two
   * pixels per board unit. */
  draw(objects: BoardObject[]): HTMLCanvasElement | null;
  /** Calls `listener` with the patches of each change the user makes: every recorded change,
   * undo and redo, in the order made. Returns a function to stop. */
  onChange(listener: (patches: Patch[]) => void): () => void;
  /** Puts the shared board of a room in place: what everyone agreed on plus the user's own
   * changes on their way. A drag keeps going; a drag on an object that is gone ends, and a
   * field or source edit of an object that is gone closes (shared-board spec). The history
   * stays. The engine keeps the objects: the caller must not change them afterwards.
   * `changedBy` names, by object id, the people whose changes in it touched the object; an
   * open field whose text someone changed says who. `changed` is false when the
   * board is the one the user has already, such as after the server confirmed a change of theirs. */
  receive(objects: BoardEntry[], changedBy?: ReadonlyMap<string, string>, changed?: boolean): void;
  /** What the user shows in place of the shared board right now: the object being drawn,
   * dragged or written in a diagram's source, and the objects being erased. Texts and notes
   * being written are left out until they are finished. */
  progress(): Progress;
  /** Draws the others in the room: their work in progress on the board, and their pointers. */
  setOthers(others: Other[]): void;
  /** What was added to the user's trails of the laser pointer since the last call, for the others in the room. */
  takeTrails(): TrailPiece[];
  /** Shows what a message of the person `id` says of their trails, as `takeTrails` gave it there. */
  receiveTrails(id: string, pieces: unknown): void;
  /** Sets the colour of the user's own trails, that of their pointer in the room, or null for the one without a room. */
  setLaserColor(color: string | null): void;
  /** Where the pointer is on the board, or null while it is not over the board. */
  pointerPosition(): { x: number; y: number } | null;
  /** The part of the board the canvas shows. */
  visibleArea(): Area;
  /** Shows all of `area`, centred, at the zoom that fits it (presence spec, "Follow a person"). */
  showArea(area: Area): void;
  /** Calls `listener` when the user pans or zooms; not for setView, showAll or showArea.
   * Returns a function to stop. */
  onUserView(listener: () => void): () => void;
  /** Calls `listener` when Escape was pressed and nothing on the board was left to end: no drag, no selection,
   * and Select is active (giving-up spec, "The order in which things end"). Returns a function to stop. */
  onNothingToEnd(listener: () => void): () => void;
  /** Calls `listener` with a diagram's id when its editor should open: after inserting, and on
   * a double-click with the place of it, in pixels from the board's corner. Returns a function
   * to stop. */
  onOpenDiagramEditor(listener: DiagramEditorListener): () => void;
  /** Tells the link or the box of a checklist the pointer rests on, with its place in the page's
   * coordinates, or null when it leaves it, for the tooltip (formatted-text spec, "Opening a
   * link" and "What the pointer shows on a box"). */
  onTargetHover(listener: (hover: TargetHover | null) => void): () => void;
  /** Calls `listener` whenever the keys that change what the user is doing, or which of them are held, become
   * others (key-hints spec). Returns a function to stop. */
  onKeyHints(listener: (hints: ShownHint[]) => void): () => void;
  /** Starts editing the source of the diagram `id`; the changes up to endEdit are one step. Undo,
   * exporting, a new object and others end the edit too, which `writer` is told. A change to the
   * diagram itself meanwhile, such as moving it, stands between two steps of the edit. */
  editSource(id: string, writer?: SourceWriter): void;
  /** Sets the source of the diagram being edited; the board shows it once Mermaid drew it. */
  setSource(source: string): void;
  /** Draws the diagrams among the objects `ids`, by default the selected ones, in `look` and at the size
   * that gives them, as one change; resolves once it is made. */
  setLook(look: Look, ids?: string[]): Promise<void>;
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
  /** Whether Mermaid is done with the source the diagram `id` has now, drawn or with an error; until then
   * the drawing of an earlier source may show. False for no diagram. */
  diagramSettled(id: string): boolean;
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

/** What the controls take of the board at the top and bottom, in screen pixels, where reveal() shows something. */
const REVEAL_TOP = 60;
const REVEAL_BOTTOM = 56;
/** The space left around the objects by showAll(), and beside them by showSelection(), in screen pixels. */
export const SHOW_ALL_MARGIN = 40;
/** The size of the letters in a diagram as Mermaid draws it. */
const DIAGRAM_TEXT = 16;

/** The space above and below the selection that showSelection() leaves, in screen pixels, for the toolbar and the quick bar
 * with the connect dots, and the largest zoom it takes. */
const SHOW_SELECTION_MARGIN = 140;
const SHOW_SELECTION_ZOOM = 2;

type Gesture =
  | { kind: "none" }
  /** `x` and `y`: where its pointer is, in screen pixels. */
  | { kind: "tool"; pointerId: number; x: number; y: number }
  /** `link`: the link its press opens if it stays a click, and where that was. */
  | { kind: "pan"; pointerId: number; lastX: number; lastY: number; link?: { href: string; at: ScreenPoint } | undefined }
  /** A drag of the view on the overview map. */
  | { kind: "overview"; pointerId: number }
  | FingerGesture;

/** What Escape goes back to when it gives up a drag. */
interface Press {
  /** Where the pointer went down, in screen pixels, and whether it `moved` past a click since. */
  at: ScreenPoint;
  moved: boolean;
  /** The selection before the press, or null when what the press did to it stays. */
  selection: KeptSelection | null;
  /** The objects that work in progress besides the drag shows changed: cropping, or the edit of a source. */
  live: readonly BoardObject[];
  /** The view before the user moved it during the drag, or null while they have not. */
  view: View | null;
}

/** One or two fingers on the canvas, which move the view (ADR-6J0Z7ER7). */
interface FingerGesture {
  kind: "fingers";
  /** The fingers by their pointer's id: where each was at `from`, and where it is. */
  at: Map<number, { before: ScreenPoint; now: ScreenPoint }>;
  /** The view when the fingers were at `before`. */
  from: View;
  /** The view they made of it; another one on screen came from elsewhere. */
  shown: View;
}

export function createEngine(container: HTMLElement, settings: Partial<PenSettings> = {}): Engine {
  let pen: PenSettings = { ...DEFAULT_PEN, ...settings };
  let recognition: Recognition = { on: false, settings: { ...DEFAULT_RECOGNITION } };
  /** The user's own changes so far, undo and redo included (ToolContext.changeCount). */
  let ownChanges = 0;
  let snapToObjects = true;
  let keepFirst = false;
  let keepTool = false;
  let style: Style = { ...DEFAULT_STYLE };
  let view: View = { x: 0, y: 0, zoom: 1 };
  const derive = (objects: BoardObject[]) => {
    const moved = placeBoundEnds(objects, measure);
    deriveConnectors(objects, measure);
    return moved;
  };
  const board = new Board(derive);
  const editing = new Set<string>();
  const selection = new Selection();
  const viewListeners = new Set<(view: View) => void>();
  const stateListeners = new Set<(state: EngineState) => void>();
  const boardListeners = new Set<() => void>();
  const editorListeners = new Set<DiagramEditorListener>();
  const targetListeners = new Set<(hover: TargetHover | null) => void>();
  /** What was last told to targetListeners, as text, "" for nothing. */
  let hoveredTarget = "";
  const hintListeners = new Set<(hints: ShownHint[]) => void>();
  /** What was last told to hintListeners, as text. */
  let toldHints = "[]";
  const conflictListeners = new Set<(conflict: TextConflict) => void>();
  const changeListeners = new Set<(patches: Patch[]) => void>();
  const userViewListeners = new Set<() => void>();
  const nothingToEndListeners = new Set<() => void>();
  let gesture: Gesture = { kind: "none" };
  let press: Press = { at: [0, 0], moved: false, selection: null, live: [], view: null };
  /** Whether the board is only looked at (setViewOnly). */
  let viewOnly = false;
  /** Whether it is so for Zen Mode, and not on the viewing page. */
  let zen = false;
  /** Whether the laser pointer is on in Zen Mode, where a drag then draws its trail in place of panning. `tool` is then
   * the laser, while `toolName` stays the one that is active after leaving. */
  const lasing = (): boolean => zen && tool === tools.laser;
  const trails = new OwnTrails();
  let laserColor = LASER_RED;
  /** Whether the last press on the canvas was a finger's; a double click does not say what made it. */
  let byFinger = false;
  /** Where the pointer is over the canvas, in screen pixels, or null when it is elsewhere. */
  let pointer: [number, number] | null = null;
  // One context for measuring text, shared by hit testing and the text field.
  const measureCtx = document.createElement("canvas").getContext("2d")!;
  /** The room between letters set there. */
  let measureRoom = 0;
  const measure: Measure = (line, size, style) => {
    const font = fontFor(size, style);
    if (measureCtx.font !== font) measureCtx.font = font;
    const room = (style?.spacing ?? 0) * size;
    if (room !== measureRoom) measureCtx.letterSpacing = `${(measureRoom = room)}px`;
    const { width } = measureCtx.measureText(line);
    // The browser counts the room after the last letter too.
    return room && line ? width - room : width;
  };
  const layers = createLayers(container, {
    board,
    selection,
    editing,
    measure,
    view: () => view,
    tool: () => tool,
    writing: (id) => connectorWriter.writing(id),
    drawsGrids: () => !zen,
    keepFirst: () => keepFirst,
    diagram: (o) => diagrams.look(o),
    picture: (o) => images.look(o),
    trails,
    laserColor: () => laserColor,
    marks: (ctx) => search.draw(ctx),
  });
  const { canvas, size, visibleArea, liveChanged } = layers;

  /** The overview map while it shows. */
  let overview: Overview | null = null;

  /** The objects changed, or how they look. */
  function sceneChanged(): void {
    layers.sceneChanged();
    overview?.changed();
  }

  // How far the canvas puts the alphabetic baseline below the top it draws text from, so that
  // SVG text, which is placed by its baseline, lines up with the board.
  const ascent: Ascent = (size, style) => {
    const font = fontFor(size, style);
    if (measureCtx.font !== font) measureCtx.font = font;
    measureCtx.textBaseline = "alphabetic";
    const fromBaseline = measureCtx.measureText("Hg").fontBoundingBoxAscent;
    measureCtx.textBaseline = "top";
    const fromTop = measureCtx.measureText("Hg").fontBoundingBoxAscent;
    measureCtx.textBaseline = "alphabetic";
    const offset = fromBaseline - fromTop;
    return Number.isFinite(offset) ? offset : 0.8 * size;
  };

  // --- tools --------------------------------------------------------------------------

  /** See EngineState. */
  let offeredArrow: string | null = null;

  /** The connector the user drew last, as it last looked on the board (connect-from-dots spec,
   * "Looks like the last connector"). */
  let lastConnector: ConnectorObject | null = null;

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
    snapTargets: (moving) => ({
      boxes: snapToObjects ? snapBoxes(board.objects, moving, visibleArea(), MIN_STROKE_TARGET / view.zoom, measure) : [],
      grid: layers.gridFor(moving),
    }),
    changeCount: () => ownChanges,
    commit(op: Op) {
      commit(op);
      noteConnector(op);
    },
    record(op: Op) {
      recordWithFollowUps(op);
      noteConnector(op);
    },
    sceneChanged() {
      sceneChanged();
      // The connect dots around what is written in move with it, and are on the live layer.
      liveChanged();
    },
    previewChanged() {
      liveChanged();
      // A key can end or change what is drawn click by click without a move of the pointer.
      tellHints();
    },
    measure,
    editing,
    container,
    selection,
    selectionChanged() {
      liveChanged();
      emitState();
    },
    openForWriting(type, id) {
      const writer = type === "text" ? textTool : noteTool;
      writer.openObject(id);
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
    lastConnector() {
      const now = board.objects.find((o) => o.id === lastConnector?.id);
      return now?.type === "connector" ? now : lastConnector;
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
    used(id) {
      if (keepTool || toolName === "select") return;
      setTool("select");
      if (id === null) return;
      // A text that was emptied is gone.
      if (objectById(id)) selectOnly(id);
    },
    written(id) {
      if (!(tool instanceof SelectTool)) context.used(id);
      else if (objectById(id)) selectOnly(id);
    },
    writtenUntil(p) {
      context.used(null);
      if (tool instanceof SelectTool) tool.pick(p);
    },
    openDiagramEditor(id, at) {
      const [x, y] = at ? toScreen(view, at.x, at.y) : [0, 0];
      for (const listener of editorListeners) listener(id, at ? { x, y } : null);
    },
    openLink(href) {
      if (href.startsWith("#")) {
        const target = targetOf(board.objects, href);
        if (target) search.showObject(target.id);
        return;
      }
      window.open(href, "_blank", "noopener,noreferrer");
    },
    tick(id, line, place) {
      const patches = board.tick(id, line, place);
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
        hover = { target, rect: { x: sx + size.left, y: sy + size.top, w: w * view.zoom, h: h * view.zoom } };
      }
      for (const listener of targetListeners) listener(hover);
    },
    pictureOf(o) {
      return images.look(o);
    },
  };

  function selectOnly(id: string): void {
    selection.clear();
    selection.pick(new Set([id]));
    context.selectionChanged();
  }

  const shapeWriter = new ShapeWriter(context);
  const connectorWriter = new ConnectorWriter(context);
  const frameNamer = new FrameNamer(context);
  const textTool = new TextTool(context);
  const noteTool = new NoteTool(context);
  const tools: Record<ToolName, Tool> & { select: SelectTool } = {
    select: new SelectTool(context, false),
    lasso: new SelectTool(context, true),
    pen: new PenTool(context),
    highlighter: new HighlighterTool(context),
    line: new ShapeTool(context, "line"),
    shape: new ShapeTool(context, "shape"),
    arrow: new ShapeTool(context, "arrow"),
    text: textTool,
    note: noteTool,
    frame: new ShapeTool(context, "frame"),
    eraser: new EraserTool(context),
    laser: new LaserTool(context, trails, () => laserColor),
  };
  let toolName: ToolName = "pen";
  let tool: Tool = tools.pen;

  /** Line and Arrow are one connector tool: each choice sets the heads of new connectors (shape-tools
   * spec, "Choose Line or Arrow") and is kept, as the shape tool keeps its kind. False for another tool. */
  function chooseConnector(name: ToolName): boolean {
    if (name !== "line" && name !== "arrow") return false;
    style = { ...style, connectorKind: name, connector: { ...style.connector, ...headsFor(name) } };
    return true;
  }

  function setTool(name: ToolName): void {
    if (!(name in tools) || gesture.kind === "tool") return;
    if (name === toolName) {
      // Choosing Line or Arrow again sets its heads again.
      if (chooseConnector(name)) emitState();
      return;
    }
    tool.finish?.();
    tool.leave?.();
    context.targetHovered(null);
    toolName = name;
    offeredArrow = null;
    tool = tools[name];
    chooseConnector(name);
    tool.altChanged?.(keyboard.alt());
    if (name !== "select" && name !== "lasso") clearSelection();
    hoverAgain();
    liveChanged();
    emitState();
  }

  /** Applies and records `op`, as one step. */
  function commit(op: Op): void {
    // What the arrow keys moved so far is a step before this one.
    if (tool instanceof SelectTool) tool.endNudge();
    applyOp(board.objects, op);
    recordWithFollowUps(op);
  }

  /** Keeps a connector that a tool added. Those that commands add, such as pasted ones, and those
   * from the room do not come through here. */
  function noteConnector(op: Op): void {
    if (op.kind === "batch") op.ops.forEach(noteConnector);
    else if (op.kind === "add") for (const { object } of op.items) if (object.type === "connector") lastConnector = object;
  }

  /** The keys held when the pointer last moved, or since. */
  let held: Held = NONE_HELD;

  /** Tells the tool again where the pointer is, after a key, a release or another tool. */
  function hoverAgain(): void {
    if (pointer && gesture.kind === "none" && !viewOnly) {
      const [x, y] = toCanvas(view, ...pointer);
      tool.hover?.({ x, y }, held);
    }
    updateCursor();
  }

  /** Moves the drag that goes on to where its pointer rests, with the keys that are held now: they take effect
   * without a move of the pointer, and the board shows what a release would leave. */
  function dragAgain(): void {
    if (gesture.kind !== "tool" || !tool.readsKeys) return;
    const [x, y] = toCanvas(view, gesture.x, gesture.y);
    tool.move([{ x, y }], { shiftKey: held.shift, ctrlKey: held.ctrl, metaKey: false, altKey: held.alt === true });
  }

  /** The keys that change what is going on now. A press that has not moved is not a drag yet: a click would
   * only make the line flash. */
  function keyHints(): readonly KeyHint[] {
    const own = tool.hints?.() ?? [];
    if (viewOnly || !press.moved) return own;
    if (gesture.kind === "pan" || gesture.kind === "overview") return givingUp(own.filter((hint) => hint.keys.includes("escape")));
    return gesture.kind === "tool" && (tool.givesUp?.() ?? true) ? givingUp(own) : own;
  }

  /** Tells which keys change what is going on now, when they are others than before. */
  function tellHints(): void {
    const hints = shownHints(keyHints(), held);
    const now = JSON.stringify(hints);
    if (now === toldHints) return;
    toldHints = now;
    for (const listener of hintListeners) listener(hints);
  }

  /** The link that a click at `at` with the keys `keys` opens while the board is only looked at. */
  function linkToOpen(at: ScreenPoint, keys: Held): string | null {
    if (!zen || !keys.ctrl || keys.shift || keyboard.space()) return null;
    const [x, y] = toCanvas(view, ...at);
    return tools.select.linkAt({ x, y });
  }

  function updateCursor(): void {
    tellHints();
    if (gesture.kind === "pan") canvas.style.cursor = "grabbing";
    else if (gesture.kind === "none" && pointer && linkToOpen(pointer, held)) canvas.style.cursor = "pointer";
    else if ((keyboard.space() || (viewOnly && !lasing())) && gesture.kind === "none") canvas.style.cursor = "grab";
    else canvas.style.cursor = tool.cursor;
  }

  function state(): EngineState {
    const { color, width, highlightColor, highlightWidth, noteColor, noteMarkdown, textMarkdown, fill, gradient, outline, shadow, ends, shapeKind, connector, connectorKind, textSize, shapeTextSize, connectorTextSize, font, weight, letterSpacing } = style;
    return {
      font,
      weight,
      letterSpacing,
      textSize,
      shapeTextSize,
      connectorTextSize,
      connectorKind,
      connector,
      tool: toolName,
      color,
      width,
      highlightColor,
      highlightWidth,
      noteColor,
      noteMarkdown,
      textMarkdown,
      fill,
      gradient,
      outline,
      shadow,
      ends,
      shapeKind,
      snapToObjects,
      keepFirst,
      keepTool,
      grid: board.grid(),
      palette: board.palette(),
      about: board.about(),
      canUndo: board.canUndo,
      canRedo: board.canRedo,
      ...summary(board.objects.filter((o) => selection.has(o.id))),
      lastPicture: images.lastPicture(),
      offeredArrow,
      styleCopied: copiedStyle !== null,
      connecting: tool instanceof SelectTool ? tool.connectingAt() : null,
    };
  }

  /** What `selected` is, for EngineState and describe(). */
  function summary(selected: BoardObject[]): Pick<EngineState, "selection" | "diagram" | "diagramLook" | "image" | "frame"> {
    const groups = new Groups(board.objects);
    const units = groups.units(new Set(selected.filter((o) => !isFrame(o)).map((o) => o.id)));
    const only = selected.length === 1 ? selected[0] : null;
    const [look = null, ...otherLooks] = new Set(selected.flatMap((o) => (o.type === "mermaid" ? [lookOf(o)] : [])));
    const ids = new Set(selected.map((o) => o.id));
    const beyond = (all: Iterable<string>) => [...all].filter((id) => !ids.has(id));
    return {
      selection: {
        count: selected.length,
        onlyNotes: selected.length > 0 && selected.every((o) => o.type === "note"),
        onlyFrames: selected.length > 0 && selected.every(isFrame),
        contents: beyond(deletedWith(board.objects, ids, groups)).length > 0,
        partOfGroup: selected.some((o) => beyond(groups.unit(o.id)).length > 0),
        strokes: selected.some((o) => o.type === "stroke" && !o.highlight),
        locked: selected.some((o) => groups.locked(o.id)),
        groupable: units.length > 1,
        grouped: units.some((u) => u.size > 1),
        alignable: alignable(board.objects, groups, ids).length,
        rotatable: canRotate(board.objects, ids),
      },
      diagram: only?.type === "mermaid" ? diagrams.info(only) : null,
      diagramLook: otherLooks.length ? "mixed" : look,
      image: only?.type === "image" ? images.info(only) : null,
      frame: only?.type === "frame" ? { id: only.id, name: only.name, grids: only.grids ?? [], inner: innerFrames(board.objects).has(only.id), hideTitle: only.hideTitle ?? false } : null,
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
    if (!fontsReady()) for (const id of touchedIds(op)) changedWithoutFonts.add(id);
    // Recording shows the shared object again, so the open edit of the same one is recorded first.
    if (edit.id !== null && touchedIds(op).has(edit.id)) {
      const typed = writer?.take() ?? null;
      const soFar = edit.split(op, (o) => (typed === null ? o : diagrams.withSource(o, typed)));
      if (soFar) changed(board.record(soFar));
    }
    changed(board.record(op));
    boardChanged();
    notifyBoard();
    if (edit.id !== null && !objectById(edit.id)) endEdit();
  }

  /** The add `op` with a place above every object that was brought to the front, so that what
   * is drawn last covers the rest (arranging spec, "New objects go on top"). */
  function onTop(op: Extract<Op, { kind: "add" }>): Op {
    const added = touchedIds(op);
    const others = board.objects.filter((o) => !added.has(o.id));
    const items = op.items.map((item) => {
      const order = keyOnTop(others);
      // One that a copied frame holds behind the frames in it stays there (clipboard.ts).
      const object = order === undefined || item.object.order !== undefined ? item.object : { ...item.object, order };
      others.push(object);
      return { ...item, object };
    });
    return { kind: "add", items };
  }

  /** What the user changed before the fonts were there, and which may have to grow. */
  const changedWithoutFonts = new Set<string>();

  /** The fonts came after the board was shown (fonts.ts): measures every text again. */
  function fontsArrived(): void {
    forgetLayouts();
    board.followAgain();
    boardChanged();
    // The open field is placed again, in its font.
    tool.viewChanged?.();
    growNow();
  }

  /** Lets the shapes grow that could not without the fonts (shapes.ts, grownHeight), as one step, once no
   * drag is in progress; one that is open in a field grows there. */
  function growNow(): void {
    if (dragging()) {
      setTimeout(growNow, 200);
      return;
    }
    run(regrow(board.objects, new Set([...changedWithoutFonts].filter((id) => !editing.has(id))), measure));
    changedWithoutFonts.clear();
  }

  function changed(patches: Patch[]): void {
    if (patches.length === 0) return;
    ownChanges++;
    for (const listener of changeListeners) listener(patches);
  }

  /** Whether the user drags, or moves the selection with the arrow keys, which goes on until a pause. */
  function dragging(): boolean {
    return gesture.kind !== "none" || (tool instanceof SelectTool && tool.nudging());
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
    connectedCheck.boardChanged();
    const present = new Set(board.objects.map((o) => o.id));
    for (const id of selection) if (!present.has(id)) selection.delete(id);
    lastConnector = context.lastConnector();
    // The arrow that words are offered for is gone, or someone locked it.
    if (offeredArrow !== null && (!present.has(offeredArrow) || new Groups(board.objects).locked(offeredArrow))) offeredArrow = null;
    // Someone locked a part of the selection: the rest stays selected.
    const free = new Groups(board.objects).free(selection);
    if (free.size > 0) for (const id of selection) if (!free.has(id)) selection.delete(id);
    showPreview?.();
    sceneChanged();
    liveChanged();
    emitState();
    search.boardChanged();
  }

  function selectedObjects(): BoardObject[] {
    return board.objects.filter((o) => selection.has(o.id));
  }

  function select(ids: string[]): void {
    if (gesture.kind !== "none") return;
    setTool("select");
    selection.clear();
    for (const id of ids) if (objectById(id)) selection.add(id);
    context.selectionChanged();
  }

  /** What the hierarchy panel's drop does (hierarchy spec, "Drag to another frame or group"). */
  function moveNodes(ids: string[], to: TreePlace, dry = false): string | null {
    if (gesture.kind !== "none") return "";
    if (!dry) {
      tool.finish?.();
      endEdit();
    }
    const result = moveInTree(board.objects, ids, to, measure);
    if (!result) return null;
    if ("refused" in result) return result.refused;
    if (dry) return null;
    if (tool instanceof SelectTool) tool.endNudge();
    const own = touchedIds(result.op);
    applyOp(board.objects, result.op);
    const op = withUpdate(result.op, followUps(board.objects, own, measure));
    // The tree said the frame and the place of what it moved; the rest follows as after a drag.
    record(withUpdate(op, joins(board.objects, op, measure).filter(({ before }) => !own.has(before.id))));
    select(result.moved);
    return null;
  }

  /** Moves the view so that `ids` are beside the controls, and zooms out only as far as that takes. */
  function reveal(ids: string[], left: number): void {
    const wanted = new Set(ids);
    const box = boundsOf(board.objects.filter((o) => wanted.has(o.id)), measure);
    if (!box) return;
    const [x, y] = [(box.x - view.x) * view.zoom, (box.y - view.y) * view.zoom];
    const [w, h] = [box.w * view.zoom, box.h * view.zoom];
    const [top, bottom] = [REVEAL_TOP, REVEAL_BOTTOM];
    if (x >= left && y >= top && x + w <= size.width && y + h <= size.height - bottom) return;
    const [roomW, roomH] = [size.width - left, size.height - top - bottom];
    const zoom = clampZoom(Math.min(view.zoom, (0.9 * roomW) / w * view.zoom, (0.9 * roomH) / h * view.zoom));
    setView({ x: box.x + box.w / 2 - (left + roomW / 2) / zoom, y: box.y + box.h / 2 - (top + roomH / 2) / zoom, zoom }, true);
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

  const connectedCheck = new ConnectedCheck(board.objects);

  function selectConnected(ids?: string[]): void {
    const all = connected(board.objects, ids ?? selection);
    if (gesture.kind !== "none" || all.size === 0) return;
    endCrop();
    setTool("select");
    // The selection only grows, so the object picked first stays the first.
    if (ids) selection.clear();
    for (const id of all) selection.add(id);
    context.selectionChanged();
  }

  /** Applies and records what a command gives, as one step; false when it gives nothing or a
   * drag is in progress. */
  function run(op: Op | null): boolean {
    if (!op || gesture.kind !== "none") return false;
    commit(op);
    return true;
  }

  /** The style last copied, for this page only (copy-style spec). */
  let copiedStyle: CopiedStyle | null = null;

  function applyStyle(changes: StyleChanges, ids?: string[]): void {
    preview(null);
    // Somebody else deleted them: what was picked is for nothing, new objects included.
    if (ids && !ids.some(objectById)) return;
    const wanted = ids ? new Set(ids) : selection;
    const free = new Groups(board.objects).free(wanted);
    const made = MAKES[toolName];
    // What the pick is for: the objects that take it, or without any what the tool makes.
    const of = new Set<StyledKind>(wanted.size ? board.objects.filter((o) => free.has(o.id)).map(styledKind) : made ? [made] : []);
    run(restyle(board.objects, wanted, changes, measure));
    const next = styleAfter(style, changes, of, board.objects.find((o): o is ShapeObject => o.type === "shape" && free.has(o.id)));
    // The colour, the Markdown switch and the font reach the open note also when new notes have them
    // already: the note may be another one.
    if (next === style && !(of.has("note") && (changes.noteColor !== undefined || changes.markdown !== undefined || changes.font !== undefined))) return;
    style = next;
    tool.styleChanged?.(changes);
    emitState();
  }

  /** The styles that are being given and may still wait. */
  const giving = new Set<{ ids: string[]; done: Promise<void> }>();

  /** Gives the objects `ids` what they can take of `given` as one step; diagrams that change their look
   * are drawn in it first, since their size follows the drawing (mermaid-diagrams spec), and a drag ends
   * first (ADR-6J2ZX14D). An open edit of a source goes on: what was typed so far is a step of its own
   * before this one. */
  async function giveStyle(ids: string[], given: CopiedStyle, only?: StyleAttribute[]): Promise<void> {
    const look = !only || only.includes("look") ? given.look : undefined;
    if (look) takeTyped();
    // The style asked for last wins, also when it is ready first.
    const earlier = [...giving].filter((g) => g.ids.some((id) => ids.includes(id)));
    const toWaitFor = (): Promise<unknown> | null => {
      const before = earlier.filter((g) => giving.has(g));
      if (before.length) return Promise.allSettled(before.map((g) => g.done));
      if (!look) return null;
      // The source may change meanwhile, and then has to be drawn as well.
      const waiting = ids.map(objectById).filter((o) => o?.type === "mermaid").filter((o) => lookOf(o) !== look && !(diagrams.settled(o) && diagrams.settled(o, look)));
      return waiting.length ? Promise.all(waiting.flatMap((o) => [diagrams.whenDone(o), diagrams.whenDone(o, look)])) : null;
    };
    const mine = { ids, done: arrivals.change(toWaitFor, () => void run(pasteStyle(board.objects, new Set(ids), given, { measure, resized: diagrams.resized }, only))) };
    giving.add(mine);
    try {
      await mine.done;
    } finally {
      giving.delete(mine);
    }
  }

  function arrangeObjects(command: ArrangeCommand, ids?: string[]): void {
    if (gesture.kind !== "none") return;
    const wanted = ids ? new Set(ids) : selection;
    const op = arrange(command, board.objects, wanted, measure);
    const notice = command === "group" ? framesLeftOut(board.objects, wanted, op !== null) : null;
    if (notice) images.say(notice);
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

  function rotateObjects(command: RotateCommand, ids?: string[]): void {
    if (gesture.kind !== "none") return;
    endCrop();
    run(rotate(command, board.objects, ids ? new Set(ids) : selection, measure));
  }

  function scaleObjects(ids: string[], by: number): void {
    previewScale(ids, null);
    if (gesture.kind !== "none") return;
    endCrop();
    endNudge();
    run(scale(board.objects, new Set(ids), by, measure));
  }

  /** Shows what a control previews. It is asked again after each change of the board and of what the others drag, so that a
   * preview follows them and brings nothing back that somebody else changed or deleted. Null while there is none. */
  let showPreview: (() => void) | null = null;

  /** Shows what `show` gives the layers until the next preview; null ends the present one. */
  function preview(show: (() => void) | null): void {
    showPreview = show;
    if (show) show();
    else layers.showAs(null);
  }

  function previewScale(ids: string[], by: number | null): void {
    if (by === null && !showPreview) return;
    const wanted = new Set(ids);
    preview(by === null ? null : () => showOp((objects) => scale(objects, wanted, by, measure)));
    // The controls show what the objects are now.
    emitState();
  }

  function previewPlace(ids: string[], field: PlaceField, value: number | null): void {
    if (value === null && !showPreview) return;
    if (value !== null) beforePlace();
    const wanted = new Set(ids);
    preview(value === null ? null : () => showOp((objects) => place(objects, wanted, field, value, measure)));
    emitState();
  }

  /** Ends what a typed place or size counts from the end of: cropping, and a move with the arrow keys, which can have
   * brought the objects into another frame. */
  function beforePlace(): void {
    endCrop();
    endNudge();
  }

  /** Shows the objects as the change that `make` gives for them would make them. */
  function showOp(make: (objects: readonly BoardObject[]) => Op | null): void {
    const now = layers.beneath();
    const op = make(now);
    if (op?.kind !== "update") {
      layers.showAs(null);
      return;
    }
    const after = new Map(op.items.map((item) => [item.after.id, item.after] as [string, BoardObject]));
    const sticks = (o: BoardObject) => o.type === "connector" && [o.start, o.end].some((end) => end && after.has(end.id));
    // A connector that sticks to one of them follows. It is a copy, as how a connector is drawn is kept with the object.
    const shown = now.map((o) => after.get(o.id) ?? (sticks(o) ? { ...o } : o));
    const other = shown.map((o, i) => o !== now[i]);
    derive(shown);
    const looks = new Map(shown.filter((_, i) => other[i]).map((o) => [o.id, o] as [string, BoardObject]));
    layers.showAs((o) => looks.get(o.id) ?? o, looks.keys());
  }

  function setSnapToObjects(on: boolean): void {
    snapToObjects = on;
    emitState();
  }

  function setKeepTool(on: boolean): void {
    keepTool = on;
    emitState();
  }

  function setKeepFirst(on: boolean): void {
    keepFirst = on;
    context.selectionChanged();
  }

  function setGrid(changes: Partial<Grid>): void {
    run({ kind: "grid", changes });
  }

  function setPalette(to: PaletteEntry): void {
    run({ kind: "palette", to });
  }

  function setAbout(to: AboutEntry): void {
    run({ kind: "about", to });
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
    liveChanged();
    emitState();
  }

  function emitState(): void {
    // Cropping begins and ends with a change of the state.
    tellHints();
    const current = state();
    for (const listener of stateListeners) listener(current);
  }

  function tidyUp(): number {
    if (gesture.kind === "tool") return 0;
    tool.finish?.();
    const { op, selection: next } = tidy(board.objects, new Groups(board.objects).free(selection), view.zoom, recognition.settings, (line) => stuckAsDrawn(context, line), (type) => newTextOn(type, style));
    if (!op || op.kind !== "batch") return 0;
    commit(op);
    selection.clear();
    for (const id of next) selection.add(id);
    context.selectionChanged();
    return op.ops.filter((o) => o.kind === "remove").length;
  }

  function undo(): void {
    if (gesture.kind === "tool") return;
    if (tool.takesKey?.("undo")) return;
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
    if (tool.takesKey?.("redo")) return;
    tool.finish?.();
    endEdit();
    const patches = board.redo();
    boardChanged();
    if (patches.length) {
      changed(patches);
      notifyBoard();
    }
  }

  // --- the edit of an object's fields, and new objects ------------------------------------

  /** The edit of a diagram's source or an image's name and description. */
  const edit = new EditSession(board.objects, measure);
  /** Who writes the source being edited, when it is typed. */
  let writer: SourceWriter | null = null;

  const diagrams = createBoardDiagrams({ board, edit, show: liveChange, amend, sceneChanged, stateChanged: emitState });
  /** Resolves once the diagram or image `o` is drawn, or cannot be. */
  const doneDrawing = (o: MermaidObject | ImageObject): Promise<unknown> => (o.type === "mermaid" ? diagrams.whenDone(o) : images.pictures.whenSettled(o.picture));
  /** What is asked for and ready only later: everything here that waits before it adds or changes objects. */
  const arrivals = createArrivals({
    now: () => ({ tool: toolName, selection: [...selection], changes: ownChanges, viewOnly }),
    present: (id) => objectById(id) !== undefined,
    dragging,
    occupied: () => !idle() || tool.begun?.() === true || takesTyping(document.activeElement),
    addSelected,
    addBeside: (added) => void run(add(board.objects, added)),
    dropped: () => images.say("Another board was opened before what you added was ready, so it was not added."),
  });
  const images = createBoardImages({
    board,
    edit,
    size,
    view: () => view,
    startNew,
    placeFor,
    arrivals,
    show: liveChange,
    croppingId: () => (tool instanceof SelectTool ? tool.croppingId() : null),
    sceneChanged,
    stateChanged: emitState,
  });

  function objectById(id: string): BoardObject | undefined {
    return board.objects.find((o) => o.id === id);
  }

  /** Puts `after` on the board during an edit. */
  function liveChange(after: BoardObject): void {
    if (!edit.change(after)) return;
    sceneChanged();
    liveChanged();
    emitState();
    search.boardChanged();
  }

  /** Records `change` as a part of `step`, recorded earlier. */
  function amend(step: Step, change: Change): void {
    const patches = board.amend(step, { kind: "update", items: [change] });
    if (!patches.length) return;
    changed(patches);
    boardChanged();
    notifyBoard();
  }

  /** Starts editing the fields of the object `id`, when it is of type `type`. */
  function beginEdit(id: string, type: BoardObject["type"], by: SourceWriter | null = null): void {
    if (edit.id === id && !writer && !by) return;
    endEdit();
    if (objectById(id)?.type !== type || new Groups(board.objects).locked(id)) {
      by?.ended();
      return;
    }
    tool.finish?.();
    edit.begin(id);
    writer = by;
  }

  /** Puts what was typed into the source being edited on the board, without waiting for the pause. */
  function takeTyped(): void {
    const typed = writer?.take() ?? null;
    if (typed !== null) diagrams.setSource(typed);
  }

  function revertEdit(): void {
    if (edit.id === null) return;
    edit.revert();
    sceneChanged();
    liveChanged();
    emitState();
  }

  function endEdit(): void {
    if (edit.id === null) return;
    takeTyped();
    const by = writer;
    writer = null;
    const sizeLater = diagrams.sizeLater();
    const op = edit.end();
    diagrams.dropUnused();
    if (op) {
      record(op);
      const step = board.lastStep();
      if (step) sizeLater?.(step);
    } else settle();
    by?.ended();
  }

  /** Adds `added` at the end of the board as one step and selects only them, with Select. */
  function addSelected(added: BoardObject[]): void {
    // The new selection closes the source editor; its step comes before this one.
    if (writer) endEdit();
    setTool("select");
    run(add(board.objects, added));
    selection.clear();
    for (const o of added) selection.add(o.id);
    context.selectionChanged();
  }

  const clipboard = createBoardClipboard({
    board,
    selection,
    pictures: images.pictures,
    diagrams,
    measure,
    style: () => style,
    dragging: () => gesture.kind !== "none",
    viewOnly: () => viewOnly,
    finishWriting: () => tool.finish?.(),
    takeTyped,
    placeFor,
    addSelected,
    arrivals,
    addFiles: images.addFiles,
    remove: (ids) => run(remove(board.objects, ids)),
  });

  /** Where new things go: at the page point `at`, else under the pointer when it is over the
   * board, else in the middle. */
  function placeFor(at?: { clientX: number; clientY: number }): [number, number] {
    const [sx, sy] = at ? [at.clientX - size.left, at.clientY - size.top] : (pointer ?? [size.width / 2, size.height / 2]);
    return toCanvas(view, sx, sy);
  }

  /** Ends what is open for writing, before something new is made; false during a drag. */
  function startNew(): boolean {
    if (gesture.kind !== "none") return false;
    tool.finish?.();
    endEdit();
    return true;
  }

  async function insertDiagram(source?: string): Promise<void> {
    if (!startNew()) return;
    const [x, y] = placeFor();
    const coming = diagrams.create(x, y, source);
    if ((await arrivals.add(coming.then((diagram) => [diagram]))) === "selected") context.openDiagramEditor((await coming).id);
  }

  /** Where what `from` was converted into goes, as large as `size`. */
  const placeBeside = (from: Box, { w, h }: { w: number; h: number }) => besideOf(from, w, h, board.objects.map((o) => bounds(o, measure)));

  async function convertToMermaid(ids: string[]): Promise<{ leftOut: LeftOut } | { error: string } | null> {
    if (!startNew()) return null;
    const made = flowchartOf(board.objects, ids, measure);
    if (!made) return null;
    if (made.source.length > MAX_SOURCE) return { error: "too long" };
    let error: string | null = null;
    let place!: Box;
    const landed = await arrivals.add(
      diagrams.create(0, 0, made.source).then((diagram) => {
        ({ error } = diagrams.info(diagram));
        return error === null ? () => [{ ...diagram, ...(place = placeBeside(made.box, diagram)) }] : null;
      }),
    );
    if (error !== null) return { error };
    if (landed === "selected") bringIntoView(place);
    return landed && { leftOut: made.leftOut };
  }

  async function convertFlowchart(id: string, drawn: DrawnFlowchart): Promise<FlowchartLosses | null> {
    if (!startNew()) return null;
    const before = objectById(id);
    if (before?.type !== "mermaid") return null;
    const result: { made?: ReturnType<typeof shapesOf> } = {};
    // The boxes are made as large as their texts need.
    const coming = Promise.all([diagrams.flowchart(before.source), whenFontsReady()]);
    const landed = await arrivals.add(coming.then(([read]) => () => (result.made = read && shapesOf(before, read, drawn))?.objects ?? null));
    if (!landed || !result.made) return null;
    if (landed === "selected") bringIntoView(result.made.place);
    return result.made.losses;
  }

  /** What `read`, the flowchart of the diagram that was `before`, becomes beside it as it is now; null when
   * there is nothing to make. */
  function shapesOf(before: MermaidObject, read: NonNullable<Awaited<ReturnType<typeof diagrams.flowchart>>>, drawn: DrawnFlowchart): { objects: BoardObject[]; losses: FlowchartLosses; place: Box } | null {
    const o = objectById(before.id);
    // Someone may have changed or removed it while its source was read.
    if (o?.type !== "mermaid" || o.source !== before.source || lookOf(o) !== lookOf(before)) return null;
    const shown = diagrams.drawingOf(o);
    if (!shown) return null;
    const { drawing, box } = shown;
    const at = { x: box.x, y: box.y, scale: box.w / drawing.width };
    const { objects, losses } = flowchartObjects(read.model, drawn, { at, measure, colour: cssColors(measureCtx), look: lookOf(o) });
    if (!objects.length) return null;
    if (read.themed) losses.leftOut.add("colours of its theme");
    const made = boundsOf(objects, measure)!;
    const place = placeBeside(box, made);
    const by = translation(place.x - made.x, place.y - made.y);
    return { objects: objects.map((made) => transform(made, by)), losses, place };
  }

  function showAll(): void {
    const box = boundsOf(board.objects, measure);
    if (!box) {
      setView({ x: 0, y: 0, zoom: 1 });
      return;
    }
    showBox(box, 1, SHOW_ALL_MARGIN);
  }

  /** Shows all of `box`, centred, at the zoom that fits it with `margin` above and below, and `most` at most. */
  function showBox(box: Box, most: number, margin: number): void {
    const fit = (room: number, size: number, margin: number) => (size > 0 ? (room - 2 * margin) / size : Infinity);
    const zoom = clampZoom(Math.min(most, fit(size.width, box.w, SHOW_ALL_MARGIN), fit(size.height, box.h, margin)));
    setView(viewAround(box.x + box.w / 2, box.y + box.h / 2, zoom));
  }

  /** The view at `zoom` with the canvas point (x, y) in the middle. */
  function viewAround(x: number, y: number, zoom: number): View {
    return { x: x - size.width / 2 / zoom, y: y - size.height / 2 / zoom, zoom };
  }

  function showSelection(): void {
    const box = boundsOf(selectedObjects(), measure);
    // In a low window the selection comes before the space around it.
    if (box) showBox(box, SHOW_SELECTION_ZOOM, Math.min(SHOW_SELECTION_MARGIN, size.height / 4));
  }

  const search = createSearch({
    board,
    measure,
    view: () => view,
    size,
    goTo(next) {
      if (next !== view) setView(next, true);
      else for (const listener of userViewListeners) listener();
    },
    diagramText(o) {
      const shown = o.type === "mermaid" ? diagrams.drawingOf(o) : null;
      return shown && (DIAGRAM_TEXT * shown.box.w) / shown.drawing.width;
    },
    liveChanged,
    select,
    viewOnly: () => viewOnly,
  });

  function showOverview(container: HTMLElement): () => void {
    const shown = createOverview(container, {
      objects: () => board.objects,
      measure,
      view: () => view,
      size,
      diagram: diagrams.look,
      picture: images.look,
      dragging,
      begin(pointerId, at) {
        if (gesture.kind !== "none") return false;
        gesture = { kind: "overview", pointerId };
        pressedAt(at);
        return true;
      },
      going: () => gesture.kind === "overview",
      moved(at) {
        noteMoved(at);
        return press.moved;
      },
      goTo: (x, y) => setView(viewAround(x, y, view.zoom), true),
      end() {
        gesture = { kind: "none" };
        dragEnded();
      },
    });
    overview = shown;
    const stop = layers.onDrawn(shown.viewChanged);
    return () => {
      stop();
      shown.destroy();
      if (overview === shown) overview = null;
    };
  }

  /** After every drag: a frame, also when it changed nothing at its end, so that controls that step aside during
   * a drag come back (onDrawn), and what waited for its end. */
  function dragEnded(): void {
    hoverAgain();
    liveChanged();
    arrivals.dragEnded();
  }

  /** Shows the whole board unless `box` is in view, within the margin that leaves, where the
   * controls are. */
  function bringIntoView({ x, y, w, h }: Box): void {
    const [left, top] = toCanvas(view, SHOW_ALL_MARGIN, SHOW_ALL_MARGIN);
    const [right, bottom] = toCanvas(view, size.width - SHOW_ALL_MARGIN, size.height - SHOW_ALL_MARGIN);
    if (x < left || y < top || x + w > right || y + h > bottom) showAll();
  }

  // --- how an image's picture sits (images spec) --------------------------------------------

  function setImageFit(fit: ImageFit, ids: string[]): void {
    endCrop();
    run(images.refit(fit, ids));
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

  // --- the view -----------------------------------------------------------------------

  function setView(next: View, byUser = false): void {
    if (byUser && gesture.kind !== "none") press.view ??= view;
    view = next;
    // The overview map moves its rectangle alone.
    layers.sceneChanged();
    liveChanged();
    tool.viewChanged?.();
    for (const listener of viewListeners) listener(view);
    if (byUser) for (const listener of userViewListeners) listener();
  }

  // --- input --------------------------------------------------------------------------

  function screenPoint(e: PointerEvent | WheelEvent): [number, number] {
    return [e.clientX - size.left, e.clientY - size.top];
  }

  function canvasPoint(e: PointerEvent): Point {
    const [x, y] = toCanvas(view, ...screenPoint(e));
    return { x, y };
  }

  /** A drag starts at `at`, which Escape can give up. */
  function pressedAt(at: ScreenPoint, before: KeptSelection | null = null): void {
    press = { at, moved: false, selection: before, live: [], view: null };
  }

  /** Whether the pointer at `at` is past a click by now, which makes the press a drag. */
  function noteMoved(at: ScreenPoint): void {
    if (press.moved || Math.hypot(at[0] - press.at[0], at[1] - press.at[1]) < CLICK_DISTANCE) return;
    press.moved = true;
    tellHints();
  }

  /** Escape during a drag: the board, the selection and the view are as at the press, but for what others
   * changed since, and nothing is recorded. What the press itself ended, such as writing, stays ended. The
   * button may still be down; what it does until it comes up is ignored. In Zen Mode only the view
   * and the trail of the laser pointer can have changed; the viewing page takes no notice of the key. False without a drag. */
  function giveUpDrag(): boolean {
    if (gesture.kind === "none" || (viewOnly && !zen)) return false;
    const { kind } = gesture;
    gesture = { kind: "none" };
    if (kind === "tool") {
      if (tool.giveUp) tool.giveUp();
      else tool.cancel();
      board.reset(idle() ? [] : press.live);
      if (press.selection) selection.restore(press.selection);
      boardChanged();
    }
    if (press.view) setView(press.view, true);
    // The next press is the first of a double-click.
    pressed = [null, null];
    dragEnded();
    return true;
  }

  /** Goes on from where the fingers and the view are now, after a finger came or went. */
  function fingersFromHere(fingers: FingerGesture): void {
    for (const finger of fingers.at.values()) finger.before = finger.now;
    fingers.from = fingers.shown = view;
  }

  /** A finger on the canvas; a third one, and one that comes while the mouse or a pen drags, does nothing. */
  function onFingerDown(e: PointerEvent): void {
    if (gesture.kind === "none") {
      gesture = { kind: "fingers", at: new Map(), from: view, shown: view };
      pressedAt(screenPoint(e));
    }
    if (gesture.kind !== "fingers" || gesture.at.size === 2) return;
    context.targetHovered(null);
    canvas.setPointerCapture(e.pointerId);
    const now = screenPoint(e);
    gesture.at.set(e.pointerId, { before: now, now });
    fingersFromHere(gesture);
  }

  function onFingerMove(e: PointerEvent): void {
    const finger = gesture.kind === "fingers" && gesture.at.get(e.pointerId);
    if (!finger || gesture.kind !== "fingers") return;
    if (view !== gesture.shown) fingersFromHere(gesture);
    finger.now = screenPoint(e);
    const fingers = [...gesture.at.values()];
    const next = viewUnderFingers(gesture.from, fingers.map((f) => f.before), fingers.map((f) => f.now));
    gesture.shown = next;
    setView(next, true);
  }

  function onFingerUp(e: PointerEvent): void {
    if (gesture.kind !== "fingers" || !gesture.at.delete(e.pointerId)) return;
    if (gesture.at.size > 0) return fingersFromHere(gesture);
    gesture = { kind: "none" };
    settle();
    // As after every drag (dragEnded).
    liveChanged();
    arrivals.dragEnded();
  }

  /** The tools that took the last two presses. A double-click is one for a tool that had both: a click
   * that closes a polygon goes back to Select, which had only the second, or none. */
  let pressed: [Tool | null, Tool | null] = [null, null];

  function onPointerDown(e: PointerEvent): void {
    byFinger = e.pointerType === "touch";
    if (byFinger) {
      // Also keeps the focus in a field that is open for writing.
      e.preventDefault();
      return onFingerDown(e);
    }
    if (gesture.kind !== "none") return;
    context.targetHovered(null);
    const pan = e.button === 1 || (e.button === 0 && (keyboard.space() || (viewOnly && !lasing()) || linkToOpen(screenPoint(e), heldBy(e)) !== null));
    if (!pan && e.button !== 0) return;
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    if (pan) {
      const [sx, sy] = screenPoint(e);
      const href = e.button === 0 ? linkToOpen([sx, sy], heldBy(e)) : null;
      gesture = { kind: "pan", pointerId: e.pointerId, lastX: sx, lastY: sy, link: href === null ? undefined : { href, at: [sx, sy] } };
      pressedAt([sx, sy]);
      updateCursor();
      return;
    }
    endOffer();
    const [x, y] = screenPoint(e);
    gesture = { kind: "tool", pointerId: e.pointerId, x, y };
    // It can differ from what the keys told, which may have gone to a field.
    held = heldBy(e);
    pressed = [pressed[1], tool];
    // A press beside the menu at the end of a new connector adds and selects that, which stays.
    const choosing = tool instanceof SelectTool && tool.connectingAt() !== null;
    pressedAt([x, y], choosing ? null : selection.kept());
    tool.down(canvasPoint(e), e);
    if (edit.id !== null || (tool instanceof SelectTool && tool.croppingId() !== null)) press.live = board.live().objects;
    updateCursor();
  }

  function onPointerMove(e: PointerEvent): void {
    // A finger points at nothing.
    if (e.pointerType === "touch") return onFingerMove(e);
    pointer = screenPoint(e);
    held = heldBy(e);
    if (gesture.kind === "none") hoverAgain();
    if (gesture.kind === "none" || gesture.kind === "fingers" || gesture.kind === "overview" || e.pointerId !== gesture.pointerId) return;
    if (gesture.kind === "pan") {
      const [sx, sy] = screenPoint(e);
      if (gesture.link) {
        // Not a click any more once it is this far from the press; the pan then starts from there.
        if (Math.hypot(sx - gesture.link.at[0], sy - gesture.link.at[1]) < CLICK_DISTANCE) return;
        gesture.link = undefined;
      }
      const dx = sx - gesture.lastX;
      const dy = sy - gesture.lastY;
      gesture.lastX = sx;
      gesture.lastY = sy;
      noteMoved([sx, sy]);
      setView(panBy(view, dx, dy), true);
      return;
    }
    [gesture.x, gesture.y] = screenPoint(e);
    noteMoved([gesture.x, gesture.y]);
    // Coalesced events hold the positions the browser merged into this one event.
    const events = typeof e.getCoalescedEvents === "function" ? e.getCoalescedEvents() : [];
    tool.move((events.length ? events : [e]).map(canvasPoint), e);
    updateCursor();
  }

  function onPointerUp(e: PointerEvent): void {
    if (e.pointerType === "touch") return onFingerUp(e);
    // On Linux, releasing the middle button pastes the primary selection: a pan would drop the
    // text selected last onto the board. Text fields are not the canvas and still take it.
    if (e.button === 1) e.preventDefault();
    if (gesture.kind === "none" || gesture.kind === "fingers" || gesture.kind === "overview" || e.pointerId !== gesture.pointerId) return;
    const ended = gesture;
    gesture = { kind: "none" };
    if (ended.kind === "tool") {
      if (e.type === "pointercancel") tool.cancel();
      else tool.up(canvasPoint(e), e);
      settle();
    } else if (ended.link && e.type === "pointerup") context.openLink(ended.link.href);
    dragEnded();
  }

  function onWheel(e: WheelEvent): void {
    // Also stops Ctrl+wheel from zooming the page; the listener is not passive for this.
    e.preventDefault();
    // The link moves away from under its tooltip; the next move finds it again.
    context.targetHovered(null);
    const pixels = wheelPixels(e.deltaY, e.deltaMode, size.height);
    if (pixels === 0) return;
    setView(zoomAt(view, ...screenPoint(e), wheelZoomFactor(pixels)), true);
  }

  /** Ends cropping (images spec), and shows the shared board if it changed nothing; false when
   * nothing was being cropped. */
  function endCrop(): boolean {
    if (!(tool instanceof SelectTool && tool.endCrop())) return false;
    settle();
    return true;
  }

  /** Moves the selection for an arrow key, which ends cropping; false when nothing can move. */
  function nudge(dx: number, dy: number): false | void {
    if (!(tool instanceof SelectTool) || gesture.kind !== "none" || editing.size) return false;
    endCrop();
    if (!tool.nudge(dx, dy)) return false;
  }

  function endNudge(): void {
    if (tool instanceof SelectTool) tool.endNudge();
    if (!dragging()) arrivals.dragEnded();
  }

  /** Opens the one selected object as a double-click on it does: for writing, a diagram's editor, or cropping
   * (selection spec, "Enter to write"); false when there is none that opens. */
  function openSelected(): false | void {
    const [only, ...others] = selectedObjects();
    if (!(tool instanceof SelectTool) || !only || others.length || new Groups(board.objects).locked(only.id)) return false;
    if (only.type === "mermaid") context.openDiagramEditor(only.id);
    else if (only.type === "image") tool.crop(only.id);
    else if (holdsText(only)) tool.writeText(only.id);
    else return false;
  }

  /** Opens the arrow that words are offered for; false when there is none. */
  function writeOffered(): false | void {
    const id = offeredArrow;
    if (id === null || !(tool instanceof ShapeTool) || gesture.kind !== "none") return false;
    endOffer();
    tool.write(id);
  }

  /** See Engine. */
  function setViewOnly(on: boolean, inZen = false): void {
    if (zen !== (on && inZen)) sceneChanged();
    zen = on && inZen;
    if (on === viewOnly) return;
    if (gesture.kind === "tool") {
      gesture = { kind: "none" };
      tool.cancel();
    }
    if (!on) tool = tools[toolName];
    else {
      endCrop();
      tool.finish?.();
      tool.leave?.();
      endEdit();
      endOffer();
      search.close();
      clearSelection();
      context.targetHovered(null);
      settle();
      if (zen) tool = tools.laser;
    }
    viewOnly = on;
    hoverAgain();
    liveChanged();
    if (gesture.kind === "none") arrivals.dragEnded();
  }

  /** Goes from the laser pointer to panning in Zen Mode, or back; false elsewhere and during a drag. The tool that was
   * active before is so again after leaving. */
  function toggleLaser(): boolean {
    if (!zen || gesture.kind !== "none") return false;
    // Select does nothing here: a press pans.
    tool = lasing() ? tools.select : tools.laser;
    updateCursor();
    return true;
  }

  const keyboard = createKeyboard({
    tool: () => tool,
    viewOnly: () => viewOnly,
    dragging: () => gesture.kind !== "none",
    heldChanged(now) {
      const same = now.shift === held.shift && now.ctrl === held.ctrl && !!now.alt === !!held.alt;
      held = now;
      // A key held down repeats.
      if (!same) dragAgain();
      hoverAgain();
    },
    cursorChanged: updateCursor,
    board: {
      setTool,
      chooseShape,
      undo,
      redo,
      selected: () => selection.size > 0,
      locked: () => state().selection.locked,
      selectAll,
      selectOutwards,
      deleteSelection,
      duplicate: () => clipboard.duplicate([...selection]),
      arrange: arrangeObjects,
      align: alignObjects,
      rotate: rotateObjects,
      insertDiagram: () => void insertDiagram(),
      toggleGrid: () => setGrid({ on: !board.grid().on }),
      toggleKeepTool: () => setKeepTool(!keepTool),
      toggleLaser,
      openSelected,
      backToSelect() {
        if (toolName === "select") return false;
        setTool("select");
        return true;
      },
      nothingToEnd() {
        for (const listener of nothingToEndListeners) listener();
      },
      offering: () => offeredArrow !== null,
      writeOffered,
      endOffer,
      endCrop,
      endSearch: search.end,
      nudge,
      endNudge,
      giveUpDrag,
    },
  });

  const preventDefault = (e: Event) => e.preventDefault();
  // A middle-button press would start the browser's autoscroll on Windows.
  const onMouseDown = (e: MouseEvent) => {
    if (e.button === 1) e.preventDefault();
  };

  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("pointercancel", onPointerUp);
  canvas.addEventListener("contextmenu", preventDefault);
  canvas.addEventListener("mousedown", onMouseDown);
  canvas.addEventListener("auxclick", preventDefault);
  const onDoubleClick = (e: MouseEvent) => {
    if (byFinger || viewOnly) return;
    if (pressed.some((by) => by !== tool)) return;
    const [x, y] = toCanvas(view, e.clientX - size.left, e.clientY - size.top);
    tool.doubleClick?.({ x, y });
  };
  canvas.addEventListener("dblclick", onDoubleClick);
  const onPointerLeave = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    pointer = null;
    context.targetHovered(null);
    tool.leave?.();
  };
  canvas.addEventListener("pointerleave", onPointerLeave);
  // On the container, so the wheel also zooms over the text field.
  container.addEventListener("wheel", onWheel, { passive: false });
  const stopFonts = onFontsReady(fontsArrived);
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
    setViewOnly,
    applyStyle,
    copyStyle(ids) {
      const wanted = new Set(ids);
      const next = styleOf(board.objects.filter((o) => wanted.has(o.id)), opacitiesOf(board.objects, wanted));
      if (!next) return false;
      copiedStyle = next;
      emitState();
      return true;
    },
    styleChanges(ids) {
      return copiedStyle && differences(board.objects, new Set(ids), copiedStyle);
    },
    pasteStyle(ids, only) {
      if (copiedStyle) void giveStyle(ids, copiedStyle, only);
    },
    previewStyle(changes, ids) {
      const wanted = new Set(ids ?? (selection.size ? selection : editing));
      preview(
        changes &&
          (() => {
            const free = new Groups(board.objects).free(wanted);
            layers.showAs(restyling(board.objects, free, changes, measure), free);
          }),
      );
      // The controls show the style the objects have now.
      emitState();
    },
    previewFrame(ids, changes) {
      preview(changes && (() => layers.showAs((o) => (isFrame(o) ? reframed(o, changes(o.grids ?? [])) : o), ids)));
    },
    undo,
    redo,
    resetZoom() {
      setView(zoomTo(view, size.width / 2, size.height / 2, 1), true);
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
      return structuredClone(board.objects.filter((o) => wanted.has(o.id)).map(layers.shown));
    },
    drawnObjects(ids) {
      const wanted = new Set(ids);
      return layers.current().filter((o) => wanted.has(o.id));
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
      arrivals.boardReplaced();
      tool.finish?.();
      endEdit();
      diagrams.forget();
      board.replace(structuredClone(objects));
      selection.clear();
      boardChanged();
      notifyBoard();
    },
    replaceBoard(objects) {
      arrivals.boardReplaced();
      tool.finish?.();
      endEdit();
      selection.clear();
      // As it is: every object says itself which frame it is in.
      const op = replaceAll(board.objects, structuredClone(objects));
      applyOp(board.objects, op);
      record(op);
    },
    showAll,
    showSelection,
    tree: () => treeOf(board.objects),
    moveInTree: moveNodes,
    reveal,
    search,
    showOverview,
    overviewState: () => overview?.state() ?? null,
    pixelsAt: layers.pixelsAt,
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
    waitingForDrag: arrivals.waiting,
    boxOf(ids) {
      const wanted = new Set(ids);
      const objects = board.objects.filter((o) => wanted.has(o.id));
      const box = boundsOf(objects, measure);
      if (!box) return null;
      // A frame's tab is above its box, where the board draws it.
      const untitled = untitledFrames(board.objects);
      const title = view.zoom * Math.max(0, ...objects.map((o) => (isFrame(o) && !untitled.has(o.id) ? box.y - (titleBox(o, measure, view.zoom)?.y ?? box.y) : 0)));
      return { x: (box.x - view.x) * view.zoom, y: (box.y - view.y) * view.zoom - title, w: box.w * view.zoom, h: box.h * view.zoom + title };
    },
    opacitiesOf: (ids) => opacitiesOf(board.objects, new Set(ids)),
    placeOf: (ids) => placeOf(layers.current(), new Set(ids), measure),
    setPlace(ids, field, value) {
      preview(null);
      beforePlace();
      run(place(board.objects, new Set(ids), field, value, measure));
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
    textSize(id) {
      const o = objectById(id);
      if (o?.type !== "text" && o?.type !== "note" && o?.type !== "shape") return null;
      const formatted = definitionOf(o).formatted?.(o, measure)[0]?.layout;
      if (o.type === "text") return { size: o.size, w: ownBox(o, measure).w, h: ownBox(o, measure).h };
      if (formatted) return { size: formatted.size, w: formatted.width, h: formatted.height };
      const { size, lines } = o.type === "note" ? noteLayout(o, measure) : shapeTextLayout(o, measure);
      const inIt = measureIn(measure, faceOf(o, o.text ?? ""));
      return { size, w: Math.max(...lines.map((line) => inIt(line, size))), h: blockHeight(lines.length, size) };
    },
    deleteObjects(ids) {
      run(remove(board.objects, new Set(ids)));
    },
    arrange: arrangeObjects,
    align: alignObjects,
    rotate: rotateObjects,
    scale: scaleObjects,
    previewScale,
    previewPlace,
    duplicate: clipboard.duplicate,
    copyObjects: clipboard.copyObjects,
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
    swapHeads(ids) {
      run(swapHeads(board.objects, new Set(ids)));
    },
    writeOffered() {
      writeOffered();
    },
    select,
    hasConnected: (ids) => connectedCheck.adds(ids),
    selectConnected,
    writing() {
      return editing.size > 0;
    },
    connectWith(choice) {
      if (tool instanceof SelectTool) tool.connect(choice);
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
    onDrawn: layers.onDrawn,
    exportImage(format, background) {
      if (gesture.kind === "none") tool.finish?.();
      endEdit();
      const objects = selection.size ? clipboard.wholeObjects(selection) : [...board.objects];
      if (objects.length === 0) return null;
      const untitled = untitledFrames(board.objects);
      // Every diagram is drawn, or has failed, and every picture is there or missing, before
      // the image is made.
      const drawn = Promise.all([whenFontsReady(FONTS_WAIT), ...objects.flatMap((o) => (o.type === "mermaid" || o.type === "image" ? [doneDrawing(o)] : []))]);
      if (format === "svg")
        return drawn.then(() => new Blob([toSvg(objects, measure, ascent, background, diagrams.look, (name) => images.pictures.get(name), untitled, deadLinks(board.objects))!], { type: "image/svg+xml" }));
      return drawn.then(() => {
        const canvas = drawPng(objects, measure, background, diagrams.look, images.look, untitled, deadLinks(board.objects))!;
        return new Promise<Blob>((resolve, reject) =>
          canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("The browser could not draw the image."))), "image/png"),
        );
      });
    },
    pictureOf(entries, shown) {
      const other = new Board(derive);
      // Copies, so that what is derived for a connector here leaves the one on screen alone.
      other.replace(entries.map((e) => ({ ...e })));
      return drawBoardPicture(other.objects, shown, { measure, look: diagrams.look, picture: images.look, settled: doneDrawing, fonts: () => whenFontsReady(FONTS_WAIT) });
    },
    insertDiagram,
    convertFlowchart,
    insertLegend() {
      const legend = legendFor(board.objects, measure);
      if (!run(add(board.objects, legend))) return false;
      bringIntoView(boundsOf(legend, measure)!);
      return true;
    },
    hasFlowchart: (ids) => hasFlowchart(board.objects, ids),
    convertToMermaid,
    draw: (objects) => drawPng(objects, measure, "transparent"),
    setSnapToObjects,
    setKeepFirst,
    setKeepTool,
    setGrid,
    setPalette,
    setAbout,
    setFrame(ids, changes) {
      preview(null);
      run(reframe(board.objects, new Set(ids), changes));
    },
    tidyUp,
    onChange(listener) {
      changeListeners.add(listener);
      return () => changeListeners.delete(listener);
    },
    receive(objects, changedBy = new Map(), changed = true) {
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
      if (lost.length) {
        // The arrow keys go on with what is left as a new move.
        if (tool instanceof SelectTool) tool.endNudge();
        settle();
      }
      boardChanged();
      if (changed) notifyBoard();
      if (!dragging()) arrivals.dragEnded();
    },
    progress() {
      const live = board.live();
      return {
        objects: [...live.objects.filter((o) => !editing.has(o.id)).map((o) => tool.landed?.(o) ?? o), ...(tool.previewObjects?.() ?? [])],
        hidden: live.hidden,
      };
    },
    setOthers(others) {
      layers.setOthers(others);
      showPreview?.();
    },
    takeTrails: () => trails.take(performance.now()),
    receiveTrails: layers.receiveTrails,
    setLaserColor(color) {
      laserColor = color ?? LASER_RED;
      liveChanged();
      updateCursor();
    },
    pointerPosition() {
      if (!pointer) return null;
      const [x, y] = toCanvas(view, ...pointer);
      return { x, y };
    },
    visibleArea,
    showArea(area) {
      if (![area.x, area.y, area.w, area.h].every(Number.isFinite) || area.w <= 0 || area.h <= 0 || size.width <= 0 || size.height <= 0) return;
      const zoom = clampZoom(Math.min(size.width / area.w, size.height / area.h));
      setView(viewAround(area.x + area.w / 2, area.y + area.h / 2, zoom));
    },
    onUserView(listener) {
      userViewListeners.add(listener);
      return () => userViewListeners.delete(listener);
    },
    onNothingToEnd(listener) {
      nothingToEndListeners.add(listener);
      return () => nothingToEndListeners.delete(listener);
    },
    onOpenDiagramEditor(listener) {
      editorListeners.add(listener);
      return () => editorListeners.delete(listener);
    },
    onTargetHover(listener) {
      targetListeners.add(listener);
      return () => targetListeners.delete(listener);
    },
    onKeyHints(listener) {
      hintListeners.add(listener);
      return () => hintListeners.delete(listener);
    },
    editSource: (id, by) => beginEdit(id, "mermaid", by),
    setLook: (look, ids = [...selection]) => giveStyle(ids, { look }),
    setSource: diagrams.setSource,
    drawSource: diagrams.drawSource,
    revertEdit,
    drawingOf(id) {
      const o = objectById(id);
      const shown = o?.type === "mermaid" ? diagrams.drawingOf(o) : null;
      if (!shown) return null;
      const [x, y] = toScreen(view, shown.box.x, shown.box.y);
      return { drawing: shown.drawing, box: { x, y, w: shown.box.w * view.zoom, h: shown.box.h * view.zoom } };
    },
    endEdit,
    diagramState(id) {
      const o = objectById(id);
      return o?.type === "mermaid" ? diagrams.look(o).kind : null;
    },
    diagramSettled(id) {
      const o = objectById(id);
      return o?.type === "mermaid" && diagrams.settled(o);
    },
    pictures: images.pictures,
    addPictures: images.addFiles,
    setPictureSettings: images.setSettings,
    getPictureSettings: images.getSettings,
    editImage: (id) => beginEdit(id, "image"),
    setImageFields: images.setFields,
    setImageFit,
    cropImage,
    resetCrop,
    onMessage: images.onMessage,
    destroy() {
      stopFonts();
      tool.finish?.();
      container.removeEventListener("wheel", onWheel);
      keyboard.destroy();
      clipboard.destroy();
      layers.destroy();
      viewListeners.clear();
      stateListeners.clear();
      boardListeners.clear();
      editorListeners.clear();
      targetListeners.clear();
      hintListeners.clear();
      changeListeners.clear();
      userViewListeners.clear();
      nothingToEndListeners.clear();
      images.destroy();
    },
  };
}
