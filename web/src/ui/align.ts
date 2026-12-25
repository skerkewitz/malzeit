// The align and distribute commands as the inspector and the quick bar show them (layout spec).
import { KEY_TABLE, MIN_TO_ALIGN, MIN_TO_DISTRIBUTE, type AlignCommand, type KeyId } from "../engine";
import type { IconName } from "./icons";
import { KEYS } from "./keys";

export interface AlignItem {
  command: AlignCommand;
  label: string;
  icon: IconName;
  keys: string;
  /** How many objects or groups it needs. */
  needs: number;
}

/** An item with the words and the key of the command `id`. */
const item = (command: AlignCommand, id: KeyId, icon: IconName, needs = MIN_TO_ALIGN): AlignItem => ({ command, label: KEY_TABLE[id].does, icon, keys: KEYS[id], needs });

export const ALIGN_ITEMS: readonly AlignItem[] = [
  item("left", "alignLeft", "alignLeft"),
  item("center", "alignCenter", "alignCenter"),
  item("right", "alignRight", "alignRight"),
  item("top", "alignTop", "alignTop"),
  item("middle", "alignMiddle", "alignMiddle"),
  item("bottom", "alignBottom", "alignBottom"),
  item("across", "distributeAcross", "distributeAcross", MIN_TO_DISTRIBUTE),
  item("down", "distributeDown", "distributeDown", MIN_TO_DISTRIBUTE),
];

/** The switch below them: what it is called and what it does. */
export const KEEP_FIRST = { label: "Keep first in place", detail: "The object picked first stays, the others come to it" };
