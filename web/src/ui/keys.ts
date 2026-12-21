// How a key is written on a control: Ctrl and Shift on Windows and Linux, ⌘ and ⇧ on macOS,
// as the menus show them (ui-philosophy, "Show the keys").

const MAC = /Mac|iPhone|iPad/.test(navigator.platform);

/** `keys` as "Ctrl+Shift+E" written for this platform. */
export function keyLabel(keys: string): string {
  return MAC ? keys.replace("Ctrl+", "⌘").replace("Shift+", "⇧") : keys;
}
