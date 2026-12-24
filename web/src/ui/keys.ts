// How a key is written on a control: Ctrl, Alt and Shift on Windows and Linux, ⌘, ⌥ and ⇧ on macOS,
// as the menus show them (ui-philosophy, "Show the keys").
import type { HintKey } from "../engine";

const MAC = /Mac|iPhone|iPad/.test(navigator.platform);

/** `keys` as "Ctrl+Shift+E" written for this platform. */
export function keyLabel(keys: string): string {
  return MAC ? keys.replace("Ctrl+", "⌘").replace("Alt+", "⌥").replace("Shift+", "⇧") : keys;
}

/** The keys of the line at the bottom (key-hints spec). */
export const HINT_KEYS: Record<HintKey, string> = {
  shift: MAC ? "⇧" : "Shift",
  ctrl: MAC ? "⌘" : "Ctrl",
  enter: "Enter",
  escape: "Esc",
  backspace: "Backspace",
  undo: keyLabel("Ctrl+Z"),
  "double-click": "Double-click",
};

/** The keys that more than one control shows, so that a menu and a tooltip never disagree. */
export const KEYS = {
  open: keyLabel("Ctrl+O"),
  save: keyLabel("Ctrl+S"),
  export: keyLabel("Ctrl+Shift+E"),
  undo: keyLabel("Ctrl+Z"),
  redo: keyLabel("Ctrl+Y"),
  delete: "Delete",
  group: keyLabel("Ctrl+G"),
  ungroup: keyLabel("Ctrl+Shift+G"),
  front: "PgUp",
  forward: keyLabel("Shift+PgUp"),
  backward: keyLabel("Shift+PgDn"),
  back: "PgDn",
  lock: keyLabel("Ctrl+Shift+L"),
  copyStyle: keyLabel("Ctrl+Shift+C"),
  pasteStyle: keyLabel("Ctrl+Shift+V"),
  chooseStyle: keyLabel("Ctrl+Shift+Alt+V"),
  grid: "G",
  keepTool: "Q",
  zen: "Z",
  /** Opens the one selected object: its text, a frame's name, a diagram's editor, cropping. */
  edit: "Enter",
  // Control on macOS too, where ⌘ and Space open the system's search.
  suggest: MAC ? "⌃Space" : "Ctrl+Space",
  ellipse: "O",
  line: "L",
  arrow: "A",
};
