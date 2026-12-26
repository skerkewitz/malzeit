// The description and the tags of a board (board-description spec). As the grid and the palette, they
// are an entry of the board's list that nothing on the canvas sees as an object, so files, rooms and
// undo carry them. In a file it is the first one, on a line that says it all (ADR-6J6ERJ3R).
import type { AboutEntry, BoardEntry } from "./types";

export const ABOUT_ID = "about";
/** The entry of a board without a description and tags. */
export const DEFAULT_ABOUT: AboutEntry = { id: ABOUT_ID, type: "about" };
export const MAX_DESCRIPTION = 500;
export const MAX_TAG = 30;
/** The tags a board can be given. A room can go over it when several people add some at once. */
export const MAX_TAGS = 20;

type Key = `tag:${string}`;
/** What to change: a text sets the description or a tag, null takes it away. */
export type AboutChanges = Partial<Record<"description" | Key, string | null>>;

const isKey = (key: string): key is Key => key.startsWith("tag:");
/** The property that holds `tag`: upper and lower case make no other one. */
export const tagKey = (tag: string): Key => `tag:${tag.toLowerCase()}`;

export function aboutOf(entries: readonly BoardEntry[]): AboutEntry {
  return entries.find((e): e is AboutEntry => e.type === "about") ?? DEFAULT_ABOUT;
}

/** The tags as they were first written, in the order of the alphabet, the same for everybody. */
export function tagsOf(about: AboutEntry): string[] {
  return Object.keys(about).filter(isKey).sort().map((key) => about[key]!);
}

/** `about` with `changes`, the description without blanks around it. */
export function withAbout(about: AboutEntry, changes: AboutChanges): AboutEntry {
  const next = { ...about };
  for (const [key, text] of Object.entries(changes) as ["description" | Key, string | null][]) {
    const value = text?.trim();
    if (value) next[key] = value;
    else delete next[key];
  }
  return next;
}

/** A clean copy of `raw`, or null when its description or a tag is none. */
export function checkedAbout(raw: Record<string, unknown>): AboutEntry | null {
  const out = { ...DEFAULT_ABOUT };
  const { description } = raw;
  if (description !== undefined) {
    if (typeof description !== "string" || description.length > MAX_DESCRIPTION) return null;
    if (description.trim()) out.description = description;
  }
  for (const [key, tag] of Object.entries(raw)) {
    if (!isKey(key)) continue;
    if (typeof tag !== "string" || !tag || tag.trim() !== tag || tag.length > MAX_TAG || tagKey(tag) !== key) return null;
    out[key] = tag;
  }
  return out;
}
