// Keeping the current board in the browser, so a reload or a closed tab does not lose it
// (board-storage spec, ADR-6HKP79KV).
import { FORMAT_VERSION, parseBoard, type BoardObject, type View } from "../engine";

const BOARD_KEY = "malzeit.board";
/** The tab that wrote the board last, apart from the board, so it is cheap to read. */
const TAB_KEY = "malzeit.board.tab";
/** How long after a change the board is written, in milliseconds. */
export const WRITE_DELAY = 300;

export interface KeptBoard {
  objects: BoardObject[];
  /** The board's name, or null for a board never saved or opened. */
  name: string | null;
  unsaved: boolean;
  view: View;
}

/** The board this browser kept, or null if there is none or it cannot be read. */
export function restoreBoard(): KeptBoard | null {
  let text: string | null;
  try {
    text = localStorage.getItem(BOARD_KEY);
  } catch {
    return null;
  }
  if (!text) return null;
  const parsed = parseBoard(text);
  if ("error" in parsed) return null;
  const data = JSON.parse(text) as Record<string, unknown>;
  const view = data.view as Record<string, unknown> | undefined;
  const isView = !!view && [view.x, view.y, view.zoom].every((v) => typeof v === "number" && Number.isFinite(v)) && (view.zoom as number) > 0;
  return {
    objects: parsed.objects,
    name: typeof data.name === "string" ? data.name : null,
    unsaved: data.unsaved === true,
    view: isView ? { x: view.x as number, y: view.y as number, zoom: view.zoom as number } : { x: 0, y: 0, zoom: 1 },
  };
}

function randomId(): string {
  // getRandomValues, not randomUUID: the page may not be a secure context.
  return Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Writes the board to the browser's storage a little after it changes, and at once on flush().
 * `onRefused` is called when the browser does not take it (storage full or switched off).
 */
export class BoardKeeper {
  private readonly tab = randomId();
  private timer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private readonly current: () => KeptBoard,
    private readonly onRefused: () => void,
  ) {}

  /** The board, its name or its unsaved state changed. */
  changed(): void {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = setTimeout(() => this.write(), WRITE_DELAY);
  }

  /** Only the view changed: kept only if this tab wrote the board last, so that panning in
   * an old tab does not replace a newer board of another tab (spec "Several tabs"). */
  viewChanged(): void {
    let owner: string | null = null;
    try {
      owner = localStorage.getItem(TAB_KEY);
    } catch {
      return;
    }
    if (owner === this.tab) this.changed();
  }

  /** Writes what is waiting now, as the page goes away. */
  flush(): void {
    if (this.timer !== null) this.write();
  }

  /** Makes this tab the one that wrote last, for a board just restored from the storage. */
  claim(): void {
    try {
      localStorage.setItem(TAB_KEY, this.tab);
    } catch {
      // Nothing is kept anyway; the first change says so.
    }
  }

  private write(): void {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
    const board = this.current();
    try {
      localStorage.setItem(BOARD_KEY, JSON.stringify({ malzeit: FORMAT_VERSION, ...board }));
      localStorage.setItem(TAB_KEY, this.tab);
    } catch {
      this.onRefused();
    }
  }
}
