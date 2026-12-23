// Formatted text: the parsed form a note's Markdown is read into (markdown.ts), and its layout in
// lines of runs, each run in one font (ADR-6HVXRQRS), for notes, shapes and texts. Links are a span property, drawn underlined (ADR-6HWPPGJK).
import type { Box } from "./box";
import type { Painter, TextRun } from "./painter";
import { polySegs } from "./path";
import { LINE_HEIGHT, type FontStyle, type Measure } from "./text";
import type { TextFit } from "./types";

/** How a span looks; each flag is left out when off. */
export interface SpanStyle {
  bold?: true;
  italic?: true;
  strike?: true;
  code?: true;
  /** The address the span links to, already checked by allowedLink (markdown.ts). */
  link?: string;
}

/** A piece of a line's text in one style. */
export interface Span extends SpanStyle {
  text: string;
}

/** What starts a list item: a bullet, the number as typed ("3." or "3)"), or a checkbox. */
export type Marker = { kind: "bullet" } | { kind: "number"; label: string } | { kind: "check"; checked: boolean };

/** One line of the text as typed, `line` counting from 0: a paragraph, a heading of level 1 to 6,
 * or a list item at `depth`, 0 for the outermost. An empty line is a paragraph without spans. */
export type Block =
  | { kind: "paragraph"; line: number; spans: Span[] }
  | { kind: "heading"; line: number; level: number; spans: Span[] }
  | { kind: "item"; line: number; depth: number; marker: Marker; spans: Span[] };

export interface RichText {
  blocks: Block[];
}

/** How much larger than the text a heading of each level is; levels 4 to 6 are bold only. */
const HEADING_SCALE = [1.6, 1.35, 1.15, 1, 1, 1];
/** How far each list level is indented, and the room for a bullet or a box, in font sizes. */
const LEVEL_INDENT = 1.2;
const MARKER_ROOM = 1.2;
/** The floor of the size search; text that does not fit even here is cut off when drawn. */
const MIN_FONT = 1;
const ROUNDS = 10;

/** What stands before the first line of a list item, at `x` from the area's left edge; a box with
 * its line of the text as typed. */
export type LineMarker = { kind: "bullet"; x: number; depth: number } | { kind: "number"; x: number; label: string } | { kind: "check"; x: number; checked: boolean; line: number };

/** A run of a laid line: its text in one font, `x` from the area's left edge. */
export interface LaidRun {
  text: string;
  x: number;
  width: number;
  font: FontStyle;
  strike?: true;
  code?: true;
  link?: string;
}

/** One line on the screen: its top below the block's top, its height, its font size, its runs. */
export interface LaidLine {
  top: number;
  height: number;
  size: number;
  runs: LaidRun[];
  marker?: LineMarker;
  /** Whether the line is centred on its own, as a paragraph of centred text is. */
  centred?: true;
}

export interface RichLayout {
  /** The size of body text; headings are larger. */
  size: number;
  lines: LaidLine[];
  /** The right end of the widest line, from the area's left edge. */
  width: number;
  height: number;
}

/** The formatted text of an object where it lies on the board: the left edge of its area, the top
 * of its first line, and the box it is cut to, if any. */
export interface PlacedText {
  layout: RichLayout;
  x: number;
  top: number;
  within?: Box;
}

/** How lines lie in the area: "center" centres paragraphs and headings line by line, and each run
 * of list items as one block whose lines stay aligned left. */
export type RichAlign = "left" | "center";

/** A piece of a word or a space, in one style. */
interface Piece {
  text: string;
  font: FontStyle;
  span: SpanStyle;
  width: number;
}

function fontOf(style: SpanStyle, heading: boolean): FontStyle {
  const font: FontStyle = {};
  if (style.bold || heading) font.bold = true;
  if (style.italic) font.italic = true;
  if (style.code) font.mono = true;
  return font;
}

/** The words of `spans`, each a list of pieces, with the spaces between them as words of their
 * own. A word can run across spans, as in "**bo**ld". */
function wordsOf(spans: readonly Span[], heading: boolean, size: number, measure: Measure): Piece[][] {
  const words: Piece[][] = [];
  let word: Piece[] = [];
  for (const span of spans) {
    const font = fontOf(span, heading);
    for (const part of span.text.split(/( +)/)) {
      if (part === "") continue;
      const piece = { text: part, font, span, width: measure(part, size, font) };
      if (part.startsWith(" ")) {
        if (word.length) words.push(word);
        words.push([piece]);
        word = [];
      } else word.push(piece);
    }
  }
  if (word.length) words.push(word);
  return words;
}

const widthOf = (word: readonly Piece[]) => word.reduce((sum, p) => sum + p.width, 0);
const isSpace = (word: readonly Piece[]) => word.length === 1 && word[0].text.startsWith(" ");

/** The lines `spans` wrap into at `width`: they break at spaces, a space at the start of a line
 * that wrapped is dropped, and a word longer than a line is broken between characters. */
function wrapPieces(spans: readonly Span[], width: number, heading: boolean, size: number, measure: Measure): Piece[][] {
  const lines: Piece[][] = [];
  let line: Piece[] = [];
  let used = 0;
  const breakLine = () => {
    lines.push(line);
    line = [];
    used = 0;
  };
  for (const word of wordsOf(spans, heading, size, measure)) {
    if (isSpace(word)) {
      if (line.length || !lines.length) {
        line.push(word[0]);
        used += word[0].width;
      }
      continue;
    }
    const w = widthOf(word);
    if (line.some((p) => !p.text.startsWith(" ")) && used + w > width) {
      // The spaces before the break stay out of the line's width.
      while (line.length && isSpace([line[line.length - 1]])) line.pop();
      breakLine();
    }
    if (w <= width - used) {
      line.push(...word);
      used += w;
      continue;
    }
    // A word wider than a line: character by character.
    for (const piece of word) {
      for (const ch of piece.text) {
        const cw = measure(ch, size, piece.font);
        if (used + cw > width && line.length) breakLine();
        line.push({ ...piece, text: ch, width: cw });
        used += cw;
      }
    }
  }
  lines.push(line);
  return lines;
}

/** `pieces` as runs from `x`, neighbours of one style joined. */
function runsOf(pieces: readonly Piece[], x: number): LaidRun[] {
  const runs: LaidRun[] = [];
  let at = x;
  let last: Piece | null = null;
  for (const p of pieces) {
    const prev = runs[runs.length - 1];
    if (prev && last && last.span === p.span && last.font === p.font) {
      prev.text += p.text;
      prev.width += p.width;
    } else {
      const run: LaidRun = { text: p.text, x: at, width: p.width, font: p.font };
      if (p.span.strike) run.strike = true;
      if (p.span.code) run.code = true;
      if (p.span.link) run.link = p.span.link;
      runs.push(run);
    }
    at += p.width;
    last = p;
  }
  return runs;
}

/** Moves `lines` right by `by`, their markers with them. */
function shift(lines: readonly LaidLine[], by: number): void {
  for (const line of lines) {
    for (const run of line.runs) run.x += by;
    if (line.marker) line.marker.x += by;
  }
}

/** The lines of `text` at body size `size` in an area `width` wide. */
function layoutAt(text: RichText, width: number, size: number, align: RichAlign, measure: Measure): RichLayout {
  const lines: LaidLine[] = [];
  let top = 0;
  let widest = 0;
  // The list items since the last other block, and the width they share when centred.
  let list: LaidLine[] = [];
  let listWidth = 0;
  const closeList = () => {
    const by = align === "center" ? (width - listWidth) / 2 : 0;
    shift(list, by);
    if (list.length) widest = Math.max(widest, by + listWidth);
    list = [];
    listWidth = 0;
  };
  for (const block of text.blocks) {
    if (block.kind !== "item") closeList();
    const heading = block.kind === "heading";
    const lineSize = heading ? size * HEADING_SCALE[block.level - 1] : size;
    let indent = 0;
    let marker: LineMarker | undefined;
    if (block.kind === "item") {
      const start = block.depth * LEVEL_INDENT * size;
      const m = block.marker;
      if (m.kind === "number") {
        const room = Math.max(MARKER_ROOM * size, measure(m.label, size, {}) + 0.4 * size);
        marker = { kind: "number", x: start, label: m.label };
        indent = start + room;
      } else {
        marker = m.kind === "bullet" ? { kind: "bullet", x: start, depth: block.depth } : { kind: "check", x: start, checked: m.checked, line: block.line };
        indent = start + MARKER_ROOM * size;
      }
    }
    const height = LINE_HEIGHT * lineSize;
    wrapPieces(block.spans, Math.max(1, width - indent), heading, lineSize, measure).forEach((pieces, i) => {
      const line: LaidLine = { top, height, size: lineSize, runs: runsOf(pieces, indent) };
      if (i === 0 && marker) line.marker = marker;
      const right = indent + widthOf(pieces);
      if (block.kind === "item") {
        list.push(line);
        listWidth = Math.max(listWidth, right);
      } else if (align === "center") {
        shift([line], (width - right) / 2);
        line.centred = true;
        widest = Math.max(widest, (width + right) / 2);
      } else widest = Math.max(widest, right);
      lines.push(line);
      top += height;
    });
  }
  closeList();
  return { size, lines, width: widest, height: top };
}

/**
 * The layout of `text` in an area `w` by `h`: with `shrink`, at the largest body size up to
 * `size` at which it fits; otherwise at `size`, however tall it becomes.
 */
export function layoutRich(text: RichText, w: number, h: number, size: number, fit: TextFit, measure: Measure, align: RichAlign = "left"): RichLayout {
  const width = Math.max(1, w);
  const largest = layoutAt(text, width, size, align, measure);
  if (fit !== "shrink") return largest;
  const height = Math.max(1, h);
  if (largest.height <= height) return largest;
  // Wrapping changes with the size, so search: `low` always fits or is the floor.
  let low = layoutAt(text, width, MIN_FONT, align, measure);
  let high = size;
  for (let i = 0; i < ROUNDS; i++) {
    const middle = layoutAt(text, width, (low.size + high) / 2, align, measure);
    if (middle.height <= height) low = middle;
    else high = middle.size;
  }
  return low;
}

/** The background of inline code: the text's colour, faint. */
export const CODE_BACKGROUND = "#00000014";
const CODE_BACKGROUND_ON_DARK = "#ffffff33";

/**
 * Draws a placed text in `color`. Text sticking out of `within` is cut off; markers, boxes and
 * lines of lines below it are left out. Without `within`, everything shows.
 */
export function drawRich(painter: Painter, { layout, x, top, within }: PlacedText, color: string): void {
  const runs: TextRun[] = [];
  const bottom = within ? within.y + within.h : Infinity;
  for (const line of layout.lines) {
    const y = top + line.top;
    const size = line.size;
    const shown = y + line.height <= bottom + 1e-6;
    if (shown && line.marker) drawMarker(painter, line.marker, x, y, size, color, runs);
    for (const run of line.runs) {
      if (run.code && shown) painter.path(polySegs(boxCorners(x + run.x - 0.15 * size, y + 0.1 * line.height, run.width + 0.3 * size, 0.8 * line.height), true), { fill: color === "#ffffff" ? CODE_BACKGROUND_ON_DARK : CODE_BACKGROUND });
      if (run.text.trim() !== "") runs.push({ text: run.text, x: x + run.x, top: y, size, font: run.font, ...(run.link ? { link: run.link } : {}), ...(line.centred && line.runs.length === 1 ? { middle: x + run.x + run.width / 2 } : {}) });
      if (run.strike && shown) underline(painter, x + run.x, y, run.width, size, STRIKE_AT, color);
      if (run.link && shown) underline(painter, x + run.x, y, run.width, size, UNDERLINE_AT, color);
    }
  }
  painter.runs(runs, color, within);
}

/** Where a strikethrough line and a link's underline lie below the top of the glyphs, in font
 * sizes. */
const STRIKE_AT = 0.6;
const UNDERLINE_AT = 1.02;

/** A line under a run, or through it, `at` font sizes below the top of its glyphs. */
function underline(painter: Painter, x: number, top: number, width: number, size: number, at: number, color: string): void {
  const y = top + (at + (LINE_HEIGHT - 1) / 2) * size;
  painter.path(polySegs([x, y, x + width, y]), { line: { color, width: Math.max(0.06 * size, 0.01) } });
}

/** The line at the point (`px`, `py`) of a placed text, with its top on the board, or null. Only
 * lines that are shown count. */
function lineAt({ layout, top, within }: PlacedText, px: number, py: number): { line: LaidLine; y: number } | null {
  const bottom = within ? within.y + within.h : Infinity;
  if (within && (px < within.x || px > within.x + within.w || py < within.y)) return null;
  for (const line of layout.lines) {
    const y = top + line.top;
    if (y + line.height > bottom + 1e-6) break;
    if (py >= y && py <= y + line.height) return { line, y };
  }
  return null;
}

/** The link under the point (`px`, `py`) in a placed text, with its run's box, or null. */
export function linkAt(text: PlacedText, px: number, py: number): { href: string; box: Box } | null {
  const at = lineAt(text, px, py);
  for (const run of at?.line.runs ?? []) {
    const left = text.x + run.x;
    if (run.link && px >= left && px <= left + run.width) return { href: run.link, box: { x: left, y: at!.y, w: run.width, h: at!.line.height } };
  }
  return null;
}

/** The box of a checklist under the point (`px`, `py`) in a placed text: its line of the text as
 * typed, its state and where it is drawn, or null. A little room around it counts as well. */
export function checkAt(text: PlacedText, px: number, py: number): { line: number; checked: boolean; box: Box } | null {
  const at = lineAt(text, px, py);
  const marker = at?.line.marker;
  if (!at || marker?.kind !== "check") return null;
  const { size } = at.line;
  const box = checkBox(text.x + marker.x, at.y, size);
  const room = 0.1 * size;
  if (px < box.x - room || px > box.x + box.w + room || py < box.y - room || py > box.y + box.h + room) return null;
  return { line: marker.line, checked: marker.checked, box };
}

/** Where the box of a list item is drawn whose marker starts at `left`, on a line at `top`. */
function checkBox(left: number, top: number, size: number): Box {
  const side = 0.7 * size;
  return { x: left + 0.1 * size, y: top + (LINE_HEIGHT * size - side) / 2, w: side, h: side };
}

function boxCorners(x: number, y: number, w: number, h: number): number[] {
  return [x, y, x + w, y, x + w, y + h, x, y + h];
}

function drawMarker(painter: Painter, marker: LineMarker, x: number, top: number, size: number, color: string, runs: TextRun[]): void {
  const middle = top + (LINE_HEIGHT * size) / 2;
  const left = x + marker.x;
  if (marker.kind === "number") {
    runs.push({ text: marker.label, x: left, top, size, font: {} });
    return;
  }
  if (marker.kind === "bullet") {
    painter.dot(left + 0.45 * size, middle, (marker.depth === 0 ? 0.16 : 0.12) * size, color);
    return;
  }
  const { x: bx, y: by, w: side } = checkBox(left, top, size);
  const line = { color, width: 0.08 * size };
  painter.path(polySegs(boxCorners(bx, by, side, side), true), { line });
  if (marker.checked) painter.path(polySegs([bx + 0.18 * side, by + 0.52 * side, bx + 0.42 * side, by + 0.76 * side, bx + 0.82 * side, by + 0.26 * side]), { line });
}
