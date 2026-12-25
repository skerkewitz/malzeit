// A flowchart drawn with shapes and connectors as the source of a Mermaid flowchart (shapes-to-mermaid
// spec, ADR-6HYGAVFX). The layout stays behind, since Mermaid does its own; the boxes, the arrows, their
// texts and their colours go along. The same objects always give the same source.
import type { Box } from "./box";
import { headsOf } from "./connectorPath";
import { FLOWCHART_SHAPES } from "./flowchartShapes";
import { isFrame } from "./frames";
import { holders, withContents } from "./frameTree";
import { labelOf, wholeLine, wordsOf } from "./mermaidLabel";
import { noteTextColor } from "./note";
import { cornersOf, drawnCorners, entryOf, outlineOf } from "./shapes";
import { DEFAULT_STYLE, DEFAULT_WIDTH } from "./style";
import type { Measure } from "./text";
import { bounds, boundsOf } from "./transform";
import type { BoardObject, ConnectorObject, FrameObject, HeadShape, NoteObject, ShapeEntry, ShapeObject } from "./types";

/** What a flowchart has no place for, and how many of each the source leaves out. `loose` are the
 * connectors that do not join two boxes, `ends` the texts at the ends of those that do. */
export type LeftOut = Partial<Record<"loose" | "ends" | "note" | "text" | "stroke" | "highlight" | "image" | "mermaid", number>>;

export interface Flowchart {
  source: string;
  leftOut: LeftOut;
  /** The box around what the source was made from. */
  box: Box;
}

type Node = ShapeObject | NoteObject;
type Part = Node | FrameObject;
type Joined = ConnectorObject & Required<Pick<ConnectorObject, "start" | "end">>;

/** The parts of the board that make up the flowchart, in the board's order. */
interface Parts {
  chosen: BoardObject[];
  nodes: Node[];
  frames: FrameObject[];
  /** The nodes and frames directly in each of the frames, and under null those in none of them. */
  inside: Map<string | null, Part[]>;
  arrows: Joined[];
}

/** An arrow as Mermaid writes it: from one id to another, with its link. */
interface Arrow {
  from: Part;
  to: Part;
  link: string;
  o: Joined;
}

function partsOf(objects: readonly BoardObject[], ids: Iterable<string>): Parts {
  const all = withContents(objects, ids);
  const chosen = objects.filter((o) => all.has(o.id));
  const ends = new Map(chosen.filter((o): o is Part => o.type === "shape" || o.type === "note" || isFrame(o)).map((o) => [o.id, o]));
  const holder = holders(objects);
  const isIn = (id: string, frame: string) => {
    for (let at = holder.get(id); at !== undefined; at = holder.get(at)) if (at === frame) return true;
    return false;
  };
  const arrows = chosen.filter((o): o is Joined => {
    if (o.type !== "connector" || !o.start || !o.end) return false;
    const [from, to] = [ends.get(o.start.id), ends.get(o.end.id)];
    // Mermaid draws no arrow between a subgraph and what is in it.
    return !!from && !!to && !isIn(from.id, to.id) && !isIn(to.id, from.id) && !(isFrame(from) && from === to);
  });
  const joined = new Set(arrows.flatMap((o) => [o.start.id, o.end.id]));
  const nodes = chosen.filter((o): o is Node => o.type === "shape" || (o.type === "note" && joined.has(o.id)));
  // An empty frame is a box only for an arrow, and then the frames around it hold one.
  const frames = chosen.filter(isFrame).filter((f) => joined.has(f.id) || nodes.some((o) => isIn(o.id, f.id)) || [...joined].some((id) => isIn(id, f.id)));
  const inside = new Map<string | null, Part[]>([null, ...frames.map((f) => f.id)].map((id) => [id, []]));
  for (const o of [...frames, ...nodes]) {
    const around = holder.get(o.id);
    (inside.get(around ?? null) ?? inside.get(null)!).push(o);
  }
  return { chosen, nodes, frames, inside, arrows };
}

/** Whether the objects `ids`, with what the frames among them hold, have anything for a flowchart. */
export function hasFlowchart(objects: readonly BoardObject[], ids: readonly string[]): boolean {
  const { nodes, arrows } = partsOf(objects, ids);
  return nodes.length + arrows.length > 0;
}

/** The flowchart the objects `ids` make up, or null when there is none. */
export function flowchartOf(objects: readonly BoardObject[], ids: readonly string[], measure: Measure): Flowchart | null {
  const parts = partsOf(objects, ids);
  const { chosen, nodes, frames, inside, arrows } = parts;
  if (nodes.length + arrows.length === 0) return null;
  const boxes = new Map<string, Box>([...nodes, ...frames].map((o) => [o.id, bounds(o, measure)]));
  // A frame stands where its first box is read, since it reaches over many rows.
  const readAt = new Map<string, Box>();
  const read = (id: string | null): Part[] => {
    for (const f of inside.get(id)!.filter(isFrame)) {
      const [first] = read(f.id);
      readAt.set(f.id, first ? (readAt.get(first.id) ?? boxes.get(first.id)!) : boxes.get(f.id)!);
    }
    const inOrder = readingOrder(inside.get(id)!, (o) => readAt.get(o.id) ?? boxes.get(o.id)!);
    inside.set(id, inOrder);
    return inOrder;
  };

  const names = new Names();
  /** The parts in the order of the source. */
  const written: Part[] = [];
  const lines: string[] = [];
  const place = (o: Part, indent: string): void => {
    written.push(o);
    if (!isFrame(o)) {
      lines.push(wholeLine(`${indent}${names.give(o)}${boxOf(o)}`));
      return;
    }
    lines.push(wholeLine(`${indent}subgraph ${names.give(o)} [${labelOf(o.name)}]`));
    for (const held of inside.get(o.id)!) place(held, `${indent}  `);
    lines.push(`${indent}end`);
  };
  for (const o of read(null)) place(o, "  ");

  const at = new Map(written.map((o, i) => [o.id, i]));
  const partOf = (id: string) => written[at.get(id)!];
  const usual = usualWidth([...nodes.filter((o): o is ShapeObject => o.type === "shape" && outlineOf(o) !== "none"), ...arrows]);
  const links = arrows
    .map((o) => arrowOf(o, partOf(o.start.id), partOf(o.end.id), usual))
    .sort((a, b) => at.get(a.from.id)! - at.get(b.from.id)! || at.get(a.to.id)! - at.get(b.to.id)!);
  for (const { from, to, link } of links) lines.push(wholeLine(`  ${names.of(from)} ${link} ${names.of(to)}`));
  lines.push(...written.flatMap((o) => styleOf(o, names.of(o))), ...linkStyles(links));

  const used = new Set<string>([...written, ...arrows].map((o) => o.id));
  return {
    source: [`flowchart ${directionOf(links, boxes)}`, ...lines].join("\n"),
    leftOut: leftOutOf(chosen, used, arrows),
    box: boundsOf([...written, ...arrows], measure)!,
  };
}

/** `some` as one reads a page: in rows from the top, each from the left. In a row is what has its
 * middle beside the row's first box, and that box's middle beside itself. */
function readingOrder<T>(some: readonly T[], boxAt: (o: T) => Box): T[] {
  let rest = [...some].sort((a, b) => boxAt(a).y - boxAt(b).y || boxAt(a).x - boxAt(b).x);
  const out: T[] = [];
  while (rest.length > 0) {
    const first = boxAt(rest[0]);
    const inRow = (o: T) => beside(boxAt(o), first) && beside(first, boxAt(o));
    out.push(...rest.filter(inRow).sort((a, b) => boxAt(a).x - boxAt(b).x));
    rest = rest.filter((o) => !inRow(o));
  }
  return out;
}

/** Whether the middle of `a` is no higher or lower than `b` reaches. */
const beside = (a: Box, b: Box) => a.y + a.h / 2 >= b.y && a.y + a.h / 2 <= b.y + b.h;

/** From left to right or from the top down, by where most arrows go; by their lengths when as many go
 * the one way as the other. */
function directionOf(arrows: readonly Arrow[], boxes: ReadonlyMap<string, Box>): "LR" | "TB" {
  let count = 0;
  let length = 0;
  for (const { from, to } of arrows) {
    const [a, b] = [boxes.get(from.id)!, boxes.get(to.id)!];
    const across = Math.abs(a.x + a.w / 2 - b.x - b.w / 2) - Math.abs(a.y + a.h / 2 - b.y - b.h / 2);
    count += Math.sign(across);
    length += across;
  }
  return (count || length) > 0 ? "LR" : "TB";
}

// --- boxes ----------------------------------------------------------------------------------------

/** The entries the table lacks, and the nearest one Mermaid has: the forms of the meanings, and the
 * four it has no brackets for. */
const NEAREST: Partial<Record<ShapeEntry, ShapeEntry>> = { square: "rect", step: "roundrect", decision: "diamond", system: "rect", store: "cylinder", person: "roundrect", cloud: "ellipse", document: "rect", polygon: "rect", arc: "rect" };

function boxOf(o: Node): string {
  const entry = o.type === "note" ? "rect" : isPill(o) ? "start" : entryOf(o);
  const { open, close } = FLOWCHART_SHAPES.find((s) => s.entry === (NEAREST[entry] ?? entry))!;
  const box = open + labelOf(o.text ?? "", o.markdown) + close;
  return entry === "document" ? `${box}@{ shape: doc }` : box;
}

/** Whether `o` is a rectangle whose corners take up its short sides, whatever radius they were given. */
function isPill(o: ShapeObject): boolean {
  if (o.shape !== "rect" || cornersOf(o).every((r) => r === 0)) return false;
  const half = Math.min(Math.abs(o.w), Math.abs(o.h)) / 2;
  return drawnCorners(o).every((r) => r >= half - 0.01);
}

// --- arrows ---------------------------------------------------------------------------------------

/** The end Mermaid has for each head: a triangle, a blob or a cross. A bar crosses the line too. */
const HEADS: Record<HeadShape, "" | ">" | "o" | "x"> = {
  none: "",
  arrow: ">",
  triangle: ">",
  "hollow-triangle": ">",
  diamond: "o",
  "hollow-diamond": "o",
  circle: "o",
  bar: "x",
  cross: "x",
};

/** So many times as wide as most lines, a line is a thick one: about twice, as a converted flowchart has it
 * after its widths were rounded. */
const THICK = 1.75;

/** The width most outlines and connectors among `some` have, the thinnest of those that are as many;
 * the default one when there is none. */
function usualWidth(some: readonly { width: number }[]): number {
  const counts = new Map<number, number>();
  for (const { width } of some) counts.set(width, (counts.get(width) ?? 0) + 1);
  const [width] = [...counts].sort(([a, m], [b, n]) => n - m || a - b)[0] ?? [DEFAULT_WIDTH];
  return width;
}

/** Mermaid draws a head at the end of a link, or the same one at both ends. An arrow with its only
 * head at its start is written the other way round; of two different heads the pointed one stays. */
function arrowOf(o: Joined, start: Part, end: Part, usual: number): Arrow {
  const heads = headsOf(o);
  const [first, last] = [HEADS[heads.start], HEADS[heads.end]];
  const both = first !== "" && first === last;
  const turned = !both && first !== "" && (last === "" || first === ">");
  const head = turned ? first : last;
  const line = o.dash ? "-.-" : o.width >= THICK * usual ? "==" : "--";
  const link = (both ? (head === ">" ? "<" : head) : "") + line + (head || (o.dash ? "" : line[0]));
  const text = o.text?.trim() ? `|${labelOf(o.text, o.markdown)}|` : "";
  const [from, to] = turned ? [end, start] : [start, end];
  return { from, to, link: link + text, o };
}

// --- colours --------------------------------------------------------------------------------------

/** The style of `o`. A box with colours of its own has its fill and its outline there, so that the look of
 * the diagram gives it neither; a black one on white takes the look's (mermaid-diagrams spec). One without
 * an outline says so, and without a fill as well, since a white one would show on a coloured page. */
function styleOf(o: Part, name: string): string[] {
  const styles: string[] = [];
  if (o.type === "note") {
    styles.push(`fill:${o.color}`, `stroke:${o.color}`);
    const color = noteTextColor(o);
    if (color !== DEFAULT_STYLE.color) styles.push(`color:${color}`);
  } else if (o.type === "shape") {
    const fill = o.fill ?? "#ffffff";
    if (outlineOf(o) === "none") styles.push(`fill:${o.fill ?? "none"}`, "stroke:none");
    else if (fill !== "#ffffff" || o.color !== DEFAULT_STYLE.color) styles.push(`fill:${fill}`, `stroke:${o.color}`);
    const color = o.textColor ?? o.color;
    if (color !== DEFAULT_STYLE.color) styles.push(`color:${color}`);
  }
  return styles.length ? [`  style ${name} ${styles.join(",")}`] : [];
}

/** The colours of the arrows, which Mermaid counts from 0; one line for each colour. */
function linkStyles(arrows: readonly Arrow[]): string[] {
  const byColor = new Map<string, number[]>();
  arrows.forEach(({ o: { color } }, i) => {
    if (color !== DEFAULT_STYLE.color) byColor.set(color, [...(byColor.get(color) ?? []), i]);
  });
  return [...byColor].map(([color, places]) => `  linkStyle ${places.join(",")} stroke:${color},color:${color}`);
}

// --- ids ------------------------------------------------------------------------------------------

/** Words that mean something to Mermaid where an id stands, in small letters. */
const KEYWORDS = new Set("accdescr acctitle call class classdef click default direction end flowchart graph href interpolate linkstyle mermaid style subgraph swimlane".split(" "));
/** An id takes no further word that would make it longer than this. */
const LONGEST = 20;

/** The ids of the source, each once: made from the words of the text, as `checkOrder` from "Check order". */
class Names {
  private readonly byId = new Map<string, string>();
  private readonly taken = new Set<string>();

  of(o: Part): string {
    return this.byId.get(o.id)!;
  }

  give(o: Part): string {
    const kind = isFrame(o) ? "Frame" : "Box";
    let name = idOf(isFrame(o) ? o.name : wordsOf(o.text ?? "", o.markdown)) || kind.toLowerCase();
    if (KEYWORDS.has(name.toLowerCase())) name += kind;
    let free = name;
    for (let n = 2; this.taken.has(free.toLowerCase()); n++) free = name + n;
    this.taken.add(free.toLowerCase());
    this.byId.set(o.id, free);
    return free;
  }
}

/** The first words of the first line of `text` as an id, or "" when it has no Latin letter or digit. */
function idOf(text: string): string {
  const words = text.trim().split("\n")[0].replace(/ß/g, "ss").normalize("NFKD").replace(/[\p{M}'’]/gu, "").match(/[A-Za-z0-9]+/g) ?? [];
  let id = "";
  for (const word of words) {
    // "API" is no "aPI", and "checkOrder" stays as it is.
    const small = word === word.toUpperCase() ? word.toLowerCase() : word[0].toLowerCase() + word.slice(1);
    if (id && id.length + word.length > LONGEST) break;
    id += id ? small[0].toUpperCase() + small.slice(1) : small.slice(0, LONGEST);
  }
  return /^\d/.test(id) ? `n${id}` : id;
}

// --- what is left out -----------------------------------------------------------------------------

function leftOutOf(chosen: readonly BoardObject[], used: ReadonlySet<string>, arrows: readonly Joined[]): LeftOut {
  const out: LeftOut = {};
  const count = (what: keyof LeftOut, n = 1) => (out[what] = (out[what] ?? 0) + n);
  for (const o of chosen) {
    if (used.has(o.id) || isFrame(o) || o.type === "shape") continue;
    count(o.type === "connector" ? "loose" : o.type === "stroke" && o.highlight ? "highlight" : o.type);
  }
  const ends = arrows.flatMap((o) => [o.startText, o.endText]).filter((t) => t?.trim()).length;
  if (ends) count("ends", ends);
  return out;
}
