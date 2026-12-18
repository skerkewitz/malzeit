// The canvas engine: two stacked canvases, the view, the strokes, and the mouse input.
// Plain TypeScript; the Svelte UI uses it only through the Engine interface (ADR-6HK9Y68F).
import { panBy, toCanvas, wheelPixels, wheelZoomFactor, zoomAt, zoomTo } from "./camera";
import { isDot, traceCurve } from "./curve";
import { newId } from "./ids";
import { DEFAULT_PEN, StrokeBuilder, type PenSettings } from "./smoothing";
import type { Stroke, View } from "./types";

export interface Engine {
  /** Changes the pen settings; they apply from the next stroke on. */
  setSettings(settings: Partial<PenSettings>): void;
  getSettings(): PenSettings;
  /** Sets the zoom back to 100% around the centre of the window. */
  resetZoom(): void;
  /** Calls `listener` now and whenever the view changes. Returns a function to stop. */
  onViewChange(listener: (view: View) => void): () => void;
  destroy(): void;
}

const STROKE_COLOR = "#000";

type Gesture =
  | { kind: "none" }
  | { kind: "draw"; pointerId: number; builder: StrokeBuilder; width: number }
  | { kind: "pan"; pointerId: number; lastX: number; lastY: number };

export function createEngine(container: HTMLElement, settings: Partial<PenSettings> = {}): Engine {
  let pen: PenSettings = { ...DEFAULT_PEN, ...settings };
  let view: View = { x: 0, y: 0, zoom: 1 };
  const strokes: Stroke[] = [];
  const listeners = new Set<(view: View) => void>();
  let gesture: Gesture = { kind: "none" };
  let spaceDown = false;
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
  live.style.cursor = "crosshair";
  container.append(scene, live);
  const sceneCtx = scene.getContext("2d")!;
  // desynchronized lowers the delay between drawing and the screen where browsers support it.
  const liveCtx = (live.getContext("2d", { desynchronized: true }) ?? live.getContext("2d"))!;

  function makeCanvas(): HTMLCanvasElement {
    const canvas = document.createElement("canvas");
    Object.assign(canvas.style, { position: "absolute", inset: "0", width: "100%", height: "100%", display: "block" });
    return canvas;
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

  function render(): void {
    frame = 0;
    if (sceneDirty) {
      sceneDirty = false;
      prepare(sceneCtx);
      for (const stroke of strokes) drawStroke(sceneCtx, stroke.points, stroke.width, stroke.color);
    }
    if (liveDirty) {
      liveDirty = false;
      prepare(liveCtx);
      if (gesture.kind === "draw") drawStroke(liveCtx, gesture.builder.preview(), gesture.width, STROKE_COLOR);
    }
  }

  /** Clears the context and maps canvas units to device pixels for the current view. */
  function prepare(ctx: CanvasRenderingContext2D): void {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    const scale = dpr * view.zoom;
    ctx.setTransform(scale, 0, 0, scale, -view.x * scale, -view.y * scale);
  }

  function drawStroke(ctx: CanvasRenderingContext2D, points: number[], lineWidth: number, color: string): void {
    ctx.beginPath();
    if (isDot(points)) {
      ctx.arc(points[0], points[1], lineWidth / 2, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      return;
    }
    traceCurve(ctx, points);
    ctx.lineWidth = lineWidth;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = color;
    ctx.stroke();
  }

  function setView(next: View): void {
    view = next;
    sceneDirty = liveDirty = true;
    schedule();
    for (const listener of listeners) listener(view);
  }

  // --- input --------------------------------------------------------------------------

  function screenPoint(e: PointerEvent | WheelEvent): [number, number] {
    return [e.clientX - left, e.clientY - top];
  }

  function onPointerDown(e: PointerEvent): void {
    if (gesture.kind !== "none") return;
    const pan = e.button === 1 || (e.button === 0 && spaceDown);
    if (!pan && e.button !== 0) return;
    e.preventDefault();
    live.setPointerCapture(e.pointerId);
    const [sx, sy] = screenPoint(e);
    if (pan) {
      gesture = { kind: "pan", pointerId: e.pointerId, lastX: sx, lastY: sy };
      live.style.cursor = "grabbing";
      return;
    }
    const [x, y] = toCanvas(view, sx, sy);
    gesture = { kind: "draw", pointerId: e.pointerId, builder: new StrokeBuilder(x, y, pen, view.zoom), width: pen.width };
    liveDirty = true;
    schedule();
  }

  function onPointerMove(e: PointerEvent): void {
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
    for (const event of events.length ? events : [e]) {
      const [x, y] = toCanvas(view, ...screenPoint(event));
      gesture.builder.add(x, y);
    }
    liveDirty = true;
    schedule();
  }

  function onPointerUp(e: PointerEvent): void {
    if (gesture.kind === "none" || e.pointerId !== gesture.pointerId) return;
    if (gesture.kind === "draw") {
      strokes.push({ id: newId(), type: "stroke", points: gesture.builder.finish(), width: gesture.width, color: STROKE_COLOR });
      sceneDirty = true;
    }
    gesture = { kind: "none" };
    live.style.cursor = spaceDown ? "grab" : "crosshair";
    liveDirty = true;
    schedule();
  }

  function onWheel(e: WheelEvent): void {
    // Also stops Ctrl+wheel from zooming the page; the listener is not passive for this.
    e.preventDefault();
    const pixels = wheelPixels(e.deltaY, e.deltaMode, height);
    if (pixels === 0) return;
    setView(zoomAt(view, ...screenPoint(e), wheelZoomFactor(pixels)));
  }

  function isTextField(target: EventTarget | null): boolean {
    if (!(target instanceof HTMLElement)) return false;
    if (target.isContentEditable || target instanceof HTMLTextAreaElement) return true;
    return target instanceof HTMLInputElement && !["range", "checkbox", "radio", "button"].includes(target.type);
  }

  function onKeyDown(e: KeyboardEvent): void {
    if (e.code !== "Space" || isTextField(e.target)) return;
    e.preventDefault();
    if (!spaceDown) {
      spaceDown = true;
      if (gesture.kind === "none") live.style.cursor = "grab";
    }
  }

  function onKeyUp(e: KeyboardEvent): void {
    if (e.code !== "Space") return;
    spaceDown = false;
    if (gesture.kind === "none") live.style.cursor = "crosshair";
  }

  function onBlur(): void {
    spaceDown = false;
    if (gesture.kind === "none") live.style.cursor = "crosshair";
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
  live.addEventListener("wheel", onWheel, { passive: false });
  live.addEventListener("contextmenu", preventDefault);
  live.addEventListener("mousedown", onMouseDown);
  live.addEventListener("auxclick", preventDefault);
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", onBlur);
  const observer = new ResizeObserver(resize);
  observer.observe(container);
  // The device pixel ratio changes with the browser's zoom and when the window moves to
  // another screen; the container's size does not always change with it.
  window.addEventListener("resize", resize);
  resize();

  return {
    setSettings(next) {
      pen = { ...pen, ...next };
    },
    getSettings() {
      return { ...pen };
    },
    resetZoom() {
      setView(zoomTo(view, width / 2, height / 2, 1));
    },
    onViewChange(listener) {
      listeners.add(listener);
      listener(view);
      return () => listeners.delete(listener);
    },
    destroy() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      scene.remove();
      live.remove();
      listeners.clear();
    },
  };
}
