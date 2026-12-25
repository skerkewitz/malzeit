// How a key is written on a control: Ctrl, Alt and Shift on Windows and Linux, ⌘, ⌥ and ⇧ on macOS,
// as the menus show them (ui-philosophy, "Show the keys").
import { KEY_TABLE, type HintKey, type KeyId } from "../engine";

const MAC = /Mac|iPhone|iPad/.test(navigator.platform);

const MAC_SIGNS: Readonly<Record<string, string>> = { Control: "⌃", Ctrl: "⌘", Alt: "⌥", Shift: "⇧" };

/** `keys` as "Ctrl+Shift+E", or a modifier alone, written for this platform. */
export function keyLabel(keys: string): string {
  return MAC ? keys.replace(/\b(Control|Ctrl|Alt|Shift)\b\+?/g, (_, name: string) => MAC_SIGNS[name]) : keys.replace("Control+", "Ctrl+");
}

/** The key of each command as menus and tooltips write it (keys.ts in the engine). */
export const KEYS = Object.fromEntries(Object.entries(KEY_TABLE).map(([id, { keys }]) => [id, keyLabel(keys[0])])) as Record<KeyId, string>;

/** The keys of the hint bar (key-hints spec). */
export const HINT_KEYS: Record<HintKey, string> = {
  shift: keyLabel("Shift"),
  ctrl: keyLabel("Ctrl"),
  alt: keyLabel("Alt"),
  enter: "Enter",
  escape: KEYS.leave,
  backspace: "Backspace",
  undo: KEYS.undo,
  "double-click": "Double-click",
};
