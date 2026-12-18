// The canvas engine: two stacked canvases, the view, the board, the tools and the input.
// Plain TypeScript; the Svelte UI uses it only through the Engine interface (ADR-6HK9Y68F).
import { applyOp, Board, placesOf, type Change, type Op } from "./board";
import { copiesAt, fromHtml, toClipboard } from "./clipboard";
import { followUps, touchedIds } from "./connectors";
import { newId } from "./ids";
import { clampZoom, panBy, toCanvas, wheelPixels, wheelZoomFactor, zoomAt, zoomTo } from "./camera";
import { drawObject } from "./render";
import { DEFAULT_PEN, type PenSettings } from "./smoothing";
import { COLORS, DEFAULT_STYLE, NOTE_COLORS, textSizeFor, WIDTHS, type Style } from "./style";
import { fontFor, type Measure } from "./text";
import { EraserTool } from "./tools/eraser";
import { drawSelection } from "./tools/handles";
import { NoteTool } from "./tools/note";
import { PenTool } from "./tools/pen";
import { SelectTool } from "./tools/select";
import { ShapeTool } from "./tools/shape";
import { TextTool } from "./tools/text";
import { boundsOf } from "./transform";
import { drawPng, toSvg, type Ascent, type Background } from "./export";
import type { Point, Tool, ToolContext, ToolName } from "./tools/tool";
import type { BoardObject, View } from "./types";

export interface EngineState {
  tool: ToolName;
  color: string;
  width: number;
  /** The colour of new notes, and of the note that is open. */
  noteColor: string;
  canUndo: boolean;
  canRedo: boolean;
  /** How many objects are selected, and whether all of them are notes. */
  selection: { count: number; onlyNotes: boolean };
}

export interface Engine {
  /** Changes the pen settings; they apply from the next stroke on. */
  setSettings(settings: Partial<PenSettings>): void;
  getSettings(): PenSettings;
  setTool(tool: ToolName): void;
  /** One of the values of COLORS, or of NOTE_COLORS for notes; other values are ignored. */
  setColor(color: string): void;
  /** One of the values of WIDTHS; other values are ignored. */
  setWidth(width: number): void;
  undo(): void;
  redo(): void;
  /** Sets the zoom back to 100% around the centre of the window. */
  resetZoom(): void;
  /** Calls `listener` now and whenever the view changes. Returns a function to stop. */
  onViewChange(listener: (view: View) => void): () => void;
  /** Calls `listener` now and whenever the tool, the style or what can be undone changes. */
  onStateChange(listener: (state: EngineState) => void): () => void;
  /** A copy of the objects on the board, in drawing order. */
  getObjects(): BoardObject[];
  /** The ids of the selected objects, in drawing order. */
  getSelection(): string[];
  /** Puts `objects` in place of the board, with nothing selected and an empty history
   * (board-files spec, "Open a file"). */
  load(objects: BoardObject[]): void;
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
  /** An image of the selected objects, or of the whole board when nothing is selected, after
   * finishing an open text or note; null when there is nothing to export (board-export spec). */
  exportImage(format: "png" | "svg", background: Background): Promise<Blob> | null;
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
  r: "rect",
  o: "ellipse",
  a: "arrow",
  t: "text",
  n: "note",
  e: "eraser",
};

type Gesture =
  | { kind: "none" }
  | { kind: "tool"; pointerId: number }
  | { kind: "pan"; pointerId: number; lastX: number; lastY: number };

export function createEngine(container: HTMLElement, settings: Partial<PenSettings> = {}): Engine {
  let pen: PenSettings = { ...DEFAULT_PEN, ...settings };
  let style: Style = { ...DEFAULT_STYLE };
  let view: View = { x: 0, y: 0, zoom: 1 };
  const board = new Board();
  const editing = new Set<string>();
  const selection = new Set<string>();
  const viewListeners = new Set<(view: View) => void>();
  const stateListeners = new Set<(state: EngineState) => void>();
  const boardListeners = new Set<() => void>();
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
  const measure: Measure = (line, size) => {
    const font = fontFor(size);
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

  const context: ToolContext = {
    board,
    view: () => view,
    style: () => style,
    pen: () => pen,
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
  };
  const textTool = new TextTool(context);
  const noteTool = new NoteTool(context);
  const tools: Record<ToolName, Tool> = {
    select: new SelectTool(context, false),
    lasso: new SelectTool(context, true),
    pen: new PenTool(context),
    line: new ShapeTool(context, "line"),
    rect: new ShapeTool(context, "rect"),
    ellipse: new ShapeTool(context, "ellipse"),
    arrow: new ShapeTool(context, "arrow"),
    text: textTool,
    note: noteTool,
    eraser: new EraserTool(context),
  };
  let toolName: ToolName = "pen";
  let tool: Tool = tools.pen;

  function setTool(name: ToolName): void {
    if (!(name in tools) || name === toolName) return;
    if (gesture.kind === "tool") return;
    tool.finish?.();
    toolName = name;
    tool = tools[name];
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
    const { color, width, noteColor } = style;
    const selected = board.objects.filter((o) => selection.has(o.id));
    return {
      tool: toolName,
      color,
      width,
      noteColor,
      canUndo: board.canUndo,
      canRedo: board.canRedo,
      selection: { count: selected.length, onlyNotes: selected.length > 0 && selected.every((o) => o.type === "note") },
    };
  }

  /** Records `op`, already applied, together with the changes that keep connectors stuck to
   * what it changed, as one step (connectors and undo-history specs). */
  function recordWithFollowUps(op: Op): void {
    const follow = followUps(board.objects, touchedIds(op), measure);
    if (follow.length) {
      const update: Op = { kind: "update", items: follow };
      applyOp(board.objects, update);
      op = { kind: "batch", ops: [op, update] };
    }
    board.record(op);
    boardChanged();
    notifyBoard();
  }

  function notifyBoard(): void {
    for (const listener of boardListeners) listener();
  }

  /** After a change to the board: drop selected ids that are gone, redraw, report. */
  function boardChanged(): void {
    const present = new Set(board.objects.map((o) => o.id));
    for (const id of selection) if (!present.has(id)) selection.delete(id);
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
    for (const o of board.objects) selection.add(o.id);
    context.selectionChanged();
  }

  /** Changes the selected objects with `change`, as one step (drawing-style spec, "Style
   * applies to the selection"). */
  function restyle(change: (o: BoardObject) => BoardObject): void {
    if (selection.size === 0 || gesture.kind !== "none") return;
    const items: Change[] = [];
    for (const before of board.objects) {
      if (!selection.has(before.id)) continue;
      const after = change(before);
      if (JSON.stringify(after) !== JSON.stringify(before)) items.push({ before, after });
    }
    if (items.length) context.commit({ kind: "update", items });
  }

  function deleteSelection(): void {
    if (selection.size === 0) return;
    context.commit({ kind: "remove", items: placesOf(board.objects, selection) });
  }

  function emitState(): void {
    const current = state();
    for (const listener of stateListeners) listener(current);
  }

  function undo(): void {
    if (gesture.kind === "tool") return;
    tool.finish?.();
    const changed = board.undo();
    boardChanged();
    if (changed) notifyBoard();
  }

  function redo(): void {
    if (gesture.kind === "tool") return;
    tool.finish?.();
    const changed = board.redo();
    boardChanged();
    if (changed) notifyBoard();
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
    if (sceneDirty) {
      sceneDirty = false;
      prepare(sceneCtx);
      for (const object of board.objects) {
        // An object being written in a field: a text is left out, a note drawn without its text.
        if (!editing.has(object.id)) drawObject(sceneCtx, object, measure);
        else if (object.type === "note") drawObject(sceneCtx, object, measure, true);
      }
    }
    if (liveDirty) {
      liveDirty = false;
      prepare(liveCtx);
      tool.preview(liveCtx);
      drawSelection(liveCtx, board.objects, selection, measure, view.zoom);
    }
  }

  /** Clears the context and maps canvas units to device pixels for the current view. */
  function prepare(ctx: CanvasRenderingContext2D): void {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    const scale = dpr * view.zoom;
    ctx.setTransform(scale, 0, 0, scale, -view.x * scale, -view.y * scale);
  }

  function setView(next: View): void {
    view = next;
    sceneDirty = liveDirty = true;
    schedule();
    tool.viewChanged?.();
    for (const listener of viewListeners) listener(view);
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
      setView(panBy(view, dx, dy));
      return;
    }
    // Coalesced events hold the positions the browser merged into this one event.
    const events = typeof e.getCoalescedEvents === "function" ? e.getCoalescedEvents() : [];
    tool.move((events.length ? events : [e]).map(canvasPoint), e);
  }

  function onPointerUp(e: PointerEvent): void {
    if (gesture.kind === "none" || e.pointerId !== gesture.pointerId) return;
    const ended = gesture;
    gesture = { kind: "none" };
    if (ended.kind === "tool") {
      if (e.type === "pointercancel") tool.cancel();
      else tool.up(canvasPoint(e), e);
    }
    updateCursor();
  }

  function onWheel(e: WheelEvent): void {
    // Also stops Ctrl+wheel from zooming the page; the listener is not passive for this.
    e.preventDefault();
    const pixels = wheelPixels(e.deltaY, e.deltaMode, height);
    if (pixels === 0) return;
    setView(zoomAt(view, ...screenPoint(e), wheelZoomFactor(pixels)));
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

  /** Writes the selection to the clipboard of `e`; false when there is nothing to copy. */
  function copy(e: ClipboardEvent): boolean {
    if (notForBoard(e.target) || !e.clipboardData || selection.size === 0 || gesture.kind !== "none") return false;
    const { text, html } = toClipboard(selectedObjects());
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

  function onPaste(e: ClipboardEvent): void {
    // A field takes the paste itself (spec: "Paste while writing").
    if (notForBoard(e.target) || !e.clipboardData || gesture.kind !== "none") return;
    const [sx, sy] = pointer ?? [width / 2, height / 2];
    const [x, y] = toCanvas(view, sx, sy);
    const objects = fromHtml(e.clipboardData.getData("text/html"));
    let added: BoardObject[];
    if (objects) {
      added = copiesAt(objects, x, y, measure);
    } else {
      const text = e.clipboardData.getData("text/plain").replace(/\r\n?/g, "\n").replace(/\s+$/, "");
      if (!text.trim()) return;
      added = [{ id: newId(), type: "text", x, y, text, size: textSizeFor(style.width), color: style.color }];
    }
    e.preventDefault();
    setTool("select");
    const start = board.objects.length;
    context.commit({ kind: "add", items: added.map((object, i) => ({ object, index: start + i })) });
    selection.clear();
    for (const o of added) selection.add(o.id);
    context.selectionChanged();
  }

  function setAlt(alt: boolean): void {
    if (alt === altDown) return;
    altDown = alt;
    tool.altChanged?.(alt);
    updateCursor();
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
    const key = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && !e.altKey) {
      // Ctrl on Windows and Linux, Command on macOS (undo-history spec).
      if (key === "z" && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if ((key === "z" && e.shiftKey) || (key === "y" && !e.shiftKey)) {
        e.preventDefault();
        redo();
      } else if (key === "a" && !e.shiftKey && gesture.kind === "none") {
        e.preventDefault();
        selectAll();
      }
      return;
    }
    if (e.altKey || e.ctrlKey || e.metaKey || gesture.kind !== "none") return;
    if (e.key === "Escape") {
      clearSelection();
      return;
    }
    if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      deleteSelection();
      return;
    }
    const name = TOOL_KEYS[key];
    if (name) {
      e.preventDefault();
      setTool(name);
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
    setTool,
    setColor(color) {
      // The two lists share no value, so the colour says which one it is.
      if (NOTE_COLORS.some((c) => c.value === color)) {
        restyle((o) => (o.type === "note" ? { ...o, color } : o));
        if (color === style.noteColor) return;
        style = { ...style, noteColor: color };
      } else {
        if (!COLORS.some((c) => c.value === color)) return;
        restyle((o) => (o.type === "note" ? o : { ...o, color }));
        if (color === style.color) return;
        style = { ...style, color };
      }
      tool.styleChanged?.();
      emitState();
    },
    setWidth(next) {
      if (!WIDTHS.some((w) => w.value === next)) return;
      restyle((o) => {
        if (o.type === "note") return o;
        if (o.type === "text") return { ...o, size: textSizeFor(next) };
        return { ...o, width: next };
      });
      if (next === style.width) return;
      style = { ...style, width: next };
      tool.styleChanged?.();
      emitState();
    },
    undo,
    redo,
    resetZoom() {
      setView(zoomTo(view, width / 2, height / 2, 1));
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
    getSelection() {
      return board.objects.filter((o) => selection.has(o.id)).map((o) => o.id);
    },
    load(objects) {
      tool.finish?.();
      board.replace(structuredClone(objects));
      selection.clear();
      boardChanged();
      notifyBoard();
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
    },
    busy() {
      return gesture.kind !== "none";
    },
    onBoardChange(listener) {
      boardListeners.add(listener);
      return () => boardListeners.delete(listener);
    },
    exportImage(format, background) {
      if (gesture.kind === "none") tool.finish?.();
      const objects = selection.size ? board.objects.filter((o) => selection.has(o.id)) : board.objects;
      if (objects.length === 0) return null;
      if (format === "svg") {
        const svg = toSvg(objects, measure, ascent, background)!;
        return Promise.resolve(new Blob([svg], { type: "image/svg+xml" }));
      }
      const canvas = drawPng(objects, measure, background)!;
      return new Promise((resolve, reject) =>
        canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("The browser could not draw the image."))), "image/png"),
      );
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
    },
  };
}
