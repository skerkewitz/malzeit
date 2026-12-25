// The sections of the inspector for style rows, and which of them the person looking has collapsed
// (inspector spec, "Sections in the inspector", "Collapse a section"): each person's own, kept in their
// browser and not in the document.
import type { Snippet } from "svelte";

/** The groups from top to bottom. `keeps` names what a group's collapsed state is kept under: "Outline
 * and line", for shapes and lines selected together, stands for both of its parts. */
const GROUPS = [
  { id: "shape", name: "Shape", keeps: ["shape"] },
  { id: "fill", name: "Fill", keeps: ["fill"] },
  { id: "outline", name: "Outline", keeps: ["outline"] },
  { id: "line", name: "Line", keeps: ["line"] },
  { id: "outline-and-line", name: "Outline and line", keeps: ["outline", "line"] },
  { id: "shadow", name: "Shadow", keeps: ["shadow"] },
  { id: "text", name: "Text", keeps: ["text"] },
] as const;

type Group = (typeof GROUPS)[number];
export type GroupId = Group["id"];

/** A setting: its place is that of its group in GROUPS, and in the group that in the list of rows. */
export interface StyleRow {
  group: GroupId;
  label: string;
  control: Snippet;
  /** Its value in the heading of the collapsed section, and in words for the heading's tooltip. */
  brief?: Snippet;
  says?: string;
}

/** The sections that `rows` fill, each with its rows. */
export const inGroups = (rows: readonly StyleRow[]): (Group & { rows: StyleRow[] })[] =>
  GROUPS.map((group) => ({ ...group, rows: rows.filter((r) => r.group === group.id) })).filter((g) => g.rows.length > 0);

const KEY = "malzeit.inspector-groups";
const ALL: readonly string[] = [...new Set(GROUPS.flatMap((g) => g.keeps))];

function load(): string[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(stored) ? ALL.filter((id) => stored.includes(id)) : [];
  } catch {
    return [];
  }
}

let collapsed: readonly string[] = $state.raw(load());

export const isCollapsed = (group: Pick<Group, "keeps">): boolean => group.keeps.every((id) => collapsed.includes(id));

/** Collapses or opens `group`, or without one every group, also those not in sight. */
export function setCollapsed(on: boolean, group?: Pick<Group, "keeps">): void {
  const ids: readonly string[] = group?.keeps ?? ALL;
  collapsed = ALL.filter((id) => (ids.includes(id) ? on : collapsed.includes(id)));
  try {
    localStorage.setItem(KEY, JSON.stringify(collapsed));
  } catch {
    // Storage can be disabled; the groups then stay as they are until the page is reloaded.
  }
}
