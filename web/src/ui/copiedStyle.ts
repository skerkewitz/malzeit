// Copying and pasting styles from the controls (copy-style spec): the keys, and how an attribute
// and its values are named in the list of what a paste would change.
import type { StyleAttribute, StyleDifference } from "../engine";
import type { Choice } from "./choice";
import { colorName, DASHES, ENDS, FILLS, LINE_COLORS, NOTE_FILLS, ROUTE_CHOICES, SIZES, STARTS } from "./styleLists";

export type StyleAction = "copy" | "paste" | "choose";

/** What the key press `e` does with a style, or null: Ctrl+Shift+C, Ctrl+Shift+V, and with Alt the
 * list. Alt can change what the key types, so there its place on the keyboard counts too. */
export function styleKey(e: KeyboardEvent): StyleAction | null {
  if (!(e.ctrlKey || e.metaKey) || !e.shiftKey) return null;
  const key = e.key.toLowerCase();
  if (e.altKey) return key === "v" || (e.code === "KeyV" && !/^[a-z]$/.test(key)) ? "choose" : null;
  return key === "c" ? "copy" : key === "v" ? "paste" : null;
}

const NAMES: Record<StyleAttribute, string> = {
  color: "Line colour",
  width: "Width",
  dash: "Line style",
  startHead: "Start head",
  endHead: "End head",
  route: "Route",
  fill: "Fill",
  corners: "Corners",
  textSize: "Text size",
  noteColor: "Note colour",
};
const CHOICES: Partial<Record<StyleAttribute, readonly Choice<string | number>[]>> = {
  color: LINE_COLORS,
  dash: DASHES,
  startHead: STARTS,
  endHead: ENDS,
  route: ROUTE_CHOICES,
  fill: FILLS,
  textSize: SIZES,
  noteColor: NOTE_FILLS,
};

/** A value as the list shows it: its name, and its colour if it is one. */
export interface ShownValue {
  text: string;
  /** A colour, or "none" for no fill. */
  swatch?: string;
}

const round = (n: number) => String(Math.round(n * 10) / 10);

function shown(name: StyleAttribute, value: StyleDifference["from"]): ShownValue {
  if (value === "mixed") return { text: "Mixed" };
  if (value === undefined) return { text: "" };
  if (typeof value === "object" && value !== null) return { text: new Set(value).size === 1 ? round(value[0]) : value.map(round).join(", ") };
  const key = value ?? "none";
  const choice = CHOICES[name]?.find((c) => c.value === key);
  if (name === "color" || name === "fill" || name === "noteColor") return { text: choice?.name ?? colorName(String(key)), swatch: String(key) };
  return { text: choice?.name ?? (typeof key === "number" ? round(key) : key) };
}

export function describeDifference({ name, from, to }: StyleDifference): { name: StyleAttribute; label: string; from: ShownValue; to: ShownValue } {
  return { name, label: NAMES[name], from: shown(name, from), to: shown(name, to) };
}
