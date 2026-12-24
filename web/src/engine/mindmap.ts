// Small edits of a mind map's Mermaid source (mindmap-editor spec, "The source stays the
// truth"): each takes the source and gives the new one, with every line it is not about as it
// was. Mermaid's own parser says where the nodes are; it is large, so only what edits a mind
// map imports this file, and index.ts does not.
import { parseMindmap } from "@mermaid-js/diagram-mindmap/language";
import { cooked } from "./entities";
import { rewritten, shown, written } from "./mindmapNames";

/** Mermaid's node shapes, with what is written around the text. */
const BRACKETS = { default: ["", ""], rect: ["[", "]"], rounded: ["(", ")"], circle: ["((", "))"], hexagon: ["{{", "}}"], cloud: [")", "("], bang: ["))", "(("] } as const;
export type MindmapShape = keyof typeof BRACKETS;
const SHAPES = Object.keys(BRACKETS) as MindmapShape[];

export interface MindmapNode {
  /** The id Mermaid also writes into the drawing (`data-ast`). It changes with the name, so a
   * node is known by its index in the list. */
  id: string;
  /** The name as one would type it, with its marks (mindmap-editor spec, "Open a name with its
   * marks"). */
  label: string;
  shape: MindmapShape;
  /** The index of the parent, or -1 for the root. */
  parent: number;
  /** The index after the node's last descendant. */
  end: number;
}

interface Placed extends MindmapNode {
  /** Its text as Mermaid reads it. */
  read: string;
  range: { start: number; end: number };
  indent: number;
  /** The blanks before it. */
  blanks: string;
  /** The first line of its branch, and the one after the last. */
  line: number;
  until: number;
}

/** An edited source, and the index of the node to select. */
export interface Edit {
  source: string;
  select: number;
}

const isRemark = (line: string) => /^\s*(?:%%.*)?$/.test(line);

type Parsed = ReturnType<typeof parseMindmap>["ast"]["children"][number];

/** `n` as it is written. Mermaid refuses a blank between the closing quote and the bracket, and its node then ends
 * before the quote, without its bracket and maybe with another shape. */
function whole(source: string, n: Parsed): Parsed {
  const { start, end } = n.range;
  const [, open, quote] = /^[^([\n){}]*(\(\(|\)\)|\{\{|[([)])("`?)[^"]*$/.exec(source.slice(start, end)) ?? [];
  const shape = SHAPES.find((s) => BRACKETS[s][0] === open);
  if (!shape) return n;
  const closing = /^`?"\s+/.exec(source.slice(end))?.[0];
  const close = BRACKETS[shape][1];
  if (!closing || closing.trim().length !== quote.length || !source.startsWith(close, end + closing.length)) return n;
  return { ...n, shape, range: { start, end: end + closing.length + close.length } };
}

function read(source: string): Placed[] {
  const nodes = parseMindmap(source).ast.children.map((n) => whole(source, n));
  const lines = source.split("\n");
  const lineAt = (offset: number) => source.slice(0, offset).split("\n").length - 1;
  const starts = nodes.map((n) => lineAt(n.range.start));
  return nodes.map((n, i) => {
    let parent = i - 1;
    while (parent >= 0 && nodes[parent].indent >= n.indent) parent--;
    let end = i + 1;
    while (end < nodes.length && nodes[end].indent > n.indent) end++;
    // Classes and icons stand on lines of their own after their node and belong to it. Comments
    // and empty lines after the branch belong to what follows.
    let until = lineAt(nodes[end - 1].range.end) + 1;
    for (let k = until; k < (starts[end] ?? lines.length); k++) if (!isRemark(lines[k])) until = k + 1;
    const before = source.slice(source.lastIndexOf("\n", n.range.start - 1) + 1, n.range.start);
    // The root may stand on the line of the keyword.
    const blanks = before.trim() ? " ".repeat(n.indent) : before;
    return { id: n.id, label: shown(n.label), read: n.label, shape: n.shape, parent, end, range: n.range, indent: n.indent, blanks, line: starts[i], until };
  });
}

export function mindmapNodes(source: string): MindmapNode[] {
  return read(source);
}

/** The blanks of a new child of `nodes[i]`: those of its last child, else two more. */
function childBlanks(nodes: Placed[], i: number): string {
  return nodes.filter((n) => n.parent === i).at(-1)?.blanks ?? `${nodes[i].blanks}  `;
}

function insertLine(source: string, at: number, line: string): string {
  const lines = source.split("\n");
  lines.splice(at, 0, line);
  return lines.join("\n");
}

/** Text as it is written for a node of `shape`. */
const nodeText = (text: string, shape: MindmapShape) => BRACKETS[shape][0] + text + BRACKETS[shape][1];

/** Adds a sub-node after the last one of node `i`, in the shape of the one before it. */
export function addChild(source: string, i: number, text: string): Edit {
  const nodes = read(source);
  const shape = nodes.filter((n) => n.parent === i).at(-1)?.shape ?? "default";
  return { source: insertLine(source, nodes[i].until, childBlanks(nodes, i) + nodeText(written(text), shape)), select: nodes[i].end };
}

/** Adds a sibling after node `i` and its branch, in its shape; on the root a sub-node. */
export function addSibling(source: string, i: number, text: string): Edit {
  const n = read(source)[i];
  if (n.parent < 0) return addChild(source, i, text);
  return { source: insertLine(source, n.until, n.blanks + nodeText(written(text), n.shape)), select: n.end };
}

/** Writes node `n` again with `text`, already escaped, in `shape`; an id before the brackets
 * stays as long as there are brackets. */
function put(source: string, n: Placed, text: string, shape: MindmapShape): string {
  const name = n.shape === "default" || shape === "default" ? "" : /^[^([{)]*/.exec(source.slice(n.range.start, n.range.end))![0];
  return source.slice(0, n.range.start) + name + nodeText(text, shape) + source.slice(n.range.end);
}

/** The text between the brackets of node `n` as it is written, the quotes around it and the blanks behind them. */
function ownText(source: string, n: Placed): { quote: string; text: string; inner: string; blanks: string } {
  const own = source.slice(n.range.start, n.range.end);
  const [open, close] = BRACKETS[n.shape];
  const inner = own.slice(n.shape === "default" ? 0 : own.indexOf(open) + open.length, own.length - close.length);
  const quoted = inner.trimEnd();
  for (const [quote, end] of n.shape === "default" ? [] : [['"`', '`"'], ['"', '"']]) {
    const text = quoted.slice(quote.length, -end.length);
    if (quoted.startsWith(quote) && quoted.endsWith(end) && cooked(text).label === n.read) return { quote, text, inner, blanks: inner.slice(quoted.length) };
  }
  return { quote: "", text: inner, inner, blanks: "" };
}

/** Gives node `i` the name `text`; what of the old name is still in it stays as it was written. */
export function rename(source: string, i: number, text: string): string {
  const n = read(source)[i];
  const own = ownText(source, n);
  const next = rewritten(n.read, own.text, text);
  // A backtick behind the quote would open a Markdown string, and one inside of it would end it.
  if (own.quote && (own.quote === '"' ? next.startsWith("`") : next.includes("`"))) return put(source, n, `" ${next}"${own.blanks}`, n.shape);
  return put(source, n, own.quote + next + [...own.quote].reverse().join("") + own.blanks, n.shape);
}

/** Gives node `i` another shape. Its text stays as it was written where it can, so that a line
 * break or Markdown in it is kept. */
export function setShape(source: string, i: number, shape: MindmapShape): Edit {
  const n = read(source)[i];
  if (n.shape === shape) return { source, select: i };
  const { text, inner } = ownText(source, n);
  const fits = shape !== "default" || !/[()[\]{}"`\n]|^\s|^:|^%%|^mindmap\b/.test(inner);
  return { source: put(source, n, fits ? inner : rewritten(n.read, text, n.label, true), shape), select: i };
}

/** Removes the node with its branch; the root stays. */
export function remove(source: string, i: number): Edit {
  const nodes = read(source);
  const n = nodes[i];
  if (n.parent < 0) return { source, select: i };
  const siblings = nodes.flatMap((o, k) => (o.parent === n.parent ? [k] : []));
  const at = siblings.indexOf(i);
  const lines = source.split("\n");
  lines.splice(n.line, n.until - n.line);
  // The next sibling takes the place in the list.
  return { source: lines.join("\n"), select: siblings[at + 1] !== undefined ? i : (siblings[at - 1] ?? n.parent) };
}

/** The lines of the branch of `n`, moved so that it starts after `blanks`. */
function branchAt(lines: string[], n: Placed, blanks: string): string[] {
  return lines.slice(n.line, n.until).map((line) => {
    if (line.startsWith(n.blanks)) return blanks + line.slice(n.blanks.length);
    if (isRemark(line)) return line;
    // Tabs in one line and blanks in another: by how much deeper it is.
    const own = /^\s*/.exec(line)![0].length;
    return blanks + " ".repeat(Math.max(1, own - n.indent)) + line.trimStart();
  });
}

/** Moves the branch of `i` to the end of `target`'s children; not into itself. */
export function moveUnder(source: string, i: number, target: number): Edit {
  const nodes = read(source);
  const n = nodes[i];
  if (n.parent < 0 || (target >= i && target < n.end)) return { source, select: i };
  const lines = source.split("\n");
  const branch = branchAt(lines, n, childBlanks(nodes, target));
  const { until, end } = nodes[target];
  // The later place is edited first, so that the earlier one stays where it is.
  if (until >= n.until) {
    lines.splice(until, 0, ...branch);
    lines.splice(n.line, n.until - n.line);
    return { source: lines.join("\n"), select: end - (n.end - i) };
  }
  lines.splice(n.line, n.until - n.line);
  lines.splice(until, 0, ...branch);
  return { source: lines.join("\n"), select: end };
}

/** Swaps the branch of `i` with that of the sibling before (-1) or after (1) it. */
export function reorder(source: string, i: number, by: -1 | 1): Edit {
  const nodes = read(source);
  const siblings = nodes.flatMap((o, k) => (o.parent === nodes[i].parent ? [k] : []));
  const other = siblings[siblings.indexOf(i) + by];
  if (nodes[i].parent < 0 || other === undefined) return { source, select: i };
  const [a, b] = by < 0 ? [nodes[other], nodes[i]] : [nodes[i], nodes[other]];
  const lines = source.split("\n");
  // Each takes the other's blanks: siblings may be indented unevenly.
  const swapped = [...branchAt(lines, b, a.blanks), ...lines.slice(a.until, b.line), ...branchAt(lines, a, b.blanks)];
  lines.splice(a.line, b.until - a.line, ...swapped);
  return { source: lines.join("\n"), select: by < 0 ? other : i + nodes[other].end - other };
}
