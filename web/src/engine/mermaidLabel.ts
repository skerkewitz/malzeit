// The texts of objects as labels of a Mermaid flowchart (shapes-to-mermaid spec, "Texts of a
// converted flowchart"). Every label is quoted, and what would mean something to Mermaid
// inside the quotes is written as an entity, so that no text can end its label or add to the source.
import { formattedText } from "./markdown";
import type { Block, RichText, Span } from "./richText";
import { splitLines } from "./text";

/** What Mermaid does not show as it is in a quoted label: the quote, tags, a backtick, which opens a
 * Markdown string, and a backslash, since `\n` breaks the line; entities; formulas, comments and
 * directives, and icons. */
const SPECIAL = /["<`\\]|\$(?=\$)|%(?=%)|#(?=\w+;)|&(?=\S)|(?<=fa[bdklrs]?):(?=fa-)/g;
/** The marks Mermaid reads in a Markdown string besides; underscores inside a word are left alone. */
const MARKS = /[*[\]]|(?<![A-Za-z0-9])_|_(?![A-Za-z0-9])|^[-+](?=\s)/;
const SPECIAL_IN_MARKDOWN = new RegExp(`${SPECIAL.source}|${MARKS.source}`, "g");
/** Mermaid takes a line with "direction LR" anywhere in it, also in quotes, for that statement. */
const DIRECTION = /direction\s+(?=TB|BT|RL|LR|TD)/g;

const NAMED: Record<string, string> = { '"': "quot", "<": "lt", "&": "amp" };
const entity = (c: string) => `#${NAMED[c] ?? c.charCodeAt(0)};`;
const plain = (text: string) => text.replace(SPECIAL, entity);

/** `text` as a quoted label; read as Markdown when `markdown` is set, as far as Mermaid can show it. */
export function labelOf(text: string, markdown = false): string {
  const rich = markdown ? formattedText(text) : null;
  const inside = rich && !isPlain(rich) ? `\`${rich.blocks.flatMap(linesOf).join("<br>")}\`` : plainLines(rich ? textOf(rich) : text);
  // An empty label is an error, a blank is none.
  return `"${inside.replace(DIRECTION, "direction#32;") || " "}"`;
}

const plainLines = (text: string) => splitLines(text.trim()).map((l) => plain(l.trim())).join("<br>");

/** Whether nothing in `rich` shows but text, as when Markdown was only escaped. */
const isPlain = ({ blocks }: RichText) => blocks.every((b) => b.kind === "code" || b.kind === "table" || (b.kind === "paragraph" && b.spans.every((s) => !s.bold && !s.italic && !s.strike && !s.link)));

const textOf = ({ blocks }: RichText) => blocks.flatMap((b) => (b.kind === "code" ? b.lines : b.kind === "table" ? b.typed : b.spans.map((s) => s.text).join(""))).join("\n");

/** `text` as it is read, without the marks of its Markdown. */
export function wordsOf(text: string, markdown = false): string {
  const rich = markdown ? formattedText(text) : null;
  return rich ? textOf(rich) : text;
}

function linesOf(block: Block): string[] {
  if (block.kind === "code") return block.lines.map(codeLine);
  // As typed, so that it is a table again when the flowchart is converted back.
  if (block.kind === "table") return block.typed.map(codeLine);
  const bold = block.kind === "heading";
  return [startOf(block) + marked(bold ? block.spans.map((s) => ({ ...s, bold: true })) : block.spans)];
}

/** What makes a line of a Markdown string a heading, a list, a rule or the like: the sign it starts with,
 * or the one after its number. */
const LINE_START = /^(\d*)([!-/:-@[-`{-~])/;

/** A line of a code block or a table as text, which Mermaid must not read as the start of anything. */
function codeLine(code: string): string {
  const text = code.trim();
  const start = LINE_START.exec(text);
  return start ? start[1] + entity(start[2]) + dressed({ text }, text.slice(start[0].length)) : dressed({ text }, text);
}

/** What starts a line: Mermaid draws bullets itself, a number and a tick box are text to it. */
function startOf(block: Block): string {
  if (block.kind !== "item") return "";
  const { marker, depth } = block;
  if (marker.kind === "bullet") return `${"  ".repeat(depth)}- `;
  return marker.kind === "number" ? `${marker.label} ` : marker.checked ? "☑ " : "☐ ";
}

/** The spans of a line with Mermaid's marks: a mark stands where bold or italic starts and ends, and
 * never beside a blank inside it. Code is written as text, since a label cannot hold a backtick. */
function marked(spans: readonly Span[]): string {
  let out = "";
  let bold = false;
  let italic = false;
  /** Turns bold and italic to what comes next, before the blanks `out` ends with. */
  const turn = (toBold: boolean, toItalic: boolean, blanks: string) => {
    const closing = (italic && !toItalic ? "*" : "") + (bold && !toBold ? "**" : "");
    const opening = (toBold && !bold ? "**" : "") + (toItalic && !italic ? "*" : "");
    const end = out.trimEnd();
    out = end + closing + out.slice(end.length) + blanks + opening;
    [bold, italic] = [toBold, toItalic];
  };
  for (const span of spans) {
    const text = span.text.trimStart();
    // Marks around blanks alone would show.
    if (!text) out += span.text;
    else {
      turn(!!span.bold, !!span.italic, span.text.slice(0, span.text.length - text.length));
      out += dressed(span, text);
    }
  }
  turn(false, false, "");
  return out;
}

function dressed(span: Span, text: string): string {
  let out = text.replace(SPECIAL_IN_MARKDOWN, entity);
  if (span.link) out = `[${out}](${addressOf(span.link)})`;
  return span.strike ? `<s>${out}</s>` : out;
}

/** An address that ends neither its brackets nor the label; allowedLink let it through already. */
const addressOf = (link: string) =>
  link
    .replace(/["'<>()`\\\s[\]$]/g, (c) => `%${c.charCodeAt(0).toString(16)}`)
    .replace(/%(?=%)/g, "%25")
    .replace(/([&#]\w+);/g, "$1%3B");

/** `line` of a source as Mermaid has to get it: it takes away the last semicolon of a line that has
 * "style" or "classDef", a colon and an entity after it, so such a line gets one more for each. */
export const wholeLine = (line: string): string => line + ";".repeat([/style.*:\S*#.*;/, /classDef.*:\S*#.*;/].filter((quirk) => quirk.test(line)).length);
