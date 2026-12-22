// The names of a mind map's nodes (mindmap-editor spec, "Any text as a name", "Markdown in a
// name", "Open a name with its marks"): how a typed name is written into the Mermaid source, and
// how one in the source opens for editing. Mermaid's rule for emphasis is looser than malzeit's,
// so the marks that format are written as typed and all others as entities.

/** Text with the places in it that format. The marks are part of the text. */
interface Name {
  text: string;
  /** The places of the marks that format. */
  marks: Set<number>;
  /** The places of the characters between the backticks of code. */
  code: Set<number>;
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

const NAMED: Record<string, string> = { quot: '"', amp: "&", lt: "<", gt: ">" };

/** Underscores inside a word, such as snake_case, which Mermaid leaves alone. It knows only the
 * Latin letters without accents there. */
const INSIDE_WORD = /(?<=[A-Za-z0-9])_+(?=[A-Za-z0-9])/g;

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
  for (let i = 0; i < raw.length; i++) {
    escape.lastIndex = i;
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
      i = end;
      continue;
    }
    if (live[i] === "*" || live[i] === "_") open.add(text.length);
    text += raw[i];
  }
  for (const at of emphasis(text, open)) marks.add(at);
  return { text, marks, code };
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

/** The name `typedName` as it is written into the source. Plain signs that mean something to
 * Mermaid are entities, the one form that works in every shape. A name still empty is written as
 * "…", since a node needs one. */
export function written(typedName: string): string {
  const { text, marks, code } = typed(typedName.replace(/\s+/g, " ").trim() || "…");
  const asTyped = new Set([...marks, ...code]);
  for (const { 0: run, index } of text.matchAll(INSIDE_WORD)) {
    const places = Array.from(run, (_, k) => index + k);
    // Beside a mark that formats, Mermaid would read a plain one as part of it.
    if (!places.some((i) => marks.has(i))) for (const i of places) asTyped.add(i);
  }
  const escaped = text.replace(SPECIAL, (c, i: number) => (asTyped.has(i) ? c : `#${c.charCodeAt(0)};`));
  return /^mindmap\b/.test(escaped) ? `#109;${escaped.slice(1)}` : escaped;
}

/** The name for a label of the source, as one would type it: entities as characters, a break as
 * a blank, and a backslash before each plain sign that would format without one. */
export function shown(label: string): string {
  let raw = "";
  const fixed = new Set<number>();
  for (const [part, code, name] of label.replace(/\s*(?:<br\s*\/?>|\n)\s*/g, " ").matchAll(/&(?:#(\d+)|(\w+));|[^]/g)) {
    const entity = code ? String.fromCodePoint(Number(code)) : name && NAMED[name];
    if (entity) for (let k = 0; k < entity.length; k++) fixed.add(raw.length + k);
    raw += entity || part;
  }
  const name = parse(raw, fixed, SOURCE_ESCAPE);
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
