// What every drawing tool implements, and what the engine gives it.
import type { StyleChanges } from "../commands";
import type { Selection } from "../selection";
import type { Board, Op } from "../board";
import type { RecognitionSettings } from "../recognize";
import type { PenSettings } from "../smoothing";
import type { SnapTargets } from "../snap";
import type { Style } from "../style";
import type { Box } from "../box";
import type { Measure } from "../text";
import type { BoardObject, ConnectorObject, ImageObject, TextPlace, View } from "../types";
import type { Frame } from "./handles";
import type { KeyHint } from "./keyHints";
import type { TextConflict } from "./textWatch";

export type ToolName = "select" | "lasso" | "pen" | "highlighter" | "line" | "shape" | "arrow" | "text" | "note" | "frame" | "eraser" | "laser";

export interface Recognition {
  /** Live recognition is switched on: the pen turns a stroke into a shape when the button
   * comes up. */
  on: boolean;
  settings: RecognitionSettings;
}

export interface ToolContext {
  readonly board: Board;
  view(): View;
  style(): Style;
  pen(): PenSettings;
  recognition(): Recognition;
  /** What the objects `moving`, or a new object for none, snap to now (layout spec). For
   * frames, withGridAround (snap.ts) says which grid counts. */
  snapTargets(moving: ReadonlySet<string>): SnapTargets;
  /** Counts the user's own changes to the board, undo and redo included, not others'. */
  changeCount(): number;
  /** Applies a new change to the board and records it for undo. */
  commit(op: Op): void;
  /** Records a change a tool has already applied to `board.objects`. */
  record(op: Op): void;
  /** The board's objects changed without an op (yet); redraw the scene. */
  sceneChanged(): void;
  /** Redraw the live layer, where the tool's preview is. */
  previewChanged(): void;
  measure: Measure;
  /** Objects being written in a field: the scene leaves out a text, and a note's text. */
  readonly editing: Set<string>;
  /** The element the canvases are in, for the text field. */
  readonly container: HTMLElement;
  /** The ids of the selected objects; tools change it and then call selectionChanged. */
  readonly selection: Selection;
  selectionChanged(): void;
  /** Opens the text or note `id` for writing with the text or note tool's field, while the
   * active tool stays; returns that tool, which then owns the open field. */
  openForWriting(type: "text" | "note", id: string): Tool;
  /** Opens the text of the shape `id` for writing, while the active tool stays; returns the
   * tool that owns the open field (shape-text spec). */
  openShapeText(id: string): Tool;
  /** Opens the text of the connector `id` at `place` for writing, while the active tool stays
   * (connector-text spec). */
  openConnectorText(id: string, place: TextPlace): Tool;
  /** The arrow `id` was just drawn between two objects: the UI offers words for it (connector-text
   * spec, "Words for a new arrow"). */
  offerWords(id: string): void;
  /** The connector the user drew last on this page visit, as it looks now or last looked, or null
   * (connect-from-dots spec). */
  lastConnector(): ConnectorObject | null;
  /** Opens the name of the frame `id` for writing, while the active tool stays (frames spec). */
  openFrameName(id: string): Tool;
  /** A text the user finished would replace someone else's: the UI asks which to keep
   * (shared-board spec, "Asked before a text is replaced"). */
  textConflict(conflict: TextConflict): void;
  /** Opens the checked address `href` in a new tab that cannot reach this page, or shows the object on the board it leads to. */
  openLink(href: string): void;
  /** Ticks or unticks the box on line `line` of the text of the object `id`, of a connector the one at
   * `place`, as one change. */
  tick(id: string, line: number, place?: TextPlace): void;
  /** The pointer rests on `target`, or on nothing that a click with a key acts on. */
  targetHovered(target: TextTarget | CornerTarget | null): void;
  /** The active tool did what it was picked for: it made or wrote the object `id`, or null when it
   * only selected. Goes back to Select, with that object alone selected, unless the user keeps the
   * tool (tool-selection spec, "Back to Select after use"). */
  used(id: string | null): void;
  /** Escape, or Enter in a field of one line, ended writing in the object `id`, whichever tool opened it: it
   * is selected if it is still on the board, unless the user keeps a tool that selects nothing (selection
   * spec, "What is selected after writing"). */
  written(id: string): void;
  /** A press at `p` on the board ended writing with the active tool, which made or changed something. Goes
   * back to Select as `used` does, with what a click there selects. */
  writtenUntil(p: Point): void;
  /** Asks the UI to open the editor of the diagram `id` (mermaid-diagrams and mindmap-editor
   * specs), after a double-click at `at` on the board. */
  openDiagramEditor(id: string, at?: Point): void;
  /** The decoded picture of the image `o`, or null while there is none. */
  pictureOf(o: ImageObject): CanvasImageSource | null;
}

/** What Ctrl+click or Cmd+click acts on in a formatted text, with its box on the board: a link, `to` being the name of the object on the board it leads to or null when that is not there,
 * which it opens, or a box of a checklist, which it ticks (ADR-6HX080GS). */
export type TextTarget = { kind: "link"; href: string; box: Box; to?: string | null } | { kind: "check"; id: string; place: TextPlace; line: number; checked: boolean; box: Box };

/** A corner of the selected polygon, which Alt+click switches between sharp and smooth, with the box of its handle on
 * the board; `removable`: a double-click takes it away. */
export interface CornerTarget {
  kind: "corner";
  smooth: boolean;
  removable: boolean;
  box: Box;
}

export interface Point {
  x: number;
  y: number;
}

/** The keys that change what a press does. Ctrl is Command on macOS. */
export interface Held {
  shift: boolean;
  ctrl: boolean;
  alt?: boolean;
}

export const NONE_HELD: Held = { shift: false, ctrl: false };

/** What a drag reads of a pointer event besides its place. */
export type HeldKeys = Pick<PointerEvent, "shiftKey" | "ctrlKey" | "metaKey"> & { readonly altKey?: boolean };

/** Whether the user holds Ctrl, or Command on macOS, to place something freely (layout spec). */
export function placesFreely(e: HeldKeys): boolean {
  return e.ctrlKey || e.metaKey;
}

/** The keys held during `e`. */
export const heldBy = (e: HeldKeys): Held => ({ shift: e.shiftKey, ctrl: placesFreely(e), alt: e.altKey === true });

/** What a drawing made click by click takes before the board does. */
export type DrawingKey = "enter" | "escape" | "backspace" | "undo" | "redo";

export interface Tool {
  /** The pointer over the canvas; read again after hover, Shift and Alt changes. */
  readonly cursor: string;
  down(p: Point, e: PointerEvent): void;
  /** `points` are the positions since the last move, oldest first; the last is where the pointer is. */
  move(points: Point[], e: HeldKeys): void;
  /** Its drags read Shift, Ctrl or Alt: when one goes down or up while the pointer rests, the engine moves the
   * drag to its present place again. Not for a tool that adds something with every move, such as the pen. */
  readonly readsKeys?: true;
  up(p: Point, e: PointerEvent): void;
  /** The drag ended without a release, such as a lost pointer. */
  cancel(): void;
  /** Escape gave the drag up: forgets it, and records nothing. The engine then puts the board, the selection
   * and the view back as they were at the press. Without it `cancel` does that. */
  giveUp?(): void;
  /** Whether giving up the present drag makes a difference, so that the hint bar names Escape;
   * without it every drag does. */
  givesUp?(): boolean;
  /** What it is making mixes with the board as ink on paper (highlighter spec): the preview then lies on a layer of
   * its own that does. */
  readonly multiplies?: true;
  /** Draws what the tool is making on the live layer, in canvas units. */
  preview(ctx: CanvasRenderingContext2D): void;
  /** What the tool is making that is not on the board yet, such as a stroke being drawn, for
   * the others in a room to see. */
  previewObjects?(): BoardObject[];
  /** Whether a drag is in progress. */
  busy(): boolean;
  /** Whether something is begun that goes on without a drag, such as a polygon with corners set. */
  begun?(): boolean;
  /** Alt was pressed or released. */
  altChanged?(alt: boolean): void;
  /** The pointer is at `p` over the canvas without a button pressed, with these keys `held`: after
   * it moved, after a release and after a key. */
  hover?(p: Point, held: Held): void;
  /** The handle of the selection that is under the pointer or dragged, which shows larger. */
  hotHandle?(): Point | null;
  /** The selection border while it is rotated, which turns with it. */
  turningFrame?(): Frame | null;
  /** `o`, which is dragged, with the frame and the place in the drawing order it would have if it were
   * let go now. */
  landed?(o: BoardObject): BoardObject;
  /** What a press would remove, which the scene shows faint. */
  fading?(): ReadonlySet<string>;
  /** The pointer left the canvas, or another tool becomes active. */
  leave?(): void;
  /** A double-click on the canvas. */
  doubleClick?(p: Point): void;
  /** The view panned or zoomed. */
  viewChanged?(): void;
  /** Ends what the tool has open, such as a text being written: before another tool becomes
   * active, before undo and redo, and when the engine goes away. */
  finish?(): void;
  /** Takes a key, or undo or redo, while something is drawn click by click; false leaves it to the
   * board. */
  takesKey?(key: DrawingKey): boolean;
  /** The keys that change what is going on now, and what each does; none while nothing is (key-hints spec). A
   * key that is read during a drag belongs in here. */
  hints?(): KeyHint[];
  /** The selected colour or width changed. */
  styleChanged?(changes: StyleChanges): void;
}
