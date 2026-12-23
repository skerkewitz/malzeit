// What each word of a Mermaid source is, and where a part of the drawing is written, from Mermaid's own
// language package (mermaid-diagrams spec, "Colours in the source editor" and "From the drawing to the source"). Loaded when the source editor opens, and of the
// languages only those the source uses: all of them would be 2 MB.
import { createLanguageService, firstPartyFacets } from "@mermaid-js/language-service";
import type { Token } from "./sourceLines";

// The empty schema keeps the package from loading its table of Mermaid's settings, which only
// completions and explanations need (issue #193).
const service = createLanguageService({ schema: {} });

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
