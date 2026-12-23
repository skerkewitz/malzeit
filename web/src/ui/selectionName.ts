// What the inspector's heading calls the selected objects (inspector spec, "What is selected").
import { definitionOf, type BoardObject } from "../engine";

/** "Sticky note", "3 sticky notes", or "5 objects" with the `kinds` they are of: "3 sticky notes, 2 arrows",
 * the most frequent first. */
export function selectionName(objects: readonly BoardObject[]): { name: string; kinds?: string } {
  const kinds = new Map<string, { many: string; count: number }>();
  for (const o of objects) {
    const { one, many } = definitionOf(o).name(o);
    kinds.set(one, { many, count: (kinds.get(one)?.count ?? 0) + 1 });
  }
  const said = [...kinds].sort(([, a], [, b]) => b.count - a.count).map(([one, { many, count }]) => `${count} ${count === 1 ? one : many}`);
  if (said.length !== 1) return { name: `${objects.length} objects`, kinds: said.join(", ") };
  const [one] = kinds.keys();
  return { name: objects.length === 1 ? one[0].toUpperCase() + one.slice(1) : said[0] };
}
