// What a mind map's source says about its colours, in the settings before the diagram, and how
// it is changed there (inspector spec, "Mind map colours are kept in the source"). Every change
// writes one line and leaves the others as they are, comments and order included. Nothing here
// needs Mermaid's parser, so that the page can tell a mind map without loading it.

import { channelsOf, isDark } from "./color";

/** What the colours tell apart: nothing (malzeit's greys), the main branches or the depth. */
export type MindmapColors = "none" | "depth" | "branch";

const FRONT = /^(\s*---[ \t]*\n)([\s\S]*?)(\n?---[ \t]*(?:\n|$))/;
const DIRECTIVES = /%%\{[\s\S]*?\}%%/g;

/** The first keyword of `source` after settings, directives and comments, which says its type. */
export const keywordOf = (source: string) => /^\s*(?:%%[^\n]*\n\s*)*([\w-]+)/.exec(source.replace(FRONT, "").replace(DIRECTIVES, ""))?.[1];

/** The word that says which type of diagram `source` is, or "" when there is none. */
export const diagramKeyword = (source: string): string => keywordOf(source.replace(/\r\n?/g, "\n")) ?? "";

/** Whether `source` is a mind map. */
export function isMindmap(source: string): boolean {
  return keywordOf(source) === "mindmap";
}

/** Whether `source` is a flowchart. */
export function isFlowchart(source: string): boolean {
  return ["flowchart", "graph"].includes(keywordOf(source) ?? "");
}

// --- one setting in plain nested YAML ---------------------------------------------------------

const indentOf = (line: string) => /^ */.exec(line)![0].length;
const says = (line: string) => line.trim() !== "" && !line.trim().startsWith("#");
const keyPattern = (key: string) => new RegExp(`^\\s*(["']?)${key}\\1\\s*:(?=\\s|$)`);

/** Walks `path` through `lines`: how many of its keys are there, the line of the last one found,
 * and the lines that belong to it, without comments and empty lines after them. */
function walk(lines: string[], path: string[]): { found: number; line: number; from: number; to: number } {
  const at = { found: 0, line: -1, from: 0, to: lines.length };
  for (const key of path) {
    const first = lines.slice(at.from, at.to).find(says);
    if (first === undefined) return at;
    const indent = indentOf(first);
    const line = lines.findIndex((l, i) => i >= at.from && i < at.to && indentOf(l) === indent && keyPattern(key).test(l));
    if (line < 0) return at;
    let to = line + 1;
    for (let i = to; i < at.to && !(says(lines[i]) && indentOf(lines[i]) <= indent); i++) if (says(lines[i])) to = i + 1;
    Object.assign(at, { found: at.found + 1, line, from: line + 1, to });
  }
  return at;
}

/** A line "key: value # comment" in its parts; the value without quotes. */
function parts(line: string, key: string): { head: string; value: string; comment: string } {
  const head = keyPattern(key).exec(line)![0];
  const rest = line.slice(head.length);
  const quoted = /^\s*(["'])(.*?)\1/.exec(rest);
  const comment = /(?:^|\s)(#.*)$/.exec(quoted ? rest.slice(quoted[0].length) : rest);
  const value = quoted ? quoted[2] : rest.slice(0, comment ? comment.index : undefined).trim();
  return { head, value, comment: comment ? ` ${comment[1]}` : "" };
}

const settingLines = (source: string) => (FRONT.exec(source)?.[2] ?? "").split("\n");

/** The value of the setting at `path`, or "" when there is none. */
function setting(source: string, path: string[]): string {
  const lines = settingLines(source);
  const at = walk(lines, path);
  return at.found < path.length ? "" : parts(lines[at.line], path.at(-1)!).value;
}

/** `source` with the setting at `path` set to `value`, or taken out for null, together with the
 * headings that are left empty. */
function withSetting(source: string, path: string[], value: string | null): string {
  const front = FRONT.exec(source);
  const rest = source.slice(front?.[0].length ?? 0);
  const lines = front?.[2] ? front[2].split("\n") : [];
  const at = walk(lines, path);
  if (value === null) {
    if (at.found < path.length) return source;
    lines.splice(at.line, 1);
    for (let n = path.length - 1; n > 0; n--) {
      const heading = walk(lines, path.slice(0, n));
      if (heading.to > heading.from) break;
      lines.splice(heading.line, 1);
    }
  } else if (at.found === path.length) {
    const { head, comment } = parts(lines[at.line], path.at(-1)!);
    lines[at.line] = `${head} ${value}${comment}`;
  } else {
    const sibling = lines.slice(at.from, at.to).find(says);
    const indent = sibling !== undefined ? indentOf(sibling) : at.line < 0 ? 0 : indentOf(lines[at.line]) + 2;
    const missing = path.slice(at.found);
    lines.splice(at.to, 0, ...missing.map((key, i) => `${" ".repeat(indent + 2 * i)}${key}:${i === missing.length - 1 ? ` ${value}` : ""}`));
  }
  if (!lines.some((l) => l.trim())) return rest;
  const close = front ? front[3].replace(/^\n?/, "\n") : "\n---\n";
  return `${front?.[1] ?? "---\n"}${lines.join("\n")}${close}${rest}`;
}

// --- the colours --------------------------------------------------------------------------------

const COLOR_BY = ["config", "mindmap", "colorBy"];
const VARIABLES = ["config", "themeVariables"];

/** Whether the colours in `source` can be read and changed here: not when its settings are
 * written in braces or in a directive. */
export function canSetColors(source: string): boolean {
  if ((source.match(DIRECTIVES) ?? []).some((d) => /mindmap|themeVariables/.test(d))) return false;
  const lines = settingLines(source);
  if (/^\s*[{[]/.test(lines.find(says) ?? "")) return false;
  return [["config"], COLOR_BY.slice(0, 2), VARIABLES].every((path) => setting(source, path) === "");
}

/** What the map of `source` in `look` is coloured by: what the source asks for, else nothing in Plain, and the
 * main branches in the other looks, as Mermaid does. */
export function shownColors(source: string, look: "board" | "mermaid" | "plain"): MindmapColors {
  const asked = mindmapColors(source);
  return asked === "none" && look !== "plain" ? "branch" : asked;
}

/** What `source` asks to colour by. */
export function mindmapColors(source: string): MindmapColors {
  const value = canSetColors(source)
    ? setting(source, COLOR_BY)
    : /colorBy["']?\s*:\s*["']?(\w+)/.exec(`${FRONT.exec(source)?.[2] ?? ""}${(source.match(DIRECTIVES) ?? []).join("")}`)?.[1];
  return value === "branch" || value === "depth" ? value : "none";
}

/** Writes what the colours tell apart into the source, as Mermaid's own `mindmap.colorBy`. */
export function setColors(source: string, colors: MindmapColors): string {
  return withSetting(source, COLOR_BY, colors === "none" ? null : colors);
}

/** malzeit's colours for a mind map: the root's, then those of the levels or main branches.
 * Mermaid has no more and starts again after them. */
const PALETTE = ["#ffc078", "#a5d8ff", "#b2f2bb", "#ffec99", "#fcc2d7", "#d0bfff", "#99e9f2", "#ffc9c9", "#d8f5a2", "#e9ecef", "#eebefa", "#96f2d7"];

/** The outlines in Mermaid's own look, in the same order; the first is that of the root and the lines. */
export const MERMAID_LINES = ["#1f2240", "#2dd4bf", "#fb923c", "#22d3ee", "#4ade80", "#a78bfa", "#f87171", "#facc15", "#818cf8", "#a3e635", "#38bdf8", "#fb7185"];

/** Mermaid's names for the colour `slot` of a node and of its text. */
const fillKey = (slot: number) => (slot === 0 ? "git0" : `cScale${slot}`);
const textKey = (slot: number) => (slot === 0 ? "gitBranchLabel0" : `cScaleLabel${slot}`);
const COLOR_KEYS = PALETTE.flatMap((_, slot) => [fillKey(slot), textKey(slot)]);

/** The colours `source` sets itself, by Mermaid's names. */
export function ownColors(source: string): Record<string, string> {
  return Object.fromEntries(COLOR_KEYS.map((key) => [key, setting(source, [...VARIABLES, key])]).filter(([, value]) => value));
}

/** Puts `colors` in place of all colours `source` sets itself. */
export function setOwnColors(source: string, colors: Record<string, string>): string {
  return COLOR_KEYS.reduce((s, key) => withSetting(s, [...VARIABLES, key], colors[key] ? `'${colors[key]}'` : null), source);
}

/** A colour written as "#abc" or "#aabbcc" as the latter, or null for any other. */
function plainHex(color: string): string | null {
  const hex = color.toLowerCase();
  if (/^#[0-9a-f]{3}$/.test(hex)) return hex.replace(/[0-9a-f]/g, "$&$&");
  return /^#[0-9a-f]{6}$/.test(hex) ? hex : null;
}

/** The twelve colours in use, as "#rrggbb": the source's own over those of `look`. `hexOf` reads a
 * colour written another way, such as "teal". */
export function mindmapPalette(source: string, hexOf: (color: string) => string | null = plainHex, look: "board" | "mermaid" | "plain" = "plain"): string[] {
  const own = ownColors(source);
  return (look === "mermaid" ? MERMAID_LINES : PALETTE).map((fallback, slot) => {
    const color = own[fillKey(slot)];
    return (color && (plainHex(color) ?? hexOf(color))) || fallback;
  });
}

/** Sets the colour `slot` to `color`, "#rrggbb", with white text on a dark one. */
export function setPaletteColor(source: string, slot: number, color: string): string {
  const filled = withSetting(source, [...VARIABLES, fillKey(slot)], `'${color}'`);
  return withSetting(filled, [...VARIABLES, textKey(slot)], isDark(color) ? "'#ffffff'" : null);
}

/** Mermaid's theme variables for a mind map in colour, with text in `ink` and the line under a
 * node without a box in a darker tone of its colour. What the source sets itself wins. */
export function paletteVariables(source: string, ink: string): Record<string, string> {
  return Object.fromEntries(
    mindmapPalette(source).flatMap((color, slot) => {
      const line = `#${channelsOf(color).map((c) => Math.round(c * 0.6).toString(16).padStart(2, "0")).join("")}`;
      return [[fillKey(slot), color], [textKey(slot), ink], [`cScaleInv${slot}`, line]];
    }),
  );
}
