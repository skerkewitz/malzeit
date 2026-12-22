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
/** The same beside a shape or note, which has dots around it (connect-from-dots spec). */
export const DOTS_GAP = 32;

const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(value, Math.max(low, high)));

/** Moves a `size` box at `at` so that it lies inside `area`, `margin` from its edges. */
export function keepInside(at: Point, size: Size, area: Size, margin = MARGIN): Point {
  return { x: clamp(at.x, margin, area.w - size.w - margin), y: clamp(at.y, margin, area.h - size.h - margin) };
}

/** Whether any of `box` is inside `area`. */
export function onScreen(box: Rect, area: Size): boolean {
  return box.x < area.w && box.y < area.h && box.x + box.w > 0 && box.y + box.h > 0;
}

/** The quick bar's place: centred above the selection, below it when there is no room above,
 * and inside the area. `below` says which it took. */
export function barPlace(box: Rect, bar: Size, area: Size, bands: Bands, gap = GAP): Point & { below: boolean } {
  let y = box.y - gap - bar.h;
  let below = false;
  if (y < bands.top) {
    y = box.y + box.h + gap;
    below = true;
  }
  const x = clamp(box.x + box.w / 2 - bar.w / 2, MARGIN, area.w - bar.w - MARGIN);
  return { x, y: clamp(y, bands.top, area.h - bands.bottom - bar.h), below };
}

/** A popover's place beside the selection: to the right if there is room, else to the left,
 * else below `under` (the lower edge of the selection, or of the quick bar when that is below
 * the selection). */
export function popoverPlace(box: Rect, pop: Size, area: Size, bands: Bands, under: number): Point {
  const top = clamp(box.y, bands.top, area.h - pop.h - MARGIN);
  const right = box.x + box.w + GAP;
  if (right + pop.w <= area.w - MARGIN) return { x: right, y: top };
  const left = box.x - GAP - pop.w;
  if (left >= MARGIN) return { x: left, y: top };
  return keepInside({ x: box.x + box.w / 2 - pop.w / 2, y: under + GAP }, pop, area);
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
