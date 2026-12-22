// The lines of a Mermaid source as the source editor shows them: each cut into pieces of one
// colour, and the line an error message names.

/** A word of the source: its line and place in the line, both from 0, and what it is. */
export interface Token {
  readonly line: number;
  readonly character: number;
  readonly length: number;
  readonly type: string;
}

/** A piece of a line in one colour; "plain" is the colour of the text. */
export interface Piece {
  readonly text: string;
  readonly color: Color;
}

export type Color = "plain" | "keyword" | "name" | "text" | "arrow" | "bracket" | "number" | "comment";

const COLORS: Readonly<Record<string, Color>> = {
  keyword: "keyword",
  enumMember: "keyword",
  macro: "keyword",
  function: "keyword",
  node: "name",
  subgraph: "name",
  class: "name",
  variable: "name",
  string: "text",
  operator: "arrow",
  number: "number",
  comment: "comment",
};

const BRACKETS = /^[()[\]{}/\\]+$/;

function colorOf(type: string, text: string): Color {
  if (type === "operator" && BRACKETS.test(text)) return "bracket";
  return COLORS[type] ?? "plain";
}

/** The lines of `source` in pieces. `tokens` are in order and do not overlap. */
export function colouredLines(source: string, tokens: readonly Token[]): Piece[][] {
  let next = 0;
  return source.split("\n").map((line, n) => {
    const pieces: Piece[] = [];
    let at = 0;
    for (; next < tokens.length && tokens[next].line === n; next++) {
      const { character, length, type } = tokens[next];
      if (character > at) pieces.push({ text: line.slice(at, character), color: "plain" });
      const text = line.slice(character, character + length);
      pieces.push({ text, color: colorOf(type, text) });
      at = character + length;
    }
    if (at < line.length) pieces.push({ text: line.slice(at), color: "plain" });
    return pieces;
  });
}

/** The line Mermaid's message `error` names, from 1, or null when it names none. */
export function errorLine(error: string | null): number | null {
  const line = /^Error at line (\d+)/.exec(error ?? "")?.[1];
  return line ? Number(line) : null;
}

/** The line of the cursor at `offset` in `source`, from 1. */
export function lineAt(source: string, offset: number): number {
  return source.slice(0, offset).split("\n").length;
}
