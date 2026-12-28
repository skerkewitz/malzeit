// The overview map (overview-map spec): the whole board small in one box of the page, and the view on it as a
// rectangle. The picture is drawn late and never during a drag, and only the rectangle moves with the view.
import type { Box } from "./box";
import { drawObjects } from "./fades";
import type { CanvasSize } from "./layers";
import { definitionOf } from "./objects";
import { FRAME_TEXT_COLOR } from "./objects/frame";
import { lineLeft, type DiagramLook, type Paint, type Painter, type TextBlock, type TextRun } from "./painter";
import type { Seg } from "./path";
import { CanvasPainter, type PictureLook } from "./render";
import { fontFor, LINE_HEIGHT, type Measure } from "./text";
import { boundsOf } from "./transform";
import type { BoardObject, FrameObject, View } from "./types";

/** How long after a change the picture is drawn, in ms, and at least how many times as long as drawing it took:
 * where a room changes a large board all the time, the picture takes a small share of the time. */
const DELAY = 300;
const REST = 10;

/** The space between the objects and the map's edge, and the least side of the rectangle, in pixels. */
const MARGIN = 6;
const LEAST = 8;

/** Lines and the bars that stand for text are at least as visible as this, in pixels. */
const LEAST_LINE = 0.5;
/** A letter is about half as wide as its font is high. */
const LETTER = 0.5;
const TEXT_SHADE = 0.45;

/** The names of frames, in pixels: their font, the space around them, and how many letters say something. */
const LABEL = { size: 10, pad: 3, letters: 4 };

interface Size {
  w: number;
  h: number;
}

/** Where the board is on the map: canvas point p is at (p - (x, y)) * zoom. */
export type Scale = View;

/** The part of the canvas the map shows: all of `content`, and at least one window at 100%. */
export function shownArea(content: Box | null, window: Size): Box {
  const { x, y, w, h } = content ?? { x: 0, y: 0, ...window };
  const area = { w: Math.max(w, window.w), h: Math.max(h, window.h) };
  return { x: x + (w - area.w) / 2, y: y + (h - area.h) / 2, ...area };
}

/** `area` as large as it fits into `map`, in the middle. */
export function scaleFor(area: Box, map: Size): Scale {
  const zoom = Math.max(1e-6, Math.min((map.w - 2 * MARGIN) / area.w, (map.h - 2 * MARGIN) / area.h));
  return { zoom, x: area.x + area.w / 2 - map.w / 2 / zoom, y: area.y + area.h / 2 - map.h / 2 / zoom };
}

/** Where the view is on the map, also outside it. */
export function viewOn(scale: Scale, view: View, window: Size): Box {
  return { x: (view.x - scale.x) * scale.zoom, y: (view.y - scale.y) * scale.zoom, w: (window.w / view.zoom) * scale.zoom, h: (window.h / view.zoom) * scale.zoom };
}

/** `box` cut off at the edges of `map`, and large enough to be seen: one outside it is at the edge nearest to it. */
export function cutTo(box: Box, map: Size): Box {
  const along = (at: number, length: number, room: number): [number, number] => {
    const start = Math.max(0, Math.min(at, room - LEAST));
    return [start, Math.max(Math.min(at + length, room), start + LEAST) - start];
  };
  const [x, w] = along(box.x, box.w, map.w);
  const [y, h] = along(box.y, box.h, map.h);
  return { x, y, w, h };
}

/** What stands for the name of a frame `width` pixels wide on the map: all of it, its start, or null where too little
 * of it could be read. */
export function labelIn(name: string, width: number, measure: (text: string) => number): string | null {
  if (measure(name) <= width) return name;
  for (let length = name.length - 1; length >= LABEL.letters; length--) {
    const cut = `${name.slice(0, length).trimEnd()}…`;
    if (measure(cut) <= width) return cut;
  }
  return null;
}

/** Draws objects so small that their lines and texts would be lost: lines stay visible, and text is a bar. */
class SmallPainter extends CanvasPainter {
  override path(segs: readonly Seg[], { fill, evenOdd, line }: Paint): void {
    super.path(segs, { ...(fill && { fill }), ...(evenOdd && { evenOdd }), ...(line && { line: { color: line.color, width: Math.max(line.width, LEAST_LINE * this.pixel) } }) });
  }

  override dot(x: number, y: number, radius: number, color: string): void {
    super.dot(x, y, Math.max(radius, LEAST_LINE * this.pixel), color);
  }

  override faded(opacity: number, _box: Box, draw: (painter: Painter) => void): void {
    this.shaded(opacity, () => draw(this));
  }

  override paper({ x, y, w, h }: Box, color: string): void {
    this.ctx.fillStyle = color;
    this.ctx.fillRect(x, y, w, h);
  }

  /** Too small to be seen, and the map is to be quick (overview-map spec). */
  override shadows(): void {}

  override text(block: TextBlock): void {
    const { lines, top, size, color } = block;
    this.shaded(TEXT_SHADE, () =>
      lines.forEach((line, i) => {
        const w = line.length * size * LETTER;
        this.bar(lineLeft(block, w), top + i * size * LINE_HEIGHT, w, size, color);
      }),
    );
  }

  override runs(runs: readonly TextRun[], color: string): void {
    this.shaded(TEXT_SHADE, () => runs.forEach((run) => this.bar(run.x, run.top, run.text.length * run.size * LETTER, run.size, run.color ?? color)));
  }

  private bar(x: number, top: number, w: number, size: number, color: string): void {
    this.ctx.fillStyle = color;
    this.ctx.fillRect(x, top + 0.3 * size, w, Math.max(0.7 * size, LEAST_LINE * this.pixel));
  }

  private shaded(opacity: number, draw: () => void): void {
    const before = this.ctx.globalAlpha;
    this.ctx.globalAlpha = before * opacity;
    draw();
    this.ctx.globalAlpha = before;
  }
}

export interface OverviewContext {
  /** All objects, in drawing order; nobody changes the list here. */
  objects(): BoardObject[];
  measure: Measure;
  view(): View;
  /** The size of the board's canvas, the same object all the time. */
  size: Readonly<CanvasSize>;
  diagram: DiagramLook;
  picture: PictureLook;
  /** Whether something is being dragged, on the map too: then the picture waits. */
  dragging(): boolean;
  /** Begins a drag of the view with the pointer `pointerId` at `at` on the map; false while another one goes on. */
  begin(pointerId: number, at: readonly [number, number]): boolean;
  /** Whether that drag goes on: Escape gives it up. */
  going(): boolean;
  /** The pointer of the drag is at `at`; whether that is further than a click. */
  moved(at: readonly [number, number]): boolean;
  /** Brings the canvas point (x, y) to the middle of the window. */
  goTo(x: number, y: number): void;
  end(): void;
}

/** What the overview map shows, for the browser tests, which compare no pictures. */
export interface OverviewState {
  /** Where the board is on the map. */
  scale: Scale;
  /** The rectangle of the view. */
  view: Box;
  /** The names of frames as they show, and how many objects the picture has. */
  labels: string[];
  objects: number;
  /** How often the picture was drawn. */
  drawn: number;
}

export interface Overview {
  /** The objects, or how they look, changed. */
  changed(): void;
  /** The view or the window may have changed: puts the rectangle in its place. */
  viewChanged(): void;
  state(): OverviewState;
  destroy(): void;
}

/** Puts the map into `container`, whose size stays the same. */
export function createOverview(container: HTMLElement, context: OverviewContext): Overview {
  const { size, measure } = context;
  const canvas = document.createElement("canvas");
  Object.assign(canvas.style, { position: "absolute", inset: "0", width: "100%", height: "100%", display: "block", touchAction: "none" });
  const frame = document.createElement("div");
  frame.className = "view";
  Object.assign(frame.style, { position: "absolute", left: "0", top: "0", boxSizing: "border-box", pointerEvents: "none" });
  container.append(canvas, frame);
  const ctx = canvas.getContext("2d")!;
  const map: Size = { w: container.clientWidth, h: container.clientHeight };

  let scale: Scale = { x: 0, y: 0, zoom: 1 };
  let labels: string[] = [];
  let objects = 0;
  let drawn = 0;
  let took = 0;
  /** The window the picture was drawn for, which its area follows. */
  let drawnFor = "";
  let timer: ReturnType<typeof setTimeout> | undefined;

  const window_ = (): Size => ({ w: size.width, h: size.height });
  const windowKey = () => `${size.width} ${size.height} ${size.dpr}`;

  function changed(): void {
    timer ??= setTimeout(drawLate, Math.max(DELAY, took * REST));
  }

  function drawLate(): void {
    timer = undefined;
    if (context.dragging()) changed();
    else draw();
  }

  function draw(): void {
    const started = performance.now();
    const all = context.objects();
    scale = scaleFor(shownArea(boundsOf(all, measure), window_()), map);
    drawnFor = windowKey();
    [canvas.width, canvas.height] = [Math.round(map.w * size.dpr), Math.round(map.h * size.dpr)];
    const k = scale.zoom * size.dpr;
    ctx.setTransform(k, 0, 0, k, -scale.x * k, -scale.y * k);
    const painter = new SmallPainter(ctx, 1 / scale.zoom, context.diagram, context.picture);
    // A frame without its title, which is as large on screen at every zoom.
    drawObjects(painter, all, measure, (p, o) => definitionOf(o).draw(p, o, measure, o.type === "frame"));
    drawLabels(all.filter((o) => o.type === "frame"));
    objects = all.length;
    drawn++;
    took = performance.now() - started;
    viewChanged();
  }

  /** Writes the names of the frames into them, the largest first; one that would lie over another is left out. */
  function drawLabels(frames: FrameObject[]): void {
    ctx.setTransform(size.dpr, 0, 0, size.dpr, 0, 0);
    ctx.font = fontFor(LABEL.size);
    ctx.textBaseline = "top";
    const taken: Box[] = [];
    labels = [];
    for (const f of [...frames].sort((a, b) => b.w * b.h - a.w * a.h)) {
      const h = LABEL.size + 2 * LABEL.pad;
      if (f.h * scale.zoom < h) continue;
      const text = labelIn(f.name || "Frame", f.w * scale.zoom - 2 * LABEL.pad, (t) => ctx.measureText(t).width);
      if (!text) continue;
      const box = { x: (f.x - scale.x) * scale.zoom, y: (f.y - scale.y) * scale.zoom, w: ctx.measureText(text).width + 2 * LABEL.pad, h };
      if (taken.some((t) => t.x < box.x + box.w && box.x < t.x + t.w && t.y < box.y + box.h && box.y < t.y + t.h)) continue;
      taken.push(box);
      labels.push(text);
      // Over what lies in the frame's corner.
      ctx.fillStyle = "rgba(255, 255, 255, 0.8)";
      ctx.fillRect(box.x + 1, box.y + 1, box.w - 1, box.h - 1);
      ctx.fillStyle = FRAME_TEXT_COLOR;
      ctx.fillText(text, box.x + LABEL.pad, box.y + LABEL.pad);
    }
  }

  const rectangle = () => viewOn(scale, context.view(), window_());

  let placed = "";
  function viewChanged(): void {
    if (windowKey() !== drawnFor) changed();
    const { x, y, w, h } = cutTo(rectangle(), map);
    const key = [x, y, w, h].map((v) => v.toFixed(1)).join(" ");
    if (key === placed) return;
    placed = key;
    Object.assign(frame.style, { transform: `translate(${x}px, ${y}px)`, width: `${w}px`, height: `${h}px` });
  }

  // --- moving the view --------------------------------------------------------------------

  /** Where the pointer took hold: how far the middle of the view is from it on the map, and whether a click
   * still has to go there. */
  let hold: { pointerId: number; dx: number; dy: number; click: boolean } | null = null;

  function at(e: PointerEvent): [number, number] {
    const box = canvas.getBoundingClientRect();
    return [e.clientX - box.left, e.clientY - box.top];
  }

  const inside = ([x, y]: readonly [number, number], b: Box) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;

  function goTo(x: number, y: number): void {
    context.goTo(x / scale.zoom + scale.x, y / scale.zoom + scale.y);
  }

  function showCursor(p: readonly [number, number]): void {
    canvas.style.cursor = hold && context.going() ? "grabbing" : inside(p, rectangle()) ? "grab" : "pointer";
  }

  function onDown(e: PointerEvent): void {
    if (e.button !== 0 || hold) return;
    const p = at(e);
    const view = rectangle();
    if (!context.begin(e.pointerId, p)) return;
    canvas.setPointerCapture(e.pointerId);
    const click = inside(p, view);
    hold = { pointerId: e.pointerId, dx: click ? view.x + view.w / 2 - p[0] : 0, dy: click ? view.y + view.h / 2 - p[1] : 0, click };
    if (!click) goTo(...p);
    showCursor(p);
  }

  function onMove(e: PointerEvent): void {
    const p = at(e);
    if (hold && e.pointerId === hold.pointerId && context.going() && context.moved(p)) {
      hold.click = false;
      goTo(p[0] + hold.dx, p[1] + hold.dy);
    }
    showCursor(p);
  }

  function onUp(e: PointerEvent): void {
    if (e.pointerId !== hold?.pointerId) return;
    const { click } = hold;
    hold = null;
    const p = at(e);
    if (context.going()) {
      if (click && e.type === "pointerup") goTo(...p);
      context.end();
    }
    showCursor(p);
  }

  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onUp);
  draw();

  return {
    changed,
    viewChanged,
    state: () => ({ scale: { ...scale }, view: cutTo(rectangle(), map), labels: [...labels], objects, drawn }),
    destroy() {
      clearTimeout(timer);
      if (hold && context.going()) context.end();
      hold = null;
      canvas.remove();
      frame.remove();
    },
  };
}
