// Links in a text that lead to an object of the same board (formatted-text spec, "Links on the board"). How such an
// address is written is in markdown.ts; here is what it leads to, how a link to an object is made,
// and what becomes of the links in copies.
import { labelOf } from "./boardTree";
import { splitLines } from "./text";
import { boardAddress, fencedIn } from "./markdown";
import { definitionOf } from "./objects";
import type { BoardObject } from "./types";

/** As many characters of an ID as name an object: what "Copy the ID" gives. */
export const SHORT_ID = 8;
/** The longest name a copied link gets, in characters. */
const NAME_LENGTH = 60;
/** What a name could end or format the text of a link with, a cell of a table included. */
const MARKS = /[\\`*_~[\]|]/g;

/** The object of `objects` that `href`, from boardAddress, leads to. */
export function targetOf(objects: readonly BoardObject[], href: string): BoardObject | null {
  const id = href.slice(1);
  return objects.find((o) => o.id.toLowerCase().startsWith(id)) ?? null;
}

/** Whether a link leads nowhere on the board of `objects`, for many links: it looks through the objects once, when it is first
 * asked about a link on the board. */
export function deadLinks(objects: readonly BoardObject[]): (href: string) => boolean {
  let known: Set<string> | null = null;
  return (href) => {
    if (!href.startsWith("#")) return false;
    known ??= new Set(objects.flatMap(({ id }) => [id.slice(0, SHORT_ID).toLowerCase(), id.toLowerCase()]));
    return !known.has(href.slice(1));
  };
}

/** What `o` goes by where a link leads to it: its name or the first line of its text, else its kind. */
export function nameOf(o: BoardObject): string {
  if (o.type !== "mermaid") return labelOf(o);
  // The first line of a source names no diagram.
  const { one } = definitionOf(o).name(o);
  return one[0].toUpperCase() + one.slice(1);
}

/** A link to `o` as Markdown, or null when its ID is none that malzeit gives, as in a file made by hand. */
export function linkTo(o: BoardObject): string | null {
  const href = boardAddress(`#${o.id}`);
  if (!href) return null;
  const letters = [...nameOf(o)];
  const name = letters.length > NAME_LENGTH ? `${letters.slice(0, NAME_LENGTH - 1).join("").trimEnd()}…` : letters.join("");
  return `[${name.replace(MARKS, "\\$&")}](${href.slice(0, SHORT_ID + 1)})`;
}

/** Inline code, what a backslash makes literal, or the address of a link on the board. */
const PIECE = /\\.|(?<!`)(`+)(?!`).*?(?<!`)\1(?!`)|\]\((#[0-9a-f-]+)\)/gi;

/** `text`, which is Markdown, with the links to the objects `ids` leading to what those became; code stays as it is. */
function readdressed(text: string, ids: ReadonlyMap<string, string>): string {
  if (!text.includes("](#")) return text;
  const lines = splitLines(text);
  const code = fencedIn(lines);
  return lines
    .map((line, i) =>
      code.some(({ from, to }) => i >= from && i <= to)
        ? line
        : line.replace(PIECE, (piece, _ticks, address?: string) => {
            const href = address && boardAddress(address);
            const id = href && [...ids.keys()].find((k) => k.toLowerCase().startsWith(href.slice(1)));
            return id ? `](#${ids.get(id)!.slice(0, href.length - 1)})` : piece;
          }),
    )
    .join("\n");
}

/** `copy` with its links to objects that were copied with it leading to their copies; `ids` has the new ID of each
 * (clipboard spec, "Copies keep their links"). */
export function withLinksTo(copy: BoardObject, ids: ReadonlyMap<string, string>): BoardObject {
  if (!("markdown" in copy) || !copy.markdown) return copy;
  if (copy.type !== "connector") return copy.text ? { ...copy, text: readdressed(copy.text, ids) } : copy;
  const texts = (["text", "startText", "endText"] as const).flatMap((place) => (copy[place] ? [[place, readdressed(copy[place], ids)]] : []));
  return { ...copy, ...Object.fromEntries(texts) };
}
