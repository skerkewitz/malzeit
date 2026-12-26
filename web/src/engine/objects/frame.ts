// A frame: a named area that holds objects (frames.ts says which). Its title stands above it and
// is as large on the screen at every zoom; that of a frame in another frame is not drawn, which who
// draws it says, as the object alone does not (frames spec, "How a frame looks").
import { distanceToPolyline, type Box } from "../box";
import { asRect, EDGE_COLOR, frameLineWidth, frameLookIn, isThin } from "../frameLook";
import { fillOf } from "../gradient";
import { kindName } from "../kindNames";
import type { Painter, TextBlock } from "../painter";
import { checkedGrids, gridTimes } from "../layoutGrid";
import { polySegs } from "../path";
import { outlineOf } from "../shapes";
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
export const FRAME_TEXT_COLOR = "#495057";

/** In screen pixels: the title's font size, and the room between it and the frame. */
export const TITLE_SIZE = 13;
export const TITLE_GAP = 4;
/** What a title takes above its frame and the outline of that, in screen pixels. */
export const TITLE_HEIGHT = TITLE_SIZE * LINE_HEIGHT + TITLE_GAP;

/** The title of `o`, cut to the frame's width, where a screen pixel is `pixel` canvas units. */
function titleOf(o: FrameObject, measure: Measure, pixel: number): TextBlock {
  const size = TITLE_SIZE * pixel;
  const width = (s: string) => measure(s, TITLE_SIZE) * pixel;
  let text = o.name || "Frame";
  if (width(text) > o.w) {
    // The most characters that fit with the dots after them.
    let [low, high] = [0, text.length];
    while (low < high) {
      const mid = Math.ceil((low + high) / 2);
      if (width(`${text.slice(0, mid)}…`) <= o.w) low = mid;
      else high = mid - 1;
    }
    text = low ? `${text.slice(0, low)}…` : "";
  }
  return { lines: [text], x: o.x, top: o.y - frameLineWidth(o) / 2 - TITLE_HEIGHT * pixel, size, color: FRAME_TEXT_COLOR };
}

/** The box the title of `o` takes up above it. */
export function titleBox(o: FrameObject, measure: Measure, zoom: number): Box {
  const { top, lines } = titleOf(o, measure, 1 / zoom);
  return { x: o.x, y: top, w: measure(lines[0], TITLE_SIZE) / zoom, h: o.y - top };
}

/** Whether (x, y) is on the title of `o`. */
export function onTitle(o: FrameObject, x: number, y: number, measure: Measure, zoom: number): boolean {
  const title = titleBox(o, measure, zoom);
  return y >= title.y && y <= o.y && x >= o.x && x <= o.x + title.w;
}

const edge = ({ x, y, w, h }: FrameObject) => [x, y, x + w, y, x + w, y + h, x, y + h];

export const frame: ObjectDefinition<FrameObject> = {
  ...boxed,
  check(raw) {
    const { id, name, layer } = raw;
    const box = boxIn(raw);
    const grids = checkedGrids(raw);
    const look = frameLookIn(raw);
    if (!box || !look || typeof name !== "string" || name.length > MAX_FRAME_NAME || !grids || (layer !== undefined && typeof layer !== "boolean")) return null;
    return { id, type: "frame", ...box, name, ...(grids.length > 0 && { grids }), ...(layer && { layer }), ...look };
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
    if (!withoutText) painter.text(titleOf(o, measure, painter.pixel));
  },
  look: "own",
  // At its edge and its title only (connectors spec, "Ends stick to a frame's edge").
  holdsEnds: true,
  keepsRatio: false,
  opens: true,
  name: () => kindName("frame"),
  words: (o) => o.name,
  reads: (o) => [{ place: "name", text: o.name }],
  laid: (o, measure, _place, pixel) => titleOf(o, measure, pixel),
};
