// The Markdown of notes, shapes and texts, read into the parsed form of richText.ts (formatted-text spec,
// "Marks inside a line" and "Headings and lists"; ADR-6J5CE0D7). Written here rather than taken from a library: it reads
// only the marks a note shows, and nothing is loaded from outside (ADR-6J5CE00M). Each typed
// line stays a line of its own, as in the note's plain text: a note is too small for Markdown's
// paragraphs that join lines. Only a block that is found first takes several lines: a code block
// between its fences ("Code blocks"; ADR-6J5CE0D7) and a table (markdownTable.ts; "Tables"). Links are read too, and only to addresses that allowedLink lets
// through (formatted-text spec, "Links in formatted text" and "Allowed addresses").
import { cellTexts, tableAt, type TypedTable } from "./markdownTable";
import { splitLines } from "./text";
import type { Block, Marker, RichText, Span, SpanStyle } from "./richText";

const HEADING = /^ {0,3}(#{1,6})(?:[ \t]+(.*?))?(?:[ \t]+#+)?[ \t]*$/;
const ITEM = /^([ \t]*)([-*+]|\d{1,9}[.)])(?:[ \t]+(.*))?$/;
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
/** A web address written out, from its start up to the next space. */
const WRITTEN_ADDRESS = /(?:https?:\/\/|www\.)[^\s<>]+/iy;
/** What may stand right before a written-out address. */
const BEFORE_ADDRESS = /[\s([{<"'*_~]/;
/** Punctuation that ends a sentence rather than an address written out. */
const TRAILING = /[.,:;!?'"*_~]$/;
/** The only schemes a link may have: boards come from files and from other people, so nothing
 * that runs code or reaches local files ever opens (ADR-6HWPPGJK). */
const SCHEMES = new Set(["http:", "https:", "mailto:"]);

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
  found = new Map();
  inline(text, 0, text.length, {}, out);
  return merged(out);
}

/** How deep emphasis inside emphasis is looked for while a closer is looked for; deeper marks
 * count as typed there. It keeps the search short on long lines of marks that never close. */
const MAX_DEPTH = 4;

/** The emphasis found at each place of the line being read, by start and end: looking for a
 * closer looks at the emphasis inside, which is then not looked for again. */
let found = new Map<string, Emphasis | null>();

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
        const run = runLength(text, i, end);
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
  let depth = 0;
  let j = i + 1;
  for (; j < end; j++) {
    const c = text[j];
    if (c === "\\") j++;
    else if (c === "`") {
      const code = codeAt(text, j, end);
      j = (code ? code.end : j + runLength(text, j, end)) - 1;
    } else if (c === "[") depth++;
    else if (c === "]" && depth-- === 0) break;
  }
  if (j >= end || j === i + 1 || text[j + 1] !== "(") return null;
  let parens = 0;
  let k = j + 2;
  for (; k < end; k++) {
    const c = text[k];
    if (SPACE.test(c)) return null;
    if (c === "\\") k++;
    else if (c === "(") parens++;
    else if (c === ")" && parens-- === 0) break;
  }
  if (k >= end) return null;
  const href = allowedLink(text.slice(j + 2, k).replace(/\\(.)/g, "$1"));
  return href ? { from: i + 1, to: j, href, end: k + 1 } : null;
}

/** The web address written out from `i`, without the punctuation that ends a sentence after it
 * and without a closing parenthesis it does not open; `www.` addresses open with https. */
function writtenAt(text: string, i: number, end: number): { href: string; end: number } | null {
  WRITTEN_ADDRESS.lastIndex = i;
  const match = WRITTEN_ADDRESS.exec(text.slice(0, end));
  if (!match) return null;
  let address = match[0];
  for (;;) {
    if (TRAILING.test(address)) address = address.slice(0, -1);
    else if (address.endsWith(")") && count(address, "(") < count(address, ")")) address = address.slice(0, -1);
    else break;
  }
  const www = /^www\./i.test(address);
  if (address.length <= (www ? 4 : address.indexOf("//") + 2)) return null;
  const href = allowedLink(www ? `https://${address}` : address);
  return href ? { href, end: i + address.length } : null;
}

function count(text: string, c: string): number {
  return text.split(c).length - 1;
}

/** How many times the character at `i` repeats from there. */
function runLength(text: string, i: number, end: number): number {
  let j = i;
  while (j < end && text[j] === text[i]) j++;
  return j - i;
}

/** The code span whose backticks start at `i`: closed by a run of as many backticks. One space
 * at each end is dropped when both are there, as in CommonMark. */
function codeAt(text: string, i: number, end: number): { text: string; end: number } | null {
  const run = runLength(text, i, end);
  let j = i + run;
  while (j < end) {
    if (text[j] !== "`") {
      j++;
      continue;
    }
    const closing = runLength(text, j, end);
    if (closing === run) {
      let inner = text.slice(i + run, j);
      if (inner.length > 2 && inner.startsWith(" ") && inner.endsWith(" ") && inner.trim()) inner = inner.slice(1, -1);
      return { text: inner, end: j + closing };
    }
    j += closing;
  }
  return null;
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

/** The emphasis whose opening delimiter starts at `i`, or null. A run of three tries bold and
 * italic together, then italic around bold, then bold around italic. */
function emphasisAt(text: string, i: number, end: number, depth = 0): Emphasis | null {
  const key = `${i}:${end}:${depth}`;
  let match = found.get(key);
  if (match === undefined) {
    match = findEmphasis(text, i, end, depth);
    found.set(key, match);
  }
  return match;
}

function findEmphasis(text: string, i: number, end: number, depth: number): Emphasis | null {
  const c = text[i];
  const run = runLength(text, i, end);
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
  let k = from;
  while (k < end) {
    const here = text[k];
    if (here === "\\") {
      k += 2;
      continue;
    }
    if (here === "`") {
      const code = codeAt(text, k, end);
      k = code ? code.end : k + runLength(text, k, end);
      continue;
    }
    if (here !== "*" && here !== "_" && here !== "~") {
      k++;
      continue;
    }
    const run = runLength(text, k, end);
    const j = k + run;
    if (here === c && run >= delimiter.length && closes(text, k, j, from, end)) return k;
    // Emphasis that opens here and closes before ours is passed over whole, down to MAX_DEPTH.
    const inner = depth < MAX_DEPTH ? emphasisAt(text, k, end, depth + 1) : null;
    k = inner ? inner.end : j;
  }
  return null;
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
