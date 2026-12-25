// The keys on the board: what each command of the table (keys.ts) does, and the keys that count while they are held,
// Space, Alt and Shift (tool-selection, arranging, layout, selection and undo-history specs). Keys
// typed into a field or a dialog are not the board's.
import type { AlignCommand } from "./align";
import type { ArrangeCommand } from "./arrange";
import { keepsArrows, notForBoard } from "./boardEvents";
import { keyOf, type KeysAt } from "./keys";
import type { RotateCommand } from "./rotate";
import { NONE_HELD, type DrawingKey, type Held, type Tool, type ToolName } from "./tools/tool";
import type { ShapeEntry } from "./types";

/** How far an arrow key moves the selection, in canvas units, and with Shift. */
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
  /** Rotates the selection by a quarter turn, if all of it can turn. */
  rotate(command: RotateCommand): void;
  insertDiagram(): void;
  toggleGrid(): void;
  toggleKeepTool(): void;
  /** Switches the laser pointer on or off in Zen Mode; false while the board is not only looked at that way. */
  toggleLaser(): boolean;
  /** Opens the one selected object, as a double-click does. */
  openSelected(): false | void;
  /** Makes Select the active tool; false when it is that already. */
  backToSelect(): boolean;
  /** Escape found nothing left to end on the board. */
  nothingToEnd(): void;
  /** Whether words are offered for the arrow drawn last; writing one's own, and ending the offer. */
  offering(): boolean;
  writeOffered(): false | void;
  endOffer(): void;
  /** Ends cropping; false when nothing was being cropped. */
  endCrop(): boolean;
  /** Closes the search with its present hit selected; false when none is open. */
  endSearch(): boolean;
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
  /** Whether the board is only looked at, so that no key does anything to it but Space, which pans,
   * and in Zen Mode the laser pointer's, which changes nothing on the board. */
  viewOnly(): boolean;
  /** Shift, Ctrl, Command or Alt was pressed or released: which are held now. */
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

  /** Enter opens; on a button, such as one of the words, it presses that. */
  function open(e: KeyboardEvent): false | void {
    if (e.target instanceof HTMLButtonElement) return false;
    return board.offering() ? board.writeOffered() : board.openSelected();
  }

  /** The arrow keys that are down, and whether they moved something since the last run ended. */
  const arrowsDown = new Set<string>();
  let running = false;
  let pause: ReturnType<typeof setTimeout> | undefined;

  /** Moves the selection a step for an arrow key, in the direction (x, y). */
  const move = (x: number, y: number) => (e: KeyboardEvent): false | void => {
    if (e.defaultPrevented || keepsArrows(e.target)) return false;
    const step = e.shiftKey ? LARGE_STEP : STEP;
    if (board.nudge(x * step, y * step) === false) return false;
    clearTimeout(pause);
    arrowsDown.add(e.key);
    running = true;
  };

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
    if (!e.key.startsWith("Arrow") && e.key !== "Shift") endRun();
  }

  /** What each key of the board does that is not the page's or the browser's. Shift makes
   * a difference to Enter and the arrow keys alone. */
  const commands: Record<KeysAt<"board">, KeyCommand> = {
    select: () => board.setTool("select"),
    lasso: () => board.setTool("lasso"),
    pen: () => board.setTool("pen"),
    highlighter: () => board.setTool("highlighter"),
    shape: () => board.setTool("shape"),
    // The shape tool with the ellipse (tool-selection spec, "A key for each tool").
    ellipse: () => {
      board.chooseShape("ellipse");
      board.setTool("shape");
    },
    line: () => board.setTool("line"),
    arrow: () => board.setTool("arrow"),
    text: () => board.setTool("text"),
    note: () => board.setTool("note"),
    frame: () => board.setTool("frame"),
    eraser: () => board.setTool("eraser"),
    laser: () => board.setTool("laser"),
    diagram: () => board.insertDiagram(),
    keepTool: () => board.toggleKeepTool(),
    edit: (e) => (e.shiftKey ? false : board.endCrop() ? undefined : open(e)),
    // One thing with each press, in the order of the giving-up spec, "The order in which things end". What
    // is open on the page, such as a menu, a field or Zen Mode, had the key before.
    leave: (e) => {
      if (e.defaultPrevented) return false;
      if (board.endCrop() || board.endSearch()) return;
      if (board.offering()) board.endOffer();
      else if (board.selected()) board.selectOutwards();
      else if (!board.backToSelect()) board.nothingToEnd();
      return false;
    },
    delete: board.deleteSelection,
    undo: board.undo,
    redo: board.redo,
    selectAll: () => (context.dragging() ? false : board.selectAll()),
    duplicate: () => board.duplicate(),
    noBookmarks: () => {},
    group: () => board.arrange("group"),
    ungroup: () => board.arrange("ungroup"),
    front: () => board.arrange("front"),
    forward: () => board.arrange("forward"),
    backward: () => board.arrange("backward"),
    back: () => board.arrange("back"),
    rotateRight: () => board.rotate("right"),
    rotateLeft: () => board.rotate("left"),
    lock: () => board.arrange(board.locked() ? "unlock" : "lock"),
    alignLeft: () => align("left"),
    alignCenter: () => align("center"),
    alignRight: () => align("right"),
    alignTop: () => align("top"),
    alignMiddle: () => align("middle"),
    alignBottom: () => align("bottom"),
    distributeAcross: () => align("across"),
    distributeDown: () => align("down"),
    grid: () => board.toggleGrid(),
    moveLeft: move(-1, 0),
    moveRight: move(1, 0),
    moveUp: move(0, -1),
    moveDown: move(0, 1),
  };

  /** Also with nothing to align, so that the browser's own Alt keys stay out of it; with nothing selected they are the
   * browser's. */
  function align(command: AlignCommand): false | void {
    return board.selected() ? board.align(command) : false;
  }

  /** The keys a drawing made click by click takes first (shape-tools spec, "Draw a polygon"). */
  const drawingKeys: Record<string, DrawingKey> = { enter: "enter", escape: "escape", backspace: "backspace" };

  function tellHeld(e: KeyboardEvent): void {
    if (e.key === "Shift" || e.key === "Control" || e.key === "Meta" || e.key === "Alt") context.heldChanged({ shift: e.shiftKey, ctrl: e.ctrlKey || e.metaKey, alt: e.altKey });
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
    if (context.viewOnly()) {
      if (!e.repeat && !context.dragging() && keyOf(e, "board") === "laser" && board.toggleLaser()) e.preventDefault();
      return;
    }
    // Held down, Enter acts once, or it would open again what it just ended.
    if (e.key === "Enter" && e.repeat) return;
    const plain = !e.ctrlKey && !e.metaKey && !e.altKey;
    if (plain && context.dragging()) return;
    const drawing = plain ? drawingKeys[e.key.toLowerCase()] : undefined;
    if (drawing && context.tool().takesKey?.(drawing)) {
      e.preventDefault();
      enterTaken = drawing === "enter";
      return;
    }
    const id = keyOf(e, "board");
    if (!id || !(id in commands) || commands[id as KeysAt<"board">](e) === false) return;
    e.preventDefault();
    enterTaken = id === "edit";
  }

  /** The board took the last press of Enter. */
  let enterTaken = false;

  /** Escape gives up a drag wherever the focus is, such as in the source editor beside the diagram that is
   * dragged, and does nothing else. Held down, it does nothing more, whatever it ended (giving-up spec). */
  function onEscapeFirst(e: KeyboardEvent): void {
    if (e.key !== "Escape") return;
    if (!e.repeat && ((e.target instanceof Element && e.target.closest("dialog:modal")) || !board.giveUpDrag())) return;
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
