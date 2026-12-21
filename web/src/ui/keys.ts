// How a key is written on a control: Ctrl and Shift on Windows and Linux, ⌘ and ⇧ on macOS,
// as the menus show them (ui-philosophy, "Show the keys").

const MAC = /Mac|iPhone|iPad/.test(navigator.platform);

/** `keys` as "Ctrl+Shift+E" written for this platform. */
export function keyLabel(keys: string): string {
  return MAC ? keys.replace("Ctrl+", "⌘").replace("Shift+", "⇧") : keys;
}

/** The keys that more than one control shows, so that a menu and a tooltip never disagree. */
export const KEYS = {
  open: keyLabel("Ctrl+O"),
  save: keyLabel("Ctrl+S"),
  export: keyLabel("Ctrl+Shift+E"),
  undo: keyLabel("Ctrl+Z"),
  redo: keyLabel("Ctrl+Y"),
  delete: "Delete",
  ellipse: "O",
  line: "L",
  arrow: "A",
};
