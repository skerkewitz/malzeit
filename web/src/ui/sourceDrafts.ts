// Sources that are too long for a diagram (mermaid-diagrams spec, "A source that is too long"). The diagram
// keeps its last source that fits, and what was typed stays here until it is shortened or given up,
// also while no editor is open. It is kept as long as the page is open.
import { SvelteMap } from "svelte/reactivity";
import { MAX_SOURCE } from "../engine";

/** The source typed for each diagram that is too long, by the diagram's id. */
export const drafts = new SvelteMap<string, string>();

const count = (n: number) => n.toLocaleString("en");

/** What is said about `source` when it is too long, or null. */
export function tooLong(source: string, what = "source"): string | null {
  return source.length > MAX_SOURCE ? `This ${what} is too long: it has ${count(source.length)} characters, and ${count(MAX_SOURCE)} is the most.` : null;
}

export const DRAFT_KEPT = "The source you typed is too long, so the diagram keeps its last one that fits. Open the source again to shorten what you typed.";
