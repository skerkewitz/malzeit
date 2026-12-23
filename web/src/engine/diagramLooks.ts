// The looks a whole diagram can have (mermaid-diagrams spec, "The look of diagrams"): each is one of
// Mermaid's themes with variables of its own. Plain, malzeit's black on white, is in mermaid.ts; a
// diagram without a look has it. What a source sets itself, such as its style lines, wins over a look.
import { channelsOf } from "./color";
import { isFlowchart, keywordOf, MERMAID_LINES, ownColors, paletteVariables } from "./mindmapSettings";
import type { MermaidObject } from "./types";

/** The looks an object can hold; Plain is none. */
export type StoredLook = NonNullable<MermaidObject["look"]>;
export type Look = StoredLook | "plain";

/** Every look, in the order they are offered in. */
export const LOOKS: readonly { value: Look; name: string }[] = [
  { value: "board", name: "Board" },
  { value: "mermaid", name: "Mermaid" },
  { value: "plain", name: "Plain" },
];
/** The look of a new diagram. */
export const NEW_LOOK: StoredLook = "board";

export const isLook = (v: unknown): v is Look => LOOKS.some((l) => l.value === v);
export const lookOf = (o: Pick<MermaidObject, "look">): Look => o.look ?? "plain";

/** `o` in `look`, in the box it has. */
export function withLook(o: MermaidObject, look: Look): MermaidObject {
  const next = { ...o };
  if (look === "plain") delete next.look;
  else next.look = look;
  return next;
}

export const INK = "#1e1e1e";
export const PAPER = "#ffffff";

/** `share` of `a` with the rest of `b`. */
function mix(a: string, b: string, share: number): string {
  const rest = channelsOf(b);
  return `#${channelsOf(a).map((c, i) => Math.round(c * share + rest[i] * (1 - share)).toString(16).padStart(2, "0")).join("")}`;
}

const numbered = (name: string, values: readonly string[], from = 0) => Object.fromEntries(values.map((v, i) => [`${name}${i + from}`, v]));

// --- Board: malzeit's line colours with soft fills ------------------------------------------------

/** The colours of parts in the order Mermaid gives them out: the lines, */
const LINES = ["#1971c2", "#2f9e44", "#f08c00", "#7048e8", "#e03131", "#0c8599", "#d6336c", "#e8a200", "#868e96", "#66a80f", "#9c36b5", "#099268"];
/** the fills of boxes, */
const FILLS = ["#d0ebff", "#d3f9d8", "#ffe8cc", "#e5dbff", "#ffe3e3", "#c5f6fa", "#ffdeeb", "#fff3bf", "#f1f3f5", "#e9fac8", "#f3d9fa", "#c3fae8"];
/** and areas without a line, such as slices and bars. Dark text can be read on all of them. */
const AREAS = ["#74c0fc", "#8ce99a", "#ffc078", "#b197fc", "#ffa8a8", "#66d9e8", "#faa2c1", "#ffe066", "#ced4da", "#c0eb75", "#e599f7", "#63e6be"];
const GREY = "#868e96";

/** The four kinds of a C4 diagram, each in a colour of its own, and grey for what is outside. */
const C4 = Object.fromEntries(
  (["Person", "System", "Container", "Component"] as const).flatMap((kind, i) => {
    const slot = [2, 0, 1, 3][i];
    return [
      [`c4${kind}BgColor`, FILLS[slot]],
      [`c4${kind}BorderColor`, LINES[slot]],
      [`c4External${kind}BgColor`, "#f1f3f5"],
      [`c4External${kind}BorderColor`, GREY],
    ];
  }),
);

const BOARD: Record<string, unknown> = {
  background: PAPER,
  primaryColor: FILLS[0],
  secondaryColor: FILLS[1],
  tertiaryColor: "#f8f9fa",
  mainBkg: FILLS[0],
  nodeBorder: LINES[0],
  primaryBorderColor: LINES[0],
  secondaryBorderColor: LINES[1],
  tertiaryBorderColor: "#ced4da",
  primaryTextColor: INK,
  secondaryTextColor: INK,
  tertiaryTextColor: INK,
  textColor: INK,
  lineColor: INK,
  edgeLabelBackground: PAPER,
  clusterBkg: "#f8f9fa",
  clusterBorder: "#adb5bd",
  noteBkgColor: "#fff3bf",
  noteBorderColor: LINES[2],
  noteTextColor: INK,
  actorLineColor: GREY,
  borderColorArray: LINES,
  bkgColorArray: FILLS,
  seriesColorArray: AREAS,
  plotColorArray: AREAS.slice(0, 10),
  ...numbered("pie", AREAS, 1),
  pieStrokeColor: PAPER,
  pieOuterStrokeColor: PAPER,
  pieOpacity: 1,
  pieSectionTextColor: INK,
  ...numbered("cScale", AREAS),
  ...numbered("cScaleLabel", AREAS.map(() => INK)),
  ...numbered("cScaleInv", LINES),
  ...numbered("git", AREAS.slice(0, 8)),
  ...numbered("gitInv", LINES.slice(0, 8)),
  ...numbered("gitBranchLabel", AREAS.slice(0, 8).map(() => INK)),
  commitLabelColor: INK,
  commitLabelBackground: "#f1f3f5",
  tagLabelColor: INK,
  tagLabelBackground: "#fff3bf",
  tagLabelBorder: LINES[2],
  // Gantt: grey is done, orange is going on, red is critical.
  sectionBkgColor: "#e7f5ff",
  altSectionBkgColor: PAPER,
  sectionBkgColor2: "#ebfbee",
  taskBkgColor: AREAS[0],
  taskBorderColor: LINES[0],
  activeTaskBkgColor: AREAS[2],
  activeTaskBorderColor: LINES[2],
  doneTaskBkgColor: "#dee2e6",
  doneTaskBorderColor: GREY,
  critBkgColor: AREAS[4],
  critBorderColor: LINES[4],
  todayLineColor: LINES[4],
  gridColor: "#dee2e6",
  ...C4,
  c4ElementTextColor: INK,
  c4BoundaryColor: INK,
};

/** Subgraphs are paler than the boxes in them, and the first ones are not blue as the boxes are. */
const SUBGRAPHS = [2, 1, 3, 0, 6, 5, 7, 4, 8, 9, 10, 11];

/** What Board sets for the type of `source` alone. */
function boardVariables(source: string): Record<string, unknown> {
  if (isFlowchart(source)) return { borderColorArray: SUBGRAPHS.map((i) => mix(LINES[i], PAPER, 0.55)), bkgColorArray: SUBGRAPHS.map((i) => mix(FILLS[i], PAPER, 0.4)) };
  // With lists for its parts, Mermaid leaves the Git graph's own colours out.
  if (keywordOf(source) === "gitGraph") return { borderColorArray: [], bkgColorArray: [] };
  if (keywordOf(source) === "mindmap") return paletteVariables(source, INK);
  return {};
}

/** Whether `source` is a diagram of the type `name`, whose keyword may end in "-beta". */
const isType = (source: string, name: string): boolean => (keywordOf(source) ?? "").startsWith(name);

/** Whether Board gives the nodes of `source` colours by their names, which Mermaid's own colours for
 * them need: they are the same in every theme. */
export const needsNodeColors = (source: string, look: Look): boolean => look === "board" && isType(source, "sankey");

/** Board's colours for the nodes `ids` of a Sankey diagram. */
export const nodeColors = (ids: readonly string[]): Record<string, string> => Object.fromEntries(ids.map((id, i) => [id, AREAS[i % AREAS.length]]));

/** The square under Mermaid's own icons in an architecture diagram, as Mermaid writes it: fixed in every
 * theme. An architecture diagram draws nothing else as this element, and its source can set no colours for
 * parts, so a colour of the user's is never taken for it. */
const ICON = '<rect width="80" height="80" fill="#087ebf" stroke-width="0"';

/** Mermaid's drawing `svg` of `source` with the icons in the colour of `look`. */
export const withIcons = (svg: string, source: string, look: Look): string => (look === "board" && isType(source, "architecture") ? svg.replaceAll(ICON, ICON.replace("#087ebf", LINES[0])) : svg);

// --- Mermaid: what its own site shows --------------------------------------------------------------

/** Mermaid's look but for its Gantt chart, with grey tasks and dark text on pure red. */
const MERMAID: Record<string, unknown> = {
  taskBkgColor: "#d9dbfa",
  taskBorderColor: "#6a6fdc",
  activeTaskBkgColor: "#fed7aa",
  activeTaskBorderColor: "#fb923c",
  critBkgColor: "#fca5a5",
  critBorderColor: "#dc2626",
};

/** A mind map's own colours in Mermaid's look: the outline, with a tint of it inside as Mermaid tints,
 * so that the text can be read on any; the root's is that of its ring and of the lines. */
function mermaidVariables(source: string): Record<string, unknown> {
  if (keywordOf(source) !== "mindmap") return {};
  const own = ownColors(source);
  const [root] = MERMAID_LINES;
  const out: Record<string, unknown> = {};
  for (let slot = 0; slot < MERMAID_LINES.length; slot++) {
    const color = own[slot === 0 ? "git0" : `cScale${slot}`];
    if (!color) continue;
    const tint = /^#[0-9a-f]{6}$/i.test(color) ? mix(color.toLowerCase(), PAPER, 0.16) : PAPER;
    Object.assign(out, slot === 0 ? { lineColor: color, mainBkg: tint } : { [`mindmapSectionBorder${slot}`]: color, [`mindmapSectionFill${slot}`]: tint });
  }
  return { lineColor: root, ...out };
}

// --------------------------------------------------------------------------------------------------

/** Mermaid's theme and variables for `source` in `look`. */
export function lookTheme(look: StoredLook, source: string): { theme: string; variables: Record<string, unknown> } {
  return look === "board" ? { theme: "base", variables: { ...BOARD, ...boardVariables(source) } } : { theme: "default", variables: { ...MERMAID, ...mermaidVariables(source) } };
}

/** How a look draws the boxes and arrows of a flowchart that have no style of their own. */
export interface FlowchartColors {
  fill: string;
  line: string;
  text: string;
  arrow: string;
}
export const FLOWCHART_COLORS: Record<Look, FlowchartColors> = {
  plain: { fill: PAPER, line: INK, text: INK, arrow: INK },
  board: { fill: FILLS[0], line: LINES[0], text: INK, arrow: INK },
  mermaid: { fill: "#f0f1fe", line: "#6a6fdc", text: "#1f2240", arrow: "#1f2240" },
};
