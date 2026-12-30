// What the page shows of the board: two stacked canvases (three while the highlighter draws), drawn when something changed and never
// on an idle page. The scene has the board's grid, the objects with the others' work in progress and
// the grids of frames; the live layer has the active tool's preview, the selection and the others'
// pointers and everyone's laser trails, which change more often than the board does.
import type { Board } from "./board";
import { deadLinks } from "./boardLinks";
import type { Writing } from "./connectorText";
import { deriveConnectors } from "./connectors";
import type { Area, Other } from "./engine";
import { drawObjects } from "./fades";
import { frameAround, isFrame, untitledFrames } from "./frames";
import { withContents } from "./frameTree";
import { inOrder } from "./order";
import { bands, shown, smallestSquares, type LayoutGrid } from "./layoutGrid";
import { fixedUnit } from "./align";
import { drawTrail, Trails, type OwnTrails } from "./laser";
import type { DiagramLook } from "./painter";
import { definitionOf } from "./objects";
import { drawPointer, drawWriting, POINTER_GLIDE, progressChanged } from "./presence";
import { CanvasPainter, type PictureLook } from "./render";
import type { Selection } from "./selection";
import { ShadowPictures } from "./shadowPictures";
import { drawGrid, gridStep, SNAP_REACH, type BandLine, type GridLines, type GridsAt, type SnapTargets } from "./snap";
import type { Measure } from "./text";
import { drawSelection } from "./tools/handles";
import type { Tool } from "./tools/tool";
import { bounds } from "./transform";
import type { BoardObject, FrameObject, View } from "./types";

export interface LayersContext {
  readonly board: Board;
  readonly selection: Selection;
  /** The objects being written in a field, which show without their text. */
  readonly editing: ReadonlySet<string>;
  measure: Measure;
  view(): View;
  /** The active tool, for its preview. */
  tool(): Tool;
  /** Which text of the connector `id` is being written; null for none. */
  writing(id: string): Writing | null;
  /** Whether the board's grid and those of frames are drawn; what snaps to them is asked in `gridFor`. */
  drawsGrids(): boolean;
  /** Whether aligning leaves the object picked first in place, so that it is marked. */
  keepFirst(): boolean;
  diagram: DiagramLook;
  picture: PictureLook;
  /** The user's trails of the laser pointer, and their colour. */
  readonly trails: OwnTrails;
  laserColor(): string;
  /** Draws the marks of the search on the live layer (board-search spec). */
  marks(ctx: CanvasRenderingContext2D): void;
}

/** How much of an object shows that a press would remove. */
const FADED = 0.3;

/** How long the zoom has to rest before shadows are made anew for it, in milliseconds. */
const ZOOM_RESTS = 150;

/** `o` as it shows while `ids` are what a press would remove; frames, which have no opacity, are drawn so below. */
const faint = (o: BoardObject, ids: ReadonlySet<string> | undefined): BoardObject => (ids?.has(o.id) && !isFrame(o) ? { ...o, opacity: (o.opacity ?? 1) * FADED } : o);

/** Where the canvas is in the window, in CSS pixels, and how many pixels of the screen one has. */
export interface CanvasSize {
  left: number;
  top: number;
  width: number;
  height: number;
  dpr: number;
}

export interface Layers {
  /** The upper canvas, which takes the pointer. */
  readonly canvas: HTMLCanvasElement;
  /** The current size, the same object all the time. */
  readonly size: Readonly<CanvasSize>;
  /** The objects changed: draws the scene with the next frame. */
  sceneChanged(): void;
  /** The tool's preview, the selection or a pointer changed: draws the live layer. */
  liveChanged(): void;
  /** The part of the board the canvas shows. */
  visibleArea(): Area;
  /** See Engine.pixelsAt. */
  pixelsAt(x: number, y: number, reach: number): ImageData | null;
  /** The grids the objects `moving`, or a new one for none, snap to at a point: those of the frame
   * there, or the board's. The frames among them and what they hold are not looked at. */
  gridFor(moving: ReadonlySet<string>): SnapTargets["grid"];
  /** Shows the objects `ids` as `look` makes them, without changing them; null ends it. */
  showAs(look: ((o: BoardObject) => BoardObject) | null, ids?: Iterable<string>): void;
  /** `o` as it shows now: with the look `showAs` gives it. */
  shown(o: BoardObject): BoardObject;
  /** The objects of the board as the page shows them now, with what is being dragged, also by the others. */
  current(): BoardObject[];
  /** The same without the look `showAs` gives them. */
  beneath(): BoardObject[];
  setOthers(others: Other[]): void;
  /** See Engine.receiveTrails. */
  receiveTrails(id: string, pieces: unknown): void;
  /** Calls `listener` after every frame that drew something. Returns a function to stop. */
  onDrawn(listener: () => void): () => void;
  destroy(): void;
}

function makeCanvas(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  Object.assign(canvas.style, { position: "absolute", inset: "0", width: "100%", height: "100%", display: "block" });
  return canvas;
}

/** Puts the canvases into `container` and keeps them at its size. */
export function createLayers(container: HTMLElement, context: LayersContext): Layers {
  const { board, selection, editing, measure } = context;
  const size: CanvasSize = { left: 0, top: 0, width: 0, height: 0, dpr: 1 };
  const drawnListeners = new Set<() => void>();
  let others: Other[] = [];
  /** Where each other person's pointer is drawn: it glides towards where it is. */
  const glide = new Map<string, { x: number; y: number }>();
  /** The others' trails of the laser pointer, by person. */
  const theirTrails = new Map<string, Trails>();
  /** Where trails are drawn before they go on the live layer, while there are any. */
  let trailCtx: CanvasRenderingContext2D | null = null;
  let lastLiveFrame = 0;
  let sceneDirty = true;
  let liveDirty = true;
  let frame = 0;
  /** The look a control shows before it is a change, such as a width while it is dragged, and on what. */
  let shownAs: { look: (o: BoardObject) => BoardObject; ids: Set<string> } | null = null;

  const shadows = new ShadowPictures();
  /** The zoom of the last frame, and what waits for it to rest. */
  let lastZoom = 0;
  let zoomRests: ReturnType<typeof setTimeout> | undefined;

  const shownNow = (o: BoardObject): BoardObject => (shownAs?.ids.has(o.id) ? shownAs.look(o) : o);

  /** The same for drawing. A connector that sticks to something is a copy meanwhile: how it is drawn is kept with the
   * object, and the board's own keeps its place. */
  function asPreviewed(o: BoardObject): BoardObject {
    const now = shownNow(o);
    return shownAs && now === o && o.type === "connector" && (o.start || o.end) ? { ...o } : now;
  }

  const scene = makeCanvas();
  const live = makeCanvas();
  live.style.touchAction = "none";
  container.append(scene, live);
  // What multiplies then does so with the scene alone, as a stroke of the highlighter in the scene does, and not with
  // the grey behind the board.
  container.style.isolation = "isolate";
  /** Between the two while the highlighter draws: what is on it mixes with the scene as ink on paper. It is made when
   * it is first needed and in the page only as long, as it is as large as the window. */
  let ink: CanvasRenderingContext2D | null = null;
  const sceneCtx = scene.getContext("2d")!;
  // desynchronized lowers the delay between drawing and the screen where browsers support it.
  const liveCtx = (live.getContext("2d", { desynchronized: true }) ?? live.getContext("2d"))!;

  /** Where pixels are read, so that reading does not make the scene slow to draw. */
  let reader: CanvasRenderingContext2D | null = null;

  /** The colour behind the canvas, which itself is see-through where nothing is drawn. */
  function backdrop(): string {
    for (let e: Element | null = container; e; e = e.parentElement) {
      const color = getComputedStyle(e).backgroundColor;
      if (color && color !== "transparent" && color !== "rgba(0, 0, 0, 0)") return color;
    }
    return "#ffffff";
  }

  function pixelsAt(x: number, y: number, reach: number): ImageData | null {
    const [px, py] = [Math.floor((x - size.left) * size.dpr), Math.floor((y - size.top) * size.dpr)];
    if (px < 0 || py < 0 || px >= scene.width || py >= scene.height) return null;
    const side = 2 * reach + 1;
    reader ??= Object.assign(document.createElement("canvas"), { width: side, height: side }).getContext("2d", { willReadFrequently: true })!;
    if (reader.canvas.width !== side) reader.canvas.width = reader.canvas.height = side;
    reader.fillStyle = backdrop();
    reader.fillRect(0, 0, side, side);
    reader.drawImage(scene, reach - px, reach - py);
    return reader.getImageData(0, 0, side, side);
  }

  function resize(): void {
    const rect = container.getBoundingClientRect();
    Object.assign(size, { left: rect.left, top: rect.top, width: rect.width, height: rect.height, dpr: window.devicePixelRatio || 1 });
    for (const canvas of [scene, live]) {
      canvas.width = Math.max(1, Math.round(size.width * size.dpr));
      canvas.height = Math.max(1, Math.round(size.height * size.dpr));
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

  function liveChanged(): void {
    liveDirty = true;
    schedule();
  }

  function render(): void {
    frame = 0;
    const drew = sceneDirty || liveDirty;
    draw();
    if (drew) for (const listener of drawnListeners) listener();
  }

  /** What the others are drawing or dragging, by id. */
  const othersObjects = () => new Map(others.flatMap((other) => other.progress.objects.map((o) => [o.id, o] as [string, BoardObject])));

  /** The board's objects with `replaced` in their place. What is dragged lies where it would if it were let
   * go, so that a frame it goes into does not hide it on the way there. */
  function inProgress(replaced: ReadonlyMap<string, BoardObject>): BoardObject[] {
    const tool = context.tool();
    return board.objects.map((o) => (editing.has(o.id) ? o : (replaced.get(o.id) ?? tool.landed?.(o) ?? o)));
  }

  function draw(): void {
    const view = context.view();
    if (sceneDirty) {
      sceneDirty = false;
      prepare(sceneCtx);
      const drawsGrids = context.drawsGrids();
      const grid = drawsGrids ? boardGrid() : null;
      if (grid) drawGrid(sceneCtx, visibleArea(), grid, view.zoom, size.dpr);
      // What the others are drawing, dragging or erasing shows in place (shared-board spec).
      const replaced = othersObjects();
      const hidden = new Set(others.flatMap((other) => other.progress.hidden));
      const fading = context.tool().fading?.();
      // Before the connectors are derived, as an object that looks different is a new one.
      const look = (list: BoardObject[]) => (shownAs || fading?.size ? list.map((o) => faint(asPreviewed(o), fading)) : list);
      const all = look(inProgress(replaced));
      const known = new Set(board.objects.map((o) => o.id));
      const begun = look([...replaced.values()].filter((o) => !known.has(o.id)));
      const moved = all.some((o, i) => o !== board.objects[i]);
      // What someone is drawing lies on top until it is done, but a frame lies where a new one does.
      const drawn = moved || begun.some(isFrame) ? inOrder([...all, ...begun.filter(isFrame)]) : all;
      const untitled = untitledFrames(drawn);
      // How connectors are drawn follows from the objects as drawn, also while they are dragged.
      deriveConnectors(
        [...all, ...begun],
        measure,
      );
      // An object being written in a field: a text is left out, the others drawn without theirs.
      const seen = [...drawn, ...begun.filter((o) => !isFrame(o))].filter((o) => !hidden.has(o.id) && !(editing.has(o.id) && o.type === "text"));
      shadows.begin(isZooming(view.zoom));
      drawObjects(new CanvasPainter(sceneCtx, 1 / view.zoom, context.diagram, context.picture, shadows, deadLinks(board.objects)), seen, measure, (painter, o) => {
        const pale = isFrame(o) && fading?.has(o.id);
        if (pale) sceneCtx.globalAlpha = FADED;
        definitionOf(o).draw(painter, o, measure, untitled.has(o.id) || (editing.has(o.id) && (context.writing(o.id) ?? true)));
        if (pale) sceneCtx.globalAlpha = 1;
        if (drawsGrids && isFrame(o)) drawFrameGrid(o);
      });
      if (shadows.end()) sceneChanged();
    }
    if (liveDirty) {
      liveDirty = false;
      prepare(liveCtx);
      previewTool();
      context.marks(liveCtx);
      drawSelection(liveCtx, shownAs ? board.objects.map(shownNow) : board.objects, selection, context.keepFirst() ? fixedUnit(board.objects, selection, selection.first) : null, measure, view.zoom, context.tool().hotHandle?.() ?? null, context.tool().turningFrame?.() ?? null);
      drawTrails();
      drawPointers();
    }
  }

  /** Whether the zoom has changed a moment ago; once it rests, the scene is drawn again. */
  function isZooming(zoom: number): boolean {
    if (zoom !== lastZoom && lastZoom) {
      clearTimeout(zoomRests);
      zoomRests = setTimeout(() => {
        zoomRests = undefined;
        sceneChanged();
      }, ZOOM_RESTS);
    }
    lastZoom = zoom;
    return zoomRests !== undefined;
  }

  /** Draws everyone's trails of the laser pointer, as wide at every zoom, and asks for another frame while one can
   * still be seen, since they fade. */
  function drawTrails(): void {
    const now = performance.now();
    const all = [{ trails: context.trails.shown.visible(now), color: context.laserColor() }, ...others.map((o) => ({ trails: theirTrails.get(o.id)?.visible(now) ?? [], color: o.color }))].filter(({ trails }) => trails.length);
    if (all.length === 0) {
      trailCtx = null;
      return;
    }
    trailCtx ??= document.createElement("canvas").getContext("2d")!;
    const { canvas } = trailCtx;
    // Setting the size also clears it.
    Object.assign(canvas, { width: live.width, height: live.height });
    trailCtx.setTransform(size.dpr, 0, 0, size.dpr, 0, 0);
    for (const { trails, color } of all) for (const trail of trails) drawTrail(trailCtx, trail, now, context.view(), color);
    liveCtx.setTransform(1, 0, 0, 1, 0, 0);
    liveCtx.drawImage(canvas, 0, 0);
    liveChanged();
  }

  /** Draws what the tool is making: on the live layer, or on one that multiplies. */
  function previewTool(): void {
    const tool = context.tool();
    if (!tool.multiplies || !tool.busy()) {
      ink?.canvas.remove();
      tool.preview(liveCtx);
      return;
    }
    if (!ink) {
      const canvas = makeCanvas();
      canvas.style.mixBlendMode = "multiply";
      ink = canvas.getContext("2d")!;
    }
    const { canvas } = ink;
    if (canvas.width !== scene.width || canvas.height !== scene.height) Object.assign(canvas, { width: scene.width, height: scene.height });
    if (!canvas.isConnected) scene.after(canvas);
    prepare(ink);
    tool.preview(ink);
  }

  /** Draws the visible grids of `o` in their order over what of it is in view, inside its edge:
   * squares as lines, columns and rows as bands (frames spec, "How a frame's grids look"). */
  function drawFrameGrid(o: FrameObject): void {
    const view = context.view();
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
    const { zoom } = context.view();
    if (grid.kind === "squares") {
      drawGrid(sceneCtx, clip, { step: gridStep(grid.step, zoom), x: o.x, y: o.y }, zoom, size.dpr, grid.color, grid.opacity);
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
    const view = context.view();
    const now = performance.now();
    const dt = lastLiveFrame ? Math.min(100, now - lastLiveFrame) : 16;
    lastLiveFrame = now;
    const step = 1 - Math.exp(-dt / POINTER_GLIDE);
    let moving = false;
    liveCtx.setTransform(size.dpr, 0, 0, size.dpr, 0, 0);
    for (const other of others) {
      const o = other.editing === null ? undefined : board.objects.find((b) => b.id === other.editing);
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
    const view = context.view();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    const scale = size.dpr * view.zoom;
    ctx.setTransform(scale, 0, 0, scale, -view.x * scale, -view.y * scale);
  }

  // --- the grids and what is in view ----------------------------------------------------

  /** The board's grid as it shows, or null while it is off. */
  function boardGrid(): GridLines | null {
    const grid = board.grid();
    return grid.on ? { step: gridStep(grid.step, context.view().zoom), x: 0, y: 0 } : null;
  }

  /** The visible grids of `frame` to snap to: its finest squares, from its top left corner, and
   * the edges and middles of its columns and rows, as far as they show (frames spec). */
  function frameGrids(frame: FrameObject): GridsAt {
    const { zoom } = context.view();
    const grids = shown(frame.grids);
    const squares = smallestSquares(grids);
    const lines = (kind: "columns" | "rows"): BandLine[] => {
      const { x, y, w, h } = frame;
      const [start, length, from, to] = kind === "columns" ? [x, w, y, y + h] : [y, h, x, x + w];
      return grids
        .flatMap((g) => (g.kind === kind ? bands(g, start, length) : []))
        .flatMap(([a, b]) => [
          { at: a, kind: "edge", from, to },
          { at: (a + b) / 2, kind: "middle", from, to },
          { at: b, kind: "edge", from, to },
        ]);
    };
    return {
      squares: squares ? { step: gridStep(squares.step, zoom), x: frame.x, y: frame.y } : null,
      lines: { x: lines("columns"), y: lines("rows") },
      reach: SNAP_REACH / zoom,
      frame: frame.id,
    };
  }

  function gridFor(moving: ReadonlySet<string>): SnapTargets["grid"] {
    const along = withContents(board.objects, moving);
    return (x, y, area = 0) => {
      const frame = frameAround(board.objects, x, y, area, (f) => !along.has(f.id));
      return frame ? frameGrids(frame) : { squares: boardGrid(), lines: { x: [], y: [] }, reach: 0 };
    };
  }

  function visibleArea(): Area {
    const view = context.view();
    return { x: view.x, y: view.y, w: size.width / view.zoom, h: size.height / view.zoom };
  }

  const observer = new ResizeObserver(resize);
  observer.observe(container);
  // The device pixel ratio changes with the browser's zoom and when the window moves to
  // another screen; the container's size does not always change with it.
  window.addEventListener("resize", resize);
  resize();

  return {
    canvas: live,
    size,
    sceneChanged,
    liveChanged,
    visibleArea,
    pixelsAt,
    gridFor,
    showAs(look, ids = []) {
      if (look === null && shownAs === null) return;
      shownAs = look && { look, ids: new Set(ids) };
      sceneChanged();
      // The selection border is as large as what shows.
      liveChanged();
    },
    shown: shownNow,
    current: () => inProgress(othersObjects()).map(shownNow),
    beneath: () => inProgress(othersObjects()),
    setOthers(next) {
      // A pointer that moved redraws only the live layer; the board waits for work in progress.
      if (progressChanged(others, next)) sceneDirty = true;
      others = next;
      for (const byPerson of [glide, theirTrails]) for (const id of byPerson.keys()) if (!others.some((o) => o.id === id)) byPerson.delete(id);
      liveChanged();
    },
    receiveTrails(id, pieces) {
      let trails = theirTrails.get(id);
      if (!trails) theirTrails.set(id, (trails = new Trails()));
      trails.receive(pieces, performance.now());
      liveChanged();
    },
    onDrawn(listener) {
      drawnListeners.add(listener);
      return () => drawnListeners.delete(listener);
    },
    destroy() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", resize);
      drawnListeners.clear();
      scene.remove();
      ink?.canvas.remove();
      live.remove();
    },
  };
}
