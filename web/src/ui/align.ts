// The align and distribute commands as the inspector and the quick bar show them (layout spec).
import { MIN_TO_ALIGN, MIN_TO_DISTRIBUTE, type AlignCommand } from "../engine";
import type { IconName } from "./icons";
import { keyLabel } from "./keys";

export interface AlignItem {
  command: AlignCommand;
  label: string;
  icon: IconName;
  keys: string;
  /** How many objects or groups it needs. */
  needs: number;
}

const item = (command: AlignCommand, label: string, icon: IconName, keys: string, needs = MIN_TO_ALIGN): AlignItem => ({ command, label, icon, keys: keyLabel(keys), needs });

export const ALIGN_ITEMS: readonly AlignItem[] = [
  item("left", "Align left", "alignLeft", "Alt+A"),
  item("center", "Align centre", "alignCenter", "Alt+H"),
  item("right", "Align right", "alignRight", "Alt+D"),
  item("top", "Align top", "alignTop", "Alt+W"),
  item("middle", "Align middle", "alignMiddle", "Alt+V"),
  item("bottom", "Align bottom", "alignBottom", "Alt+S"),
  item("across", "Distribute horizontally", "distributeAcross", "Alt+Shift+H", MIN_TO_DISTRIBUTE),
  item("down", "Distribute vertically", "distributeDown", "Alt+Shift+V", MIN_TO_DISTRIBUTE),
];

/** The switch below them: what it is called and what it does. */
export const KEEP_FIRST = { label: "Keep first in place", detail: "The object picked first stays, the others come to it" };
