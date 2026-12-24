// Edits of a diagram's source by a UI editor, each one step in the history (mindmap-editor and
// undo-history specs). Mermaid takes a moment for every source, so the steps of all edits wait
// in one queue: keys may be faster than the drawing, and the inspector and the editor on the
// board never end each other's edit.
import type { Drawing, Engine } from "../engine";
import { drawnNodes } from "./drawnNodes";
import { tooLong } from "./sourceDrafts";

let queue: Promise<unknown> = Promise.resolve();

/** Runs `step` when every step before it is done. */
export function enqueue(step: () => unknown): Promise<unknown> {
  queue = queue.then(step).catch((error) => console.error(error));
  return queue;
}

/** How far the drawing moves so that the root stays in place. */
function keepRoot(before: Drawing, after: Drawing): { x: number; y: number } {
  const a = drawnNodes(before.svg).root;
  const b = drawnNodes(after.svg).root;
  return a && b ? { x: a.x + a.w / 2 - b.x - b.w / 2, y: a.y + a.h / 2 - b.y - b.h / 2 } : { x: 0, y: 0 };
}

export function sourceOf(engine: Engine, id: string): string {
  const o = engine.objectsOf([id])[0];
  return o?.type === "mermaid" ? o.source : "";
}

/** What is said when a change would make the source of a mind map too long, or null. */
export function noRoom(source: string): string | null {
  const why = tooLong(source, "mind map");
  return why && `${why} It keeps the last change that fits.`;
}

/** One edit of the diagram `id`, from here until `end`; `say` tells the user why a change is not made. */
export class DiagramEdit {
  private latest: object | null = null;

  constructor(
    private readonly engine: Engine,
    private readonly id: string,
    private readonly say: (message: string) => void,
  ) {
    void enqueue(() => engine.editSource(id));
  }

  /** Shows what `change` makes of the source on the board, once it is drawn; left out when a
   * later one waits already. */
  show(change: (source: string) => string): void {
    const mine = (this.latest = {});
    void enqueue(() => {
      if (this.latest !== mine) return null;
      const next = change(sourceOf(this.engine, this.id));
      const why = noRoom(next);
      return why ? this.say(why) : this.engine.drawSource(next, keepRoot);
    });
  }

  /** Puts back what the edit changed so far. */
  takeBack(): void {
    this.latest = null;
    void enqueue(() => this.engine.revertEdit());
  }

  /** Ends the edit; resolves once it is recorded. */
  end(): Promise<unknown> {
    return enqueue(() => this.engine.endEdit());
  }
}
