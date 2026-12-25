// Every fixed key of malzeit in one table: what it is, where it works and what it does (keyboard-shortcuts spec,
// ADR-6J3JVQRP). The listeners ask `keyOf` which command a press is, and the menus, the tooltips and the dialog
// Keyboard shortcuts write the keys that stand here. The keys that change a running action, such as Shift while a
// line is drawn, are told by the tools (tools/keyHints.ts).

/** The parts of the dialog. At one `place` a key has one command. */
export const KEY_SECTIONS = {
  tools: { name: "Tools", place: "board" },
  edit: { name: "Edit", place: "board" },
  arrange: { name: "Arrange", place: "board" },
  align: { name: "Align", place: "board" },
  style: { name: "Style", place: "board" },
  view: { name: "Board and view", place: "board" },
  writing: { name: "While writing Markdown", place: "writing" },
  mindmap: { name: "In a mind map", place: "mindmap" },
  source: { name: "In the Mermaid source", place: "source" },
} as const;

type Section = keyof typeof KEY_SECTIONS;
export type KeyPlace = (typeof KEY_SECTIONS)[Section]["place"];

interface KeyEntry {
  section: Section;
  /** As people read them, the one that menus and tooltips show first. Ctrl is Command on macOS; Control is Control there too. */
  keys: readonly [string, ...string[]];
  does: string;
  /** Who takes a key of the board that the engine does not: the page around it, or the browser, which sends copy, cut
   * and paste as events of their own. */
  by?: "page" | "browser";
  /** Not in the dialog. */
  hidden?: true;
}

const table = {
  select: { section: "tools", keys: ["V"], does: "Select" },
  lasso: { section: "tools", keys: ["S"], does: "Lasso" },
  pen: { section: "tools", keys: ["P"], does: "Pen" },
  highlighter: { section: "tools", keys: ["H"], does: "Highlighter" },
  shape: { section: "tools", keys: ["R"], does: "Shape" },
  ellipse: { section: "tools", keys: ["O"], does: "Ellipse" },
  line: { section: "tools", keys: ["L"], does: "Line" },
  arrow: { section: "tools", keys: ["A"], does: "Arrow" },
  text: { section: "tools", keys: ["T"], does: "Text" },
  note: { section: "tools", keys: ["N"], does: "Note" },
  frame: { section: "tools", keys: ["F"], does: "Frame" },
  eraser: { section: "tools", keys: ["E"], does: "Eraser" },
  laser: { section: "tools", keys: ["K"], does: "Laser pointer, in Zen Mode too" },
  diagram: { section: "tools", keys: ["M"], does: "Insert a Mermaid flowchart" },
  keepTool: { section: "tools", keys: ["Q"], does: "Tool selection lock" },

  edit: { section: "edit", keys: ["Enter"], does: "Open what is selected, to write or edit" },
  leave: { section: "edit", keys: ["Esc"], does: "End what is going on. Lost? Press Esc until you are back" },
  delete: { section: "edit", keys: ["Delete", "Backspace"], does: "Delete" },
  undo: { section: "edit", keys: ["Ctrl+Z"], does: "Undo" },
  redo: { section: "edit", keys: ["Ctrl+Y", "Ctrl+Shift+Z"], does: "Redo" },
  selectAll: { section: "edit", keys: ["Ctrl+A"], does: "Select all" },
  copy: { section: "edit", keys: ["Ctrl+C"], does: "Copy", by: "browser" },
  cut: { section: "edit", keys: ["Ctrl+X"], does: "Cut", by: "browser" },
  paste: { section: "edit", keys: ["Ctrl+V"], does: "Paste", by: "browser" },
  duplicate: { section: "edit", keys: ["Ctrl+D"], does: "Duplicate" },
  // Taken as Ctrl+D is, so the browser's bookmark dialog never opens over the board (clipboard spec, "Duplicate").
  noBookmarks: { section: "edit", keys: ["Ctrl+Shift+D"], does: "Nothing", hidden: true },

  group: { section: "arrange", keys: ["Ctrl+G"], does: "Group" },
  ungroup: { section: "arrange", keys: ["Ctrl+Shift+G"], does: "Ungroup, or remove a frame" },
  moveLeft: { section: "arrange", keys: ["←"], does: "Move left, with Shift by 10" },
  moveRight: { section: "arrange", keys: ["→"], does: "Move right, with Shift by 10" },
  moveUp: { section: "arrange", keys: ["↑"], does: "Move up, with Shift by 10" },
  moveDown: { section: "arrange", keys: ["↓"], does: "Move down, with Shift by 10" },
  front: { section: "arrange", keys: ["PgUp"], does: "Bring to front" },
  forward: { section: "arrange", keys: ["Shift+PgUp"], does: "Bring forward" },
  backward: { section: "arrange", keys: ["Shift+PgDn"], does: "Send backward" },
  back: { section: "arrange", keys: ["PgDn"], does: "Send to back" },
  rotateRight: { section: "arrange", keys: ["Shift+R"], does: "Rotate right by 90°" },
  rotateLeft: { section: "arrange", keys: ["Shift+L"], does: "Rotate left by 90°" },
  lock: { section: "arrange", keys: ["Ctrl+Shift+L"], does: "Lock or unlock" },

  alignLeft: { section: "align", keys: ["Alt+A"], does: "Align left" },
  alignCenter: { section: "align", keys: ["Alt+H"], does: "Align centre" },
  alignRight: { section: "align", keys: ["Alt+D"], does: "Align right" },
  alignTop: { section: "align", keys: ["Alt+W"], does: "Align top" },
  alignMiddle: { section: "align", keys: ["Alt+V"], does: "Align middle" },
  alignBottom: { section: "align", keys: ["Alt+S"], does: "Align bottom" },
  distributeAcross: { section: "align", keys: ["Alt+Shift+H"], does: "Distribute horizontally" },
  distributeDown: { section: "align", keys: ["Alt+Shift+V"], does: "Distribute vertically" },

  copyStyle: { section: "style", keys: ["Ctrl+Shift+C"], does: "Copy style", by: "page" },
  pasteStyle: { section: "style", keys: ["Ctrl+Shift+V"], does: "Paste style", by: "page" },
  chooseStyle: { section: "style", keys: ["Ctrl+Shift+Alt+V"], does: "Paste parts of style", by: "page" },

  open: { section: "view", keys: ["Ctrl+O"], does: "Open a file", by: "page" },
  save: { section: "view", keys: ["Ctrl+S"], does: "Save to a file", by: "page" },
  export: { section: "view", keys: ["Ctrl+Shift+E"], does: "Export as an image", by: "page" },
  find: { section: "view", keys: ["Ctrl+F"], does: "Find on the board", by: "page" },
  grid: { section: "view", keys: ["G"], does: "Grid" },
  showAll: { section: "view", keys: ["1"], does: "Show the whole board", by: "page" },
  showSelection: { section: "view", keys: ["2"], does: "Show the selection", by: "page" },
  overview: { section: "view", keys: ["W"], does: "Overview map", by: "page" },
  zen: { section: "view", keys: ["Z"], does: "Zen Mode", by: "page" },
  shortcuts: { section: "view", keys: ["?"], does: "Keyboard shortcuts", by: "page" },

  bold: { section: "writing", keys: ["Ctrl+B"], does: "Bold" },
  italic: { section: "writing", keys: ["Ctrl+I"], does: "Italic" },
  nextItem: { section: "writing", keys: ["Enter"], does: "Next line, in a list the next item" },
  indent: { section: "writing", keys: ["Tab"], does: "Indent" },
  outdent: { section: "writing", keys: ["Shift+Tab"], does: "Outdent" },

  subNode: { section: "mindmap", keys: ["Tab"], does: "Add a sub-node" },
  sibling: { section: "mindmap", keys: ["Enter"], does: "Add a sibling" },
  nameNode: { section: "mindmap", keys: ["F2"], does: "Name the node, as typing does" },
  removeNode: { section: "mindmap", keys: ["Delete", "Backspace"], does: "Remove the node" },
  nodeLeft: { section: "mindmap", keys: ["←"], does: "Select the node to the left" },
  nodeRight: { section: "mindmap", keys: ["→"], does: "Select the node to the right" },
  nodeAbove: { section: "mindmap", keys: ["↑"], does: "Select the node above" },
  nodeBelow: { section: "mindmap", keys: ["↓"], does: "Select the node below" },
  nodeEarlier: { section: "mindmap", keys: ["Alt+↑"], does: "Move the node up among its siblings" },
  nodeLater: { section: "mindmap", keys: ["Alt+↓"], does: "Move the node down among its siblings" },
  mapDone: { section: "mindmap", keys: ["Esc"], does: "End editing" },
  mapUndo: { section: "mindmap", keys: ["Ctrl+Z"], does: "Undo" },
  mapRedo: { section: "mindmap", keys: ["Ctrl+Y", "Ctrl+Shift+Z"], does: "Redo" },

  // Control on macOS too, where Command and Space open the system's search.
  suggest: { section: "source", keys: ["Control+Space"], does: "Suggest what can stand at the cursor" },
} as const satisfies Record<string, KeyEntry>;

type Table = typeof table;
export type KeyId = keyof Table;

/** The commands of a place that its listener takes; those of the board that the page takes are of `By` "page". */
export type KeysAt<P extends KeyPlace, By = undefined> = {
  [K in KeyId]: (typeof KEY_SECTIONS)[Table[K]["section"]]["place"] extends P ? ((Table[K] extends { by: infer B } ? B : undefined) extends By ? K : never) : never;
}[KeyId];

export const KEY_TABLE: Readonly<Record<KeyId, KeyEntry>> = table;

/** What a key does while it is held, with the mouse or an arrow key. What Shift and Ctrl do to a step is one rule for all
 * controls (keyboard-shortcuts spec, "Shift and Ctrl change a step"). */
export const HELD_KEYS: readonly { keys: string; does: string }[] = [
  { keys: "Shift", does: "Keeps to something regular: steps of 45°, equal sides, the proportions. With a click or a box it adds to the selection. In a control and with the arrow keys it takes larger steps" },
  { keys: "Ctrl", does: "Places freely, without snapping, and sets a width in steps of 0.1 instead of stops. A click with it opens a link or ticks a box in a text" },
  { keys: "Alt", does: "A drag on an empty spot selects with a lasso. At a corner of the selection it scales everything as a picture, line widths and text sizes too. A click makes a corner of a polygon smooth or sharp, also while the polygon is drawn" },
  { keys: "Space", does: "A drag moves the view, as with the middle mouse button" },
];

export interface KeyPress {
  key: string;
  /** The key's place on the keyboard. */
  code?: string;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
}

/** The names of keys here that the browser has other names for. */
const NAMES: Readonly<Record<string, string>> = { Escape: "Esc", PageUp: "PgUp", PageDown: "PgDn", ArrowLeft: "←", ArrowRight: "→", ArrowUp: "↑", ArrowDown: "↓", " ": "Space" };

const MODIFIERS = ["Ctrl", "Control", "Alt", "Shift"];

/** `keys` with its modifiers in one order, so that two ways to write a key compare equal. */
function inOrder(keys: string): string {
  const parts = keys.split("+");
  return [...MODIFIERS.filter((m) => parts.includes(m)), parts[parts.length - 1]].join("+");
}

/** The command of each key of a place. Throws when two commands have the same key. */
function commandsAt(place: KeyPlace): Map<string, KeyId> {
  const found = new Map<string, KeyId>();
  for (const [id, { section, keys }] of Object.entries(KEY_TABLE) as [KeyId, KeyEntry][]) {
    if (KEY_SECTIONS[section].place !== place) continue;
    for (const key of keys.map(inOrder)) {
      if (found.has(key)) throw new Error(`${key} is both ${found.get(key)} and ${id}`);
      found.set(key, id);
    }
  }
  return found;
}

const COMMANDS: Readonly<Record<KeyPlace, ReadonlyMap<string, KeyId>>> = {
  board: commandsAt("board"),
  writing: commandsAt("writing"),
  mindmap: commandsAt("mindmap"),
  source: commandsAt("source"),
};

/** The command that the press `e` is at `place`, if any. What the key types counts, so that Ctrl+Z is where Z is on
 * a German keyboard too; with Alt, which changes what a key types on macOS, the key's place counts where no
 * letter was typed. Shift makes no difference to a key without Ctrl or Alt, unless it has a command of its own. */
export function keyOf(e: KeyPress, place: KeyPlace): KeyId | null {
  const commands = COMMANDS[place];
  const letter = e.altKey && !/^[a-z]$/i.test(e.key) && e.code?.startsWith("Key") ? e.code.slice(3) : e.key;
  const name = NAMES[letter] ?? (letter.length === 1 ? letter.toUpperCase() : letter);
  const [alt, shift] = [e.altKey ? "Alt+" : "", e.shiftKey ? "Shift+" : ""];
  const control = e.ctrlKey && !e.metaKey ? commands.get(`Control+${alt}${shift}${name}`) : undefined;
  if (control) return control;
  if (e.ctrlKey || e.metaKey) return commands.get(`Ctrl+${alt}${shift}${name}`) ?? null;
  return commands.get(`${alt}${shift}${name}`) ?? (alt ? null : (commands.get(name) ?? null));
}
