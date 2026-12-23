// The colours and heads objects can have, which the format checks and the controls offer
// (drawing-style and connectors specs).
import type { HeadShape } from "./types";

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

export function isHeadShape(v: unknown): v is HeadShape {
  return HEAD_SHAPES.some((h) => h.value === v);
}
