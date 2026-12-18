// What every drawing tool implements, and what the engine gives it.
import type { Board, Op } from "../board";
import type { PenSettings } from "../smoothing";
import type { Style } from "../style";
import type { Measure } from "../text";
import type { View } from "../types";

export type ToolName = "pen" | "line" | "rect" | "ellipse" | "arrow" | "text" | "note" | "eraser";

export interface ToolContext {
  readonly board: Board;
  view(): View;
  style(): Style;
  pen(): PenSettings;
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
}

export interface Point {
  x: number;
  y: number;
}

export interface Tool {
  readonly cursor: string;
  down(p: Point, e: PointerEvent): void;
  /** `points` are the positions since the last move, oldest first; the last is where the pointer is. */
  move(points: Point[], e: PointerEvent): void;
  up(p: Point, e: PointerEvent): void;
  /** The drag ended without a release, such as a lost pointer. */
  cancel(): void;
  /** Draws what the tool is making on the live layer, in canvas units. */
  preview(ctx: CanvasRenderingContext2D): void;
  /** Whether a drag is in progress. */
  busy(): boolean;
  /** Shift was pressed or released. */
  shiftChanged?(shift: boolean): void;
  /** The view panned or zoomed. */
  viewChanged?(): void;
  /** Ends what the tool has open, such as a text being written: before another tool becomes
   * active, before undo and redo, and when the engine goes away. */
  finish?(): void;
  /** The selected colour or width changed. */
  styleChanged?(): void;
}
