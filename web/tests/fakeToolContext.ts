// What the engine gives a tool (tools/tool.ts, `ToolContext`), around the real board, so that
// the tools run in Vitest without a canvas. Changes go through the real Board; the fake counts
// what the tool asked the engine to redraw and keeps the ops it committed or recorded.
import { Selection } from "../src/engine/selection";
import { Board, type Op } from "../src/engine/board";
import { DEFAULT_RECOGNITION } from "../src/engine/recognize";
import { DEFAULT_PEN } from "../src/engine/smoothing";
import { DEFAULT_STYLE, type Style } from "../src/engine/style";
import type { Measure } from "../src/engine/text";
import type { TextConflict } from "../src/engine/tools/textWatch";
import type { Point, Recognition, Tool, ToolContext } from "../src/engine/tools/tool";
import type { BoardObject, View } from "../src/engine/types";

/** Every character is half the font size wide, as in the other tests that measure text. */
export const measure: Measure = (line, size) => line.length * size * 0.5;

export interface FakeToolContext extends ToolContext {
  view: () => View;
  style: () => Style;
  recognition: () => Recognition;
  /** Committed and recorded ops, in order, with how each reached the board. */
  readonly ops: { how: "commit" | "record"; op: Op }[];
  /** How often the tool asked to redraw the scene, the live layer, or the selection. */
  readonly calls: { scene: number; preview: number; selection: number };
  /** What the tool asked the engine to open, in order. */
  readonly opened: string[];
  /** The text conflicts the tool handed over, in order. */
  readonly conflicts: TextConflict[];
  /** The ids of the board's objects, in order. */
  ids(): string[];
  at(id: string): BoardObject | undefined;
}

/** A context whose board holds `objects` as the shared board, at zoom 1 unless `view` says
 * otherwise. */
export function fakeToolContext(objects: BoardObject[] = [], view: View = { x: 0, y: 0, zoom: 1 }): FakeToolContext {
  const board = new Board();
  board.replace(objects);
  let changes = 0;
  const ops: FakeToolContext["ops"] = [];
  const calls = { scene: 0, preview: 0, selection: 0 };
  const opened: string[] = [];
  const conflicts: TextConflict[] = [];
  const writer: Tool = {
    cursor: "text",
    down() {},
    move() {},
    up() {},
    cancel() {},
    preview() {},
    busy: () => false,
    finish() {
      opened.push("finished");
    },
  };
  return {
    board,
    view: () => view,
    style: () => DEFAULT_STYLE,
    pen: () => DEFAULT_PEN,
    recognition: () => ({ on: false, settings: DEFAULT_RECOGNITION }),
    snapTargets: () => ({ boxes: [], grid: () => ({ squares: null, lines: { x: [], y: [] }, reach: 0 }) }),
    changeCount: () => changes,
    commit(op) {
      ops.push({ how: "commit", op });
      if (board.commit(op).length) changes++;
    },
    record(op) {
      ops.push({ how: "record", op });
      if (board.record(op).length) changes++;
    },
    sceneChanged: () => void calls.scene++,
    previewChanged: () => void calls.preview++,
    measure,
    editing: new Set(),
    container: {} as HTMLElement,
    selection: new Selection(),
    selectionChanged: () => void calls.selection++,
    textConflict: (conflict) => void conflicts.push(conflict),
    conflicts,
    openForWriting(type, id) {
      opened.push(`${type} ${id}`);
      return writer;
    },
    openShapeText(id) {
      opened.push(`shape text ${id}`);
      return writer;
    },
    openConnectorText(id, place) {
      opened.push(`${place} of ${id}`);
      return writer;
    },
    lastConnector: () => null,
    offerWords(id) {
      opened.push(`words for ${id}`);
    },
    openFrameName(id) {
      opened.push(`frame name ${id}`);
      return writer;
    },
    used(id) {
      opened.push(`used ${id}`);
    },
    written(id) {
      opened.push(`written ${id}`);
    },
    writtenUntil(p) {
      opened.push(`written until ${p.x} ${p.y}`);
    },
    openLink(href) {
      opened.push(`link ${href}`);
    },
    tick(id, line, place) {
      opened.push(`tick ${id} ${line}`);
      board.tick(id, line, place);
    },
    targetHovered: () => undefined,
    openDiagramEditor(id) {
      opened.push(`diagram ${id}`);
    },
    pictureOf: () => null,
    ops,
    calls,
    opened,
    ids: () => board.objects.map((o) => o.id),
    at: (id) => board.objects.find((o) => o.id === id),
  };
}

/** The pointer event a tool gets; only the modifier keys are read. */
export function pointer(keys: { shiftKey?: boolean; altKey?: boolean; ctrlKey?: boolean; metaKey?: boolean } = {}): PointerEvent {
  return { shiftKey: false, altKey: false, ...keys } as PointerEvent;
}

/** A drag with `tool` through `points`: pressed at the first, a move to each of the others,
 * and released at the last, as the browser reports it. */
export function drag(tool: Tool, points: Point[], keys: { shiftKey?: boolean; altKey?: boolean; ctrlKey?: boolean; metaKey?: boolean } = {}): void {
  const e = pointer(keys);
  tool.down(points[0]!, e);
  for (const p of points.slice(1)) tool.move([p], e);
  tool.up(points[points.length - 1]!, e);
}

/** A 2D context that only counts the calls made on it, for the tools' previews. */
export function countingContext(): { ctx: CanvasRenderingContext2D; calls: string[] } {
  const calls: string[] = [];
  const ctx = new Proxy(
    {},
    {
      get: (_target, name) => (typeof name === "string" && name !== "then" ? () => void calls.push(name) : undefined),
      set: () => true,
    },
  ) as CanvasRenderingContext2D;
  return { ctx, calls };
}

export const box = (id: string, x: number, y: number, w = 100, h = 100): BoardObject => ({ id, type: "shape", shape: "rect", x, y, w, h, color: "#000", width: 2 });
export const segment = (id: string, x1: number, y1: number, x2: number, y2: number): BoardObject => ({ id, type: "connector", x1, y1, x2, y2, color: "#000", width: 2 });
