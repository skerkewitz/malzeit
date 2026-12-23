// Tables in Markdown (formatted-text spec, "Tables"; ADR-6J02JGMT): where the lines of
// a text form one, as GitHub reads them, and how its cells are laid out in columns.
import type { Box } from "./box";
import { LINE_HEIGHT } from "./text";
import type { LaidRun, Span } from "./richText";

/** How the cells of a column are aligned, from the colons in the line below the header. */
export type CellAlign = "left" | "center" | "right";

/** A table in the text as typed. */
export interface TypedTable {
  /** The line of the header; the line below it holds the hyphens. */
  from: number;
  /** The line after the last row. */
  to: number;
  aligns: CellAlign[];
}

/** One cell of the line below the header. */
const HYPHENS = /^:?-+:?$/;
/** What ends a table on GitHub, though malzeit shows it as typed: a quote and a line across. */
const OTHER_BLOCK = /^ {0,3}(?:>|([-_*])(?:[ \t]*\1){2,}[ \t]*$)/;

/** Where the cells of a table's line are, without the blanks around their text. A pipe after a
 * backslash belongs to a cell, any other ends one, also in inline code; the pipes at the ends of
 * the line may be left out. */
export function cellsIn(line: string): { from: number; to: number }[] {
  const cells: { from: number; to: number }[] = [];
  let from = line.length - line.trimStart().length;
  const end = line.trimEnd().length;
  if (line[from] === "|") from++;
  for (let i = from; i <= end; i++) {
    if (i < end && (line[i] !== "|" || line[i - 1] === "\\")) continue;
    // A pipe at the very end closes the last cell and opens none.
    if (i === end && from === end && cells.length) break;
    const text = line.slice(from, i);
    const start = from + text.length - text.trimStart().length;
    cells.push({ from: start, to: Math.max(start, from + text.trimEnd().length) });
    from = i + 1;
  }
  return cells;
}

/** The texts of a line's cells, a pipe after a backslash as the pipe alone. */
export const cellTexts = (line: string): string[] => cellsIn(line).map(({ from, to }) => line.slice(from, to).replace(/\\\|/g, "|"));

/** The alignments that the line below a header gives, or null when it is none. */
function alignsOf(line: string): CellAlign[] | null {
  // Hyphens alone would be a line across.
  if (!/[|:]/.test(line)) return null;
  const cells = cellTexts(line);
  if (!cells.every((cell) => HYPHENS.test(cell))) return null;
  return cells.map((cell) => (cell.endsWith(":") ? (cell.startsWith(":") ? "center" : "right") : "left"));
}

/** The table whose header is line `from` of `lines`, or null. It ends before `end`, at an empty line
 * and where another block starts, which `startsBlock` tells of a heading and a list item. */
export function tableAt(lines: readonly string[], from: number, end: number, startsBlock: (line: string) => boolean): TypedTable | null {
  const goesOn = (line: string) => line.trim() !== "" && !OTHER_BLOCK.test(line) && !startsBlock(line);
  if (from + 1 >= end || !goesOn(lines[from]) || startsBlock(lines[from + 1])) return null;
  const aligns = alignsOf(lines[from + 1]);
  if (!aligns || cellsIn(lines[from]).length !== aligns.length) return null;
  let to = from + 2;
  while (to < end && goesOn(lines[to])) to++;
  return { from, to, aligns };
}

/** The room beside and above a cell's text, and the lines of the grid, that below the header last, all in
 * font sizes. */
const PAD_X = 0.4;
const PAD_Y = 0.15;
const RULE = 0.05;
const HEADER_RULE = 0.12;
/** A column that has to give way stays as wide as its longest word, up to this many font sizes, so
 * that a long address does not take the room of the others. */
const WORD = 10;

/** A line of a cell: its runs from 0 on, and its width. */
interface CellLine {
  runs: LaidRun[];
  width: number;
}

/** Lays out the text of a cell in lines at most `width` wide. */
export type SetCell = (spans: readonly Span[], width: number, bold: boolean) => CellLine[];

export interface LaidTable {
  /** The lines of text, each across all columns, so that no two lie beside each other. */
  lines: { top: number; runs: LaidRun[] }[];
  /** The lines of the grid, as thin boxes. */
  rules: Box[];
  width: number;
  height: number;
  /** Whether the columns together have less room than their words need. */
  tight: boolean;
}

/** A table from (0, 0) on, its columns as wide as their content where `room` allows it, and
 * narrower in proportion where not. `rows` starts with the header; cells a row lacks are empty. */
export function layoutTable(rows: readonly (readonly Span[][])[], aligns: readonly CellAlign[], room: number, size: number, set: SetCell): LaidTable {
  const padX = PAD_X * size;
  const padY = PAD_Y * size;
  const height = LINE_HEIGHT * size;
  const natural = aligns.map(() => 0);
  const least = aligns.map(() => 0);
  rows.forEach((row, r) =>
    row.forEach((spans, c) => {
      const width = set(spans, Infinity, r === 0)[0].width;
      natural[c] = Math.max(natural[c], width);
      if (width > least[c]) least[c] = Math.max(least[c], Math.min(WORD * size, longestWord(spans, r === 0, set)));
    }),
  );
  const { widths, tight } = columnWidths(natural, least, room - 2 * padX * aligns.length);
  const lefts: number[] = [];
  let right = 0;
  for (const width of widths) {
    lefts.push(right);
    right += width + 2 * padX;
  }
  const lines: LaidTable["lines"] = [];
  const edges = [0];
  let top = 0;
  rows.forEach((row, r) => {
    // A hair wider than the content, so that rounding does not wrap it.
    const cells = row.map((spans, c) => set(spans, widths[c] + 0.001 * size, r === 0));
    const count = Math.max(1, ...cells.map((cell) => cell.length));
    for (let i = 0; i < count; i++) {
      const runs = cells.flatMap((cell, c) => {
        const line = cell[i];
        if (!line) return [];
        const by = lefts[c] + padX + (widths[c] - line.width) * (aligns[c] === "left" ? 0 : aligns[c] === "center" ? 0.5 : 1);
        return line.runs.map((run) => ({ ...run, x: run.x + by }));
      });
      lines.push({ top: top + padY + i * height, runs });
    }
    top += count * height + 2 * padY;
    edges.push(top);
  });
  // Every line is centred on its edge, and all reach to the outer sides of the frame.
  const thin = RULE * size;
  const across = edges.map((y, i): Box => {
    const h = i === 1 ? HEADER_RULE * size : thin;
    return { x: -thin / 2, y: y - h / 2, w: right + thin, h };
  });
  const down = [...lefts, right].map((x): Box => ({ x: x - thin / 2, y: -thin / 2, w: thin, h: top + thin }));
  return { lines, rules: [...across, ...down], width: right, height: top, tight };
}

function longestWord(spans: readonly Span[], bold: boolean, set: SetCell): number {
  // Every word on a line of its own: a word can run across spans.
  const words: Span[][] = [[]];
  for (const span of spans) {
    span.text.split(/ +/).forEach((text, i) => {
      if (i) words.push([]);
      if (text) words[words.length - 1].push({ ...span, text });
    });
  }
  return Math.max(0, ...words.map((word) => set(word, Infinity, bold)[0].width));
}

/** The widths of columns that share `room`: `natural` where they fit, otherwise smaller in
 * proportion, though none below its `least`; when not even those fit, they are cut in proportion. */
export function columnWidths(natural: readonly number[], least: readonly number[], room: number): { widths: number[]; tight: boolean } {
  const sum = (widths: readonly number[]) => widths.reduce((a, b) => a + b, 0);
  if (sum(natural) <= room) return { widths: [...natural], tight: false };
  const all = sum(least);
  if (all > room) return { widths: least.map((w) => Math.max(0, (w * room) / all)), tight: true };
  const held = new Set<number>();
  for (;;) {
    const free = natural.map((_, i) => i).filter((i) => !held.has(i));
    const share = (room - sum([...held].map((i) => least[i]))) / sum(free.map((i) => natural[i]));
    const below = free.filter((i) => natural[i] * share < least[i]);
    if (!below.length) return { widths: natural.map((w, i) => (held.has(i) ? least[i] : w * share)), tight: false };
    for (const i of below) held.add(i);
  }
}
