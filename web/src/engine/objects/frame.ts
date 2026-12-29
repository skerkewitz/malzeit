// A frame: a named area that holds objects (frames.ts says which). Its title stands in a tab above it that
// is as large on the screen at every zoom (ADR-6JE00JZ1); whether it is drawn, who draws the frame says, as the object
// alone does not know that it is in another frame (`untitledFrames`; frames spec, "The tab of a frame").
import { distanceToPolyline, type Box } from "../box";
import { onWhite, readableOn } from "../color";
import { asRect, EDGE_COLOR, frameLineWidth, frameLookIn, isThin, WHITE } from "../frameLook";
import { fillOf } from "../gradient";
import { kindName } from "../kindNames";
import type { Painter, TextBlock } from "../painter";
import { checkedGrids, gridTimes } from "../layoutGrid";
import { polySegs, type Seg } from "../path";
import { outlineOf } from "../shapes";
import { layoutCache } from "../layoutCache";
import { MAX_WIDTH, MIN_WIDTH } from "../style";
import { LINE_HEIGHT, type Measure } from "../text";
import type { FrameObject } from "../types";
import { boxed } from "./boxed";
import { boxIn } from "./checks";
import type { ObjectDefinition } from "./definition";
import { within } from "./lengths";
import { shape } from "./shape";

/** The longest name of a frame. */
export const MAX_FRAME_NAME = 200;

/** In screen pixels: the title's font size, and of its tab the height, the room beside the name and the radius of its upper corners. */
export const TITLE_SIZE = 13;
export const TAB_HEIGHT = 22;
export const TAB_PAD = 8;
const TAB_ROUND = 4;
/** A tab without a colour to take over: a frame that is white and has the thin edge. */
const PLAIN_TAB = "#e9ecef";

/** The colours of the tab of `o`, all opaque, so that its name can be read whatever lies behind it: `fill` is that of a chosen outline, else
 * of the fill, of a gradient its first one, else grey; `line` goes around it where the frame has the thin edge. */
export function tabColors(o: FrameObject): { fill: string; line: string | null; ink: string } {
  const lined = outlineOf(asRect(o)) !== "none";
  const chosen = onWhite(lined && !isThin(o) ? asRect(o).color : o.fill === undefined || o.fill === "none" ? WHITE : o.fill);
  const fill = chosen === WHITE && (isThin(o) || !lined) ? PLAIN_TAB : chosen;
  return { fill, line: lined && isThin(o) ? EDGE_COLOR : null, ink: readableOn(fill) };
}

interface Tab {
  box: Box;
  name: TextBlock;
  /** Its shape, and the colours of that. */
  segs: Seg[];
  fill: string;
  line: string | null;
}

/** The tab of each frame at the zoom it was last asked for, as panning draws the same ones again and again. */
const tabs = layoutCache<FrameObject, { pixel: number; tab: Tab | null }>();

/** laidTab, kept per object: a changed frame is a new object. */
function tabOf(o: FrameObject, measure: Measure, pixel: number): Tab | null {
  let kept = tabs.get(o);
  if (kept?.pixel !== pixel) tabs.set(o, (kept = { pixel, tab: laidTab(o, measure, pixel) }));
  return kept.tab;
}

/** The title of `o` in its tab, on the outer side of the outline and no wider than that, where a screen pixel is `pixel` canvas units; null
 * when not even one letter fits. */
function laidTab(o: FrameObject, measure: Measure, pixel: number): Tab | null {
  const half = frameLineWidth(o) / 2;
  const width = (s: string) => measure(s, TITLE_SIZE) * pixel;
  const pad = TAB_PAD * pixel;
  const room = o.w + 2 * half - 2 * pad;
  let text = o.name || "Frame";
  if (width(text) > room) {
    // The most characters that fit with the dots after them.
    let [low, high] = [0, text.length];
    while (low < high) {
      const mid = Math.ceil((low + high) / 2);
      if (width(`${text.slice(0, mid)}…`) <= room) low = mid;
      else high = mid - 1;
    }
    if (!low) return null;
    text = `${text.slice(0, low)}…`;
  }
  const top = o.y - half - TAB_HEIGHT * pixel;
  const [x, right, r] = [o.x - half, o.x - half + width(text) + 2 * pad, TAB_ROUND * pixel];
  const size = TITLE_SIZE * pixel;
  const { fill, line, ink } = tabColors(o);
  return {
    box: { x, y: top, w: right - x, h: o.y - top },
    name: { lines: [text], x: x + pad, top: top + (TAB_HEIGHT * pixel - LINE_HEIGHT * size) / 2, size, color: ink },
    // Down to the middle of the outline, so that no gap is left at its round corner.
    segs: [{ op: "M", p: [x, o.y] }, { op: "L", p: [x, top + r] }, { op: "Q", p: [x, top, x + r, top] }, { op: "L", p: [right - r, top] }, { op: "Q", p: [right, top, right, top + r] }, { op: "L", p: [right, o.y] }, { op: "Z" }],
    fill,
    line,
  };
}

function drawTab(painter: Painter, o: FrameObject, measure: Measure): void {
  const tab = tabOf(o, measure, painter.pixel);
  if (!tab) return;
  painter.path(tab.segs, { fill: tab.fill, ...(tab.line && { line: { color: tab.line, width: painter.pixel } }) });
  painter.text(tab.name);
}

/** The box of the tab of `o`, down to the frame, or null without one. */
export const titleBox = (o: FrameObject, measure: Measure, zoom: number): Box | null => tabOf(o, measure, 1 / zoom)?.box ?? null;

/** Whether (x, y) is on the tab of `o`. */
export function onTitle(o: FrameObject, x: number, y: number, measure: Measure, zoom: number): boolean {
  const half = frameLineWidth(o) / 2;
  // Before the name is measured, which most places need not.
  if (y > o.y || y < o.y - half - TAB_HEIGHT / zoom || x < o.x - half || x > o.x + o.w + half) return false;
  const tab = titleBox(o, measure, zoom);
  return tab !== null && x <= tab.x + tab.w;
}

const edge = ({ x, y, w, h }: FrameObject) => [x, y, x + w, y, x + w, y + h, x, y + h];

export const frame: ObjectDefinition<FrameObject> = {
  ...boxed,
  check(raw) {
    const { id, name, layer, hideTitle } = raw;
    const box = boxIn(raw);
    const grids = checkedGrids(raw);
    const look = frameLookIn(raw);
    if (!box || !look || typeof name !== "string" || name.length > MAX_FRAME_NAME || !grids || (layer !== undefined && typeof layer !== "boolean") || (hideTitle !== undefined && typeof hideTitle !== "boolean")) return null;
    return { id, type: "frame", ...box, name, ...(grids.length > 0 && { grids }), ...(layer && { layer }), ...(hideTitle && { hideTitle }), ...look };
  },
  halfWidth: (o) => frameLineWidth(o) / 2,
  lengths: { width: within(() => [MIN_WIDTH, MAX_WIDTH]), grids: { times: (grids, by) => grids.map((g) => gridTimes(g, by)) } },
  // Only its edge: inside it, presses are for what it holds, as on the board.
  distance: (o, px, py) => distanceToPolyline(px, py, [...edge(o), o.x, o.y]),
  draw(painter: Painter, o, measure, withoutText) {
    const { x, y, w, h } = o;
    const rect = asRect(o);
    const fill = fillOf(rect);
    if (isThin(o) && outlineOf(rect) !== "none") painter.path(polySegs(edge(o), true), { ...(fill && { fill }), line: { color: EDGE_COLOR, width: painter.pixel }, as: { kind: "rect", box: { x, y, w, h } } });
    else shape.draw(painter, rect, measure, true);
    if (!withoutText) drawTab(painter, o, measure);
  },
  look: "own",
  // At its edge and its title only (connectors spec, "Ends stick to a frame's edge").
  holdsEnds: true,
  keepsRatio: false,
  opens: true,
  name: () => kindName("frame"),
  words: (o) => o.name,
  reads: (o) => [{ place: "name", text: o.name }],
  laid: (o, measure, _place, pixel) => tabOf(o, measure, pixel)?.name ?? null,
};
