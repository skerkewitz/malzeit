// The Mermaid diagrams of the board (mermaid-diagrams spec): what each of them shows, the edit of a
// source and the size that follows it, and new diagrams. mermaid.ts does the drawing itself.
import type { Board, Change, Step } from "./board";
import type { EditSession } from "./editSession";
import { newId } from "./ids";
import { Diagrams, fitInto, MAX_SOURCE, redrawn, STARTER_SOURCE, type Drawing, type DrawingShift } from "./mermaid";
import type { DiagramLook } from "./painter";
import type { Box } from "./box";
import type { BoardObject, MermaidObject } from "./types";

export interface BoardDiagramsContext {
  readonly board: Board;
  /** The edit of an object's fields, open while a source is edited. */
  readonly edit: EditSession;
  /** Puts `after` on the board during the edit. */
  show(after: BoardObject): void;
  /** Records `change` as a part of `step`. */
  amend(step: Step, change: Change): void;
  /** The board looks different without an object having changed. */
  sceneChanged(): void;
  /** What the UI shows of a diagram may have changed. */
  stateChanged(): void;
}

export interface BoardDiagrams {
  /** How a diagram shows now; a drawing stays while a later source is drawn or has an error. */
  look: DiagramLook;
  /** A diagram's source, and Mermaid's error while it cannot be drawn. */
  info(o: MermaidObject): { id: string; source: string; error: string | null };
  /** `o` with `source`, or as it is when that is too long for malzeit. */
  withSource(o: BoardObject, source: string): BoardObject;
  /** See Engine. */
  setSource(source: string): void;
  drawSource(source: string, shift: DrawingShift): Promise<boolean>;
  /** The drawing `o` shows, and where in its box it is, in canvas units; null while there is none. */
  drawingOf(o: MermaidObject): { drawing: Drawing; box: Box } | null;
  /** A diagram of `source`, by default the starter flowchart, centred at (x, y), at the size Mermaid
   * draws it. */
  create(x: number, y: number, source?: string): Promise<MermaidObject>;
  /** Whether Mermaid reads `text` as a diagram. */
  isDiagram(text: string): Promise<boolean>;
  /** What Mermaid's parser reads in a flowchart; null when it cannot be read. */
  flowchart(source: string): ReturnType<Diagrams["flowchart"]>;
  /** Resolves once Mermaid drew `source` or gave up on it. */
  whenDone(source: string): Promise<unknown>;
  /** Before the edit of a source ends that is not drawn yet: takes the step it becomes, so that the size
   * follows once it is drawn, as a part of that step. Null when there is nothing to wait for. */
  sizeLater(): ((step: Step) => void) | null;
  /** Drops the drawings of sources no diagram on the board has. */
  dropUnused(): void;
  /** Forgets what the diagrams showed, for another board. */
  forget(): void;
}

export function createBoardDiagrams(context: BoardDiagramsContext): BoardDiagrams {
  const { board, edit, sceneChanged } = context;
  const diagrams = new Diagrams(diagramDrawn);
  /** The drawing each diagram showed last: it stays while the source has an error, or while
   * a new source is being drawn (spec "Sources with errors"). */
  const lastDrawn = new Map<string, Drawing>();
  /** The diagrams whose edit ended before their source was drawn: that source, what they showed, and
   * the step of the edit. */
  const late = new Map<string, { source: string; shown: Drawing; step: Step }>();

  const look: DiagramLook = (o) => {
    const state = diagrams.state(o.source);
    if (state.kind === "drawn") {
      lastDrawn.set(o.id, state.drawing);
      return state;
    }
    const last = lastDrawn.get(o.id);
    return last ? { kind: "drawn", drawing: last } : state;
  };

  function info(o: MermaidObject): ReturnType<BoardDiagrams["info"]> {
    const state = diagrams.state(o.source);
    return { id: o.id, source: o.source, error: state.kind === "failed" ? state.error : null };
  }

  function diagramDrawn(source: string): void {
    sceneChanged();
    const o = edit.object("mermaid");
    if (o?.source === source) sizeToDrawing(o);
    sizeLate(source);
    context.stateChanged();
  }

  function sizeLater(): ((step: Step) => void) | null {
    const o = edit.object("mermaid");
    const shown = o && lastDrawn.get(o.id);
    if (!o || !shown || diagrams.state(o.source).kind !== "pending") return null;
    return (step) => late.set(o.id, { source: o.source, shown, step });
  }

  function sizeLate(source: string): void {
    const state = diagrams.state(source);
    for (const [id, was] of late) {
      if (was.source !== source) continue;
      late.delete(id);
      const o = board.objects.find((x) => x.id === id);
      // One that is edited again has its size by now.
      if (state.kind !== "drawn" || o?.type !== "mermaid" || o.source !== source || edit.id === id) continue;
      context.amend(was.step, { before: o, after: sized(o, was.shown, state.drawing) });
    }
  }

  /** `o`, which showed `shown`, at the size of `drawing` at the same scale. */
  function sized(o: MermaidObject, shown: Drawing, drawing: Drawing): MermaidObject {
    const scale = Math.min(o.w / shown.width, o.h / shown.height);
    return { ...o, w: drawing.width * scale, h: drawing.height * scale };
  }

  /** Gives a diagram whose new source is drawn the size of the new drawing at the scale it
   * was shown at, keeping its top left corner (spec "Size follows the source"). */
  function sizeToDrawing(o: MermaidObject): void {
    const state = diagrams.state(o.source);
    const shown = lastDrawn.get(o.id);
    if (state.kind !== "drawn" || !shown || shown === state.drawing) return;
    lastDrawn.set(o.id, state.drawing);
    const next = sized(o, shown, state.drawing);
    if (next.w !== o.w || next.h !== o.h) context.show(next);
    else sceneChanged();
  }

  function withSource<T extends BoardObject>(o: T, source: string): T {
    return o.type !== "mermaid" || o.source === source || source.length > MAX_SOURCE ? o : { ...o, source };
  }

  function setSource(source: string): void {
    const o = edit.object("mermaid");
    const next = o && withSource(o, source);
    if (!next || next === o) return;
    context.show(next);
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
    context.show(redrawn(o, source, shown, state.drawing, shift));
    return true;
  }

  async function create(cx: number, cy: number, source = STARTER_SOURCE): Promise<MermaidObject> {
    const state = await diagrams.whenDone(source);
    const { width, height } = state.kind === "drawn" ? state.drawing : { width: 240, height: 120 };
    return { id: newId(), type: "mermaid", x: cx - width / 2, y: cy - height / 2, w: width, h: height, source };
  }

  return {
    look,
    info,
    withSource,
    setSource,
    drawSource,
    drawingOf(o) {
      const shown = look(o);
      if (shown.kind !== "drawn") return null;
      return { drawing: shown.drawing, box: fitInto(o, shown.drawing.width, shown.drawing.height) };
    },
    create,
    isDiagram: async (text) => text.length <= MAX_SOURCE && (await diagrams.isDiagram(text)),
    flowchart: (source) => diagrams.flowchart(source),
    whenDone: (source) => diagrams.whenDone(source),
    sizeLater,
    dropUnused() {
      diagrams.keepOnly(new Set(board.objects.flatMap((o) => (o.type === "mermaid" ? [o.source] : []))));
    },
    forget() {
      lastDrawn.clear();
      late.clear();
    },
  };
}
