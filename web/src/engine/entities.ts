// The signs written by name or number in a Mermaid source, such as `#copy;` and `#8594;`, which its
// parsers give as `&copy;` and `&#8594;`. Mermaid's own table says which names there are, so that a
// converted flowchart and a mind map's names show what the drawing shows. It only looks names up: no
// text is ever read as HTML.
import { entityAt } from "@mermaid-js/core/text";

/** Signs that show as a blank: control characters and the blank that does not break. */
const BLANK = /[\0- \x7f\xa0]/;

/** The sign written at `at` of `label` and how long it is written, if there is one. */
export function signAt(label: string, at: number): [sign: string, length: number] | undefined {
  const found = label[at] === "&" ? entityAt(label, at) : undefined;
  return found && [BLANK.test(found[0]) ? " " : found[0], found[1]];
}

/** `label` with every written sign as that sign; `as` gives what stands for it, by the text before it. */
export function withSigns(label: string, as: (sign: string, before: string) => string = (sign) => sign): string {
  return label.replace(/&[#\w]+;?/g, (all, at: number) => {
    const found = signAt(all, 0);
    return found ? as(found[0], label.slice(0, at)) + all.slice(found[1]) : all;
  });
}

/** `source` as Mermaid's parsers give it, with `&…;` for each `#…;` they know, and where in `source` each
 * of its characters starts, with the end of `source` after the last. */
export function cooked(source: string): { label: string; at: number[] } {
  let label = "";
  const at: number[] = [];
  for (const { 0: part, 1: name, index } of source.matchAll(/#(\w+);|[^]/g)) {
    const reference = name && (/^\d+$/.test(name) ? `&#${name};` : `&${name};`);
    const text = reference && entityAt(reference, 0) ? reference : part;
    for (let k = 0; k < text.length; k++) at.push(text === part ? index + k : index);
    label += text;
  }
  at.push(source.length);
  return { label, at };
}
