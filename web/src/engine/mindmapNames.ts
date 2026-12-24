// The names of a mind map's nodes (mindmap-editor spec, "Any text as a name", "Markdown in a
// name", "Open a name with its marks", "What a renamed node keeps"): how a typed name is written into the Mermaid source, and
// how one in the source opens for editing. Mermaid's rule for emphasis is looser than malzeit's,
// so the marks that format are written as typed and all others as entities. A changed name keeps what the
// user did not touch as the source has it.
import { cooked, signAt } from "./entities";

/** Text with the places in it that format. The marks are part of the text. */
interface Name {
  text: string;
  /** The places of the marks that format. */
  marks: Set<number>;
  /** The places of the characters between the backticks of code. */
  code: Set<number>;
  /** Where in what was read each character starts, a backslash before it included. */
  from: number[];
}

const MARK = /[*_`]/;
const SPACE = /\s/;
const WORD = /[\p{L}\p{N}]/u;

/** A backslash that makes the next character plain. In the field it does so only before a mark,
 * and before backslashes that lead to one, so that other backslashes show as typed. */
const FIELD_ESCAPE = /\\(?=\\*[*_`])/y;
/** The same in a source, where Mermaid takes it before any punctuation. */
const SOURCE_ESCAPE = /\\(?=[!-/:-@[-`{-~])/y;

/** What code cannot hold: signs Mermaid needs as entities, which it does not read in code, and
 * `\n`, which breaks the line there too. */
const NOT_IN_CODE = /[()[\]{}"<>]|[#&](?=#?\w+;)|%%|\\n/i;

/** What Mermaid would not show as it is: brackets, quotes and tags, entities, comments, classes,
 * and the Markdown it reads in every name: emphasis, code, backslashes and a list's dash. A
 * dash next to a bracket belongs to the shape. `written` leaves out the underscores inside a word. */
const SPECIAL = /[()[\]{}"`<>*\\]|_|[#&](?=#?\w+;)|%(?=%)|^:|^-|-$/g;

/** Underscores inside a word, such as snake_case, which Mermaid leaves alone. It knows only the
 * Latin letters without accents there. */
const INSIDE_WORD = /(?<=[A-Za-z0-9])_+(?=[A-Za-z0-9])/g;

/** The places in `text` of what Mermaid would not show as it is; it also knows some names without a semicolon. */
const specials = (text: string) => new Set([...text.matchAll(SPECIAL), ...text.matchAll(/&/g)].map((m) => m.index).filter((i) => text[i] !== "&" || /^&#?\w+;/.test(text.slice(i)) || signAt(text, i)));

/** Whether something other than white space is at `i`. */
const solid = (text: string, i: number) => i >= 0 && i < text.length && !SPACE.test(text[i]);
/** Whether `i` is not inside a word, so that a mark next to it counts. */
const edge = (text: string, i: number) => i < 0 || i >= text.length || !WORD.test(text[i]);

/** Reads `raw`. The characters at `fixed` were entities and are never marks; `escape` finds the
 * backslashes that go away and leave a plain character. */
function parse(raw: string, fixed: ReadonlySet<number>, escape: RegExp): Name {
  const live = raw.replace(/[^]/g, (c, i: number) => (fixed.has(i) ? "x" : c));
  let text = "";
  /** The places in `text` of the stars and underscores that may format. */
  const open = new Set<number>();
  const marks = new Set<number>();
  const code = new Set<number>();
  const from: number[] = [];
  for (let i = 0; i < raw.length; i++) {
    escape.lastIndex = i;
    from.push(i);
    if (escape.test(live)) {
      text += raw[++i];
      continue;
    }
    const end = live[i] === "`" ? live.indexOf("`", i + 1) : -1;
    if (end > i + 1 && live[end + 1] !== "`" && solid(raw, i + 1) && solid(raw, end - 1) && edge(text, text.length - 1) && edge(raw, end + 1)) {
      const inner = raw.slice(i + 1, end);
      // Code that cannot be written as such is plain as a whole, marks inside it included.
      if (!NOT_IN_CODE.test(inner)) {
        marks.add(text.length).add(text.length + inner.length + 1);
        for (let k = 1; k <= inner.length; k++) code.add(text.length + k);
      }
      text += raw.slice(i, end + 1);
      while (i < end) from.push(++i);
      continue;
    }
    if (live[i] === "*" || live[i] === "_") open.add(text.length);
    text += raw[i];
  }
  for (const at of emphasis(text, open)) marks.add(at);
  return { text, marks, code, from };
}

/** Marks of the same character side by side; three are bold and italic at once. */
interface Run {
  at: number;
  length: number;
  /** How many of its marks have a partner. */
  matched: number;
}

/** The places of the marks in `text` that pair up, of those at `candidates`. The pairs nest, and
 * none is inside another of its kind: Mermaid would end the outer one there. */
function emphasis(text: string, candidates: ReadonlySet<number>): Set<number> {
  let open: { size: 1 | 2; run: Run }[] = [];
  const pairs: { size: 1 | 2; from: Run; to: Run }[] = [];
  for (let i = 0; i < text.length; i++) {
    if (!candidates.has(i)) continue;
    const run: Run = { at: i, length: 1, matched: 0 };
    while (candidates.has(i + 1) && text[i + 1] === text[i]) {
      run.length++;
      i++;
    }
    // Mermaid does not read three underscores.
    if (run.length > (text[i] === "*" ? 3 : 2)) continue;
    const sizes = ([2, 1] as const).filter((size) => run.length === size || run.length === 3);
    const partners = sizes.map((size) => open.map((o) => o.size === size && text[o.run.at] === text[i]).lastIndexOf(true));
    if (solid(text, run.at - 1) && edge(text, i + 1) && !partners.includes(-1)) {
      const froms = partners.map((p) => open[p].run);
      froms.forEach((from, k) => pairs.push({ size: sizes[k], from, to: run }));
      // What opened inside and did not close is plain, unless it opened with the same marks.
      const first = Math.min(...partners);
      open = open.filter((o, k) => !sizes.includes(o.size) && (k < first || froms.includes(o.run)));
    } else if (solid(text, i + 1) && edge(text, run.at - 1)) {
      for (const size of sizes) open.push({ size, run });
    }
  }
  // Three marks of which only some have a partner are plain, and so is that partner.
  let kept = pairs;
  for (;;) {
    for (const { from, to } of pairs) from.matched = to.matched = 0;
    for (const { size, from, to } of kept) {
      from.matched += size;
      to.matched += size;
    }
    const next = kept.filter(({ from, to }) => from.matched === from.length && to.matched === to.length);
    if (next.length === kept.length) break;
    kept = next;
  }
  const places = new Set<number>();
  for (const { from, to } of kept) for (const run of [from, to]) for (let k = 0; k < run.length; k++) places.add(run.at + k);
  return places;
}

const typed = (text: string) => parse(text, new Set(), FIELD_ESCAPE);

/** A typed name as it is read: one still empty is "…", since a node needs a name. */
const nameTyped = (typedName: string) => typed(typedName.replace(/\s+/g, " ").trim() || "…");

/** The places in `name` that are written as entities, since Mermaid would not show the sign there. */
function escapedIn({ text, marks, code }: Name): Set<number> {
  const asTyped = new Set([...marks, ...code]);
  for (const { 0: run, index } of text.matchAll(INSIDE_WORD)) {
    const places = Array.from(run, (_, k) => index + k);
    // Beside a mark that formats, Mermaid would read a plain one as part of it.
    if (!places.some((i) => marks.has(i))) for (const i of places) asTyped.add(i);
  }
  return new Set([...specials(text)].filter((i) => !asTyped.has(i)));
}

const entity = (c: string) => `#${c.charCodeAt(0)};`;

/** What Mermaid would take for the first word of a mind map. */
const KEYWORD = /^mindmap\b/;
const noKeyword = (text: string) => (KEYWORD.test(text) ? entity(text[0]) + text.slice(1) : text);

/** The name `typedName` as it is written into the source. Plain signs that mean something to
 * Mermaid are entities, the one form that works in every shape. */
export function written(typedName: string): string {
  const name = nameTyped(typedName);
  const escaped = escapedIn(name);
  return noKeyword(Array.from({ length: name.text.length }, (_, i) => (escaped.has(i) ? entity(name.text[i]) : name.text[i])).join(""));
}

/** A piece of a label that is read as a whole: a sign written as an entity, blanks with the line breaks
 * among them, a tag, an unknown entity, or one character. */
interface Piece {
  text: string;
  /** Where it is in the label. */
  at: number;
  end: number;
  /** Whether it is an entity, whose sign is never a mark, or the letters of one behind a backslash. */
  fixed: boolean;
}

const BREAK = /\s|<br\s*\/?>|\\n/iy;
const WHOLE = /<\/?[a-z][^<>]*>|[#&]\w+;/iy;

function startsWith(pattern: RegExp, text: string, at: number): boolean {
  pattern.lastIndex = at;
  return pattern.test(text);
}

/** The pieces of `label` between the blanks at its ends. */
function piecesOf(label: string): Piece[] {
  const pieces: Piece[] = [];
  for (let at = 0; at < label.length; ) {
    // The sign behind a backslash is only itself, unless a line break starts there.
    SOURCE_ESCAPE.lastIndex = at;
    if (SOURCE_ESCAPE.test(label) && !startsWith(BREAK, label, at) && !startsWith(BREAK, label, at + 1)) {
      const reference = signAt(label, at + 1);
      if (reference) {
        const end = at + 1 + reference[1];
        pieces.push({ text: label.slice(at + 1, end), at, end, fixed: true });
        at = end;
        continue;
      }
      for (const i of [at, at + 1]) pieces.push({ text: label[i], at: i, end: i + 1, fixed: false });
      at += 2;
      continue;
    }
    BREAK.lastIndex = WHOLE.lastIndex = at;
    const sign = signAt(label, at);
    const blank = sign?.[0] === " " ? sign[1] : (BREAK.exec(label)?.[0].length ?? 0);
    const text = blank ? " " : (sign?.[0] ?? WHOLE.exec(label)?.[0] ?? label[at]);
    const end = at + (blank || (sign?.[1] ?? text.length));
    const last = pieces.at(-1);
    if (blank && last?.text === " ") last.end = end;
    else pieces.push({ text, at, end, fixed: !blank && sign !== undefined });
    at = end;
  }
  if (pieces.at(-1)?.text === " ") pieces.pop();
  if (pieces[0]?.text === " ") pieces.shift();
  return pieces;
}

function nameOf(pieces: readonly Piece[]): Name {
  const fixed = new Set<number>();
  let raw = "";
  for (const { text, fixed: isFixed } of pieces) {
    if (isFixed) for (let k = 0; k < text.length; k++) fixed.add(raw.length + k);
    raw += text;
  }
  return parse(raw, fixed, SOURCE_ESCAPE);
}

const sameSet = (a: ReadonlySet<number>, b: ReadonlySet<number>) => a.size === b.size && [...a].every((x) => b.has(x));

/** The name `typedName` for a node whose text is `source`, which Mermaid reads as `label`: what the user did
 * not touch stays as it was written, such as a line break, `#copy;` or a tag. It goes between the same
 * brackets and quotes as before, or with `bare` on a line without any, where only entities and breaks can
 * stay. */
export function rewritten(label: string, source: string, typedName: string, bare = false): string {
  const { label: read, at: places } = cooked(source);
  // Such as a directive in the middle of the text.
  if (read !== label) return written(typedName);
  const pieces = piecesOf(label);
  const old = nameOf(pieces);
  const name = nameTyped(typedName);
  const [a, b] = [old.text, name.text];
  let head = 0;
  while (head < Math.min(a.length, b.length) && a[head] === b[head]) head++;
  let tail = 0;
  while (tail < Math.min(a.length, b.length) - head && a[a.length - 1 - tail] === b[b.length - 1 - tail]) tail++;
  const by = b.length - a.length;
  if (!bare && a === b && sameSet(old.marks, name.marks) && sameSet(old.code, name.code)) return source;
  const kindAt = (n: Name, i: number) => (n.marks.has(i) ? "mark" : n.code.has(i) ? "code" : "plain");
  /** Whether the character at `i` of the old name is still there and formats as before. */
  const stays = (i: number) => (i < head || i >= a.length - tail) && kindAt(old, i) === kindAt(name, i < head ? i : i + by);
  /** Whether the same as before follows the old character before `i`. */
  const goesOn = (i: number) => i < head || i > a.length - tail || a === b;

  // Which piece each character of the old name begins in.
  const owner: number[] = [];
  let raw = 0;
  for (const [k, { text }] of pieces.entries()) for (const end = raw + text.length; raw < end; raw++) owner[raw] = k;
  const ownerAt = (i: number) => (i < a.length ? owner[old.from[i]] : pieces.length);

  // Marks that Mermaid may read by its looser rule stay only when all of them do and none is new.
  const near = a.slice(Math.max(0, head - 1), a.length - tail + 1) + b.slice(head, b.length - tail);
  const sameMarks = !MARK.test(near) && Array.from(a, (_, i) => i).every((i) => !MARK.test(a[i]) || stays(i));
  const [special, before] = [escapedIn(name), specials(a)];

  const out = Array.from({ length: b.length }, (_, i) => (special.has(i) ? entity(b[i]) : b[i]));
  for (let i = 0, end; i < a.length; i = end) {
    end = i + 1;
    while (end < a.length && ownerAt(end) === ownerAt(i)) end++;
    const whole = Array.from({ length: end - i }, (_, k) => i + k);
    if (!whole.every(stays) || (i < head && end > head)) continue;
    const text = a.slice(i, end);
    const spelled = source.slice(places[pieces[ownerAt(i)].at], places[pieces[ownerAt(end)]?.at ?? pieces[pieces.length - 1].end]);
    const to = i < head ? i : i + by;
    if (spelled === text) {
      if (bare) continue;
      if (end === i + 1 && special.has(to)) {
        // A backslash is itself between backticks, as long as they stay.
        const needsMarks = MARK.test(text) || (text === "\\" && a.includes("`"));
        if (!before.has(i) || (needsMarks && !sameMarks) || (/[\\<&#]/.test(text) && !goesOn(end))) continue;
      }
    } else if (/^&[^;]*$|[#&]$/.test(spelled) && !goesOn(end)) continue;
    else if (bare && /[()[\]{}"`]/.test(spelled)) continue;
    // A line without brackets cannot go on in the next one.
    out[to] = bare && spelled.includes("\n") ? "<br>" : spelled;
    for (let k = to + 1; k < to + text.length; k++) out[k] = "";
  }
  const text = bare || !KEYWORD.test(source) ? noKeyword(out.join("")) : out.join("");
  if (bare || !pieces.length) return text;
  return source.slice(0, places[pieces[0].at]) + text + source.slice(places[pieces[pieces.length - 1].end]);
}

/** The name for a label of the source, as one would type it: entities as characters, a break as
 * a blank, and a backslash before each plain sign that would format without one. */
export function shown(label: string): string {
  const name = nameOf(piecesOf(label));
  const plain = [...name.text.matchAll(/[*_`]/g)].map((m) => m.index).filter((i) => !name.marks.has(i) && !name.code.has(i));
  const escaped = new Set<number>();
  for (;;) {
    const text = typeable(name, escaped);
    const again = typed(text);
    // All of them when a mark that formats was lost, as next to a plain star.
    const kept = again.text === name.text && [...name.marks].every((i) => again.marks.has(i));
    const wrong = kept ? plain.filter((i) => again.marks.has(i)) : plain;
    if (wrong.length === 0 || escaped.size === plain.length) return text;
    for (const i of wrong) escaped.add(i);
  }
}

/** `name` for the field, with a backslash before the signs at `escaped`. */
function typeable({ text, code }: Name, escaped: ReadonlySet<number>): string {
  let out = "";
  for (let i = 0; i < text.length; i++) {
    let next = i;
    while (text[next] === "\\") next++;
    // A backslash that leads to a mark is doubled, or it would go away itself.
    if (escaped.has(i) || (next > i && !code.has(i) && MARK.test(text[next] ?? ""))) out += "\\";
    out += text[i];
  }
  return out;
}
