// Copying and pasting styles from the controls (copy-style spec): the keys, and how an attribute
// and its values are named in the list of what a paste would change.
import { kindOfShadow, keyOf, LOOKS, secondOf, type ShadowLook, type StyleAttribute, type StyleDifference } from "../engine";
import type { Choice } from "./choice";
import { AS_OUTLINE, colorName, ENDS, FILL_CHOICES, fills, FONTS, LINE_END_CHOICES, lineColors, nameOf, NO_FILL, noteFills, OUTLINES, ROUTE_CHOICES, SHADOW_CHOICES, shownSpacing, STARTS, SYSTEM_FONT, textColors, WEIGHTS } from "./styleLists";

export type StyleAction = "copy" | "paste" | "choose";

/** What the key press `e` does with a style, or null. */
export function styleKey(e: KeyboardEvent): StyleAction | null {
  const id = keyOf(e, "board");
  return id === "copyStyle" ? "copy" : id === "pasteStyle" ? "paste" : id === "chooseStyle" ? "choose" : null;
}

const NAMES: Record<StyleAttribute, string> = {
  color: "Line colour",
  width: "Width",
  dash: "Line style",
  startHead: "Start head",
  endHead: "End head",
  route: "Route",
  ends: "Line ends",
  fill: "Fill",
  gradient: "Gradient",
  corners: "Corners",
  shadow: "Shadow",
  textSize: "Text size",
  textWidth: "Text width",
  font: "Font",
  weight: "Weight",
  letterSpacing: "Letter spacing",
  textColor: "Text colour",
  noteColor: "Note colour",
  look: "Diagram look",
  opacity: "Opacity",
};
const CHOICES: Partial<Record<StyleAttribute, readonly Choice<string | number>[]>> = {
  dash: OUTLINES,
  startHead: STARTS,
  endHead: ENDS,
  route: ROUTE_CHOICES,
  ends: LINE_END_CHOICES,
  font: [...FONTS, SYSTEM_FONT],
  weight: WEIGHTS,
  look: LOOKS,
};
/** The few colours an attribute is chosen from, whose names go before the palette's. */
const COLOURS: Partial<Record<StyleAttribute, () => readonly Choice[]>> = { color: lineColors, fill: fills, noteColor: noteFills, textColor: textColors };

/** A value as the list shows it: its name, and its colour if it is one. */
export interface ShownValue {
  text: string;
  /** A colour, or what stands for none of its own. */
  swatch?: string;
}

const round = (n: number) => String(Math.round(n * 10) / 10);

function shownShadow(look: ShadowLook | null): ShownValue {
  if (!look || typeof look === "string") return { text: SHADOW_CHOICES.find((c) => c.value === kindOfShadow(look))!.name };
  return { text: `${look.inside ? "Inside" : "Outside"} ${round(look.x)}, ${round(look.y)}, blur ${round(look.blur)}`, swatch: look.color };
}

function shown(name: StyleAttribute, value: StyleDifference["from"]): ShownValue {
  if (value === "mixed") return { text: "Mixed" };
  if (value === undefined) return { text: "" };
  if (name === "shadow") return shownShadow(value as ShadowLook | null);
  if (typeof value === "object" && value !== null && "kind" in value) return { text: nameOf(FILL_CHOICES, value.kind), swatch: secondOf(value) };
  if (name === "gradient") return { text: nameOf(FILL_CHOICES, "plain") };
  if (typeof value === "object" && value !== null && !("blur" in value)) return { text: new Set(value).size === 1 ? round(value[0]) : value.map(round).join(", ") };
  if (name === "letterSpacing") return { text: `${shownSpacing(Number(value))}%` };
  if (name === "width" && value === 0) return { text: "Thin" };
  if (name === "opacity") return { text: `${round(Number(value) * 100)}%` };
  const key = (value as string | number | null) ?? (name === "textColor" ? AS_OUTLINE : name === "font" ? SYSTEM_FONT : NO_FILL).value;
  const colours = COLOURS[name];
  if (colours) return { text: colorName(String(key), colours().map((c) => ({ name: c.name, value: String(c.value) }))), swatch: String(key) };
  const choice = CHOICES[name]?.find((c) => c.value === key);
  return { text: choice?.name ?? (typeof key === "number" ? round(key) : key) };
}

export function describeDifference({ name, from, to }: StyleDifference): { name: StyleAttribute; label: string; from: ShownValue; to: ShownValue } {
  return { name, label: NAMES[name], from: shown(name, from), to: shown(name, to) };
}
