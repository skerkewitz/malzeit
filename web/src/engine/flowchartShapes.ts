// How Mermaid writes the shapes of a flowchart in brackets, and which entry of malzeit's shapes each
// one is: for the conversion of a flowchart into shapes and back.
import type { ShapeEntry } from "./types";

/** `mermaid` is the name Mermaid's parser gives the shape, `open` and `close` its brackets. */
export const FLOWCHART_SHAPES: readonly { mermaid: string; open: string; close: string; entry: ShapeEntry }[] = [
  { mermaid: "square", open: "[", close: "]", entry: "rect" },
  { mermaid: "round", open: "(", close: ")", entry: "roundrect" },
  { mermaid: "stadium", open: "([", close: "])", entry: "start" },
  { mermaid: "cylinder", open: "[(", close: ")]", entry: "cylinder" },
  { mermaid: "circle", open: "((", close: "))", entry: "circle" },
  { mermaid: "ellipse", open: "(-", close: "-)", entry: "ellipse" },
  { mermaid: "diamond", open: "{", close: "}", entry: "diamond" },
  { mermaid: "hexagon", open: "{{", close: "}}", entry: "hexagon" },
  { mermaid: "lean_right", open: "[/", close: "/]", entry: "parallelogram-right" },
  { mermaid: "lean_left", open: "[\\", close: "\\]", entry: "parallelogram-left" },
  { mermaid: "trapezoid", open: "[/", close: "\\]", entry: "trapezoid" },
  { mermaid: "inv_trapezoid", open: "[\\", close: "/]", entry: "trapezoid-down" },
  { mermaid: "subroutine", open: "[[", close: "]]", entry: "double-box" },
  { mermaid: "doublecircle", open: "(((", close: ")))", entry: "double-circle" },
  { mermaid: "odd", open: ">", close: "]", entry: "flag" },
];
