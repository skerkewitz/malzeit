// Small edits of a mind map's Mermaid source (mindmap-editor spec, "The source stays the
// truth"): each takes the source and gives the new one, with every line it is not about as it
// was. Mermaid's own parser says where the nodes are; it is large, so only what edits a mind
// map imports this file, and index.ts does not.
import { parseMindmap } from "@mermaid-js/diagram-mindmap/language";

/** Mermaid's node shapes, with what is written around the text. */
const BRACKETS = { default: ["", ""], rect: ["[", "]"], rounded: ["(", ")"], circle: ["((", "))"], hexagon: ["{{", "}}"], cloud: [")", "("], bang: ["))", "(("] } as const;
export type MindmapShape = keyof typeof BRACKETS;

export interface MindmapNode {
  /** The id Mermaid also writes into the drawing (`data-ast`). It changes with the name, so a
   * node is known by its index in the list. */
  id: string;
  label: string;
  shape: MindmapShape;
  /** The index of the parent, or -1 for the root. */
  parent: number;
  /** The index after the node's last descendant. */
  end: number;
}

interface Placed extends MindmapNode {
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

const NAMED: Record<string, string> = { quot: '"', amp: "&", lt: "<", gt: ">" };

/** The text a node shows for `label` as written: entities as characters, a break as a blank. */
function shown(label: string): string {
  return label
    .replace(/\s*(?:<br\s*\/?>|\n)\s*/g, " ")
    .replace(/&(?:#(\d+)|(\w+));/g, (all, code, name) => (code ? String.fromCodePoint(Number(code)) : (NAMED[name] ?? all)));
}

/** What Mermaid would not show as it is: brackets, quotes and tags, entities, comments, classes,
 * and the Markdown it reads in every name: emphasis, backslashes and a list's dash. The
 * underscores inside a name such as snake_case are safe. */
const SPECIAL = /[()[\]{}"`<>*\\]|(?<![\p{L}\p{N}])_|_(?![\p{L}\p{N}])|[#&](?=#?\w+;)|%(?=%)|^:|^-(?=\s)/gu;

/** `text` with what means something to Mermaid written as entities, the one form that works in
 * every shape. A name still empty is written as "…", since a node needs one. */
function written(text: string): string {
  const clean = text.replace(/\s+/g, " ").trim() || "…";
  const escaped = clean.replace(SPECIAL, (c) => `#${c.codePointAt(0)};`);
  return /^mindmap\b/.test(escaped) ? `#109;${escaped.slice(1)}` : escaped;
}

const isRemark = (line: string) => /^\s*(?:%%.*)?$/.test(line);

function read(source: string): Placed[] {
  const nodes = parseMindmap(source).ast.children;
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
    return { id: n.id, label: shown(n.label), shape: n.shape, parent, end, range: n.range, indent: n.indent, blanks, line: starts[i], until };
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

export function rename(source: string, i: number, text: string): string {
  const n = read(source)[i];
  return put(source, n, written(text), n.shape);
}

/** Gives node `i` another shape. Its text stays as it was written where it can, so that a line
 * break or Markdown in it is kept. */
export function setShape(source: string, i: number, shape: MindmapShape): Edit {
  const n = read(source)[i];
  if (n.shape === shape) return { source, select: i };
  const own = source.slice(n.range.start, n.range.end);
  const [open, close] = BRACKETS[n.shape];
  const inner = own.slice(n.shape === "default" ? 0 : own.indexOf(open) + open.length, own.length - close.length);
  const fits = shape !== "default" || !/[()[\]{}"`\n]|^\s|^:|^mindmap\b/.test(inner);
  return { source: put(source, n, fits ? inner : written(n.label), shape), select: i };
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
