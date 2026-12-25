// The colours and heads objects can have, which the format checks and the controls offer
// (drawing-style and connectors specs).
import type { HeadShape, TextFont, TextWeight } from "./types";

export const COLORS = [
  { name: "Black", value: "#1e1e1e" },
  { name: "Red", value: "#e03131" },
  { name: "Blue", value: "#1971c2" },
  { name: "Green", value: "#2f9e44" },
  { name: "Orange", value: "#f08c00" },
  { name: "Grey", value: "#868e96" },
] as const;

/** The colours of sticky notes (sticky-notes spec); light, so dark text stays readable. */
export const NOTE_COLORS = [
  { name: "Yellow", value: "#ffec99" },
  { name: "Orange", value: "#ffd8a8" },
  { name: "Pink", value: "#fcc2d7" },
  { name: "Purple", value: "#d0bfff" },
  { name: "Blue", value: "#a5d8ff" },
  { name: "Green", value: "#b2f2bb" },
] as const;

/** The colours of the highlighter (highlighter spec): light enough that dark text on them is read well, and stronger
 * than notes, so that a mark is seen on one. */
export const HIGHLIGHT_COLORS = [
  { name: "Yellow", value: "#ffeb3b" },
  { name: "Green", value: "#a9e34b" },
  { name: "Blue", value: "#74c0fc" },
  { name: "Purple", value: "#b197fc" },
  { name: "Pink", value: "#faa2c1" },
  { name: "Orange", value: "#ffc078" },
] as const;

/** The fills of shapes besides none (drawing-style spec, "Fill colours"): the lightest shades of the
 * line colours, so outlines and text stay readable on them. */
export const FILL_COLORS = [
  { name: "White", value: "#ffffff" },
  { name: "Light grey", value: "#f1f3f5" },
  { name: "Light red", value: "#ffe3e3" },
  { name: "Light blue", value: "#d0ebff" },
  { name: "Light green", value: "#d3f9d8" },
  { name: "Light orange", value: "#ffe8cc" },
] as const;

/** The colours of the text in a shape besides that of its outline: white for dark fills, then the
 * line colours that are read best. */
export const TEXT_COLORS = [FILL_COLORS[0], COLORS[0], COLORS[1], COLORS[2], COLORS[3], COLORS[5]] as const;

/** The palette every colour button opens, in rows (drawing-style spec, "The palette"): strong colours,
 * which suit lines and text, then light ones, which suit fills and notes. */
export const PALETTE: readonly { name: string; colors: readonly { name: string; value: string }[] }[] = [
  { name: "Strong colours", colors: COLORS },
  { name: "Light colours", colors: FILL_COLORS },
  { name: "Note colours", colors: NOTE_COLORS.map((c) => ({ name: `Note ${c.name.toLowerCase()}`, value: c.value })) },
];

/** The nine heads, in the order the inspector and the quick bar offer them. */
export const HEAD_SHAPES: { value: HeadShape; name: string }[] = [
  { value: "none", name: "No head" },
  { value: "arrow", name: "Arrow" },
  { value: "triangle", name: "Triangle" },
  { value: "hollow-triangle", name: "Hollow triangle" },
  { value: "diamond", name: "Diamond" },
  { value: "hollow-diamond", name: "Hollow diamond" },
  { value: "circle", name: "Circle" },
  { value: "bar", name: "Bar" },
  { value: "cross", name: "Cross" },
];

/** The fonts to pick from, the one new objects have first (ADR-6J02RJ9Y). */
export const TEXT_FONTS: { value: TextFont; name: string }[] = [
  { value: "sans", name: "Sans" },
  { value: "serif", name: "Serif" },
  { value: "mono", name: "Mono" },
  { value: "hand", name: "Handwritten" },
];

export function isTextFont(v: unknown): v is TextFont {
  return TEXT_FONTS.some((f) => f.value === v);
}

/** The weights to pick from, the usual one first. */
export const TEXT_WEIGHTS: { value: TextWeight | "regular"; name: string }[] = [
  { value: "regular", name: "Regular" },
  { value: "medium", name: "Medium" },
  { value: "semibold", name: "Semibold" },
];

export function isTextWeight(v: unknown): v is TextWeight {
  return v === "medium" || v === "semibold";
}

/** The least and the most room between letters, as shares of the text size. */
export const LETTER_SPACING = { min: -0.05, max: 0.5 };

export function isLetterSpacing(v: unknown): v is number {
  return typeof v === "number" && v >= LETTER_SPACING.min && v <= LETTER_SPACING.max;
}

export function isHeadShape(v: unknown): v is HeadShape {
  return HEAD_SHAPES.some((h) => h.value === v);
}
