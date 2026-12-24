// The keys on the board: the tables of what each does, and the keys that count while they are held,
// Space, Alt and Shift (tool-selection, arranging, layout, selection and undo-history specs). Keys
// typed into a field or a dialog are not the board's.
import type { AlignCommand } from "./align";
import type { ArrangeCommand } from "./arrange";
import { keepsArrows, notForBoard } from "./boardEvents";
import { NONE_HELD, type DrawingKey, type Held, type Tool, type ToolName } from "./tools/tool";
import type { ShapeEntry } from "./types";

/** The single-letter keys that pick a tool (tool-selection spec). */
export const TOOL_KEYS: Record<string, ToolName> = {
  v: "select",
  s: "lasso",
  p: "pen",
  l: "line",
  r: "shape",
  a: "arrow",
  t: "text",
  n: "note",
  f: "frame",
  e: "eraser",
};

/** Where each arrow key moves the selection. */
const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
/** How far an arrow key moves it, in canvas units, and with Shift. */
const STEP = 1;
const LARGE_STEP = 10;
/** So long after the last arrow key came up, in ms, a run of presses ends (ADR-6J3HXCZ2). */
const RUN_PAUSE = 500;

/** What the keys can do. Where something returns false, there was nothing to do, and the browser
 * gets the key. */
export interface KeyCommands {
  setTool(tool: ToolName): void;
  chooseShape(kind: ShapeEntry): void;
  undo(): void;
  redo(): void;
  /** Whether something is selected, and whether it is locked. */
  selected(): boolean;
  locked(): boolean;
  selectAll(): void;
  /** From inside a group back to the whole group, else nothing selected. */
  selectOutwards(): void;
  deleteSelection(): void;
  duplicate(): void;
  arrange(command: ArrangeCommand): void;
  align(command: AlignCommand): void;
  insertDiagram(): void;
  toggleGrid(): void;
  toggleKeepTool(): void;
  /** Opens the one selected object, as a double-click does. */
  openSelected(): false | void;
  /** Whether words are offered for the arrow drawn last; writing one's own, and ending the offer. */
  offering(): boolean;
  writeOffered(): false | void;
  endOffer(): void;
  /** Ends cropping; false when nothing was being cropped. */
  endCrop(): boolean;
  /** Moves the selection by (dx, dy), as a part of the run that `endNudge` ends; false when nothing can move. */
  nudge(dx: number, dy: number): false | void;
  endNudge(): void;
  /** Gives up the drag in progress; false when there is none. */
  giveUpDrag(): boolean;
}

export interface KeyboardContext {
  /** The active tool, which is told of Alt. */
  tool(): Tool;
  dragging(): boolean;
  /** Whether the board is only looked at, so that no key does anything to it but Space, which pans. */
  viewOnly(): boolean;
  /** Shift, Ctrl or Command was pressed or released: which are held now. */
  heldChanged(held: Held): void;
  /** Space or Alt was pressed or released. */
  cursorChanged(): void;
  board: KeyCommands;
}

export interface Keyboard {
  /** Whether Space is held, with which a drag pans, and Alt. */
  space(): boolean;
  alt(): boolean;
  destroy(): void;
}

/** Listens for the window's keys until `destroy`. */
export function createKeyboard(context: KeyboardContext): Keyboard {
  const { board } = context;
  let spaceDown = false;
  let altDown = false;

  function setAlt(alt: boolean): void {
    if (alt === altDown) return;
    altDown = alt;
    context.tool().altChanged?.(alt);
    context.cursorChanged();
  }

  /** What a key does; false leaves the key to the browser. */
  type KeyCommand = (e: KeyboardEvent) => false | void;

  /** The keys with Ctrl on Windows and Linux or Command on macOS, with "shift+" for Shift. */
  const chordKeys: Record<string, KeyCommand> = {
    z: board.undo,
    "shift+z": board.redo,
    y: board.redo,
    a: () => (context.dragging() ? false : board.selectAll()),
    d: () => board.duplicate(),
    // Taken as Ctrl+D is, so the browser's bookmark dialog never opens over the board
    // (clipboard spec, "Duplicate").
    "shift+d": () => {},
    g: () => board.arrange("group"),
    "shift+g": () => board.arrange("ungroup"),
    "shift+l": () => board.arrange(board.locked() ? "unlock" : "lock"),
  };

  /** Enter opens; on a button, such as one of the words, it presses that. */
  function open(e: KeyboardEvent): false | void {
    if (e.target instanceof HTMLButtonElement) return false;
    return board.offering() ? board.writeOffered() : board.openSelected();
  }

  /** The arrow keys that are down, and whether they moved something since the last run ended. */
  const arrowsDown = new Set<string>();
  let running = false;
  let pause: ReturnType<typeof setTimeout> | undefined;

  function arrow(e: KeyboardEvent): false | void {
    if (e.defaultPrevented || keepsArrows(e.target)) return false;
    const [x, y] = ARROWS[e.key];
    const step = e.shiftKey ? LARGE_STEP : STEP;
    if (board.nudge(x * step, y * step) === false) return false;
    clearTimeout(pause);
    arrowsDown.add(e.key);
    running = true;
  }

  /** The presses of the arrow keys so far are one change. */
  function endRun(): void {
    clearTimeout(pause);
    arrowsDown.clear();
    if (!running) return;
    running = false;
    board.endNudge();
  }

  /** Any other key ends the run before it does something, and Shift only changes the step. */
  function onOtherKey(e: KeyboardEvent): void {
    if (!(e.key in ARROWS) && e.key !== "Shift") endRun();
  }

  /** The keys without Ctrl, besides those of the tools; Shift makes no difference but where the
   * command reads it. */
  const plainKeys: Record<string, KeyCommand> = {
    escape: () => {
      if (board.endCrop()) return;
      board.endOffer();
      board.selectOutwards();
      return false;
    },
    delete: board.deleteSelection,
    backspace: board.deleteSelection,
    m: () => board.insertDiagram(),
    g: () => board.toggleGrid(),
    q: () => board.toggleKeepTool(),
    ...Object.fromEntries(Object.keys(ARROWS).map((key) => [key.toLowerCase(), arrow])),
    pageup: (e) => board.arrange(e.shiftKey ? "forward" : "front"),
    pagedown: (e) => board.arrange(e.shiftKey ? "backward" : "back"),
    enter: (e) => (e.shiftKey ? false : board.endCrop() ? undefined : open(e)),
    // The shape tool with the ellipse (tool-selection spec, "A key for each tool").
    o: () => {
      board.chooseShape("ellipse");
      board.setTool("shape");
    },
  };

  /** The keys a drawing made click by click takes first (shape-tools spec, "Draw a polygon"). */
  const drawingKeys: Record<string, DrawingKey> = { enter: "enter", escape: "escape", backspace: "backspace" };

  /** The keys with Alt that align, and with Shift distribute, by the letter on the key; on macOS
   * Option changes what the key types, so there its place on the keyboard counts. */
  const altKeys: Record<string, AlignCommand> = {
    a: "left",
    h: "center",
    d: "right",
    w: "top",
    v: "middle",
    s: "bottom",
    "shift+h": "across",
    "shift+v": "down",
  };

  function altCommand(e: KeyboardEvent): AlignCommand | undefined {
    const typed = e.key.toLowerCase();
    const key = /^[a-z]$/.test(typed) ? typed : e.code.replace("Key", "").toLowerCase();
    return altKeys[e.shiftKey ? `shift+${key}` : key];
  }

  function tellHeld(e: KeyboardEvent): void {
    if (e.key === "Shift" || e.key === "Control" || e.key === "Meta") context.heldChanged({ shift: e.shiftKey, ctrl: e.ctrlKey || e.metaKey });
  }

  function onKeyDown(e: KeyboardEvent): void {
    if (notForBoard(e.target)) return;
    tellHeld(e);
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
        context.cursorChanged();
      }
      return;
    }
    if (context.viewOnly()) return;
    // Held down, Enter acts once, or it would open again what it just ended.
    if (e.key === "Enter" && e.repeat) return;
    if (e.altKey && !e.ctrlKey && !e.metaKey && board.selected()) {
      const command = altCommand(e);
      if (command) {
        // Also with nothing to align, so that the browser's own Alt keys stay out of it.
        e.preventDefault();
        board.align(command);
        return;
      }
    }
    const key = e.key.toLowerCase();
    const chord = (e.ctrlKey || e.metaKey) && !e.altKey;
    if (!chord && (e.altKey || e.ctrlKey || e.metaKey || context.dragging())) return;
    if (!chord && drawingKeys[key] && context.tool().takesKey?.(drawingKeys[key])) {
      e.preventDefault();
      enterTaken = key === "enter";
      return;
    }
    const command = chord ? chordKeys[e.shiftKey ? `shift+${key}` : key] : plainKeys[key];
    if (command) {
      if (command(e) === false) return;
      e.preventDefault();
      enterTaken = key === "enter";
      return;
    }
    if (!chord && TOOL_KEYS[key]) {
      e.preventDefault();
      board.setTool(TOOL_KEYS[key]);
    }
  }

  /** The board took the last press of Enter. */
  let enterTaken = false;

  /** The last press of Escape gave a drag up. */
  let escapeTaken = false;

  /** Escape gives up a drag wherever the focus is, such as in the source editor beside the diagram that is
   * dragged, and does nothing else, also while it stays down (giving-up spec). */
  function onEscapeFirst(e: KeyboardEvent): void {
    if (e.key !== "Escape") return;
    if (!e.repeat) escapeTaken = !(e.target instanceof Element && e.target.closest("dialog:modal")) && board.giveUpDrag();
    if (!escapeTaken) return;
    e.preventDefault();
    e.stopImmediatePropagation();
  }

  /** While Enter is held after the board took it, its repeats do not reach what it opened, such as a field or
   * an editor (selection spec, "Enter to write"). */
  function onKeyFirst(e: KeyboardEvent): void {
    if (e.key !== "Enter") return;
    if (!e.repeat) enterTaken = false;
    else if (enterTaken) {
      e.preventDefault();
      e.stopPropagation();
    }
  }

  function onKeyUp(e: KeyboardEvent): void {
    tellHeld(e);
    if (e.key === "Alt") setAlt(false);
    if (arrowsDown.delete(e.key) && !arrowsDown.size) pause = setTimeout(endRun, RUN_PAUSE);
    if (e.code !== "Space") return;
    spaceDown = false;
    context.cursorChanged();
  }

  function onBlur(): void {
    endRun();
    context.heldChanged(NONE_HELD);
    spaceDown = false;
    setAlt(false);
    context.cursorChanged();
  }

  window.addEventListener("keydown", onOtherKey, true);
  window.addEventListener("pointerdown", endRun, true);
  window.addEventListener("keydown", onEscapeFirst, true);
  window.addEventListener("keydown", onKeyFirst, true);
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", onBlur);

  return {
    space: () => spaceDown,
    alt: () => altDown,
    destroy() {
      clearTimeout(pause);
      window.removeEventListener("keydown", onOtherKey, true);
      window.removeEventListener("pointerdown", endRun, true);
      window.removeEventListener("keydown", onEscapeFirst, true);
      window.removeEventListener("keydown", onKeyFirst, true);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    },
  };
}
