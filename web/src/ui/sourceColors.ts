// What each word of a Mermaid source is, where a part of the drawing is written, and what can stand at the
// cursor, from Mermaid's own language package (mermaid-diagrams spec, "Colours in the source editor", "From the
// drawing to the source" and "Suggestions while typing"). Loaded when the source editor opens, and of the
// languages only those the source uses: all of them would be 2 MB.
import { createLanguageService, firstPartyFacets } from "@mermaid-js/language-service";
import type { Token } from "./sourceLines";
import { choose, examplesAt, type Suggestions } from "./suggestions";

// With the first language it also loads its table of Mermaid's settings, for suggestions in the settings
// at the top of a source.
const service = createLanguageService();

/** The diagram types whose first line `source` holds, its own and those of diagrams inside it. */
function typesIn(source: string): string[] {
  const lines = source.split("\n");
  return firstPartyFacets.filter((facet) => lines.some((line) => facet.detector(line))).map((facet) => facet.type);
}

const loaded = new Set<string>();

/** Loads the languages of `source` and says whether there was a new one. A type without a
 * language, or one that fails to load, stays without colours. */
export async function loadLanguages(source: string): Promise<boolean> {
  const types = typesIn(source).filter((type) => !loaded.has(type));
  if (types.length === 0) return false;
  await service.preload({ types });
  for (const type of types) loaded.add(type);
  return true;
}

/** The words of `source` in order, none across a line break, as far as its languages are loaded. */
export function tokensOf(source: string): readonly Token[] {
  return service.update("source", source).lineSemanticTokens();
}

/** What follows a name that gets its text or contents there: a bracket, or `@{`. */
const DESCRIBED = /^(?:\s*[[({]|>|@\{)/;

/** Where `source` describes the part of the drawing with the id `part` (`data-ast`); null when it does
 * not say. Of the mentions of a name, the one with its text or contents, else the first. */
export async function placeOf(source: string, part: string): Promise<number | null> {
  await loadLanguages(source);
  const document = service.update("source", source);
  const range = document.rangeOf(part);
  if (!range) return null;
  const mentions = document.references(range.start);
  const named = mentions.some((m) => m.start === range.start && m.end === range.end);
  const described = named && mentions.find((m) => DESCRIBED.test(source.slice(m.end)));
  if (described) return described.start;
  // A place such as ": LinkedIn" in a timeline begins with what separates it.
  return range.start + /^[\s:]*/.exec(source.slice(range.start, range.end))![0].length;
}

const FLOWCHARTS: ReadonlySet<string | undefined> = new Set(["flowchart", "flowchart-v2", "flowchart-elk"]);

/** What to suggest with the cursor at `offset`; `asked` when the user asked for it. */
export function suggestionsAt(source: string, offset: number, asked: boolean): Suggestions {
  const examples = examplesAt(source, offset, asked);
  if (examples) return examples;
  let document = service.get("source");
  if (document?.text !== source) document = service.update("source", source);
  const line = source.lastIndexOf("\n", offset - 1);
  if (asked && line >= 0 && FLOWCHARTS.has(document.type) && source.slice(line, offset).trim() === "") {
    // On a new line of a flowchart the package goes on with the statement above and offers arrows
    // alone. A semicolon in place of the line break ends that statement and moves nothing.
    const ended = service.update("line", `${source.slice(0, line)};${source.slice(line + 1)}`).completions(offset);
    if (ended.length > 0) return choose(ended, source, offset, asked);
  }
  return choose(document.completions(offset), source, offset, asked);
}
