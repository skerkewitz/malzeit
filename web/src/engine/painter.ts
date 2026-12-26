// What objects are drawn with. A type says once how it looks (objects/), and the canvas
// (render.ts) and the SVG export (export.ts) each put that where it belongs.
import type { Box } from "./box";
import type { DiagramState } from "./mermaid";
import type { Seg } from "./path";
import type { Caster } from "./shadow";
import { LINE_HEIGHT, type Face, type FontStyle } from "./text";
import type { ImageObject, MermaidObject, Shadow } from "./types";

/** Where the glyphs of a line start below the top of its line box, as in a textarea. */
export const HALF_LEADING = (LINE_HEIGHT - 1) / 2;

/** The soft shadow of paper, in canvas units: how blurred it is, as a standard deviation, how far down
 * it lies, and how far it is seen around the paper before that. */
export const SHADOW = { blur: 3, down: 2, reach: 9 };

/** The words in a diagram's box when its source has never been drawn (mermaid-diagrams spec). */
export const DIAGRAM_ERROR = "Mermaid error";
/** The grey of a diagram's or picture's box while there is nothing to show. */
export const PLACEHOLDER = "#f1f3f5";
export const DIAGRAM_ERROR_TEXT = "#868e96";

/** A gradient in canvas units, with its stops from 0 to 1 along the way; before the first and after the last it goes on in their
 * colours. A radial one runs from the centre to the ellipse with the radii, which are above 0. */
export type GradientFill = { stops: readonly (readonly [number, string])[] } & (
  | { kind: "linear"; from: { x: number; y: number }; to: { x: number; y: number } }
  | { kind: "radial"; centre: { x: number; y: number }; radii: { x: number; y: number } }
);
export type Fill = string | GradientFill;

/** How a path is drawn; its line has round corners, and round ends unless they are `flat`, and its dashes with them. */
export interface Paint {
  fill?: Fill;
  /** Fills by the even-odd rule; else everything the path goes around. */
  evenOdd?: boolean;
  line?: { color: string; width: number; dash?: number[]; flat?: boolean };
  /** The box the path is a rectangle or ellipse of, for files other programs edit it in. */
  as?: { kind: "rect" | "ellipse"; box: Box };
}

/** Lines of text below each other, the first line box's top at `top`. */
export interface TextBlock extends Face {
  lines: string[];
  /** The left end of the lines, or their middle with `centred`. */
  x: number;
  top: number;
  size: number;
  color: string;
  centred?: boolean;
  /** What sticks out of this box is cut off. */
  within?: Box;
}

/** A piece of text in one font: its left end, and the top of its line box. */
export interface TextRun {
  text: string;
  x: number;
  top: number;
  size: number;
  font: FontStyle;
  /** Its colour, when it is not that of the text it belongs to. */
  color?: string;
  /** The checked address the run links to; the SVG makes it a link. */
  link?: string;
  /** The middle of a run that is a centred line by itself. The SVG centres the text there, so it
   * stays in the middle in a program whose font is wider or narrower. */
  middle?: number;
}

export interface Painter {
  /** Whether the link `href` leads to an object that is not on the board; left out where that is not known. */
  readonly isDead?: ((href: string) => boolean) | undefined;
  /** How many canvas units a screen pixel is, for what keeps its size at every zoom. */
  readonly pixel: number;
  path(segs: readonly Seg[], paint: Paint): void;
  dot(x: number, y: number, radius: number, color: string): void;
  /** What `draw` draws within `box`, as one picture that lets through what is below it: where its
   * lines, heads and texts lie over each other, they look no darker (drawing-style spec,
   * "See-through lines"). With an opacity of 1 it is only drawn. */
  faded(opacity: number, box: Box, draw: (painter: Painter) => void): void;
  /** What `draw` draws, mixed with what is below it as ink on paper: white takes its colour, and dark stays
   * dark (highlighter spec, "Colours mix as ink"). */
  multiplied(draw: (painter: Painter) => void): void;
  /** What `draw` draws, turned clockwise by `angle` degrees about `about`. */
  turned(angle: number, about: { x: number; y: number }, draw: (painter: Painter) => void): void;
  /** A sheet of paper with a soft shadow, which does not show through see-through paper. */
  paper(box: Box, color: string): void;
  /** The shadows that `of` throws, all outside its outline or all inside it, the first on top; at least one. */
  shadows(of: Caster, shadows: readonly Shadow[]): void;
  text(block: TextBlock): void;
  /** Pieces of text, each in its own font, in `color` or its own colour; what sticks out of `within`, if given, is
   * cut off. */
  runs(runs: readonly TextRun[], color: string, within?: Box): void;
  diagram(o: MermaidObject): void;
  image(o: ImageObject): void;
}

/** What a diagram shows: its drawing, or why there is none yet. */
export type DiagramLook = (o: MermaidObject) => DiagramState;

/** The top of line `i` of `block`, where its glyphs start. */
export function glyphTop(block: TextBlock, i: number): number {
  return block.top + (i * LINE_HEIGHT + HALF_LEADING) * block.size;
}
