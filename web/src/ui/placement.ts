// Where the quick bar and its popovers go: beside the selection, never over it, and always
// inside the board's area. All values are screen pixels from the board's top left corner.

export interface Point {
  x: number;
  y: number;
}

export interface Size {
  w: number;
  h: number;
}

export interface Rect extends Point, Size {}

/** The bands at the top and bottom of the board that the tool bar and the zoom take. */
export interface Bands {
  top: number;
  bottom: number;
}

/** What the tool bar at the top and the zoom at the bottom take. */
export const BANDS: Bands = { top: 60, bottom: 56 };

/** The space between the selection and what is placed beside it, and from the board's edges. */
export const GAP = 12;
export const MARGIN = 8;
/** The same beside a shape or note, which has connect dots around it (connect-from-dots spec), and beside what has a
 * rotate handle (move-and-resize spec). */
export const DOTS_GAP = 32;
/** The same beside a shape that can be rotated: its rotate handle is beyond the connect dot. */
export const SHAPE_GAP = 57;

const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(value, Math.max(low, high)));

/** Moves a `size` box at `at` so that it lies inside `area`, `margin` from its edges. */
export function keepInside(at: Point, size: Size, area: Size, margin = MARGIN): Point {
  return { x: clamp(at.x, margin, area.w - size.w - margin), y: clamp(at.y, margin, area.h - size.h - margin) };
}

/** Whether any of `box` is inside `area`. */
export function onScreen(box: Rect, area: Size): boolean {
  return box.x < area.w && box.y < area.h && box.x + box.w > 0 && box.y + box.h > 0;
}

/** The overview map with its edge, and its space from the board's edges, as the controls at the bottom left have it. */
export const MAP_SIZE: Size = { w: 232, h: 158 };
const EDGE = 12;
/** What the controls at the bottom left take from the bottom. */
const BOTTOM_ROW = 46;

/** The overview map's place at the bottom right of `area`: beside the controls at the bottom left, which end at
 * `controls`, else above them; null where it would reach the controls at the top, which end at `top`
 * (page-layout spec, "Where the overview map is"). */
export function mapPlace(area: Size, controls: number, top: number): Rect | null {
  const x = area.w - EDGE - MAP_SIZE.w;
  const beside = x >= controls + MARGIN;
  const y = area.h - (beside ? EDGE : BOTTOM_ROW + MARGIN) - MAP_SIZE.h;
  return x < EDGE || y < top ? null : { x, y, ...MAP_SIZE };
}

/** The hierarchy panel's width, and the least height of the docked one. */
const HIERARCHY = { w: 264, least: 120 };

/** The place of the docked hierarchy panel: at the left edge, from `top` to above the controls at the bottom left, and above the overview map
 * `map` where the two would touch (page-layout spec, "Where the hierarchy panel is"). */
export function dockPlace(area: Size, top: number, map: Rect | null): Rect {
  const w = Math.min(HIERARCHY.w, area.w - 2 * EDGE);
  const over = map && map.x < EDGE + w + MARGIN ? map.y : area.h - BOTTOM_ROW;
  return { x: EDGE, y: top, w, h: Math.max(HIERARCHY.least, over - MARGIN - top) };
}

/** The least x of what is placed at the selection, `w` wide: beside the docked hierarchy panel `dock` where there is room
 * (page-layout spec, "What keeps clear of the docked hierarchy panel"). */
const leftEdge = (w: number, area: Size, dock: Rect | null): number => (dock && dock.x + dock.w + MARGIN + w <= area.w - MARGIN ? dock.x + dock.w + MARGIN : MARGIN);

/** The middle of what is `w` wide and centred on the board: of the whole board, or of what the docked hierarchy panel `dock` leaves
 * where the two would touch and there is room. */
export function middleOf(w: number, area: Size, dock: Rect | null): number {
  const middle = area.w / 2;
  if (!dock || middle - w / 2 >= dock.x + dock.w + MARGIN) return middle;
  const left = leftEdge(w, area, dock);
  return left === MARGIN ? middle : Math.max(left + w / 2, (left + area.w) / 2 - MARGIN / 2);
}

/** `at` moved so that the `size` box there is off the overview map `map`: to the left of it or above it, `first` the one
 * that leaves the selection alone. */
function offMap(at: Point, size: Size, map: Rect | null, top: number, first: "left" | "above", least = MARGIN): Point {
  if (!map || at.x + size.w + MARGIN <= map.x || at.x >= map.x + map.w + MARGIN || at.y + size.h + MARGIN <= map.y || at.y >= map.y + map.h + MARGIN) return at;
  const x = map.x - MARGIN - size.w;
  const y = map.y - MARGIN - size.h;
  const left = x >= least ? { x, y: at.y } : null;
  const above = y >= top ? { x: at.x, y } : null;
  return (first === "left" ? (left ?? above) : (above ?? left)) ?? at;
}

/** The space of the hint bar from the bottom: above the controls at the bottom left, so that it covers none of them
 * in a narrow window, and above the overview map where the two would touch. */
export function hintSpace(width: number, area: Size, map: Rect | null, middle = area.w / 2): number {
  return map && middle + width / 2 + MARGIN > map.x ? area.h - map.y + MARGIN : 60;
}

/** Where the free board starts from the top for what is `w` wide at `x`: below the panel of the search `panel`, where that is above it. */
const topAt = (x: number, w: number, bands: Bands, panel: Rect | null): number => (panel && x < panel.x + panel.w + MARGIN && x + w + MARGIN > panel.x ? Math.max(bands.top, panel.y + panel.h + MARGIN) : bands.top);

/** The quick bar's place: centred above the selection, below it when there is no room above,
 * inside the area and off the overview map, the panel of the search and the docked hierarchy panel. `below` says which it took. */
export function barPlace(box: Rect, bar: Size, area: Size, bands: Bands, gap = GAP, map: Rect | null = null, panel: Rect | null = null, dock: Rect | null = null): Point & { below: boolean } {
  const least = leftEdge(bar.w, area, dock);
  const x = clamp(box.x + box.w / 2 - bar.w / 2, least, area.w - bar.w - MARGIN);
  const top = topAt(x, bar.w, bands, panel);
  let y = box.y - gap - bar.h;
  let below = false;
  if (y < top) {
    y = box.y + box.h + gap;
    below = true;
  }
  return { ...offMap({ x, y: clamp(y, top, area.h - bands.bottom - bar.h) }, bar, map, bands.top, "left", least), below };
}

/** The width of the panel of the search, and its height. */
export const FIND_SIZE: Size = { w: 300, h: 36 };

/** The place of the panel of the search: below the menu at the top left, or below the toolbar on its second line, and below the
 * tool option bar, `row` wide and high and centred under `middle`, where that reaches so far to the left
 * (page-layout spec, "Where the search panel is"). `second` is how far down the second line is, 0 without one. */
export function findPlace(area: Size, second: number, middle: number, row: Size): Rect {
  const w = Math.min(FIND_SIZE.w, area.w - 2 * TOP_EDGE);
  const top = ROW_TOP + second;
  const left = clamp(middle - row.w / 2, TOP_EDGE, area.w - TOP_EDGE - row.w);
  const under = row.h > 0 && left < TOP_EDGE + w + TOP_GAP;
  return { x: TOP_EDGE, y: under ? top + row.h + TOP_GAP : top + 2, w, h: FIND_SIZE.h };
}

/** The space between two controls at the top, and from there to the board's sides. */
const TOP_GAP = 8;
export const TOP_EDGE = 12;
/** The menu and the board's name with the name at its least width (`.name` in MainMenu.svelte). */
export const NAME_LEAST = 155;
/** How far down the second line is, on which the toolbar goes in a narrow board. */
export const SECOND_LINE = 44;
/** Where the row starts below the toolbar, which is 10px from the top and 40px high. */
export const ROW_TOP = 54;

/** The toolbar's left side, the most width of the menu with the board's name, and whether the toolbar
 * is on a second line: centred over the board, else moved aside just as far as needed, else with a
 * shorter name (page-layout spec, "The controls at the top keep clear of each other"). `board`,
 * `tools`, `name` and `folded` are the widths of the board, the toolbar, the menu with the name, and
 * the collapsed inspector's bar, 0 without one. While the name is written (`naming`), `name` is the
 * width before that, and the field ends at the toolbar. */
export function topPlace(board: number, tools: number, name: number, folded: number, naming: boolean): { x: number; name: number; second: boolean } {
  const right = board - TOP_EDGE - (folded && folded + TOP_GAP);
  const middle = Math.round((board - tools) / 2);
  const most = right - tools - TOP_GAP - TOP_EDGE;
  if (most < NAME_LEAST) return { x: Math.max(TOP_EDGE, middle), name: Math.max(NAME_LEAST, right - TOP_EDGE), second: true };
  const x = clamp(middle, TOP_EDGE + Math.min(name, most) + TOP_GAP, right - tools);
  return { x, name: naming ? x - TOP_GAP - TOP_EDGE : most, second: false };
}

/** The usual space below a notice: above the controls at the bottom left and the hint bar. */
export const NOTICE_USUAL = 100;
/** The least space, right above those controls, where the hint bar would push it away. */
export const NOTICE_LOW = 54;
const NOTICE_GAP = 8;

/** The space below a notice at the bottom centre of `area`, so that it keeps off the `taken` places:
 * the one it has (`now`) while that is free, else the usual one, else the low one, else above what is there. A notice that shows
 * already goes so far up that what pushed it fits below: moving on up, that would push it ahead otherwise
 * (page-layout spec, "Where a notice shows"). */
export function noticePlace(size: Size, area: Size, top: number, taken: Rect[], now: number | null, middle = area.w / 2): number {
  const first = [...(now === null ? [] : [now]), NOTICE_USUAL, NOTICE_LOW];
  return clearSpace(size, area, top, taken, first, NOTICE_USUAL, now !== null, middle) ?? NOTICE_USUAL;
}

/** The space above the message about a lost connection at the top centre of `area`, so that it keeps off
 * the `taken` places: `top`, right below the controls at the top, while that is free, else the one it has (`now`),
 * else below what is there, with room for what pushed it if it shows already. Unlike a notice it goes
 * back to its usual place, since it can show for long (page-layout spec, "What the message about a lost
 * connection gives way to"). */
export function lostPlace(size: Size, area: Size, top: number, taken: Rect[], now: number | null, middle = area.w / 2): number {
  // The same as for a notice, upside down.
  const turned = taken.map((r) => ({ ...r, y: area.h - r.y - r.h }));
  const first = [top, ...(now !== null && now > top ? [now] : [])];
  return clearSpace(size, area, BANDS.bottom, turned, first, top, now !== null, middle) ?? top;
}

/** The first space below a box centred at `middle` in `area` with which it is off the `taken` places and not above
 * `top`: one of `first`, else one above what is there and more than `least`; if it is `moving`, with room below it for what pushed it. */
function clearSpace(size: Size, area: Size, top: number, taken: Rect[], first: number[], least: number, moving: boolean, middle: number): number | undefined {
  const x = middle - size.w / 2;
  // Half a pixel less than the gap it takes, for places that are not whole pixels.
  const near = NOTICE_GAP - 0.5;
  const free = (space: number): boolean => {
    const y = area.h - space - size.h;
    return y >= top && !taken.some((r) => r.x < x + size.w + near && r.x + r.w > x - near && r.y < y + size.h + near && r.y + r.h > y - near);
  };
  const above = (spare: (r: Rect) => number) =>
    taken
      .map((r) => area.h - r.y + NOTICE_GAP + spare(r))
      .filter((space) => space > least)
      .sort((a, b) => a - b);
  const passing = moving ? above((r) => r.h + size.h + 2 * NOTICE_GAP) : [];
  return [...first, ...passing, ...above(() => 0)].find(free);
}

/** A popover's place beside the selection: to the right if there is room, else to the left,
 * else below `under` (the lower edge of the selection, or of the quick bar when that is below
 * the selection); and off the overview map, the panel of the search and the docked hierarchy panel. */
export function popoverPlace(box: Rect, pop: Size, area: Size, bands: Bands, under: number, map: Rect | null = null, panel: Rect | null = null, dock: Rect | null = null): Point {
  const least = leftEdge(pop.w, area, dock);
  const at = besidePlace(box, pop, area, bands, under, least);
  return offMap({ x: at.x, y: Math.max(at.y, clamp(at.y, topAt(at.x, pop.w, bands, panel), area.h - pop.h - MARGIN)) }, pop, map, bands.top, "above", least);
}

function besidePlace(box: Rect, pop: Size, area: Size, bands: Bands, under: number, least: number): Point {
  const top = clamp(box.y, bands.top, area.h - pop.h - MARGIN);
  const right = Math.max(box.x + box.w + GAP, least);
  if (right + pop.w <= area.w - MARGIN) return { x: right, y: top };
  const left = box.x - GAP - pop.w;
  if (left >= least) return { x: left, y: top };
  return keepInside({ x: Math.max(least, box.x + box.w / 2 - pop.w / 2), y: under + GAP }, pop, area);
}

/** The point of `rect` nearest to `p`. */
function nearest(rect: Rect, p: Point): Point {
  return { x: clamp(p.x, rect.x, rect.x + rect.w), y: clamp(p.y, rect.y, rect.y + rect.h) };
}

/** A line from the edge of `from` to the edge of `to`, for showing what a moved panel belongs
 * to; null when the two touch. */
export function linkLine(from: Rect, to: Rect): [Point, Point] | null {
  const end = nearest(to, { x: from.x + from.w / 2, y: from.y + from.h / 2 });
  const start = nearest(from, end);
  if (Math.hypot(end.x - start.x, end.y - start.y) < GAP) return null;
  return [start, end];
}

/** Calls `read` now and after every frame the engine draws, until the returned function is
 * called: for panels that follow objects moved by drags, the view and the others' changes. */
export function followDrawn(engine: { onDrawn(listener: () => void): () => void }, read: () => void): () => void {
  read();
  return engine.onDrawn(read);
}

export const sameRect = (a: Rect | null, b: Rect | null): boolean =>
  a === b || (!!a && !!b && a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h);

/** Starts moving a panel by its grip on a pointer press: `from` is where the panel is, `to`
 * takes each place it goes to, kept inside `area`. */
export function grab(e: PointerEvent, from: Rect | null, area: Size, to: (p: Point) => void): void {
  if (e.button !== 0 || !from) return;
  e.preventDefault();
  const grip = e.currentTarget as HTMLElement;
  const dx = e.clientX - from.x;
  const dy = e.clientY - from.y;
  grip.setPointerCapture(e.pointerId);
  const move = (m: PointerEvent) => to(keepInside({ x: m.clientX - dx, y: m.clientY - dy }, from, area, 4));
  const end = () => {
    grip.removeEventListener("pointermove", move);
    grip.removeEventListener("pointerup", end);
    grip.removeEventListener("pointercancel", end);
  };
  grip.addEventListener("pointermove", move);
  grip.addEventListener("pointerup", end);
  grip.addEventListener("pointercancel", end);
}

/** The space between a control and its tooltip, which the tooltip's arrow bridges. */
const TIP_GAP = 8;
/** The arrow's least distance from the tooltip's corners. */
const TIP_CORNER = 10;

/** A tooltip's place: centred above its control, below it when there is no room above, and moved
 * sideways to stay inside `area`. `arrow` is where along it the arrow points at the control. */
export function tipPlace(control: Rect, tip: Size, area: Size): Point & { below: boolean; arrow: number } {
  const above = control.y - TIP_GAP - tip.h;
  const below = above < 4;
  const middle = control.x + control.w / 2;
  const x = clamp(middle - tip.w / 2, 4, area.w - tip.w - 4);
  return { x, y: below ? control.y + control.h + TIP_GAP : above, below, arrow: clamp(middle - x, TIP_CORNER, tip.w - TIP_CORNER) };
}
