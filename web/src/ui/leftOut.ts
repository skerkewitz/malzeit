// The notice after "Convert to Mermaid" (shapes-to-mermaid spec, "One notice for what is left out").
import type { LeftOut } from "../engine/flowchartSource";

const WORDS: readonly [keyof LeftOut, string, string][] = [
  ["loose", "connector that does not join two boxes", "connectors that do not join two boxes"],
  ["ends", "text at an end of a connector", "texts at the ends of connectors"],
  ["note", "note", "notes"],
  ["text", "text", "texts"],
  ["stroke", "pen stroke", "pen strokes"],
  ["highlight", "highlighter stroke", "highlighter strokes"],
  ["image", "image", "images"],
  ["mermaid", "Mermaid diagram", "Mermaid diagrams"],
];

/** What the diagram leaves out, in one sentence; null when it has everything. */
export function leftOutText(leftOut: LeftOut): string | null {
  const parts = WORDS.filter(([what]) => leftOut[what]).map(([what, one, more]) => `${leftOut[what]} ${leftOut[what] === 1 ? one : more}`);
  if (parts.length === 0) return null;
  const last = parts.pop();
  return `The diagram leaves out ${parts.length ? `${parts.join(", ")} and ${last}` : last}.`;
}
