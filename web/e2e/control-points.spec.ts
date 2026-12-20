// Control points on connectors and the drag that reshapes a stuck connector (connectors,
// move-and-resize, selection and undo-history specs; ADR-6HRZN130).
import { Board, expect, test, type BoardObject } from "./fixtures";

type Via = { t: number; dx: number; dy: number };
type Connector = BoardObject & { x1: number; y1: number; x2: number; y2: number; via?: Via[]; start?: unknown; end?: unknown; bend?: number };

async function rect(board: Board, x1: number, y1: number, x2: number, y2: number): Promise<void> {
  await board.press("r");
  await board.drag([[x1, y1], [x2, y2]]);
}

/** Draws an arrow and returns it. */
async function arrow(board: Board, x1: number, y1: number, x2: number, y2: number): Promise<Connector> {
  await board.press("a");
  await board.drag([[x1, y1], [x2, y2]]);
  const objects = await board.objects();
  return objects[objects.length - 1] as Connector;
}

async function at(board: Board, id: string): Promise<Connector> {
  return (await board.objects()).find((o) => o.id === id)! as Connector;
}

/** Where the control points of `c` are, rounded. */
function pointsOf(c: Connector): [number, number][] {
  return (c.via ?? []).map((v) => [Math.round(c.x1 + v.t * (c.x2 - c.x1) + v.dx), Math.round(c.y1 + v.t * (c.y2 - c.y1) + v.dy)]);
}

/** An arrow from (300, 500) to (700, 500), selected, with one control point at (500, 580). */
async function bentArrow(board: Board): Promise<Connector> {
  const c = await arrow(board, 300, 500, 700, 500);
  await board.press("v");
  await board.click(400, 500);
  await board.drag([[500, 500], [500, 580]]);
  return at(board, c.id);
}

test("Bend a straight arrow: dragging the handle in its middle 80 pixels aside makes a sharp corner there", async ({ board }) => {
  const c = await bentArrow(board);
  expect(c).not.toHaveProperty("route");
  expect(c.via).toEqual([{ t: 0.5, dx: 0, dy: 80 }]);
  await board.press("Escape");
  await board.frame();
  for (const [x, y] of [[400, 540], [600, 540], [500, 579]]) expect(await board.ink(x, y, 2)).toBeGreaterThan(100);
  expect(await board.ink(500, 500, 2)).toBe(0);
});

test("Undo a bend: Ctrl+Z makes the arrow straight again", async ({ board }) => {
  const c = await bentArrow(board);
  await board.press("Control+z");
  expect(await at(board, c.id)).not.toHaveProperty("via");
});

test("A second point: dragging the handle of the segment after the first point makes a second one", async ({ board }) => {
  const c = await bentArrow(board);
  await board.drag([[600, 540], [600, 480]]);
  expect(pointsOf(await at(board, c.id))).toEqual([[500, 580], [600, 480]]);
  await board.press("Escape");
  await board.frame();
  expect(await board.ink(650, 490, 2)).toBeGreaterThan(100);
});

test("Move a point: its handle dragged 40 pixels down takes it along, and the ends stay", async ({ board }) => {
  const c = await bentArrow(board);
  await board.drag([[500, 580], [500, 620]]);
  const moved = await at(board, c.id);
  expect(pointsOf(moved)).toEqual([[500, 620]]);
  expect(moved).toMatchObject({ x1: 300, y1: 500, x2: 700, y2: 500 });
});

test("Remove a point; Undo removing a point: a double-click on it makes the arrow straight, Ctrl+Z brings it back", async ({ board }) => {
  const c = await bentArrow(board);
  await board.page.mouse.dblclick(500, 580);
  expect(await at(board, c.id)).not.toHaveProperty("via");
  await board.press("Control+z");
  expect(pointsOf(await at(board, c.id))).toEqual([[500, 580]]);
});

test("An arrow with a control point selected: handles on the ends, the point and the middle of both segments", async ({ board }) => {
  await bentArrow(board);
  await board.frame();
  for (const [x, y] of [[300, 500], [700, 500], [500, 580], [400, 540], [600, 540]]) expect(await board.selectionPixels(x, y, 6), `${x}, ${y}`).toBeGreaterThan(5);
  // The point's handle is a diamond, unlike the round handles of the ends.
  expect(await board.selectionPixels(500, 580 - 5, 0.5)).toBeGreaterThan(0);
  expect(await board.selectionPixels(300, 500 - 5, 0.5)).toBe(0);
});

test("Handles on a short segment: a segment of 20 pixels shows no handle, the long one does", async ({ board }) => {
  const c = await arrow(board, 300, 500, 500, 500);
  await board.press("v");
  await board.click(350, 500);
  await board.drag([[400, 500], [480, 500]]);
  expect(pointsOf(await at(board, c.id))).toEqual([[480, 500]]);
  await board.frame();
  expect(await board.selectionPixels(390, 500, 5)).toBeGreaterThan(5);
  expect(await board.selectionPixels(490, 500, 2)).toBe(0);
});

/** An arrow from (300, 500) to (700, 500) through (300, 300) and (700, 300), selected. */
async function aroundABox(board: Board): Promise<Connector> {
  const c = await arrow(board, 300, 500, 700, 500);
  await board.press("v");
  await board.click(400, 500);
  await board.drag([[500, 500], [300, 300]]);
  await board.drag([[500, 400], [700, 300]]);
  const shaped = await at(board, c.id);
  expect(pointsOf(shaped)).toEqual([[300, 300], [700, 300]]);
  return shaped;
}

test("Around a box: two points make three straight segments with sharp corners", async ({ board }) => {
  await aroundABox(board);
  await board.press("Escape");
  await board.frame();
  for (const [x, y] of [[300, 400], [500, 300], [700, 420], [301, 301]]) expect(await board.ink(x, y, 2), `${x}, ${y}`).toBeGreaterThan(100);
  expect(await board.ink(500, 500, 3)).toBe(0);
});

test("Sharp to smooth: curved keeps the points and runs smoothly through them, straight brings the corners back", async ({ board }) => {
  const c = await aroundABox(board);
  await board.style("Curved").click();
  const curved = await at(board, c.id);
  expect(curved).toMatchObject({ route: "curve", via: c.via });
  await board.press("Escape");
  await board.frame();
  expect(await board.ink(300, 300, 2)).toBeGreaterThan(100);
  expect(await board.ink(700, 300, 2)).toBeGreaterThan(100);
  // The corner is rounded off: the smooth line does not reach the corner's outer edge.
  expect(await board.ink(296, 296, 1)).toBe(0);
  await board.click(300, 300);
  await board.style("Straight").click();
  expect(await at(board, c.id)).toMatchObject({ via: c.via });
  expect(await at(board, c.id)).not.toHaveProperty("route");
});

test("To an elbow and back: the control points are gone", async ({ board }) => {
  const c = await aroundABox(board);
  await board.style("Elbow").click();
  await board.style("Straight").click();
  expect(await at(board, c.id)).not.toHaveProperty("via");
});

test("Only the near part bends: moving one box moves each point by its share of the way", async ({ board }) => {
  await rect(board, 100, 450, 200, 550);
  await rect(board, 800, 450, 900, 550);
  const c = await arrow(board, 150, 500, 850, 500);
  await board.press("v");
  await board.click(500, 500);
  await board.drag([[500, 500], [500, 400]]);
  // The handles of the first and last segments, halfway along the parts drawn outside the boxes:
  // from (200, 485.7) to the point and from the point to (800, 485.7).
  await board.drag([[350, 443], [325, 400]]);
  await board.drag([[650, 443], [675, 400]]);
  const before = await at(board, c.id);
  expect(before.via!.map((v) => v.t)).toEqual([0.25, 0.5, 0.75]);
  await board.drag([[850, 450], [850, 650]]);
  await expect.poll(async () => (await at(board, c.id)).y2).toBe(700);
  const after = await at(board, c.id);
  expect(pointsOf(after).map(([, y], i) => y - pointsOf(before)[i][1])).toEqual([50, 100, 150]);
  expect(after).toMatchObject({ x1: 150, y1: 500, start: before.start, end: before.end });
});

test("Move the whole connector: a free arrow moved 100 pixels takes its points along", async ({ board }) => {
  const c = await bentArrow(board);
  await board.drag([[350, 520], [450, 520]]);
  const moved = await at(board, c.id);
  expect(moved).toMatchObject({ x1: 400, x2: 800, via: c.via });
  expect(pointsOf(moved)).toEqual([[600, 580]]);
});

/** Two rectangles and an arrow stuck to both, from (250, 250) to (650, 250). */
async function connected(board: Board): Promise<Connector> {
  await rect(board, 200, 200, 300, 300);
  await rect(board, 600, 200, 700, 300);
  const c = await arrow(board, 250, 250, 650, 250);
  expect(c).toMatchObject({ start: expect.anything(), end: expect.anything() });
  return c;
}

test("Move the arrow alone: selected on its own and dragged 60 pixels up, it stays stuck and runs through a new point", async ({ board }) => {
  const c = await connected(board);
  await board.press("v");
  await board.click(450, 250);
  await board.drag([[450, 250], [450, 190]]);
  const shaped = await at(board, c.id);
  expect(shaped).toMatchObject({ x1: 250, y1: 250, x2: 650, y2: 250, start: c.start, end: c.end });
  expect(pointsOf(shaped)).toEqual([[450, 190]]);
});

test("A slip on a connected arrow; Undo a slip: 5 pixels make a corner, the ends stay, Ctrl+Z makes it straight", async ({ board }) => {
  const c = await connected(board);
  await board.press("v");
  await board.click(400, 250);
  await board.drag([[400, 250], [400, 255]], { steps: 1 });
  const shaped = await at(board, c.id);
  expect(shaped).toMatchObject({ start: c.start, end: c.end });
  expect(pointsOf(shaped)).toEqual([[400, 255]]);
  await board.press("Control+z");
  const back = await at(board, c.id);
  expect(back).not.toHaveProperty("via");
  expect(back).toMatchObject({ start: c.start, end: c.end });
});

test("Drag an arrow stuck at one end: its start stays stuck, its end stays, and it gets a point", async ({ board }) => {
  await rect(board, 200, 200, 300, 300);
  const c = await arrow(board, 250, 250, 650, 250);
  expect(c.end).toBeUndefined();
  await board.press("v");
  await board.click(450, 250);
  await board.drag([[450, 250], [450, 300]]);
  const shaped = await at(board, c.id);
  expect(shaped).toMatchObject({ x1: 250, y1: 250, x2: 650, y2: 250, start: c.start });
  expect(pointsOf(shaped)).toEqual([[450, 300]]);
});

test("Drag a connected elbow: its middle segment moves 40 pixels and both ends still stick", async ({ board }) => {
  await rect(board, 100, 100, 200, 200);
  await rect(board, 500, 300, 600, 400);
  await board.press("a");
  await board.style("Elbow").click();
  const c = await arrow(board, 195, 150, 505, 350);
  expect(c).toMatchObject({ route: "elbow", start: expect.anything(), end: expect.anything() });
  await board.press("v");
  await board.click(350, 250);
  await board.drag([[350, 250], [390, 250]]);
  expect(await at(board, c.id)).toMatchObject({ bend: 40, start: c.start, end: c.end, x1: 195, x2: 505 });
});

test("Drag a free arrow: one with no stuck end moves as a whole", async ({ board }) => {
  const c = await arrow(board, 300, 500, 500, 500);
  await board.press("v");
  await board.click(350, 500);
  await board.drag([[350, 500], [450, 500]]);
  const moved = await at(board, c.id);
  expect(moved).toMatchObject({ x1: 400, x2: 600 });
  expect(moved).not.toHaveProperty("via");
});

test("Move the arrow with another object: selected with a note and moved, it stops sticking", async ({ board }) => {
  const c = await connected(board);
  await board.press("n");
  await board.click(450, 600);
  await board.press("Escape");
  await board.press("v");
  await board.click(450, 250);
  await board.page.keyboard.down("Shift");
  await board.click(450, 600);
  await board.page.keyboard.up("Shift");
  expect((await board.selection()).length).toBe(2);
  await board.drag([[450, 250], [450, 400]]);
  const moved = await at(board, c.id);
  expect(moved).toMatchObject({ y1: 400, y2: 400 });
  expect(moved.start).toBeUndefined();
  expect(moved.end).toBeUndefined();
});
