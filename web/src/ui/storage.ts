// Keeping the current board in the browser, so a reload or a closed tab does not lose it
// (board-storage spec, ADR-6HKP79KV). The user's own board and each room's board have keys of
// their own, so a room never writes over the own board (spec "Room boards kept apart").
import { parseBoard, storedForm, type BoardEntry, type View } from "../engine";

const BOARD_KEY = "malzeit.board";
/** The tab that wrote the board last, apart from the board, so it is cheap to read. */
const TAB_KEY = "malzeit.board.tab";
/** Which board that is: a new id with every change of its objects, apart from the board too. A tab
 * whose board has another id is behind (ADR-6J36864M). */
const CHANGE_KEY = "malzeit.board.change";
/** How long after a change the board is written, in milliseconds. */
export const WRITE_DELAY = 300;
/** The rooms whose boards are kept, the latest first. */
const ROOMS_KEY = "malzeit.rooms";
/** How many rooms' boards the browser keeps: the oldest goes when another comes. */
export const KEPT_ROOMS = 5;

/** The key of the copy of room `id`'s board. */
export function roomKey(id: string): string {
  return `malzeit.room.${id}`;
}

/** Notes room `id` as the latest whose board is kept, and drops the copies of rooms beyond
 * KEPT_ROOMS. */
export function keepRoom(id: string): void {
  try {
    let rooms: unknown = JSON.parse(localStorage.getItem(ROOMS_KEY) ?? "[]");
    if (!Array.isArray(rooms)) rooms = [];
    const list = [id, ...(rooms as unknown[]).filter((r): r is string => typeof r === "string" && r !== id)];
    for (const old of list.slice(KEPT_ROOMS)) localStorage.removeItem(roomKey(old));
    localStorage.setItem(ROOMS_KEY, JSON.stringify(list.slice(0, KEPT_ROOMS)));
  } catch {
    // Nothing is kept anyway.
  }
}

/** Drops the copy of room `id`'s board. */
export function forgetRoom(id: string): void {
  try {
    localStorage.removeItem(roomKey(id));
  } catch {
    // It goes with the oldest rooms.
  }
}

export interface KeptBoard {
  /** The objects, and the grid's entry if the board has one. */
  objects: BoardEntry[];
  /** The board's name, or null for a board never saved or opened. */
  name: string | null;
  unsaved: boolean;
  view: View;
}

/** The board this browser kept under `key`, the own board by default, or null if there is
 * none or it cannot be read. */
export function restoreBoard(key = BOARD_KEY): KeptBoard | null {
  let text: string | null;
  try {
    text = localStorage.getItem(key);
  } catch {
    return null;
  }
  if (!text) return null;
  // The pictures are kept apart, in IndexedDB (pictureStore.ts).
  const parsed = parseBoard(text, { picturesElsewhere: true });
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

/** The pictures the kept boards show: the own board and the kept copies of room boards. */
export function keptPictures(): Set<string> {
  const names = new Set<string>();
  let rooms: unknown = [];
  try {
    rooms = JSON.parse(localStorage.getItem(ROOMS_KEY) ?? "[]");
  } catch {
    // Only the own board then.
  }
  const keys = [BOARD_KEY, ...(Array.isArray(rooms) ? rooms.filter((r): r is string => typeof r === "string").map(roomKey) : [])];
  for (const key of keys) {
    for (const o of restoreBoard(key)?.objects ?? []) if (o.type === "image") names.add(o.picture);
  }
  return names;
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

  /** Whether this keeper has written its board. */
  private wrote = false;
  /** The id of the kept board this tab's board is or came from, null for none, and whether the
   * board changed since. */
  private change: string | null = null;
  private boardDirty = false;

  /** `key`: where the board goes, the own board by default. Only the own board notes which
   * tab wrote it last. `onWritten` is called after each write with the objects written and
   * whether the board just became this tab's, from another tab's or from none: the pictures
   * then go to the browser again, in case they were removed in between. */
  constructor(
    private readonly current: () => KeptBoard,
    private readonly onRefused: () => void,
    private readonly key = BOARD_KEY,
    private readonly onWritten: (objects: BoardEntry[], became: boolean) => void = () => {},
  ) {}

  /** The board changed: it becomes the kept one, whichever tab wrote before. */
  changed(): void {
    this.boardDirty = true;
    this.schedule();
  }

  /** Only the board's name or its unsaved state changed: kept only while this tab's board is the
   * kept one, so that saving or renaming in an old tab does not replace a newer board of another
   * tab (spec "Saving and renaming in several tabs"). */
  detailsChanged(): void {
    this.schedule();
  }

  private schedule(): void {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = setTimeout(() => this.write(), WRITE_DELAY);
  }

  /** Only the view changed: kept only if this tab wrote the board last, so that panning in
   * an old tab does not replace a newer board of another tab (spec "Several tabs"). */
  viewChanged(): void {
    if (this.key !== BOARD_KEY) {
      this.schedule();
      return;
    }
    let owner: string | null = null;
    try {
      owner = localStorage.getItem(TAB_KEY);
    } catch {
      return;
    }
    if (owner === this.tab) this.schedule();
  }

  /** Writes what is waiting now, as the page goes away. */
  flush(): void {
    if (this.timer !== null) this.write();
  }

  /** Makes this tab the one that wrote last, for a board just restored from the storage. */
  claim(): void {
    if (this.key !== BOARD_KEY) return;
    try {
      this.change = localStorage.getItem(CHANGE_KEY);
      localStorage.setItem(TAB_KEY, this.tab);
    } catch {
      // Nothing is kept anyway; the first change says so.
    }
  }

  private write(): void {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
    const dirty = this.boardDirty;
    // Also when the browser refuses: another tab may keep its board before this one tries again.
    this.boardDirty = false;
    const own = this.key === BOARD_KEY;
    const board = this.current();
    let became = !this.wrote;
    try {
      // Asked now and not when the change was made: another tab may have written meanwhile.
      if (own && !dirty && localStorage.getItem(CHANGE_KEY) !== this.change) return;
      if (own) became = localStorage.getItem(TAB_KEY) !== this.tab;
      // In the file format, strokes compact (ADR-6HRH9JCS); a board kept by an older version
      // comes up to it when it is read (parseBoard).
      localStorage.setItem(this.key, JSON.stringify({ ...board, ...storedForm(board.objects) }));
      if (own) {
        localStorage.setItem(TAB_KEY, this.tab);
        if (dirty) {
          const id = randomId();
          localStorage.setItem(CHANGE_KEY, id);
          this.change = id;
        }
      }
    } catch {
      this.onRefused();
      return;
    }
    this.wrote = true;
    this.onWritten(board.objects, became);
  }
}
