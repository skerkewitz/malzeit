// A Mermaid flowchart as shapes, connectors and frames (flowchart-conversion spec, ADR-6HYGENM0):
// what the boxes, arrows and texts are comes from Mermaid's parser, where they are from its drawing.
// The source is untrusted text: labels stay text, and every colour passes `colorIn`.
import { pointInLoop, type Box } from "./box";
import { colorIn, isDark } from "./color";
import { bindTo, withBinding, withEndOn } from "./connectors";
import { FLOWCHART_SHAPES } from "./flowchartShapes";
import { newId } from "./ids";
import { MAX_FRAME_NAME } from "./objects/frame";
import { DEFAULT_TEXT_SIZE, kindOf, layoutShapeText, shapeFormatted, textArea, textSizeOf } from "./shapes";
import { CONNECTOR_TEXT_SIZE } from "./connectorText";
import { reoutlined, reshaped, widthOf } from "./style";
import type { Measure } from "./text";
import { bounds, boundsOf, outlinePoints, transform, translation } from "./transform";
import type { BoardObject, ConnectorObject, ElbowLeg, FrameObject, HeadShape, ShapeEntry, ShapeObject } from "./types";

/** What is read of the model Mermaid's parser makes of a flowchart. */
export interface FlowModel {
  vertices: { id: string; text: string; labelType: string; type?: string; styles: string[]; classes: string[]; link?: string; icon?: string; img?: string }[];
  edges: { id: string; start: string; end: string; type: string; stroke: string; text: string; labelType: string; classes: string[]; style?: string[] }[];
  defaultStyle?: string[];
  classes: { id: string; styles: string[] }[];
  subgraphs: { id: string; title: string; nodes: string[]; classes: string[] }[];
  links: unknown[];
  callbacks: unknown[];
}

/** Where things are in Mermaid's drawing, by their ids, from its top left corner. */
export interface DrawnFlowchart {
  /** The boxes, and whether the drawing shows a text in them. */
  boxes: ReadonlyMap<string, Box & { text: boolean }>;
  subgraphs: ReadonlyMap<string, Box>;
  /** Points along each arrow, x0, y0, x1, y1, …, from its start to its end. */
  arrows: ReadonlyMap<string, readonly number[]>;
}

/** What of a flowchart the shapes do not show as Mermaid did. */
export interface FlowchartLosses {
  /** How many boxes have a shape malzeit has not, and took the nearest one. */
  nearest: number;
  /** How many boxes and arrows have a text in another colour than their line; malzeit keeps one for both. */
  oneColour: number;
  /** Whether a frame lies in another one, which does not take it along. */
  nested: boolean;
  /** What is not there at all. */
  leftOut: Set<"links" | "icons" | "pictures" | "diagrams inside boxes" | "colours of subgraphs" | "colours of its theme" | "some styles">;
}

/** The font size of Mermaid's drawing in malzeit's look. */
const FONT_SIZE = 16;
/** The widths of a line and of a thick one. */
const WIDTH = 2;
const THICK = 4;
const INK = "#1e1e1e";
const PAPER = "#ffffff";

/** The names `@{ shape: … }` takes for the shapes malzeit has, beside those of the brackets. */
const SAME: Partial<Record<ShapeEntry, string>> = {
  rect: "rect proc process rectangle squareRect",
  roundrect: "rounded event roundedRect",
  start: "terminal pill",
  "double-box": "fr-rect subprocess subproc framed-rectangle",
  cylinder: "cyl db database",
  circle: "circ",
  diamond: "diam decision question",
  hexagon: "hex prepare",
  "parallelogram-right": "lean-r lean-right in-out",
  "parallelogram-left": "lean-l lean-left out-in",
  trapezoid: "trap-b priority trapezoid-bottom",
  "trapezoid-down": "trap-t manual trapezoid-top inv-trapezoid",
  "double-circle": "dbl-circ double-circle",
  flag: "rect_left_inv_arrow",
  document: "doc document",
  cloud: "cloud",
  person: "person",
};
/** The nearest shape for the other names; a rectangle for those not here. */
const NEAREST: Partial<Record<ShapeEntry, string>> = {
  circle: "sm-circ start small-circle f-circ junction filled-circle cross-circ summary crossed-circle",
  "double-circle": "fr-circ stop framed-circle",
  "double-box": "lin-rect lined-rectangle lined-process lin-proc shaded-process div-rect div-proc divided-rectangle divided-process",
  diamond: "hourglass collate choice",
  cylinder: "h-cyl das horizontal-cylinder lin-cyl disk lined-cylinder datastore data-store",
  document: "docs documents st-doc stacked-document tag-doc tagged-document lin-doc lined-document flag paper-tape",
  start: "delay half-rounded-rectangle curv-trap curved-trapezoid display",
  trapezoid: "tri extract triangle notch-pent loop-limit notched-pentagon",
  "trapezoid-down": "flip-tri manual-file flipped-triangle bucket",
  cloud: "bang",
};
/** The shapes Mermaid fills with the colour of its lines. */
const SOLID = new Set("sm-circ start small-circle f-circ junction filled-circle fork join".split(" "));

function byName(names: Partial<Record<ShapeEntry, string>>): Map<string, ShapeEntry> {
  return new Map(Object.entries(names).flatMap(([entry, list]) => list.split(" ").map((name): [string, ShapeEntry] => [name, entry as ShapeEntry])));
}
const EXACT = new Map([...byName(SAME), ...FLOWCHART_SHAPES.map((s): [string, ShapeEntry] => [s.mermaid, s.entry])]);
const NEAR = byName(NEAREST);

const HEADS: Record<string, HeadShape> = { point: "arrow", circle: "circle", cross: "cross" };

// --- texts ---------------------------------------------------------------------------------------

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
const ICON = /(?<![\w:])fa[bklrs]?:fa-[\w-]+[ \t]*/g;

/** A label as the text it shows: `<br>` starts a line, other tags of HTML go, and `&…;` is the
 * character it stands for. */
function textOf(label: string, labelType: string, losses: FlowchartLosses): string {
  const text = label.replace(ICON, () => {
    losses.leftOut.add("icons");
    return "";
  });
  return (labelType === "markdown" ? text : text.replace(/\\n/g, "\n"))
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/?(?:a|b|big|code|del|div|em|font|i|p|pre|s|small|span|strong|sub|sup|u)(?:\s[^<>]*)?>/gi, "")
    .replace(/&(?:#(\d{1,7})|#x([\da-f]{1,6})|(\w{1,8}));/gi, (all, decimal, hex, name) => {
      if (name) return ENTITIES[name.toLowerCase()] ?? all;
      const code = decimal ? Number(decimal) : parseInt(hex, 16);
      return code > 31 && code <= 0x10ffff ? String.fromCodePoint(code) : all;
    })
    .trim();
}

// --- styles --------------------------------------------------------------------------------------

const READ = new Set(["fill", "stroke", "stroke-width", "stroke-dasharray", "color"]);

type Styles = Map<string, string>;

/** Reads a colour as CSS writes it, such as "red" or "#f00"; null for what is none. */
export type ColorReader = (css: string) => string | null;

function stylesOf(lists: readonly (readonly string[] | undefined)[], losses: FlowchartLosses): Styles {
  const out: Styles = new Map();
  for (const line of lists.flatMap((l) => l ?? [])) {
    const colon = line.indexOf(":");
    const name = line.slice(0, colon).trim().toLowerCase();
    if (colon < 1) continue;
    if (READ.has(name)) out.set(name, line.slice(colon + 1).replace(/!important/i, "").trim());
    else losses.leftOut.add("some styles");
  }
  return out;
}

/** The width in `styles`, or `usual`. */
function widthIn(styles: Styles, usual: number): number {
  const given = parseFloat(styles.get("stroke-width") ?? "");
  return Number.isFinite(given) ? given : usual;
}

/** The dash in `styles`; null when they say nothing about it. */
function dashIn(styles: Styles): "solid" | "dashed" | "dotted" | null {
  const dashes = styles.get("stroke-dasharray");
  if (dashes === undefined) return null;
  const first = parseFloat(dashes);
  if (!(first > 0)) return "solid";
  return first <= 3 ? "dotted" : "dashed";
}

// --- the conversion --------------------------------------------------------------------------------

export interface ConversionOptions {
  /** Where the top left corner of the drawing goes on the board, and its scale there. */
  at: { x: number; y: number; scale: number };
  measure: Measure;
  colour: ColorReader;
}

/** `shape` larger about its middle until its text fits at its size without breaking a word: malzeit
 * keeps more room around a text than Mermaid in some shapes. */
function roomy(shape: ShapeObject, measure: Measure): ShapeObject {
  if (!shape.text) return shape;
  const size = textSizeOf(shape);
  const widest = Math.max(...shape.text.split(/\s+/).map((word) => measure(word, size)));
  const both = shape.keepRatio || shape.shape === "diamond";
  let [w, h] = [shape.w, shape.h];
  for (let i = 0; i < 80; i++) {
    const next = { ...shape, x: shape.x - (w - shape.w) / 2, y: shape.y - (h - shape.h) / 2, w, h };
    const narrow = textArea(next).w < widest;
    if (!narrow && (shapeFormatted(next, measure)?.layout.size ?? layoutShapeText(next, shape.text, measure).size) >= size) return next;
    if (narrow || both) w += shape.w * 0.05;
    if (!narrow || both) h += shape.h * 0.05;
  }
  return shape;
}

/** `line` with its end `which`, which comes along (dx, dy), stuck to `target` just inside its
 * outline, so that a connector ends where Mermaid's arrow did. */
function endIn(line: ConnectorObject, which: "start" | "end", target: ShapeObject, dx: number, dy: number, measure: Measure): ConnectorObject {
  const from = which === "start" ? [line.x1, line.y1] : [line.x2, line.y2];
  const loop = outlinePoints(target, measure);
  let [x, y] = [target.x + target.w / 2, target.y + target.h / 2];
  for (let k = 0; k <= target.w + target.h; k++) {
    const [px, py] = [from[0] + dx * k, from[1] + dy * k];
    if (!pointInLoop(px, py, loop)) continue;
    [x, y] = [px, py];
    break;
  }
  const placed = which === "start" ? { ...line, x1: x, y1: y } : { ...line, x2: x, y2: y };
  return withBinding(placed, which, bindTo(target, x, y, measure));
}

/** Whether the points of `way` lie on one straight line. */
function isStraight(way: readonly number[]): boolean {
  const [x1, y1] = way;
  const [dx, dy] = [way[way.length - 2] - x1, way[way.length - 1] - y1];
  const length = Math.hypot(dx, dy) || 1;
  for (let i = 2; i < way.length; i += 2) if (Math.abs((way[i] - x1) * dy - (way[i + 1] - y1) * dx) / length > 1) return false;
  return true;
}

/** How much of a way may run neither across nor down at a turn, in the drawing's units: a round corner. */
const TURN = 12;

/** The inner segments of `way`, for an elbow that turns where Mermaid's arrow did and so keeps clear
 * of the same boxes; none when the way has only one turn, or does not run across and down. */
function turnsOf(way: readonly number[], scale: number): { axis: "x" | "y"; at: number }[] {
  const runs: { axis: "x" | "y"; at: number }[] = [];
  let turn = 0;
  for (let i = 0; i + 3 < way.length; i += 2) {
    const [x, y, nx, ny] = way.slice(i, i + 4);
    const [dx, dy] = [Math.abs(nx - x), Math.abs(ny - y)];
    if (Math.min(dx, dy) > 0.01 * Math.max(dx, dy)) {
      turn += Math.hypot(dx, dy);
      if (turn > TURN * scale) return [];
      continue;
    }
    // A run down stays at one x, and one across at one y.
    const run = dx < dy ? ({ axis: "x", at: x } as const) : ({ axis: "y", at: y } as const);
    const last = runs[runs.length - 1];
    if (last?.axis !== run.axis) runs.push(run);
    else if (Math.abs(last.at - run.at) > scale) return [];
    turn = 0;
  }
  return runs.slice(1, -1);
}

/** `line` with an inner segment at each of `turns`. */
function withLegs(line: ConnectorObject, turns: readonly { axis: "x" | "y"; at: number }[]): ConnectorObject {
  if (!turns.length) return line;
  const legs = turns.map(({ axis, at }): ElbowLeg => {
    const [from, to] = axis === "x" ? [line.x1, line.x2] : [line.y1, line.y2];
    const t = Math.abs(to - from) > 1 ? Math.min(1, Math.max(0, (at - from) / (to - from))) : 0.5;
    return { axis, t, d: at - from - t * (to - from) };
  });
  return { ...line, legs };
}

function unit(dx: number, dy: number): [number, number] {
  const length = Math.hypot(dx, dy) || 1;
  return [dx / length, dy / length];
}

/** How many subgraphs each subgraph is in. */
function depths(subgraphs: FlowModel["subgraphs"]): Map<string, number> {
  const parent = new Map(subgraphs.flatMap((s) => s.nodes.map((n): [string, string] => [n, s.id])));
  return new Map(
    subgraphs.map((s) => {
      let depth = 0;
      for (let id = parent.get(s.id); id !== undefined && depth <= subgraphs.length; id = parent.get(id)) depth++;
      return [s.id, depth];
    }),
  );
}

/** The objects for `model` as `drawn`: the frames first, the outer before the inner, then the shapes,
 * then the connectors. What the drawing does not show, such as an invisible arrow, is left out. */
export function flowchartObjects(model: FlowModel, drawn: DrawnFlowchart, { at, measure, colour }: ConversionOptions): { objects: BoardObject[]; losses: FlowchartLosses } {
  const losses: FlowchartLosses = { nearest: 0, oneColour: 0, nested: false, leftOut: new Set() };
  const { leftOut } = losses;
  if (model.links.length || model.callbacks.length) leftOut.add("links");
  const classes = new Map(model.classes.map((c) => [c.id, c.styles]));
  const ofClasses = (names: readonly string[]) => names.map((c) => classes.get(c));
  const read = (css: string | undefined) => colorIn(css && css !== "none" && css !== "transparent" ? colour(css) : null);
  const placed = (b: Box): Box => ({ x: at.x + b.x * at.scale, y: at.y + b.y * at.scale, w: b.w * at.scale, h: b.h * at.scale });
  const wide = (width: number) => widthOf(width * at.scale) ?? WIDTH;
  const size = Math.round(FONT_SIZE * at.scale * 10) / 10;
  const targets = new Map<string, ShapeObject | FrameObject>();

  const depth = depths(model.subgraphs);
  const styled = new Map(model.vertices.map((v) => [v.id, v]));
  for (const s of [...model.subgraphs].sort((a, b) => depth.get(a.id)! - depth.get(b.id)!)) {
    const box = drawn.subgraphs.get(s.id);
    if (!box) continue;
    if (depth.get(s.id)) losses.nested = true;
    if (s.classes.length || styled.get(s.id)?.styles.length) leftOut.add("colours of subgraphs");
    const name = textOf(s.title, "text", losses).replace(/\s+/g, " ").slice(0, MAX_FRAME_NAME);
    targets.set(s.id, { id: newId(), type: "frame", ...placed(box), name });
  }

  for (const v of model.vertices) {
    const box = drawn.boxes.get(v.id);
    if (!box || targets.has(v.id)) continue;
    const type = v.type ?? "rect";
    const inside = type === "embed";
    if (inside) leftOut.add("diagrams inside boxes");
    if (v.icon) leftOut.add("icons");
    if (v.img) leftOut.add("pictures");
    const entry = EXACT.get(type) ?? NEAR.get(type) ?? "rect";
    if (!EXACT.has(type) && !inside) losses.nearest++;
    const styles = stylesOf([classes.get("default"), ...ofClasses(v.classes), v.styles], losses);
    const [stroke, words] = [read(styles.get("stroke")), read(styles.get("color"))];
    const solid = SOLID.has(type);
    const none = ["none", "transparent"].includes(styles.get("fill") ?? "");
    const fill = none ? null : (read(styles.get("fill")) ?? (solid ? (stroke ?? INK) : PAPER));
    // One colour for the line and the text: the text's, which has to be read on the fill.
    const legible = stroke && isDark(stroke) !== isDark(fill ?? PAPER) ? stroke : null;
    const text = box.text ? textOf(v.text, v.labelType, losses) : "";
    const color = words ?? (text ? legible : stroke) ?? (text && fill && isDark(fill) ? PAPER : INK);
    if (text && stroke && stroke !== words) losses.oneColour++;
    let shape: ShapeObject = { id: newId(), type: "shape", shape: kindOf(entry), ...placed(box), color, width: wide(widthIn(styles, WIDTH)) };
    if (fill) shape.fill = fill;
    if (text) shape.text = text;
    if (text && size !== DEFAULT_TEXT_SIZE) shape.textSize = size;
    if (text && v.labelType === "markdown") shape.markdown = true;
    shape = reshaped(shape, entry) as ShapeObject;
    // A box in Mermaid has a form and no meaning: a pill is not yet a start.
    delete shape.meaning;
    targets.set(v.id, roomy(reoutlined(shape, dashIn(styles) ?? "solid") as ShapeObject, measure));
  }

  const connectors: ConnectorObject[] = [];
  for (const e of model.edges) {
    const way = drawn.arrows.get(e.id)?.map((v, i) => (i % 2 ? at.y : at.x) + v * at.scale);
    const [from, to] = [targets.get(e.start), targets.get(e.end)];
    if (!way || way.length < 4 || !from || !to || e.stroke === "invisible") continue;
    const styles = stylesOf([model.defaultStyle, ...ofClasses(e.classes), e.style], losses);
    const [stroke, words] = [read(styles.get("stroke")), read(styles.get("color"))];
    const text = textOf(e.text, e.labelType, losses);
    const color = stroke ?? INK;
    if (text && words && words !== color) losses.oneColour++;
    const n = way.length;
    let line: ConnectorObject = { id: newId(), type: "connector", x1: way[0], y1: way[1], x2: way[n - 2], y2: way[n - 1], color, width: wide(widthIn(styles, e.stroke === "thick" ? THICK : WIDTH)) };
    const kind = /^(double_)?arrow_(\w+)$/.exec(e.type);
    const head = HEADS[kind?.[2] ?? ""];
    if (head) line.endHead = head;
    if (head && kind![1]) line.startHead = head;
    const dash = dashIn(styles) ?? (e.stroke === "dotted" ? "dotted" : "solid");
    if (dash !== "solid") line.dash = dash;
    const bent = !isStraight(way);
    if (bent) line.route = "elbow";
    if (text) line.text = text;
    if (text && size !== CONNECTOR_TEXT_SIZE) line.textSize = size;
    if (text && e.labelType === "markdown") line.markdown = true;
    line = from.type === "frame" ? withEndOn(line, "start", from, measure) : endIn(line, "start", from, ...unit(way[0] - way[2], way[1] - way[3]), measure);
    line = to.type === "frame" ? withEndOn(line, "end", to, measure) : endIn(line, "end", to, ...unit(way[n - 2] - way[n - 4], way[n - 1] - way[n - 3]), measure);
    connectors.push(bent ? withLegs(line, turnsOf(way, at.scale)) : line);
  }
  return { objects: [...targets.values(), ...connectors], losses };
}

/** The room between a diagram and what it was converted into, in board units. */
const GAP = 60;

/** `made` moved beside `diagram`: to its right, or below, left or above when only there nothing else
 * of `others` is in the way; to its right again when something is on every side. */
export function placeBeside(made: BoardObject[], diagram: Box, others: readonly BoardObject[], measure: Measure): BoardObject[] {
  const box = boundsOf(made, measure)!;
  const taken = others.filter((o) => o.type !== "frame").map((o) => bounds(o, measure));
  const { x, y, w, h } = diagram;
  const places = [
    { x: x + w + GAP, y },
    { x, y: y + h + GAP },
    { x: x - GAP - box.w, y },
    { x, y: y - GAP - box.h },
  ];
  const free = (p: { x: number; y: number }) => !taken.some((t) => t.x < p.x + box.w && t.x + t.w > p.x && t.y < p.y + box.h && t.y + t.h > p.y);
  const to = places.find(free) ?? places[0];
  const by = translation(to.x - box.x, to.y - box.y);
  return made.map((o) => transform(o, by));
}
