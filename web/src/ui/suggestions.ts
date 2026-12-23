// What the source editor suggests at the cursor (mermaid-diagrams spec, "Suggestions while typing" and
// "Examples for an empty source"): which of the language package's answers help, in what order, and the examples
// for an empty source. The package itself is asked in sourceColors.ts, and SourceField.svelte shows the list.
import type { CompletionItem } from "@mermaid-js/language-service";
import { DIAGRAM_TYPES } from "../engine";

export interface Suggestion {
  /** What the list shows. */
  label: string;
  /** What it is, in a few words. */
  about: string;
  /** The text that takes the place of `start` to `end` in the source. */
  insert: string;
  start: number;
  end: number;
}

export interface Suggestions {
  items: readonly Suggestion[];
  /** The entry Enter takes at once; -1 when Enter is still a new line. */
  active: number;
}

const NONE: Suggestions = { items: [], active: -1 };

/** What the diagram itself names. The word being typed may well be a new name, so none is active at once. */
const NAMES: ReadonlySet<string> = new Set(["node", "class"]);

const plain = (markdown: string) => markdown.replace(/`/g, "");

function suggestion({ label, detail, documentation, insertText, range }: CompletionItem): Suggestion {
  return { label, about: plain(detail ?? documentation ?? "used in this diagram"), insert: insertText, ...range };
}

/** Puts a word before the longer ones made from it: Person before Person_Ext, but participant stays before par. */
function wordsFirst(items: readonly CompletionItem[]): CompletionItem[] {
  const out: CompletionItem[] = [];
  for (const item of items) {
    const longer = !/^\w/.test(item.label) ? -1 : out.findIndex(({ label }) => label.startsWith(item.label) && /^[^a-z]/.test(label.slice(item.label.length)));
    out.splice(longer < 0 ? out.length : longer, 0, item);
  }
  return out;
}

/** Whether `typed` begins `label`, whose own signs in front, as in "(database)", need not be typed. */
function begins(label: string, typed: string): boolean {
  const word = /^\w/.test(typed) ? label.replace(/^\W+/, "") : label;
  return word.toLowerCase().startsWith(typed.toLowerCase());
}

/** Of the package's `items` for the cursor at `offset` those that help. Unless `asked` for, only to finish the
 * word or arrow being typed, and nothing once it is whole. */
export function choose(items: readonly CompletionItem[], source: string, offset: number, asked: boolean): Suggestions {
  const typedOf = (item: CompletionItem) => source.slice(item.range.start, offset);
  const fitting = wordsFirst(items.filter((item) => begins(item.label, typedOf(item))));
  if (asked) return { items: fitting.map(suggestion), active: fitting.length ? 0 : -1 };
  if (/^\w/.test(source.slice(offset))) return NONE;
  const helpful = fitting.filter((item) => {
    const typed = typedOf(item);
    // A number is finished by nobody else, and "B[B]" for a typed B is in the way of every name.
    return typed !== "" && !/^\d+$/.test(typed) && !(item.kind === "shape" && /^\W/.test(item.insertText.slice(typed.length)));
  });
  if (helpful.some((item) => item.label === typedOf(item))) return NONE;
  return { items: helpful.map(suggestion), active: helpful.length === 0 || helpful.some((item) => NAMES.has(item.kind)) ? -1 : 0 };
}

const FRONT_MATTER = /^---\n[\s\S]*?\n---[ \t]*(?:\n|$)/;

/** The examples for an empty source: the types of the toolbar, and others that are good to have at hand. */
export const EXAMPLES: readonly { name: string; source: string }[] = [
  ...DIAGRAM_TYPES.map(({ name, source }) => ({ name, source: source.replace(FRONT_MATTER, "") })),
  { name: "Gantt chart", source: "gantt\n  dateFormat YYYY-MM-DD\n  section Build\n    Plan :done, plan, 2026-01-05, 5d\n    Write :write, after plan, 10d" },
  { name: "Pie chart", source: 'pie title Pets\n  "Dogs" : 5\n  "Cats" : 3' },
  { name: "Timeline", source: "timeline\n  title Releases\n  2025 : First version\n  2026 : Rooms : Files" },
  { name: "Git graph", source: "gitGraph\n  commit\n  branch feature\n  commit\n  checkout main\n  merge feature" },
  { name: "User journey", source: "journey\n  title Buy a ticket\n  section Search\n    Find a train: 4: Guest\n    Compare prices: 2: Guest" },
  { name: "Kanban board", source: "kanban\n  todo[To do]\n    a[Write the text]\n  done[Done]\n    b[Draw the picture]" },
  { name: "Quadrant chart", source: "quadrantChart\n  x-axis Little work --> Much work\n  y-axis Little use --> Much use\n  First idea: [0.2, 0.8]\n  Second idea: [0.7, 0.4]" },
  { name: "Bar and line chart", source: 'xychart\n  title "Visits"\n  x-axis [Jan, Feb, Mar]\n  bar [3, 5, 4]\n  line [3, 5, 4]' },
  { name: "Requirement", source: "requirementDiagram\n  requirement speed {\n    id: 1\n    text: Opens within a second\n    risk: low\n    verifymethod: test\n  }\n  element app {\n    type: program\n  }\n  app - satisfies -> speed" },
  { name: "Architecture", source: "architecture\n  service web(internet)[Web]\n  service db(database)[Data]\n  web:R -- L:db" },
  { name: "C4 context", source: 'C4Context\n  Person(user, "User")\n  System(app, "App")\n  Rel(user, app, "Uses")' },
  { name: "Blocks", source: 'block\n  columns 2\n  a["Front"] b["Back"]\n  c["Data"]:2' },
  { name: "Sankey", source: "sankey\nSun,Roof,10\nRoof,House,6\nRoof,Grid,4" },
  { name: "Packet", source: 'packet\n  0-15: "Source port"\n  16-31: "Target port"' },
  { name: "Radar chart", source: 'radar\n  axis speed["Speed"], size["Size"], price["Price"]\n  curve a["Ours"]{4, 3, 5}' },
  { name: "Treemap", source: 'treemap\n"Costs"\n  "Rent": 60\n  "Food": 40' },
];

/** The examples when the cursor is in the first word of the source, behind its settings; null anywhere else.
 * A source that goes on below gets the first line alone. */
export function examplesAt(source: string, offset: number, asked: boolean): Suggestions | null {
  const from = FRONT_MATTER.exec(source)?.[0].length ?? 0;
  const before = /^\s*([\w-]*)$/.exec(source.slice(from, offset));
  const after = source.slice(offset);
  if (offset < from || !before || /^[^\n]*\S/.test(after)) return null;
  const typed = before[1]!;
  const alone = after.trim() === "";
  if (!asked && typed === "" && !alone) return NONE;
  const items = EXAMPLES.flatMap(({ name, source }) => {
    const head = source.split("\n", 1)[0]!;
    const label = head.split(" ", 1)[0]!;
    if (!begins(label, typed) && !begins(name, typed)) return [];
    return [{ label, about: name, insert: alone ? source : head, start: offset - typed.length, end: offset }];
  });
  if (!asked && items.some(({ label }) => label === typed)) return NONE;
  return { items, active: items.length && (asked || typed) ? 0 : -1 };
}
