// Formatted text: the parsed form a note's Markdown is read into (markdown.ts), and its layout in
// lines of runs, each run in one font (ADR-6J5CE0D7), for notes, shapes and texts. Links are a span property, drawn underlined, and one that leads nowhere on the board faint and dashed.
import type { Box } from "./box";
import { CODE_COLORS, CODE_PAPER, type CodeInk } from "./codeColors";
import { colouredCode } from "./codeTokens";
import { opacityOf, withOpacity } from "./color";
import { layoutTable, type CellAlign } from "./markdownTable";
import { LEFT_OF_X, type Painter, type TextRun } from "./painter";
import { polySegs } from "./path";
import { inFace, LINE_HEIGHT, type Face, type FontStyle, type Measure } from "./text";
import { breakable } from "./textLayout";
import type { TextAlign, TextFit, TextPlace } from "./types";

/** How a span looks; each flag is left out when off. */
export interface SpanStyle {
  bold?: true;
  italic?: true;
  strike?: true;
  code?: true;
  /** The address the span links to, already checked by allowedLink or boardAddress (markdown.ts). */
  link?: string;
  /** What it is in the code of a block that shows in colours (ADR-6J02G2WY). */
  ink?: CodeInk;
}

/** A piece of a line's text in one style. */
export interface Span extends SpanStyle {
  text: string;
}

/** What starts a list item: a bullet, the number as typed ("3." or "3)"), or a checkbox. */
export type Marker = { kind: "bullet" } | { kind: "number"; label: string } | { kind: "check"; checked: boolean };

/** A part of the text, `line` being its first line as typed, from 0. A paragraph, a heading of level 1
 * to 6 and a list item at `depth`, 0 for the outermost, are one line each; an empty line is a
 * paragraph without spans. A code block spans several (ADR-6J5CE0D7): `line` is that of its opening
 * fence, `lines` hold the code between the fences, and `language` is the word after the first, or "".
 * A table spans several too: `rows` hold the spans of its cells, the header first, at most as many as
 * `aligns` but maybe fewer, and `typed` are its lines as typed. */
export type Block =
  | { kind: "paragraph"; line: number; spans: Span[] }
  | { kind: "heading"; line: number; level: number; spans: Span[] }
  | { kind: "item"; line: number; depth: number; marker: Marker; spans: Span[] }
  | { kind: "code"; line: number; language: string; lines: string[] }
  | { kind: "table"; line: number; aligns: CellAlign[]; rows: Span[][][]; typed: string[] };

export interface RichText {
  blocks: Block[];
}

/** How much larger than the text a heading of each level is; levels 4 to 6 are bold only. */
const HEADING_SCALE = [1.6, 1.35, 1.15, 1, 1, 1];
/** How far each list level is indented, and the room for a bullet or a box, in font sizes. */
const LEVEL_INDENT = 1.2;
const MARKER_ROOM = 1.2;
/** Code in a block, in font sizes: a little smaller than the text, as its letters are wide. */
const CODE_SCALE = 0.85;
/** The room between a code block's edge and its code, and between it and the text above and below. */
const CODE_PADDING = 0.4;
const CODE_GAP = 0.2;
/** The room between a table and the text above and below, and how much of the text's colour its lines have. */
const TABLE_GAP = 0.25;
const RULE_OPACITY = 0.4;
/** How much of the text's colour a link that leads nowhere has, and the dashes of its line, in font sizes. */
const DEAD_OPACITY = 0.5;
const DEAD_DASH = [0.2, 0.2];
/** How much further than its own indent a line of code goes on when it wraps, in its font size, and
 * at most how far that is, as a share of the block. */
const CODE_HANG = 1.2;
const MAX_HANG = 0.5;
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
  ink?: CodeInk;
}

/** One line on the screen: its top below the block's top, its height, its font size, its runs. */
export interface LaidLine {
  top: number;
  height: number;
  size: number;
  runs: LaidRun[];
  marker?: LineMarker;
  /** Whether it is code too long for its panel, and cut off at the panel's right edge. */
  cut?: true;
  /** How the line lies on its own, as a paragraph of text that is centred or aligned right does. */
  align?: "center" | "right";
}

/** What lies behind several lines, as the background of a code block: `x` from the area's left edge,
 * `top` below the text's top. */
export interface Panel {
  x: number;
  top: number;
  w: number;
  h: number;
  /** Whether it lies behind code in colours, which needs its own background. */
  coloured?: true;
}

export interface RichLayout {
  /** The size of body text; headings are larger. */
  size: number;
  lines: LaidLine[];
  panels: Panel[];
  /** The lines of the grids of tables, as thin boxes from the area's left edge and the text's top. */
  rules: Box[];
  /** Whether a table has too little room for its words, and breaks them. */
  tight?: true;
  /** The right end of the widest line, from the area's left edge. */
  width: number;
  height: number;
}

/** The formatted text of an object where it lies on the board, with the face it was laid out in: the left edge of
 * its area, the top of its first line, and the box it is cut to, if any. */
export interface PlacedText extends Face {
  layout: RichLayout;
  x: number;
  top: number;
  within?: Box;
  /** Which of a connector's texts it is. */
  place?: TextPlace;
}

/** How lines lie in the area: "center" and "right" place paragraphs and headings line by line. Each run
 * of list items is one block whose lines stay aligned left, centred with both (ADR-6JDYV798), as is a table. Code is always aligned left, in a block as
 * wide as the area. */

/** A piece of a word or a space, in one style. */
interface Piece {
  text: string;
  font: FontStyle;
  span: SpanStyle;
  /** With the room after its last letter, `after`, which does not count at the end of a line. */
  width: number;
  after: number;
}

/** The font of a span in a line whose text is set in `base`. */
function fontOf(style: SpanStyle, base: FontStyle): FontStyle {
  const font: FontStyle = { ...base };
  if (style.bold) font.bold = true;
  if (style.italic) font.italic = true;
  if (style.code) font.mono = true;
  return font;
}

/** `text` in one style as a piece. */
function pieceOf(text: string, font: FontStyle, span: SpanStyle, size: number, measure: Measure): Piece {
  const after = font.mono ? 0 : (measure.spacing ?? 0) * size;
  return { text, font, span, width: measure(text, size, font) + after, after };
}

/** The words of `spans`, each a list of pieces, with the spaces between them as words of their
 * own. A word can run across spans, as in "**bo**ld". With `inWords` its parts count as words where a
 * line can break in it. */
function wordsOf(spans: readonly Span[], base: FontStyle, size: number, measure: Measure, inWords: boolean): Piece[][] {
  const words: Piece[][] = [];
  let word: Piece[] = [];
  for (const span of spans) {
    const font = fontOf(span, base);
    for (const part of span.text.split(/( +)/)) {
      if (part === "") continue;
      if (part.startsWith(" ")) {
        if (word.length) words.push(word);
        words.push([pieceOf(part, font, span, size, measure)]);
        word = [];
        continue;
      }
      breakable(part, inWords).forEach((text, i) => {
        if (i) {
          words.push(word);
          word = [];
        }
        word.push(pieceOf(text, font, span, size, measure));
      });
    }
  }
  if (word.length) words.push(word);
  return words;
}

const widthOf = (word: readonly Piece[]) => word.reduce((sum, p) => sum + p.width, 0);
/** The room after the last letter of `pieces`. */
const afterOf = (pieces: readonly Piece[]) => pieces[pieces.length - 1]?.after ?? 0;
/** How wide `pieces` are on a line of their own. */
const lineWidth = (pieces: readonly Piece[]) => widthOf(pieces) - afterOf(pieces);
const isSpace = (word: readonly Piece[]) => word.length === 1 && word[0].text.startsWith(" ");

/** The lines `spans` wrap into at `width`: they break at spaces, a space at the start of a line
 * that wrapped is dropped, and a word longer than a line is broken between characters. The lines
 * after the first are narrower by `hang`; `inWords` as for wrapText. */
function wrapPieces(spans: readonly Span[], full: number, base: FontStyle, size: number, measure: Measure, hang = 0, inWords = false): Piece[][] {
  const lines: Piece[][] = [];
  let line: Piece[] = [];
  let used = 0;
  let width = full;
  const breakLine = () => {
    lines.push(line);
    width = full - hang;
    line = [];
    used = 0;
  };
  for (const word of wordsOf(spans, base, size, measure, inWords)) {
    if (isSpace(word)) {
      if (line.length || !lines.length) {
        line.push(word[0]);
        used += word[0].width;
      }
      continue;
    }
    const w = widthOf(word);
    const after = afterOf(word);
    if (line.some((p) => !p.text.startsWith(" ")) && used + w - after > width) {
      // The spaces before the break stay out of the line's width.
      while (line.length && isSpace([line[line.length - 1]])) line.pop();
      breakLine();
    }
    if (w - after <= width - used) {
      // One by one: a long line of code without a blank is a word of more pieces than a call takes.
      for (const piece of word) line.push(piece);
      used += w;
      continue;
    }
    // A word wider than a line: character by character.
    for (const piece of word) {
      for (const ch of piece.text) {
        const letter = pieceOf(ch, piece.font, piece.span, size, measure);
        if (used + letter.width - letter.after > width && line.length) breakLine();
        line.push(letter);
        used += letter.width;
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
      prev.width += p.width + last.after - p.after;
    } else {
      const run: LaidRun = { text: p.text, x: at, width: p.width - p.after, font: p.font };
      if (p.span.strike) run.strike = true;
      if (p.span.code) run.code = true;
      if (p.span.link) run.link = p.span.link;
      if (p.span.ink) run.ink = p.span.ink;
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
function layoutAt(text: RichText, width: number, size: number, align: TextAlign, measure: Measure, cutCode: boolean, inWords: boolean): RichLayout {
  const lines: LaidLine[] = [];
  const panels: Panel[] = [];
  const rules: Box[] = [];
  let tight = false;
  let top = 0;
  let widest = 0;
  // The list items since the last other block, and the width they share as a block.
  let list: LaidLine[] = [];
  let listWidth = 0;
  const closeList = () => {
    const by = align === "left" ? 0 : (width - listWidth) / 2;
    shift(list, by);
    if (list.length) widest = Math.max(widest, by + listWidth);
    list = [];
    listWidth = 0;
  };
  for (const block of text.blocks) {
    if (block.kind !== "item") closeList();
    if (block.kind === "code") {
      if (block !== text.blocks[0]) top += CODE_GAP * size;
      const laid = codeAt(block, top, width, size, measure, cutCode);
      lines.push(...laid.lines);
      panels.push(laid.panel);
      widest = Math.max(widest, laid.panel.w);
      top += laid.panel.h;
      if (block !== text.blocks[text.blocks.length - 1]) top += CODE_GAP * size;
      continue;
    }
    if (block.kind === "table") {
      if (block !== text.blocks[0]) top += TABLE_GAP * size;
      const table = layoutTable(block.rows, block.aligns, width, size, (spans, room, bold) =>
        wrapPieces(spans, room, bold ? { bold: true } : {}, size, measure).map((pieces) => ({ runs: runsOf(pieces, 0), width: lineWidth(pieces) })),
      );
      const left = align === "left" ? 0 : (width - table.width) / 2;
      const laid = table.lines.map((line): LaidLine => ({ top: top + line.top, height: LINE_HEIGHT * size, size, runs: line.runs }));
      shift(laid, left);
      lines.push(...laid);
      rules.push(...table.rules.map((r) => ({ ...r, x: r.x + left, y: r.y + top })));
      tight ||= table.tight;
      widest = Math.max(widest, left + table.width);
      top += table.height;
      if (block !== text.blocks[text.blocks.length - 1]) top += TABLE_GAP * size;
      continue;
    }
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
    wrapPieces(block.spans, Math.max(1, width - indent), heading ? { bold: true } : {}, lineSize, measure, 0, inWords).forEach((pieces, i) => {
      const line: LaidLine = { top, height, size: lineSize, runs: runsOf(pieces, indent) };
      if (i === 0 && marker) line.marker = marker;
      const right = indent + lineWidth(pieces);
      if (block.kind === "item") {
        list.push(line);
        listWidth = Math.max(listWidth, right);
      } else {
        let by = 0;
        // Without a width, as in a text, the area is endless and all lines are at the left.
        if (align !== "left") {
          by = LEFT_OF_X[align] * (width - right);
          shift([line], by);
          line.align = align;
        }
        widest = Math.max(widest, by + right);
      }
      lines.push(line);
      top += height;
    });
  }
  closeList();
  // Where lines never wrap, as in a text, the area ends at the widest one.
  for (const panel of panels) panel.w = Number.isFinite(width) ? width : widest;
  return { size, lines, panels, rules, ...(tight ? { tight } : {}), width: widest, height: top };
}

type CodeBlock = Extract<Block, { kind: "code" }>;
const inks = new WeakMap<CodeBlock, Span[][] | null>();

/** The lines of `block` in the colours of its language, or null without any; kept per block, as a
 * layout that shrinks to fit sets the same block at many sizes. */
function inked(block: CodeBlock): Span[][] | null {
  let lines = inks.get(block);
  if (lines === undefined) inks.set(block, (lines = colouredCode(block.language, block.lines)));
  return lines;
}

/** A code block at `top` in an area `width` wide, `size` being that of the text around it. Its spaces
 * stay, and a line that wraps goes on a little further in than it starts; with `cut` none wraps. The
 * panel is as wide as the code needs, and at most the area. */
function codeAt(block: CodeBlock, top: number, width: number, size: number, measure: Measure, cut: boolean): { lines: LaidLine[]; panel: Panel } {
  const codeSize = CODE_SCALE * size;
  const height = LINE_HEIGHT * codeSize;
  const padding = CODE_PADDING * size;
  const font: FontStyle = { mono: true };
  const room = Math.max(1, width - 2 * padding);
  const lines: LaidLine[] = [];
  let widest = 0;
  let y = top + padding;
  const coloured = inked(block);
  // A block without a line shows as an empty one.
  for (const [n, text] of (block.lines.length ? block.lines : [""]).entries()) {
    const indent = measure(/^ */.exec(text)![0], codeSize, font);
    const hang = Math.min(indent + CODE_HANG * codeSize, MAX_HANG * room);
    wrapPieces(coloured?.[n] ?? [{ text }], cut ? Infinity : room, font, codeSize, measure, hang).forEach((pieces, i) => {
      const x = i ? hang : 0;
      const line: LaidLine = { top: y, height, size: codeSize, runs: runsOf(pieces, padding + x) };
      const right = x + lineWidth(pieces);
      if (cut && padding + right > width) line.cut = true;
      lines.push(line);
      widest = Math.max(widest, right);
      y += height;
    });
  }
  return { lines, panel: { x: 0, top, w: Math.min(width, widest + 2 * padding), h: y + padding - top, ...(coloured && { coloured: true as const }) } };
}

/**
 * The layout of `text` in an area `w` by `h`: with `shrink`, at the largest body size up to
 * `size` at which it fits and the words of tables do; otherwise at `size`, however tall it becomes. Lines of code too long for
 * the area wrap, or are cut off with `cutCode` (ADR-6J5CE1D6). With `inWords` lines of words break after
 * hyphens as well (ADR-6J0Y5C5V).
 */
export function layoutRich(text: RichText, w: number, h: number, size: number, fit: TextFit, measure: Measure, align: TextAlign = "left", cutCode = false, inWords = false): RichLayout {
  const width = Math.max(1, w);
  const at = (bodySize: number) => layoutAt(text, width, bodySize, align, measure, cutCode, inWords);
  const largest = at(size);
  if (fit !== "shrink") return largest;
  const height = Math.max(1, h);
  const fits = (layout: RichLayout) => layout.height <= height && !layout.tight;
  if (fits(largest)) return largest;
  // Wrapping changes with the size, so search: `low` always fits or is the floor.
  let low = at(MIN_FONT);
  let high = size;
  for (let i = 0; i < ROUNDS; i++) {
    const middle = at((low.size + high) / 2);
    if (fits(middle)) low = middle;
    else high = middle.size;
  }
  return low;
}

/** The background of code: the text's colour, faint. */
export const CODE_BACKGROUND = "#00000014";
const CODE_BACKGROUND_ON_DARK = "#ffffff33";
const codeBackground = (color: string): string => (color === "#ffffff" ? CODE_BACKGROUND_ON_DARK : CODE_BACKGROUND);

/**
 * Draws a placed text in `color`. Text sticking out of `within` is cut off; markers, boxes and
 * lines of lines below it are left out. Without `within`, everything shows.
 */
export function drawRich(painter: Painter, placed: PlacedText, color: string): void {
  const { layout, family, weight, spacing, x, top, within } = placed;
  const runs: TextRun[] = [];
  const cut: TextRun[] = [];
  const bottom = within ? within.y + within.h : Infinity;
  for (const panel of layout.panels) {
    const y = top + panel.top;
    const h = Math.min(panel.h, bottom - y);
    if (h > 0) painter.path(polySegs(boxCorners(x + panel.x, y, panel.w, h), true), { fill: panel.coloured ? CODE_PAPER : codeBackground(color) });
  }
  // One path, so that a see-through line is no darker where it crosses another.
  const grid = layout.rules.flatMap((rule) => {
    const y = top + rule.y;
    const h = Math.min(rule.h, bottom - y);
    return h > 0 ? polySegs(boxCorners(x + rule.x, y, rule.w, h), true) : [];
  });
  if (grid.length) painter.path(grid, { fill: withOpacity(color, RULE_OPACITY * opacityOf(color)) });
  for (const line of layout.lines) {
    const y = top + line.top;
    const size = line.size;
    const shown = y + line.height <= bottom + 1e-6;
    if (shown && line.marker) drawMarker(painter, line.marker, x, y, size, color, runs);
    for (const run of line.runs) {
      const dead = run.link !== undefined && painter.isDead?.(run.link);
      const ink = dead ? withOpacity(color, DEAD_OPACITY * opacityOf(color)) : run.ink && CODE_COLORS[run.ink];
      if (run.code && shown) painter.path(polySegs(boxCorners(x + run.x - 0.15 * size, y + 0.1 * line.height, run.width + 0.3 * size, 0.8 * line.height), true), { fill: codeBackground(color) });
      if (run.text.trim() !== "") (line.cut ? cut : runs).push({ text: run.text, x: x + run.x, top: y, size, font: run.font, ...(run.link ? { link: run.link } : {}), ...(ink ? { color: ink } : {}), ...(line.align && line.runs.length === 1 ? { anchor: { x: x + run.x + LEFT_OF_X[line.align] * run.width, align: line.align } } : {}) });
      if (run.strike && shown) underline(painter, x + run.x, y, run.width, size, STRIKE_AT, color);
      if (run.link && shown) underline(painter, x + run.x, y, run.width, size, UNDERLINE_AT, ink ?? color, dead ? DEAD_DASH : undefined);
    }
  }
  const inItsFace = (list: TextRun[]) => (family || weight || spacing ? list.map((run) => ({ ...run, font: inFace(run.font, placed) })) : list);
  painter.runs(inItsFace(runs), color, within);
  // Every panel ends where the area does.
  if (cut.length) painter.runs(inItsFace(cut), color, { x, y: top, w: layout.panels[0].w, h: Math.min(layout.height, bottom - top) });
}

/** Where a strikethrough line and a link's underline lie below the top of the glyphs, in font
 * sizes. */
const STRIKE_AT = 0.6;
const UNDERLINE_AT = 1.02;

/** A line under a run, or through it, `at` font sizes below the top of its glyphs. */
function underline(painter: Painter, x: number, top: number, width: number, size: number, at: number, color: string, dash?: readonly number[]): void {
  const y = top + (at + (LINE_HEIGHT - 1) / 2) * size;
  painter.path(polySegs([x, y, x + width, y]), { line: { color, width: Math.max(0.06 * size, 0.01), ...(dash && { dash: dash.map((d) => d * size), flat: true }) } });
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
