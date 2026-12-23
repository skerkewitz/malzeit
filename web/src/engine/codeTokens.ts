// The words of code in a few languages, for their colours (formatted-text spec, "Colours in a code
// block"; ADR-6J02G2WY). It looks at one word after another and knows no grammar. Every character is
// looked at a fixed number of times at most, so odd or long code stays fast: no regular expression here
// has two ways to match the same text.
import type { CodeInk } from "./codeColors";

/** A piece of a line in one colour. */
export interface CodePiece {
  text: string;
  ink: CodeInk;
}

interface Quote {
  mark: string;
  /** Whether a backslash takes the meaning of the character after it. */
  escapes?: true;
  /** Whether it goes on over the end of a line. */
  lines?: true;
  /** Whether `${…}` inside belongs to it, with the marks in there. */
  holes?: true;
  /** What it is, when it is no text. */
  ink?: CodeInk;
}

interface Language {
  /** The words with a meaning of their own. */
  words: ReadonlySet<string>;
  /** Words that have one only before another word, a text or a bracket, and are names elsewhere, such
   * as `get` in "property get Name". */
  soft?: ReadonlySet<string>;
  /** Whether words count in capitals too. */
  anyCase?: true;
  /** What starts a comment up to the end of the line. */
  comment: string;
  /** Whether a comment between slashes and stars can hold another one. */
  nests?: true;
  /** Its quotes, the longer of two that start alike first. */
  quotes: readonly Quote[];
  /** Whether "@" starts an annotation. */
  annotations?: true;
  /** Whether a text before a colon is a name. */
  keys?: true;
  /** Whether a slash can start a regular expression. */
  patterns?: true;
}

const words = (list: string): ReadonlySet<string> => new Set(list.split(" "));

const TEXT: Quote = { mark: '"', escapes: true };
const CHARACTER: Quote = { mark: "'", escapes: true };

/** From gw.lang.parser.Keyword of the gosu-lang repository. Words it lists that are mostly names or
 * functions in code are left out: length, print, out, field, param, receiver and accessors. */
const GOSU: Language = {
  words: words(
    "true false NaN Infinity and or not null in var delegate as typeof statictypeof typeis typeas package uses if else foreach for while do continue break return " +
      "construct function property try catch finally this throw assert new switch case default eval private internal protected public abstract override hide final static " +
      "reified extends transient implements readonly class interface annotation structure enum super outer void boolean char byte short int long float double block enhancement using",
  ),
  soft: words("get set index iterator represents where contains startswith classpath typeloader"),
  comment: "//",
  nests: true,
  quotes: [{ ...TEXT, holes: true }, { ...CHARACTER, holes: true }],
  annotations: true,
};

const JAVA: Language = {
  words: words(
    "abstract assert boolean break byte case catch char class const continue default do double else enum extends final finally float for goto if implements import instanceof " +
      "int interface long native new package private protected public return short static strictfp super switch synchronized this throw throws transient try void volatile while " +
      "true false null var",
  ),
  soft: words("record sealed permits yield when"),
  comment: "//",
  quotes: [{ mark: '"""', escapes: true, lines: true }, TEXT, CHARACTER],
  annotations: true,
};

/** JavaScript with the words of TypeScript. */
const SCRIPT: Language = {
  words: words(
    "async await break case catch class const continue debugger default delete do else enum export extends false finally for function if implements import in instanceof interface " +
      "let new null private protected public return static super switch this throw true try typeof undefined var void while with yield " +
      "any bigint boolean never number string symbol unknown",
  ),
  soft: words("abstract as asserts declare from get infer is keyof module namespace of override readonly satisfies set type"),
  comment: "//",
  quotes: [TEXT, CHARACTER, { mark: "`", escapes: true, lines: true, holes: true }],
  annotations: true,
  patterns: true,
};

const SQL: Language = {
  words: words(
    "add all alter and any as asc begin between by cascade case cast check column commit constraint create cross database declare default delete desc distinct drop else end " +
      "escape except exists false fetch first for foreign from full function grant group having if in index inner insert intersect into is join key last left like limit " +
      "merge natural not null nulls offset on only or order outer over partition primary procedure recursive references returning returns revoke right rollback rows schema " +
      "select set some table temporary then to top trigger true truncate union unique update using values view when where with " +
      "bigint binary blob boolean char clob date decimal double float int integer interval numeric nvarchar real smallint text time timestamp varchar varchar2",
  ),
  anyCase: true,
  comment: "--",
  // A quote inside a text is written twice, which reads as one text after another.
  quotes: [{ mark: "'" }, { mark: '"', ink: "name" }],
};

/** With the comments some tools take in it. */
const JSON_DATA: Language = { words: words("true false null"), comment: "//", quotes: [TEXT], keys: true };

const LANGUAGES: ReadonlyMap<string, Language> = new Map([
  ...["gosu", "gs"].map((name) => [name, GOSU] as const),
  ["java", JAVA] as const,
  ["sql", SQL] as const,
  ["json", JSON_DATA] as const,
  ...["js", "javascript", "jsx", "ts", "typescript", "tsx"].map((name) => [name, SCRIPT] as const),
]);

const WORD = /[\p{L}_$][\p{L}\p{N}_$]*/uy;
const ANNOTATION = /@[\p{L}_$][\p{L}\p{N}_$.]*/uy;
const NUMBER = /(?:0[xXbBoO][\da-fA-F_]+|\d[\d_]*(?:\.\d[\d_]*)?(?:[eE][+-]?\d+)?)[a-zA-Z]*/y;
const BLANKS = /\s+/y;
const COLON = /\s*:/y;
const BEFORE_WORD = /\s+[\p{L}_$"'{[]/uy;
/** After these a slash starts a regular expression and does not divide. */
const BEFORE_PATTERN = "(,=:[!&|?{};+-*%~^";
const WORDS_BEFORE_PATTERN = words("return typeof case in of await yield do else");

/** What `pattern` matches in `line` at `at`, or "". */
function matchAt(pattern: RegExp, line: string, at: number): string {
  pattern.lastIndex = at;
  return pattern.exec(line)?.[0] ?? "";
}

/** What the end of a line leaves open: a comment, with the number of those it is in, or a text, with
 * the number of braces open in its `${…}`. */
type Open = { comment: number } | { quote: Quote; braces: number };

/** Where the comment `open` ends in `line` from `at`, or the end of the line, with what is still open. */
function endOfComment(line: string, at: number, depth: number, nests: boolean): { end: number; open: Open | null } {
  let i = at;
  while (i < line.length) {
    if (line.startsWith("*/", i)) {
      i += 2;
      if (--depth === 0) return { end: i, open: null };
    } else if (nests && line.startsWith("/*", i)) {
      i += 2;
      depth++;
    } else i++;
  }
  return { end: i, open: { comment: depth } };
}

/** The same for a text, from `at` inside it. One that must end on its line ends with the line. */
function endOfText(line: string, at: number, quote: Quote, braces: number): { end: number; open: Open | null } {
  let i = at;
  while (i < line.length) {
    if (quote.escapes && line[i] === "\\") i += 2;
    else if (braces) {
      if (line[i] === "{") braces++;
      else if (line[i] === "}") braces--;
      i++;
    } else if (quote.holes && line.startsWith("${", i)) {
      braces = 1;
      i += 2;
    } else if (line.startsWith(quote.mark, i)) return { end: i + quote.mark.length, open: null };
    else i++;
  }
  return { end: line.length, open: quote.lines ? { quote, braces } : null };
}

/** Where the regular expression ends that starts at `at`, with its flags, or null for none. */
function endOfPattern(line: string, at: number): number | null {
  let inClass = false;
  for (let i = at + 1; i < line.length; i++) {
    const c = line[i];
    if (c === "\\") i++;
    else if (c === "[") inClass = true;
    else if (c === "]") inClass = false;
    else if (c === "/" && !inClass) return i + 1 + matchAt(WORD, line, i + 1).length;
  }
  return null;
}

/** One line from what the line before left open: its pieces, and what it leaves open itself. */
function piecesOf(line: string, language: Language, open: Open | null): { pieces: CodePiece[]; open: Open | null } {
  const pieces: CodePiece[] = [];
  let i = 0;
  /** The last word or sign that is no blank, for what a slash after it means. */
  let last = "";
  let patterns = language.patterns === true;
  /** Adds the text up to `end`; blanks go with what stands beside them, so that there are fewer pieces. */
  const add = (end: number, ink: CodeInk | null) => {
    const text = line.slice(i, end);
    i = end;
    const before = pieces[pieces.length - 1];
    if (before && (ink === null || ink === before.ink)) before.text += text;
    else if (before && ink && before.text.trim() === "") {
      before.text += text;
      before.ink = ink;
    } else if (text) pieces.push({ text, ink: ink ?? "plain" });
  };
  const comment = (from: number, depth: number) => {
    const found = endOfComment(line, from, depth, language.nests === true);
    open = found.open;
    add(found.end, "comment");
  };
  const quoted = (from: number, quote: Quote, braces: number) => {
    const found = endOfText(line, from, quote, braces);
    open = found.open;
    add(found.end, quote.ink ?? (language.keys && matchAt(COLON, line, found.end) ? "name" : "text"));
    last = quote.mark;
  };
  if (open) {
    if ("comment" in open) comment(0, open.comment);
    else quoted(0, open.quote, open.braces);
  }
  while (i < line.length) {
    const blanks = matchAt(BLANKS, line, i);
    if (blanks) {
      add(i + blanks.length, null);
      continue;
    }
    if (line.startsWith(language.comment, i)) {
      add(line.length, "comment");
      break;
    }
    if (line.startsWith("/*", i)) {
      comment(i + 2, 1);
      continue;
    }
    const quote = language.quotes.find((q) => line.startsWith(q.mark, i));
    if (quote) {
      quoted(i + quote.mark.length, quote, 0);
      continue;
    }
    const word = matchAt(WORD, line, i);
    if (word) {
      const end = i + word.length;
      const known = language.anyCase ? word.toLowerCase() : word;
      // After a dot it is the name of a member, but not after the dots of a range or a spread.
      const member = last === "." && line[i - 1] === "." && line[i - 2] !== ".";
      const keyword = !member && (language.words.has(known) || (language.soft?.has(known) && matchAt(BEFORE_WORD, line, end) !== ""));
      add(end, keyword ? "keyword" : "plain");
      last = word;
      continue;
    }
    const number = matchAt(NUMBER, line, i);
    if (number) {
      add(i + number.length, "number");
      last = "0";
      continue;
    }
    const annotation = language.annotations ? matchAt(ANNOTATION, line, i) : "";
    if (annotation) {
      add(i + annotation.length, "annotation");
      last = annotation;
      continue;
    }
    if (patterns && line[i] === "/" && (last === "" || BEFORE_PATTERN.includes(last) || WORDS_BEFORE_PATTERN.has(last))) {
      const end = endOfPattern(line, i);
      if (end !== null) {
        add(end, "text");
        last = "/x/";
        continue;
      }
      // None ends on this line, so none is looked for again.
      patterns = false;
    }
    last = line[i];
    add(i + 1, "plain");
  }
  return { pieces, open };
}

/** The pieces of each line of `code`, or null for a language without colours. The name is the word
 * after the opening fence, in small or capital letters. */
export function colouredCode(language: string, code: readonly string[]): CodePiece[][] | null {
  const known = LANGUAGES.get(language.toLowerCase());
  if (!known) return null;
  let open: Open | null = null;
  return code.map((line) => {
    const read = piecesOf(line, known, open);
    open = read.open;
    return read.pieces;
  });
}
