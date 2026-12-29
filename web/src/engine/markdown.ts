// The Markdown of notes, shapes and texts, read into the parsed form of richText.ts (formatted-text spec,
// "Marks inside a line" and "Headings and lists"; ADR-6J5CE0D7). Written here rather than taken from a library: it reads
// only the marks a note shows, and nothing is loaded from outside (ADR-6J5CE00M). Each typed
// line stays a line of its own, as in the note's plain text: a note is too small for Markdown's
// paragraphs that join lines. Only a block that is found first takes several lines: a code block
// between its fences ("Code blocks"; ADR-6J5CE0D7) and a table (markdownTable.ts; "Tables"). Links are read too, and only to addresses that allowedLink or boardAddress lets
// through (formatted-text spec, "Links in formatted text" and "Allowed addresses").
import { cellTexts, tableAt, type TypedTable } from "./markdownTable";
import { splitLines } from "./text";
import type { Block, Marker, RichText, Span, SpanStyle } from "./richText";

/** A run of blanks is only matched from its first one, or a long run would be tried again from each of its blanks (issue #565). */
const HEADING = /^ {0,3}(#{1,6})(?:[ \t]+(?![ \t])(.*?))?(?:(?<![ \t])[ \t]+#+)?(?:(?<![ \t])[ \t]+)?$/;
const ITEM = /^([ \t]*)([-*+]|\d{1,9}[.)])(?:[ \t]+(?![ \t])(.*))?$/;
const CHECK = /^\[([ xX])\](?:[ \t]+(.*))?$/;
/** The line that opens a code block: three backticks or more, then the language, without a backtick
 * after them, which would be inline code. */
const FENCE = /^([ \t]*)(`{3,})([^`]*)$/;
/** How far apart the places are that a tab in code goes to, in characters. */
const TAB = 4;
/** Characters a backslash makes literal, as in CommonMark. */
const ESCAPABLE = /[!"#$%&'()*+,\-./:;<=>?@[\\\]^_`{|}~]/;
const SPACE = /\s/;
const WORD = /[\p{L}\p{N}]/u;
/** How a web address written out starts; it goes up to the next space. */
const WRITTEN_START = /(?:https?:\/\/|www\.)/iy;
const SLASHES = /[/\\]*/y;
/** How the address of a link starts as typed, with the backslashes in it: the scheme and the slashes. */
const LINK_START = /[\0- \\a-z]*:[/\\\t]*/iy;
/** The longest address of an object on the board as typed, with a backslash before each character. */
const LONGEST_ON_BOARD = 74;
/** What may stand right before a written-out address. */
const BEFORE_ADDRESS = /[\s([{<"'*_~]/;
/** Punctuation that ends a sentence rather than an address written out. */
const TRAILING = /[.,:;!?'"*_~]/;
/** The only schemes a link may have: boards come from files and from other people, so nothing
 * that runs code or reaches local files ever opens (ADR-6J688RHJ). */
const SCHEMES = new Set(["http:", "https:", "mailto:"]);
/** The address of an object on the same board: a hash and its ID, or the ID's first eight characters. */
const ON_BOARD = /^#[0-9a-f]{8}(?:(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})?$/i;

/** `text` read as Markdown, or null when it shows the same as typed: it has no mark, list or link.
 * Shapes and texts then keep their plain layout, so a label looks the same with Markdown on or
 * off (ADR-6HWXVPPZ). */
export function formattedText(text: string): RichText | null {
  const rich = parseMarkdown(text);
  const typed = splitLines(text);
  const plain = rich.blocks.every((b) => b.kind === "paragraph" && b.spans.every((s) => Object.keys(s).length === 1) && b.spans.map((s) => s.text).join("") === typed[b.line]);
  return plain ? null : rich;
}

/** `text` as one reads it formatted: without the signs that format it, a line for each line, item and row of a table. */
export function readable(text: string): string {
  const words = (spans: readonly Span[]) => spans.map((s) => s.text).join("");
  const lines = parseMarkdown(text).blocks.map((block) => {
    if (block.kind === "code") return block.lines.join("\n");
    if (block.kind === "table") return block.rows.map((row) => row.map(words).join(" ")).join("\n");
    return block.kind === "item" && block.marker.kind === "number" ? `${block.marker.label} ${words(block.spans)}` : words(block.spans);
  });
  return lines.join("\n");
}

/** The address `address` as it is opened, when it is a web or mail address; otherwise null. */
export function allowedLink(address: string): string | null {
  let url: URL;
  try {
    url = new URL(address);
  } catch {
    return null;
  }
  if (!SCHEMES.has(url.protocol)) return null;
  if (url.protocol === "mailto:" ? url.pathname === "" : url.hostname === "") return null;
  return url.href;
}

/** `address` in small letters when it is one of an object on the same board, there or not; otherwise null. It is only compared
 * with the IDs of the board and never opened. */
export const boardAddress = (address: string): string | null => (ON_BOARD.test(address) ? address.toLowerCase() : null);

/** A code block in the text as typed. */
interface Fenced {
  /** The line of the opening fence. */
  from: number;
  /** The line of the closing fence, or the number of lines when it is missing: the block then goes
   * to the end of the text. */
  to: number;
  /** The first word after the opening fence, or "". */
  language: string;
  /** How far the opening fence is indented; the code loses as much. */
  indent: number;
}

/** The code blocks in `lines`. A closing fence has at least as many backticks as the opening one,
 * nothing after them, and is indented at most three spaces more, as in CommonMark. */
export function fencedIn(lines: readonly string[]): Fenced[] {
  const found: Fenced[] = [];
  for (let from = 0; from < lines.length; from++) {
    const open = FENCE.exec(lines[from]);
    if (!open) continue;
    const indent = widthOf(open[1]);
    let to = from + 1;
    for (; to < lines.length; to++) {
      const close = FENCE.exec(lines[to]);
      if (close && close[3].trim() === "" && close[2].length >= open[2].length && widthOf(close[1]) <= indent + 3) break;
    }
    found.push({ from, to, language: open[3].trim().split(/\s+/)[0], indent });
    from = to;
  }
  return found;
}

/** The tables in `lines`, whose code blocks are `fenced`. */
export function tablesIn(lines: readonly string[], fenced: readonly Fenced[]): TypedTable[] {
  const found: TypedTable[] = [];
  let start = 0;
  for (const { from: end, to } of [...fenced, { from: lines.length, to: lines.length }]) {
    for (let line = start; line < end; line++) {
      const table = tableAt(lines, line, end, (l) => HEADING.test(l) || ITEM.test(l));
      if (!table) continue;
      found.push(table);
      line = table.to - 1;
    }
    start = to + 1;
  }
  return found;
}

/** Whether `text` has a code block. */
export const hasCodeBlock = (text: string): boolean => text.includes("```") && fencedIn(splitLines(text)).length > 0;

/** A line of code with its tabs as spaces, since the canvas knows no tab, and without the first
 * `indent` spaces. */
function codeLine(source: string, indent: number): string {
  let line = "";
  for (const c of source) line += c === "\t" ? " ".repeat(TAB - (line.length % TAB)) : c;
  return line.slice(Math.min(indent, /^ */.exec(line)![0].length));
}

/** The blocks of `text`: a code block for the lines between two fences, a table for its rows, one for
 * each other line. */
export function parseMarkdown(text: string): RichText {
  const blocks: Block[] = [];
  const lines = splitLines(text);
  const fenced = fencedIn(lines);
  const tables = tablesIn(lines, fenced);
  // The indents of the list levels open above this line, the outermost first.
  let levels: number[] = [];
  for (let line = 0; line < lines.length; line++) {
    const source = lines[line];
    if (fenced[0]?.from === line) {
      const { to, language, indent } = fenced.shift()!;
      blocks.push({ kind: "code", line, language, lines: lines.slice(line + 1, to).map((l) => codeLine(l, indent)) });
      levels = [];
      line = to;
      continue;
    }
    if (tables[0]?.from === line) {
      const { to, aligns } = tables.shift()!;
      const typed = lines.slice(line, to);
      const rows = typed.filter((_, i) => i !== 1).map((l) => cellTexts(l).slice(0, aligns.length).map(parseInline));
      blocks.push({ kind: "table", line, aligns, rows, typed });
      levels = [];
      line = to - 1;
      continue;
    }
    const item = ITEM.exec(source);
    if (item) {
      const indent = widthOf(item[1]);
      while (levels.length && indent < levels[levels.length - 1]) levels.pop();
      if (!levels.length || indent > levels[levels.length - 1]) levels.push(indent);
      const { marker, rest } = markerOf(item[2], item[3] ?? "");
      blocks.push({ kind: "item", line, depth: levels.length - 1, marker, spans: parseInline(rest) });
      continue;
    }
    levels = [];
    const heading = HEADING.exec(source);
    if (heading) blocks.push({ kind: "heading", line, level: heading[1].length, spans: parseInline(heading[2] ?? "") });
    else blocks.push({ kind: "paragraph", line, spans: parseInline(source) });
  }
  return { blocks };
}

/** The width of leading white space, a tab taking four. */
function widthOf(indent: string): number {
  let width = 0;
  for (const c of indent) width += c === "\t" ? TAB : 1;
  return width;
}

function markerOf(mark: string, rest: string): { marker: Marker; rest: string } {
  const check = CHECK.exec(rest);
  if (check) return { marker: { kind: "check", checked: check[1] !== " " }, rest: check[2] ?? "" };
  if (/\d/.test(mark[0])) return { marker: { kind: "number", label: mark }, rest };
  return { marker: { kind: "bullet" }, rest };
}

/** The spans of one line: bold, italic, strikethrough and inline code, with backslash escapes.
 * A mark without its partner stays as typed. */
export function parseInline(text: string): Span[] {
  const out: Span[] = [];
  seen = lookOver(text);
  inline(text, 0, text.length, {}, out);
  return merged(out);
}

/** How deep emphasis inside emphasis is looked for while a closer is looked for; deeper marks
 * count as typed there. It keeps the search short on long lines of marks that never close. */
const MAX_DEPTH = 4;

/** What is already known of the line being read. Marks that never close are searched for up to the end
 * of the line, so each answer is kept for every place the search came past: the next search stops at the
 * first of them, and the time grows as the line does (issue #464). */
interface Seen {
  /** Where the run of equal characters that each place is in ends. */
  runs: Int32Array;
  /** For a backtick, where the run of as many backticks as from there starts that closes it, or NONE. */
  code: Int32Array;
  /** The emphasis found, by searchKey and its start. */
  emphasis: Map<number, Map<number, Emphasis | null>>;
  /** The closers found, by searchKey and the place where the search went on after a mark it came past. */
  closers: Map<number, Map<number, number | null>>;
  /** The closing brackets and parentheses, by the end. */
  partners: Map<number, Partners>;
  /** What the line's addresses are read with, once there is one. */
  addresses?: Addresses;
}

/** For each place from `from` on, where the first bracket or parenthesis is that closes one opened before
 * that place, or NONE. */
interface Partners {
  from: number;
  brackets: Int32Array;
  parens: Int32Array;
}

/** What is known of a line to tell which of its addresses are refused. An address that is refused is read again from
 * each address inside it, so none of them may be read up to its end each time (issue #560). */
interface Addresses {
  /** For each place, the next one that ends a written-out address, a host in it, and a host in a link as typed, of the web
   * or of a mailbox: there a backslash does not end it. */
  spaces: Int32Array;
  hostEnds: Int32Array;
  typedHostEnds: Int32Array;
  typedMailHostEnds: Int32Array;
  /** For each place, the next parenthesis that opens. */
  opening: Int32Array;
  /** For each place, the last @ and the last colon before it, or NONE, and how many more parentheses close than open before it. */
  ats: Int32Array;
  colons: Int32Array;
  unopened: Int32Array;
  /** The punctuation at the end of written-out addresses, by where it ends. */
  tails: Map<number, Tail>;
  /** What firstWww gives, by the end of the host. */
  www: Map<string, number>;
}

/** The punctuation that ends a word: where it starts, its closing parentheses from the right, where the leftmost of them
 * ends, and the first colon after that. */
interface Tail {
  from: number;
  closing: number[];
  bracket: number;
  colon: number;
}

const NONE = -1;

let seen = lookOver("");

function lookOver(text: string): Seen {
  const runs = new Int32Array(text.length);
  const code = new Int32Array(text.length).fill(NONE);
  // The nearest run of backticks to the right, by its length.
  const nearest = new Map<number, number>();
  for (let i = text.length - 1; i >= 0; i--) {
    runs[i] = text[i] === text[i + 1] ? runs[i + 1] : i + 1;
    if (text[i] !== "`") continue;
    const run = runs[i] - i;
    code[i] = nearest.get(run) ?? NONE;
    if (text[i - 1] !== "`") nearest.set(run, i);
  }
  return { runs, code, emphasis: new Map(), closers: new Map(), partners: new Map() };
}

/** Adds the spans of `text` from `start` to `end`, in `style`, to `out`. */
function inline(text: string, start: number, end: number, style: SpanStyle, out: Span[]): void {
  let plain = "";
  const flush = () => {
    if (plain) out.push({ ...style, text: plain });
    plain = "";
  };
  let i = start;
  while (i < end) {
    const c = text[i];
    if (c === "\\" && i + 1 < end && ESCAPABLE.test(text[i + 1])) {
      plain += text[i + 1];
      i += 2;
      continue;
    }
    if (c === "`") {
      const code = codeAt(text, i, end);
      if (code) {
        flush();
        if (code.text) out.push({ ...style, code: true, text: code.text });
        i = code.end;
      } else {
        const run = runLength(i, end);
        plain += text.slice(i, i + run);
        i += run;
      }
      continue;
    }
    if (c === "[" && !style.link) {
      const link = linkAt(text, i, end);
      if (link) {
        flush();
        inline(text, link.from, link.to, { ...style, link: link.href }, out);
        i = link.end;
        continue;
      }
    }
    if ((c === "h" || c === "H" || c === "w" || c === "W") && !style.link && (i === start || BEFORE_ADDRESS.test(text[i - 1]))) {
      const written = writtenAt(text, i, end);
      if (written) {
        flush();
        out.push({ ...style, link: written.href, text: text.slice(i, written.end) });
        i = written.end;
        continue;
      }
    }
    if (c === "*" || c === "_" || c === "~") {
      const match = emphasisAt(text, i, end);
      if (match) {
        flush();
        inline(text, match.from, match.to, { ...style, ...match.style }, out);
        i = match.end;
        continue;
      }
    }
    plain += c;
    i++;
  }
  flush();
}

/** The link `[text](address)` whose bracket opens at `i`, when its address is allowed. Brackets
 * inside the text and parentheses inside the address are balanced; the address has no spaces. */
function linkAt(text: string, i: number, end: number): { from: number; to: number; href: string; end: number } | null {
  let known = seen.partners.get(end);
  if (!known) {
    // A line is read from the left, so the first bracket asked for comes before all others up to this end.
    known = { from: i, brackets: partnersIn(text, "[", i, end), parens: partnersIn(text, "(", i, end) };
    seen.partners.set(end, known);
  }
  const j = known.brackets[i + 1 - known.from];
  if (j === NONE || j === i + 1 || text[j + 1] !== "(" || j + 2 >= end) return null;
  const k = known.parens[j + 2 - known.from];
  if (k === NONE || refusedLink(text, j + 2, k)) return null;
  const address = unescaped(text.slice(j + 2, k));
  const href = boardAddress(address) ?? allowedLink(address);
  return href ? { from: i + 1, to: j, href, end: k + 1 } : null;
}

/** For each place from `from` to `end`, where the first bracket is that closes an `open` standing right before
 * that place, or NONE. Read from the right, so that what comes after a place is known when it is reached. */
function partnersIn(text: string, open: "[" | "(", from: number, end: number): Int32Array {
  const close = open === "[" ? "]" : ")";
  // Two places more than the text has, for what a backslash at its end skips.
  const at = new Int32Array(end - from + 2).fill(NONE);
  for (let k = end - 1; k >= from; k--) {
    const c = text[k];
    let next = k + 1;
    if (c === close) {
      at[k - from] = k;
      continue;
    }
    if (c === open) {
      const inner = at[next - from];
      if (inner === NONE) continue;
      next = inner + 1;
    } else if (c === "\\") next = k + 2;
    else if (open === "[" && c === "`") next = afterBackticks(k, end);
    else if (open === "(" && SPACE.test(c)) continue;
    at[k - from] = at[next - from];
  }
  return at;
}

const unescaped = (typed: string): string => typed.replace(/\\(.)/g, "$1");

function addressesIn(text: string): Addresses {
  const next = (sign: RegExp) => {
    const at = new Int32Array(text.length + 1).fill(text.length);
    let from = 0;
    for (const { index } of text.matchAll(sign)) {
      at.fill(index, from, index + 1);
      from = index + 1;
    }
    return at;
  };
  const ats = new Int32Array(text.length + 1).fill(NONE);
  const colons = new Int32Array(text.length + 1).fill(NONE);
  const unopened = new Int32Array(text.length + 1);
  for (let i = 0; i < text.length; i++) {
    ats[i + 1] = text[i] === "@" ? i : ats[i];
    colons[i + 1] = text[i] === ":" ? i : colons[i];
    unopened[i + 1] = unopened[i] + (text[i] === ")" ? 1 : text[i] === "(" ? -1 : 0);
  }
  const typedHostEnds = next(/[/?#]|\\[\\\u2028\u2029]/g);
  const ends = { spaces: next(/[\s<>]/g), hostEnds: next(/[/?#\\]/g), typedHostEnds, typedMailHostEnds: next(/[/?#]/g) };
  return { ...ends, opening: next(/\(/g), ats, colons, unopened, tails: new Map(), www: new Map() };
}

/** Whether the address typed from `from` to `to` is refused, told from its start up to the end of its host. One that goes
 * on to other links is refused without reading them all, for the colons in their addresses, unless an @ comes after those. */
function refusedLink(text: string, from: number, to: number): boolean {
  LINK_START.lastIndex = from;
  const start = LINK_START.exec(text)?.[0];
  if (start === undefined) return to - from > LONGEST_ON_BOARD;
  const known = (seen.addresses ??= addressesIn(text));
  const scheme = unescaped(start);
  const kind = /^[\0- ]*(?:(https?)|mailto):/i.exec(scheme.replace(/\t/g, ""));
  if (!kind) return true;
  const end = Math.min((kind[1] ? known.typedHostEnds : known.typedMailHostEnds)[from + start.length], to);
  // With what ends the host, two characters at most: a space before it counts, one at the end of an address does not.
  const headEnd = Math.min(end + 2, to);
  if (!kind[1]) return !allowedLink(unescaped(text.slice(from, headEnd)));
  const host = Math.max(from + start.length, known.ats[end] + 1);
  // Two colons are in the host of an IPv6 address only, which has no parenthesis.
  if (known.opening[host] < end && known.colons[known.colons[end]] >= host) return true;
  return !allowedLink(`${scheme}@${unescaped(text.slice(host, headEnd))}`);
}

/** The web address written out from `i`, without the punctuation that ends a sentence after it
 * and without a closing parenthesis it does not open; `www.` addresses open with https. */
function writtenAt(text: string, i: number, end: number): { href: string; end: number } | null {
  WRITTEN_START.lastIndex = i;
  const start = WRITTEN_START.exec(text)?.[0];
  if (!start) return null;
  const known = (seen.addresses ??= addressesIn(text));
  const stop = Math.min(known.spaces[i], end);
  const tail = tailBefore(text, stop, known);
  const to = (tail.closing[Math.max(0, known.unopened[stop] - known.unopened[i])] ?? tail.from - 1) + 1;
  if (to <= i + start.length) return null;
  const www = !start.endsWith("/");
  if (www ? i < firstWww(text, i, to, tail, known) : refusedWeb(text, i, i + start.length, to, known)) return null;
  const address = text.slice(i, to);
  const href = allowedLink(www ? `https://${address}` : address);
  return href ? { href, end: to } : null;
}

function tailBefore(text: string, stop: number, known: Addresses): Tail {
  let tail = known.tails.get(stop);
  if (!tail) {
    const closing: number[] = [];
    let from = stop;
    for (; from > 0 && (text[from - 1] === ")" || TRAILING.test(text[from - 1])); from--) if (text[from - 1] === ")") closing.push(from - 1);
    const bracket = closing.length ? closing[closing.length - 1] + 1 : stop;
    const colon = text.slice(bracket, stop).indexOf(":");
    known.tails.set(stop, (tail = { from, closing, bracket, colon: colon < 0 ? stop : bracket + colon }));
  }
  return tail;
}

/** Whether the host after the `http://` before `from` refuses the address up to `to`. The next such address has slashes, so
 * no two hosts share a character. */
function refusedWeb(text: string, i: number, from: number, to: number, known: Addresses): boolean {
  SLASHES.lastIndex = from;
  SLASHES.test(text);
  const end = known.hostEnds[SLASHES.lastIndex];
  return end < to && !allowedLink(`${text.slice(i, end)}/`);
}

/** The first `www.` from `i` on that starts an allowed address up to `to`. Halving finds it in a few tries, as every later
 * one is allowed too when an earlier one is, up to the same end. What stands before the later one only adds to the host:
 * - The labels after the first are the same in both, and so are the number a host may end in, the port, and text from
 *   right to left, which makes rules for all labels. The first label of the later one is `www`, which no rule refuses.
 * - A percent sign, a joiner or an accent before a `w` takes nothing from it, and a host only gets shorter, whatever the
 *   length a browser allows.
 * - Before an @, all of them have the host after it; a `www.` in that host starts a shorter one, as above. */
function firstWww(text: string, i: number, to: number, tail: Tail, known: Addresses): number {
  let end = Math.min(known.hostEnds[i], to);
  const after = end < to ? "/" : "";
  if (to > tail.from && end > tail.bracket) {
    // Nested parentheses give each address an end of its own. After the first that closes, only a colon counts for the host:
    // one refused up to there is refused as a whole. The others are tried in full by writtenAt.
    if (tail.colon < end) return to;
    end = tail.bracket;
  }
  const key = `${end}${after}`;
  let first = known.www.get(key);
  if (first === undefined) {
    const starts = Array.from(text.slice(i, end).matchAll(/www\./gi), (m) => i + m.index);
    let low = 0;
    // A single one that ends with its host is tried by writtenAt itself.
    for (let high = starts.length > 1 || after ? starts.length : 0; low < high; ) {
      const middle = (low + high) >> 1;
      if (allowedLink(`https://${text.slice(starts[middle], end)}${after}`)) high = middle;
      else low = middle + 1;
    }
    known.www.set(key, (first = starts[low] ?? to));
  }
  return first;
}

/** How many times the character at `i` repeats from there. */
function runLength(i: number, end: number): number {
  return Math.min(seen.runs[i], end) - i;
}

/** The code span whose backticks start at `i`: closed by a run of as many backticks. One space
 * at each end is dropped when both are there, as in CommonMark. */
function codeAt(text: string, i: number, end: number): { text: string; end: number } | null {
  const close = seen.code[i];
  if (close === NONE || close >= end) return null;
  let inner = text.slice(seen.runs[i], close);
  if (inner.length > 2 && inner.startsWith(" ") && inner.endsWith(" ") && inner.trim()) inner = inner.slice(1, -1);
  return { text: inner, end: seen.runs[close] };
}

/** Where the text goes on after the backticks at `i`: after the code span they open, or after them. */
function afterBackticks(i: number, end: number): number {
  const close = seen.code[i];
  return seen.runs[close === NONE || close >= end ? i : close];
}

/** The style each delimiter gives. */
function styleOf(delimiter: string): SpanStyle | null {
  if (delimiter === "~~") return { strike: true };
  if (delimiter.length === 3) return { bold: true, italic: true };
  return delimiter.length === 2 ? { bold: true } : { italic: true };
}

/** Whether a run of `*`, `_` or `~` from `i` to `j` can open emphasis: something other than
 * white space follows, and an underscore does not stand inside a word. */
function opens(text: string, i: number, j: number, end: number): boolean {
  if (j >= end || SPACE.test(text[j])) return false;
  return text[i] !== "_" || i === 0 || !WORD.test(text[i - 1]);
}

/** Whether the run from `i` to `j` can close emphasis: something other than white space comes
 * before it, and an underscore does not stand inside a word. */
function closes(text: string, i: number, j: number, start: number, end: number): boolean {
  if (i <= start || SPACE.test(text[i - 1])) return false;
  return text[i] !== "_" || j >= end || !WORD.test(text[j]);
}

interface Emphasis {
  style: SpanStyle;
  /** The text inside the delimiters. */
  from: number;
  to: number;
  /** Where the text after the closing delimiter starts. */
  end: number;
}

/** One number for the searches up to `end` at `depth`, for `delimiter` where it matters. */
function searchKey(end: number, depth: number, delimiter = ""): number {
  const mark = delimiter ? "*_~".indexOf(delimiter[0]) * 3 + delimiter.length : 0;
  return (end * (MAX_DEPTH + 1) + depth) * 10 + mark;
}

/** The answers in `all` for the searches `key`, by place. */
function answersOf<T>(all: Map<number, Map<number, T>>, key: number): Map<number, T> {
  let answers = all.get(key);
  if (!answers) all.set(key, (answers = new Map()));
  return answers;
}

/** The emphasis whose opening delimiter starts at `i`, or null. A run of three tries bold and
 * italic together, then italic around bold, then bold around italic. */
function emphasisAt(text: string, i: number, end: number, depth = 0): Emphasis | null {
  const answers = answersOf(seen.emphasis, searchKey(end, depth));
  let match = answers.get(i);
  if (match === undefined) {
    match = findEmphasis(text, i, end, depth);
    answers.set(i, match);
  }
  return match;
}

function findEmphasis(text: string, i: number, end: number, depth: number): Emphasis | null {
  const c = text[i];
  const run = runLength(i, end);
  if (c === "~") {
    if (run !== 2) return null;
    return spanOf(text, i, "~~", end, depth);
  }
  const tries = run >= 3 ? [3, 1, 2] : [run];
  for (const length of tries) {
    const match = spanOf(text, i, c.repeat(length), end, depth);
    if (match) return match;
  }
  return null;
}

/** The emphasis that `delimiter` opens at `i`, with the closer found by closerOf. */
function spanOf(text: string, i: number, delimiter: string, end: number, depth: number): Emphasis | null {
  const from = i + delimiter.length;
  if (!opens(text, i, from, end)) return null;
  const to = closerOf(text, from, delimiter, end, depth);
  const style = styleOf(delimiter);
  return to === null || to === from || !style ? null : { style, from, to, end: to + delimiter.length };
}

/** Where the delimiter closing `delimiter` starts, looking from `from`: code spans and escapes
 * are skipped, and so is emphasis that opens inside and closes before. A run longer than the
 * delimiter closes it with its first characters, the rest belonging to emphasis outside. */
function closerOf(text: string, from: number, delimiter: string, end: number, depth: number): number | null {
  const c = delimiter[0];
  const answers = answersOf(seen.closers, searchKey(end, depth, delimiter));
  // Where this search goes on after marks it comes past: a later one that gets to such a place ends as this one does.
  const passed: number[] = [];
  let found: number | null = null;
  let k = from;
  while (k < end) {
    const here = text[k];
    if (here === "\\") {
      k += 2;
      continue;
    }
    if (here === "`") {
      k = afterBackticks(k, end);
      continue;
    }
    if (here !== "*" && here !== "_" && here !== "~") {
      k++;
      continue;
    }
    const run = runLength(k, end);
    const j = k + run;
    if (here === c && run >= delimiter.length && closes(text, k, j, from, end)) {
      found = k;
      break;
    }
    // Emphasis that opens here and closes before ours is passed over whole, down to MAX_DEPTH.
    const inner = depth < MAX_DEPTH ? emphasisAt(text, k, end, depth + 1) : null;
    k = inner ? inner.end : j;
    const known = answers.get(k);
    if (known !== undefined) {
      found = known;
      break;
    }
    passed.push(k);
  }
  for (const place of passed) answers.set(place, found);
  return found;
}

/** `spans` with neighbours of the same style joined. */
function merged(spans: Span[]): Span[] {
  const out: Span[] = [];
  for (const span of spans) {
    const last = out[out.length - 1];
    if (last && sameStyle(last, span)) out[out.length - 1] = { ...last, text: last.text + span.text };
    else out.push(span);
  }
  return out;
}

function sameStyle(a: SpanStyle, b: SpanStyle): boolean {
  return !!a.bold === !!b.bold && !!a.italic === !!b.italic && !!a.strike === !!b.strike && !!a.code === !!b.code && a.link === b.link;
}
