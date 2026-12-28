// The objects on the board, in canvas units (ADR-6J5CE0DS). The .malzeit file format and live
// collaboration build on these shapes later.
import type { LayoutGrid } from "./layoutGrid";

/** What every object can have besides its own properties (arranging spec); each is left out at
 * its default. */
export interface Arranged {
  /** The ids of the groups the object is in, the innermost first (groups.ts). */
  groups?: string[];
  /** How much of the object shows as a whole, from 0 to 1, besides the opacity of its colours; left out at 1
   * (fades.ts). Frames have none. */
  opacity?: number;
  /** The opacity of groups the object is in, by their ids, each left out at 1. Every member carries it; where they
   * differ, that of the lowest one with a value counts. */
  groupOpacity?: Record<string, number>;
  /** Locked: nothing changes the object until it is unlocked. */
  locked?: true;
  /** The object's place in the drawing order; without it, its place in the list (order.ts). */
  order?: string;
  /** The id of the frame the object is in, also for a frame; read it through `holders` (frameTree.ts). */
  frame?: string;
}

/** What an object that can turn has besides (ADR-6J3VPXSA): x, y, w and h are its box before it turns. */
export interface Turned {
  /** How far it is turned clockwise about the middle of its box, in degrees below 360; left out at 0. */
  angle?: number;
}

export interface Stroke extends Arranged {
  id: string;
  type: "stroke";
  /** Flat list x0, y0, x1, y1, ... */
  points: number[];
  color: string;
  width: number;
  /** Drawn with the highlighter: it colours what lies below it as ink does (highlighter spec, ADR-6J3XA533); left out for
   * the pen's. */
  highlight?: true;
}

/** Where the end of a connector sticks to another object: the object's id and the end's
 * place as fractions of the object's box (connectors spec). */
export interface Binding {
  id: string;
  fx: number;
  fy: number;
  /** The line and its head end at that place, also inside the object; left out when they end at its
   * outline (ADR-6J0Y2S6V). */
  exact?: true;
}

/** The heads a connector's end can have (connectors spec, "Connector heads"). */
export type HeadShape = "none" | "arrow" | "triangle" | "hollow-triangle" | "diamond" | "hollow-diamond" | "circle" | "bar" | "cross";
/** How a connector runs from its start to its end (connectors spec, "Connector routes"). */
export type Route = "straight" | "elbow" | "curve";
export type DashStyle = "solid" | "dashed" | "dotted";
/** How a line ends without a head (drawing-style spec, "Flat ends"). */
export type LineEnds = "round" | "flat";

/** A control point of a connector, kept relative to its ends: it lies at the share `t` of the
 * way from start to end, moved by (dx, dy) in canvas units (design of connector-control-points). */
export interface ViaPoint {
  t: number;
  dx: number;
  dy: number;
}

/** An inner segment of an elbow: it runs across `axis`, on which it lies at the share `t` of the
 * way between the connector's ends plus `d` canvas units (ADR-6J5CE00R). */
export interface ElbowLeg {
  axis: "x" | "y";
  t: number;
  d: number;
}

/** The texts a connector can carry, each a property of its own, so that two people can write at
 * different places of one connector (connector-text spec): on the line, at its start, at its end. */
export type TextPlace = "text" | "startText" | "endText";

/** A connector: a line from (x1, y1) to (x2, y2), with or without heads, through its control
 * points (ADR-6J5CE00R). Properties at their default are left out: no heads,
 * solid, straight, no control points, no legs, no bend. A head set to
 * "none" means none as well; it is written where a head was removed (design of add-connectors). */
export interface ConnectorObject extends Arranged {
  id: string;
  type: "connector";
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
  startHead?: HeadShape;
  endHead?: HeadShape;
  dash?: "dashed" | "dotted";
  /** Its ends without a head, and its dashes, are flat; left out when they are round (lineEnds.ts). */
  ends?: "flat";
  route?: "elbow" | "curve";
  /** The control points of a straight or curved connector, ordered by `t`. */
  via?: ViaPoint[];
  /** The inner segments of an elbow the user gave more than its own three, from start to end;
   * their axes take turns. */
  legs?: ElbowLeg[];
  /** How far the middle segment of an elbow without legs lies off the middle between the ends, in canvas units.
   * On a curve without `via`, as format 5 kept it: how far its middle lies off the straight way,
   * to the left of the way from start to end, read as one control point. */
  bend?: number;
  text?: string;
  startText?: string;
  endText?: string;
  /** The share of the way along the drawn line at which the middle of `text` lies; left out for
   * the middle. */
  textAt?: number;
  /** The size of all its texts; left out for small (CONNECTOR_TEXT_SIZE). */
  textSize?: number;
  /** Its texts are read as Markdown; left out when off. */
  markdown?: true;
  font?: TextFont;
  /** Long lines in its code blocks are cut off at the edge; left out when they wrap (ADR-6J5CE1D6). */
  cutCode?: true;
}

/** The further shapes of a flowchart, each with brackets of its own in Mermaid (ADR-6HYD84K8): in
 * their order there `{{ }}`, `[/ /]`, `[\ \]`, `[/ \]`, `[\ /]`, `[[ ]]`, `((( )))` and `> ]`. */
export type FlowKind = "hexagon" | "parallelogram-right" | "parallelogram-left" | "trapezoid" | "trapezoid-down" | "double-box" | "double-circle" | "flag";
/** The kinds a shape holds (ADR-6J5CE0X0; the flowchart shapes ADR-6HYD84K8, polygons ADR-6J5CE14V,
 * arcs ADR-6J3Y3344). */
export type ShapeKind = "rect" | "ellipse" | "diamond" | "cylinder" | "cloud" | "person" | "document" | "polygon" | "arc" | FlowKind;
/** The meanings that draw a form a plain shape has too, so that the shape holds them beside its
 * form (shape-meanings spec). A person and a document have forms of their own, which say it. */
export type FormMeaning = "start" | "step" | "decision" | "system" | "store";
/** What the shape chooser offers (shape-tools spec, "Six shapes", "Square and Circle"): the
 * kinds; the rounded box, a rectangle that starts with round corners; Square and Circle, a
 * rectangle and an ellipse that start with equal sides and keep their proportions; and the shapes
 * with a meaning. */
export type ShapeEntry = ShapeKind | "roundrect" | "square" | "circle" | FormMeaning;
/** A rectangle's corner radius in canvas units: one for all four corners, or one per corner,
 * top left, top right, bottom right, bottom left (shape-tools spec, "Corner radius"). */
export type Corners = number | [number, number, number, number];
/** A corner of a polygon as shares of its box, from [0, 0] at the top left to [1, 1] (ADR-6J5CE14V). */
export type PolygonCorner = [number, number];
export type OutlineStyle = DashStyle | "none";
/** How a shape's text fits (shape-text spec, "How the text fits"). */
export type TextFit = "shrink" | "grow" | "overflow";
/** How a shape's text lies in it from left to right (shape-text spec, "Text alignment"). */
export type TextAlign = "left" | "center" | "right";

/** How a gradient runs: along a line, or outwards from a centre. */
export type GradientKind = "linear" | "radial";
/** How the fill of a shape goes on after its first colour, which is `fill` (gradient.ts). */
export interface Gradient {
  kind: GradientKind;
  /** Where the first colour is, and where the last one: of a linear gradient the ends of its line, of a radial one its centre and
   * a place on the ellipse it reaches to. Both are shares of the shape's box, and may lie outside it. */
  from: [number, number];
  to: [number, number];
  /** The colours after the first, each with its share of the way: for now a single one, at 1. */
  stops: [number, string][];
}

/** A shape of any kind, stored normalised: (x, y) is the top left corner of the box it fills,
 * w and h >= 0. Properties at their default are left out: no fill, a solid outline, no text,
 * text size 24, text that shrinks, centred and shown as typed (design of add-shapes,
 * ADR-6J5CE0X0, ADR-6HWXVPPZ). */
/** One shadow, in canvas units: how far it lies to the right and down, whatever the angle of the object, how blurred it is as
 * a standard deviation, and its colour with its opacity. */
export interface Shadow {
  x: number;
  y: number;
  blur: number;
  color: string;
  /** It lies on the object and not around it. */
  inside?: true;
}
/** One of malzeit's looks, or a shadow of one's own (shadow.ts). */
export type ShadowLook = "raised" | "sunken" | Shadow;

/** What can have a shadow, which is left out for none. */
export interface Shadowed {
  shadow?: ShadowLook;
}

export interface ShapeObject extends Arranged, Turned, Lettered, Shadowed {
  id: string;
  type: "shape";
  shape: ShapeKind;
  /** What it stands for; counts only while the shape has that meaning's form (`meaningOf`). */
  meaning?: FormMeaning;
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  width: number;
  /** "#rrggbb" or "#rrggbbaa". */
  fill?: string;
  /** Makes the fill a gradient; left out for a plain one, and not drawn without a fill. Read it through `gradientOf`. */
  gradient?: Gradient;
  /** "none" counts only while the shape has a fill or a text, on an arc only a fill; read it through `outlineOf` (ADR-6J3V3P0S). */
  outline?: "dashed" | "dotted" | "none";
  /** As that of a connector, for an arc that is a line. */
  ends?: "flat";
  text?: string;
  /** The colour of the text, as `color`; left out when it is that of the outline (ADR-6HZFWS02). */
  textColor?: string;
  textSize?: number;
  fit?: "grow" | "overflow";
  textAlign?: "left" | "right";
  /** Its text is read as Markdown; left out when off. */
  markdown?: true;
  font?: TextFont;
  /** Long lines in its code blocks are cut off at the edge; left out when they wrap (ADR-6J5CE1D6). */
  cutCode?: true;
  /** Drawn on rectangles only; none for sharp corners. A number when the four corners are equal. */
  radius?: Corners;
  /** The corners of a polygon in their order, which has at least three; other kinds do not draw them. */
  corners?: PolygonCorner[];
  /** The places in `corners` of the smooth ones, in ascending order; left out when all are sharp (ADR-6J4ZK2WZ). */
  smooth?: number[];
  /** Where an arc starts and ends, in degrees from the top, clockwise, from 0 to below 360; left out at ARC_START
   * and ARC_END (arc.ts). It is a full ring when both are the same. Other kinds do not draw them. */
  arcStart?: number;
  arcEnd?: number;
  /** The hole in a filled arc, as a share of its radius from 0 to below 1; left out for none. */
  hole?: number;
  /** Keep proportions: every resize keeps w / h (move-and-resize spec); left out when off. */
  keepRatio?: true;
}

/** The fonts malzeit brings along (ADR-6J02RJ9Y); an object without one is set in the system's font. */
export type TextFont = "sans" | "serif" | "mono" | "hand";

/** A weight between regular and bold, for all of a text but what is bold anyway. */
export type TextWeight = "medium" | "semibold";

/** How the letters of a text or of the text in a shape are set besides their font (ADR-6J451XDN). */
export interface Lettered {
  /** Left out for regular. */
  weight?: TextWeight;
  /** The room between two letters besides their own, as a share of the text size; left out at 0. */
  letterSpacing?: number;
}

/** (x, y) is the top left corner of the first line; `size` is the font size, of body text when
 * `markdown` has its text read as Markdown (text-tool spec). */
export interface TextObject extends Arranged, Turned, Lettered {
  id: string;
  type: "text";
  x: number;
  y: number;
  /** The width its lines wrap at (ADR-6J0Y5C5V); left out when they break only where typed. Its height
   * always follows from its lines. */
  w?: number;
  text: string;
  size: number;
  color: string;
  markdown?: true;
  font?: TextFont;
  /** Long lines in its code blocks are cut off at the edge; only with a width (ADR-6J5CE1D6). */
  cutCode?: true;
}

/** A sticky note: (x, y) is its top left corner. Its font size follows from text and size. With
 * `markdown` its text is read as Markdown and aligned left; without it, the text shows as typed,
 * centred (sticky-notes spec, ADR-6J5CE0D7). */
export interface NoteObject extends Arranged {
  id: string;
  type: "note";
  x: number;
  y: number;
  w: number;
  h: number;
  text: string;
  color: string;
  markdown?: true;
  font?: TextFont;
  /** Long lines in its code blocks are cut off at the edge; left out when they wrap (ADR-6J5CE1D6). */
  cutCode?: true;
  /** Keep proportions, as on shapes. */
  keepRatio?: true;
}

/** A Mermaid diagram (mermaid-diagrams spec): its source, and the box on the board its drawing
 * is fitted into. The drawing is not stored; it is made from the source again. */
export interface MermaidObject extends Arranged {
  id: string;
  type: "mermaid";
  x: number;
  y: number;
  w: number;
  h: number;
  source: string;
  /** How the whole diagram looks (diagramLooks.ts); without one it is Plain, black on white. */
  look?: "board" | "mermaid";
}

/** An image (images spec): the box on the board its picture is drawn into, and the name of the
 * picture, which is stored once apart from the objects (picture.ts). */
export interface ImageObject extends Arranged, Turned, Shadowed {
  id: string;
  type: "image";
  x: number;
  y: number;
  w: number;
  h: number;
  picture: string;
  name?: string;
  description?: string;
  /** How the picture sits in the box; Fill when left out. */
  fit?: "fit" | "crop";
  /** With Crop, where the picture is, relative to the box's top left corner, in canvas units (ADR-6HVQ4379). */
  crop?: { x: number; y: number; w: number; h: number };
  /** Keep proportions, as on shapes; new images have it (images spec). */
  keepRatio?: true;
}

/** How an image's picture sits in its box (images spec). */
export type ImageFit = "fill" | "fit" | "crop";

/** A frame (frames spec): a named area that holds the objects whose `frame` is its id. */
export interface FrameObject extends Arranged {
  id: string;
  type: "frame";
  x: number;
  y: number;
  w: number;
  h: number;
  name: string;
  /** Its layout grids (layoutGrid.ts), in the order they are drawn; without them, it has none. */
  grids?: LayoutGrid[];
  /** It stands in the drawing order with all it holds as one thing; without it, it lies below
   * everything beside it (order.ts). */
  layer?: true;
  /** Its title is not drawn (ADR-6JE00JZ1); left out while it is. That of a frame in another one never is. */
  hideTitle?: true;
  /** Its look, by the names a shape has for it (frameLook.ts, which reads them): white when left out, and "none" for no fill. */
  fill?: string;
  gradient?: Gradient;
  /** "none" counts only while the frame has a fill. */
  outline?: "dashed" | "dotted" | "none";
  color?: string;
  /** Left out for the thin edge, which is a pixel wide at every zoom; then there is no colour, and no line style but "none". */
  width?: number;
}

export type BoardObject = Stroke | ConnectorObject | ShapeObject | TextObject | NoteObject | MermaidObject | ImageObject | FrameObject;

/** The board's grid (grid.ts): an entry of a board that is no object on the canvas. Its id is
 * always "grid", so a board has one. */
export interface GridEntry {
  id: string;
  type: "grid";
  on: boolean;
  /** The side of the squares, in canvas units. */
  step: number;
}

/** A colour of a board's palette (boardPalette.ts). */
export interface PaletteColor {
  /** Empty for a colour without a name. */
  name: string;
  /** Where it stands among the colours added to the board. */
  place?: number;
}

/** What a board's palette has other than malzeit's: another entry that is no object. Its id is
 * always "palette". Each colour, `#rrggbb`, is a property of its own, so that two people changing
 * different ones both keep their change; `false` takes one of malzeit's colours out. */
export interface PaletteEntry {
  id: string;
  type: "palette";
  [color: `#${string}`]: PaletteColor | false;
}

/** What a board is about (about.ts): an entry that is no object, too. Its id is always "about". Each tag
 * is a property of its own under its lower case, so that two people adding different ones both keep theirs. */
export interface AboutEntry {
  id: string;
  type: "about";
  description?: string;
  [tag: `tag:${string}`]: string;
}

/** What a board's list holds, in files, in a room and in the shared board. */
export type BoardEntry = BoardObject | GridEntry | PaletteEntry | AboutEntry;

/** What part of the canvas the window shows: canvas point p appears at (p - (x, y)) * zoom. */
export interface View {
  x: number;
  y: number;
  zoom: number;
}
