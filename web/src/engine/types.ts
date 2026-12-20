// The objects on the board, in canvas units (ADR-6HK9Y5RS). The .malzeit file format and live
// collaboration build on these shapes later.

export interface Stroke {
  id: string;
  type: "stroke";
  /** Flat list x0, y0, x1, y1, ... */
  points: number[];
  color: string;
  width: number;
}

/** Where the end of a line or arrow sticks to another object: the object's id and the end's
 * place as fractions of the object's box (connectors spec). */
export interface Binding {
  id: string;
  fx: number;
  fy: number;
}

/** The shapes a connector's end can have (prototype for #77). */
export type HeadShape = "none" | "arrow" | "triangle" | "diamond" | "circle" | "bar";
/** How a connector runs from its start to its end. */
export type Route = "straight" | "elbow" | "curve";
export type DashStyle = "solid" | "dashed" | "dotted";

export interface LineObject {
  id: string;
  type: "line" | "arrow";
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  width: number;
  /** The object the start (x1, y1) sticks to, if any. */
  start?: Binding;
  /** The object the end (x2, y2) sticks to, if any. */
  end?: Binding;
  /** Prototype (#77): the heads; left out, a line has none and an arrow an "arrow" at its end. */
  startHead?: HeadShape;
  endHead?: HeadShape;
  dash?: "dashed" | "dotted";
  route?: "elbow" | "curve";
  /** How far the middle is pushed off the straight way, in canvas units: sideways from the
   * chord for a curve, along the middle segment's axis for an elbow. */
  bend?: number;
}

/** The kinds of shape the shape tool draws (shape-tools spec, "Six shapes"). */
export type ShapeKind = "rect" | "ellipse" | "diamond" | "roundrect" | "cylinder" | "cloud";
export type OutlineStyle = "solid" | "dashed" | "dotted";
/** How a shape's text fits (shape-text spec, "How the text fits"). */
export type TextFit = "shrink" | "grow" | "overflow";

/** A shape of any kind, stored normalised: (x, y) is the top left corner of the box it fills,
 * w and h >= 0. Properties at their default are left out: no fill, a solid outline, no text,
 * text size 24, text that shrinks (design of add-shapes, ADR-6HPC35GD). */
export interface ShapeObject {
  id: string;
  type: "shape";
  shape: ShapeKind;
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  width: number;
  /** "#rrggbb" or "#rrggbbaa". */
  fill?: string;
  outline?: "dashed" | "dotted";
  text?: string;
  textSize?: number;
  fit?: "grow" | "overflow";
}

/** (x, y) is the top left corner of the first line; `size` is the font size. */
export interface TextObject {
  id: string;
  type: "text";
  x: number;
  y: number;
  text: string;
  size: number;
  color: string;
}

/** A sticky note: (x, y) is its top left corner. Its font size follows from text and size. */
export interface NoteObject {
  id: string;
  type: "note";
  x: number;
  y: number;
  w: number;
  h: number;
  text: string;
  color: string;
}

/** A Mermaid diagram (mermaid-diagrams spec): its source, and the box on the board its drawing
 * is fitted into. The drawing is not stored; it is made from the source again. */
export interface MermaidObject {
  id: string;
  type: "mermaid";
  x: number;
  y: number;
  w: number;
  h: number;
  source: string;
}

/** An image (images spec): the box on the board its picture is drawn into, and the name of the
 * picture, which is stored once apart from the objects (picture.ts). */
export interface ImageObject {
  id: string;
  type: "image";
  x: number;
  y: number;
  w: number;
  h: number;
  picture: string;
  name?: string;
  description?: string;
}

export type BoardObject = Stroke | LineObject | ShapeObject | TextObject | NoteObject | MermaidObject | ImageObject;

/** What part of the canvas the window shows: canvas point p appears at (p - (x, y)) * zoom. */
export interface View {
  x: number;
  y: number;
  zoom: number;
}
