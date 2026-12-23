// Keys that help with Markdown while a note is open for writing (formatted-text spec,
// "Formatting keys while writing", "Formatting several lines", "Lists continue on Enter", "Writing in a
// code block").
// `keyEdit` says what a key does to the text and its selection, without the DOM; `applyEdit`
// makes that one step of the text field's own undo (ADR-6HVZZK1N).
import { fencedIn, tablesIn } from "./markdown";
import { cellsIn } from "./markdownTable";
import { splitLines } from "./text";

export type WritingKey = "bold" | "italic" | "enter" | "indent" | "outdent";

/** Replace `from` to `to` with `insert`, then select `selStart` to `selEnd` of the new text. */
export interface TextEdit {
  from: number;
  to: number;
  insert: string;
  selStart: number;
  selEnd: number;
}

interface KeyPress {
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
  isComposing: boolean;
}

/** The writing key `e` is, if any: Ctrl or Cmd with B or I, Enter without modifiers, or Tab with or
 * without Shift. */
export function writingKey(e: KeyPress): WritingKey | null {
  if (e.isComposing || e.altKey) return null;
  if (e.key === "Tab" && !e.ctrlKey && !e.metaKey) return e.shiftKey ? "outdent" : "indent";
  if (e.shiftKey) return null;
  if (e.ctrlKey || e.metaKey) {
    const key = e.key.toLowerCase();
    return key === "b" ? "bold" : key === "i" ? "italic" : null;
  }
  return e.key === "Enter" ? "enter" : null;
}

/** What `key` does to `text` with `start` to `end` selected; null when it keeps its usual meaning. */
export function keyEdit(text: string, start: number, end: number, key: WritingKey): TextEdit | null {
  if (key === "enter") return enterEdit(text, start, end);
  if (key === "indent" || key === "outdent") return indentEdit(text, start, end, key === "outdent");
  return markEdit(text, start, end, key === "bold" ? 2 : 1);
}

/** Which part of a code block each line of `text` is; nothing for a line outside. */
function codeIn(text: string): Map<number, "open" | "code" | "close"> {
  const parts = new Map<number, "open" | "code" | "close">();
  for (const { from, to } of fencedIn(splitLines(text))) {
    parts.set(from, "open");
    for (let line = from + 1; line < to; line++) parts.set(line, "code");
    parts.set(to, "close");
  }
  return parts;
}

/** The number of the line that `at` is on, from 0. */
const lineOf = (text: string, at: number): number => text.slice(0, at).split("\n").length - 1;

// --- bold and italic ---------------------------------------------------------------------

/** A list item's marker and box, or a heading's hashes, at the start of a line. The marker
 * patterns are those of markdown.ts. */
const LINE_PREFIX = /^(?:[ \t]*(?:[-*+]|\d{1,9}[.)])(?:[ \t]+\[[ xX]\])?|[ \t]{0,3}#{1,6})(?:[ \t]+|$)/;

interface Piece {
  from: number;
  to: number;
}

interface Op {
  at: number;
  remove: number;
  insert: string;
}

/** Puts or takes away `size` marks (2 for bold, 1 for italic) around each line's part of the selection. */
function markEdit(text: string, start: number, end: number, size: number): TextEdit | null {
  const code = codeIn(text);
  const pieces = inCells(text, start === end ? [{ from: start, to: end }] : piecesOf(text, start, end)).filter((piece) => !code.has(lineOf(text, piece.from)));
  if (!pieces.length) return null;
  const found = pieces.map((piece) => marksOf(text, piece, size));
  const remove = found.every((f) => f !== null);
  const ops: Op[] = [];
  pieces.forEach((piece, i) => {
    const f = found[i];
    if (remove && f) {
      const [left, right] = f.inside ? [piece.from, piece.to - size] : [piece.from - size, piece.to];
      ops.push({ at: left, remove: size, insert: "" }, { at: right, remove: size, insert: "" });
    } else if (!remove && !f) {
      const mark = "*".repeat(size);
      ops.push({ at: piece.from, remove: 0, insert: mark }, { at: piece.to, remove: 0, insert: mark });
    }
  });
  const edit = applyOps(text, ops);
  // Several lines: the selection keeps what it held, with the new marks.
  if (pieces.length > 1) return { ...edit, selStart: moved(start, ops, false), selEnd: moved(end, ops, true) };
  // One piece: its text stays selected, without the marks.
  const [piece] = pieces;
  const f = found[0];
  const shift = remove ? (f?.inside ? 0 : -size) : size;
  const length = piece.to - piece.from - (remove && f?.inside ? 2 * size : 0);
  return { ...edit, selStart: piece.from + shift, selEnd: piece.from + shift + length };
}

/** The part of each line in `start` to `end` to mark: after the line's list marker or heading
 * hashes when the selection takes the line from its start, and without white space at its ends. */
function piecesOf(text: string, start: number, end: number): Piece[] {
  const pieces: Piece[] = [];
  let lineStart = text.lastIndexOf("\n", start - 1) + 1;
  while (lineStart <= end) {
    const next = text.indexOf("\n", lineStart);
    const lineEnd = next < 0 ? text.length : next;
    if (lineStart === end && lineStart > start) break;
    let from = Math.max(start, lineStart);
    let to = Math.min(end, lineEnd);
    if (from === lineStart) from += LINE_PREFIX.exec(text.slice(lineStart, lineEnd))?.[0].length ?? 0;
    while (from < to && /\s/.test(text[from])) from++;
    while (to > from && /\s/.test(text[to - 1])) to--;
    if (to > from) pieces.push({ from, to });
    if (next < 0) break;
    lineStart = next + 1;
  }
  return pieces;
}

/** `pieces`, each within one line, with those in a table cut at its pipes, since a mark holds within
 * one cell only, and without those in the line below its header. */
function inCells(text: string, pieces: Piece[]): Piece[] {
  if (!text.includes("|")) return pieces;
  const lines = splitLines(text);
  const tables = tablesIn(lines, fencedIn(lines));
  return pieces.flatMap((piece) => {
    const line = lineOf(text, piece.from);
    const table = tables.find(({ from, to }) => line >= from && line < to);
    if (!table) return [piece];
    if (line === table.from + 1) return [];
    if (piece.from === piece.to) return [piece];
    const start = text.lastIndexOf("\n", piece.from - 1) + 1;
    return cellsIn(lines[line])
      .map(({ from, to }) => ({ from: Math.max(piece.from, start + from), to: Math.min(piece.to, start + to) }))
      .filter(({ from, to }) => from < to);
  });
}

/** Whether `piece` has bold (`size` 2) or italic (`size` 1) marks, at its own ends or just
 * outside it; null when it has none. A run of two or three stars or underscores is bold, of one
 * or three italic, as markdown.ts reads them. */
function marksOf(text: string, piece: Piece, size: number): { inside: boolean } | null {
  const has = (left: number, right: number) => (size === 2 ? left >= 2 && right >= 2 : left % 2 === 1 && right % 2 === 1);
  const inner = text.slice(piece.from, piece.to);
  for (const c of ["*", "_"]) {
    const left = runFrom(inner, 0, 1, c);
    const right = runFrom(inner, inner.length - 1, -1, c);
    if (left + right < inner.length && has(left, right)) return { inside: true };
  }
  for (const c of ["*", "_"]) {
    if (has(runFrom(text, piece.from - 1, -1, c), runFrom(text, piece.to, 1, c))) return { inside: false };
  }
  return null;
}

/** How many `c` follow one another from `i` in direction `step`, at most three. */
function runFrom(text: string, i: number, step: number, c: string): number {
  let n = 0;
  while (n < 3 && text[i + n * step] === c) n++;
  return n;
}

/** The ops, which do not overlap, as one replacement of the text they span. */
function applyOps(text: string, ops: Op[]): TextEdit {
  ops.sort((a, b) => a.at - b.at);
  const from = ops[0].at;
  const last = ops[ops.length - 1];
  const to = last.at + last.remove;
  let insert = "";
  let i = from;
  for (const op of ops) {
    insert += text.slice(i, op.at) + op.insert;
    i = op.at + op.remove;
  }
  insert += text.slice(i, to);
  return { from, to, insert, selStart: from, selEnd: from };
}

/** Where `p` is after `ops`; marks put at `p` itself come before it unless `after`. */
function moved(p: number, ops: Op[], after: boolean): number {
  let shift = 0;
  for (const op of ops) {
    if (op.at > p || (op.at === p && !after && op.insert)) break;
    shift += op.insert.length - Math.min(op.remove, p - op.at);
  }
  return p + shift;
}

// --- lists ---------------------------------------------------------------------------------

/** A list item's indent, marker, the space after it and its box, as markdown.ts reads them. */
const ITEM = /^([ \t]*)([-*+]|(\d{1,9})([.)]))(?:([ \t]+)(\[[ xX]\](?:[ \t]+|$))?|$)/;

/** Enter in a list item starts the next item, or ends the list when the item has no text. In a code
 * block it starts a line with the same indent. */
function enterEdit(text: string, start: number, end: number): TextEdit | null {
  if (start !== end) return null;
  const lineStart = text.lastIndexOf("\n", start - 1) + 1;
  const next = text.indexOf("\n", start);
  const lineEnd = next < 0 ? text.length : next;
  const line = text.slice(lineStart, lineEnd);
  const code = codeIn(text).get(lineOf(text, start));
  if (code) {
    const indent = code === "close" ? "" : /^[ \t]*/.exec(line.slice(0, start - lineStart))![0];
    const at = start + 1 + indent.length;
    return indent ? { from: start, to: start, insert: `\n${indent}`, selStart: at, selEnd: at } : null;
  }
  const item = ITEM.exec(line);
  if (!item || start < lineStart + item[0].length) return null;
  if (!line.slice(item[0].length).trim()) {
    return { from: lineStart, to: lineEnd, insert: "", selStart: lineStart, selEnd: lineStart };
  }
  const [, indent, bullet, number, delimiter, space = " ", box] = item;
  const marker = number ? `${Number(number) + 1}${delimiter}` : bullet;
  // The text after the caret moves into the new item, without the spaces before it.
  let to = start;
  while (to < lineEnd && /[ \t]/.test(text[to])) to++;
  const insert = `\n${indent}${marker}${space}${box ? "[ ] " : ""}`;
  return { from: start, to, insert, selStart: start + insert.length, selEnd: start + insert.length };
}

// --- code blocks ---------------------------------------------------------------------------

/** What Tab puts in: two spaces, as a note has little room. */
const INDENT = "  ";

/** Tab in a code block indents: at the caret, or every line of a selection over several. With `out`
 * the lines lose one indent. Outside a block Tab keeps its meaning. */
function indentEdit(text: string, start: number, end: number, out: boolean): TextEdit | null {
  const first = lineOf(text, start);
  // A selection that ends at the start of a line leaves that line out.
  const last = lineOf(text, end > start && text[end - 1] === "\n" ? end - 1 : end);
  const code = codeIn(text);
  for (let line = first; line <= last; line++) if (code.get(line) !== "code") return null;
  if (!out && !text.slice(start, end).includes("\n")) return { from: start, to: end, insert: INDENT, selStart: start + INDENT.length, selEnd: start + INDENT.length };
  const ops: Op[] = [];
  let at = text.lastIndexOf("\n", start - 1) + 1;
  for (const line of text.split("\n").slice(first, last + 1)) {
    const remove = out ? (/^(?:\t| {1,2})/.exec(line)?.[0].length ?? 0) : 0;
    if (out ? remove : line.trim()) ops.push({ at, remove, insert: out ? "" : INDENT });
    at += line.length + 1;
  }
  if (!ops.length) return { from: start, to: start, insert: "", selStart: start, selEnd: end };
  return { ...applyOps(text, ops), selStart: moved(start, ops, false), selEnd: moved(end, ops, true) };
}

// --- the text field ------------------------------------------------------------------------

interface Field {
  setSelectionRange(start: number, end: number): void;
  setRangeText(replacement: string, start: number, end: number): void;
  dispatchEvent(event: Event): boolean;
}

interface Commands {
  execCommand?(command: string, showUI?: boolean, value?: string): boolean;
}

/** Makes `edit` in `field` as one step of its own undo, through the browser's insertText
 * command; where that is missing, it makes the edit without that step (ADR-6HVZZK1N). */
export function applyEdit(field: Field, edit: TextEdit, commands: Commands): void {
  // An edit that changes nothing only keeps the key from its usual meaning.
  if (edit.from === edit.to && !edit.insert) return;
  field.setSelectionRange(edit.from, edit.to);
  const exec = commands.execCommand?.bind(commands);
  const done = exec ? (edit.insert ? exec("insertText", false, edit.insert) : exec("delete")) : false;
  if (!done) {
    field.setRangeText(edit.insert, edit.from, edit.to);
    field.dispatchEvent(new Event("input"));
  }
  field.setSelectionRange(edit.selStart, edit.selEnd);
}
