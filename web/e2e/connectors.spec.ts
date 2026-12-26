// connectors, and "Undo moving a connected note" in undo-history.
import { expect, test, type Board, type BoardObject, kindOf } from "./fixtures";

async function rect(board: Board, x1: number, y1: number, x2: number, y2: number): Promise<void> {
  await board.press("r");
  await board.drag([[x1, y1], [x2, y2]]);
}

async function note(board: Board, x: number, y: number, text: string): Promise<void> {
  await board.press("n");
  await board.click(x, y);
  await board.page.keyboard.type(text);
  await board.press("Escape");
}

async function arrow(board: Board, x1: number, y1: number, x2: number, y2: number): Promise<BoardObject> {
  await board.press("a");
  await board.drag([[x1, y1], [x2, y2]]);
  const objects = await board.objects();
  return objects[objects.length - 1];
}

async function arrowOf(board: Board): Promise<BoardObject> {
  return (await board.objects()).find((o) => kindOf(o) === "arrow")!;
}

test("Arrow between two notes: the arrow sticks to both", async ({ board }) => {
  await note(board, 300, 400, "A");
  await note(board, 800, 400, "B");
  const [a, b] = await board.ids();
  const drawn = await arrow(board, 300, 400, 800, 400);
  expect(drawn).toMatchObject({ start: { id: a, fx: 0.5, fy: 0.5 }, end: { id: b, fx: 0.5, fy: 0.5 } });
});

test("Near the top of a wide box: an elbow leaves by the top and not by the left side", async ({ board }) => {
  await rect(board, 300, 300, 800, 380);
  await board.press("a");
  await (await board.style("Elbow")).click();
  await board.drag([[370, 320], [1000, 160]]);
  await board.press("Escape");
  const start = (await arrowOf(board)).start as { fx: number; fy: number };
  expect(start.fx * 500).toBeCloseTo(70, 0);
  expect(start.fy * 80).toBeCloseTo(20, 0);
  // Straight up out of the top, and nothing beside the left side.
  expect(await board.ink(370, 286, 3)).toBeGreaterThan(0);
  expect(await board.ink(284, 320, 6)).toBe(0);
});

test("The left point of a wide triangle: an elbow leaves it to the left", async ({ board }) => {
  await board.chooseShape("Polygon");
  for (const [x, y] of [[400, 380], [600, 300], [800, 380]]) await board.click(x, y);
  await board.press("Enter");
  await board.press("a");
  await (await board.style("Elbow")).click();
  await board.drag([[500, 340], [200, 600]]);
  await board.press("Escape");
  const start = (await arrowOf(board)).start as { fx: number; fy: number };
  expect(start.fx).toBeCloseTo(0.25, 6);
  expect(start.fy).toBeCloseTo(0.5, 6);
  // Level out of the side, and nothing above it.
  expect(await board.ink(486, 340, 3)).toBeGreaterThan(0);
  expect(await board.ink(500, 316, 4)).toBe(0);
});

test("End on empty space: it does not stick, an end near an outline does", async ({ board }) => {
  await rect(board, 200, 200, 300, 300);
  const [r] = await board.ids();
  const drawn = await arrow(board, 250, 250, 600, 250);
  expect(drawn.start).toMatchObject({ id: r });
  expect(drawn.end).toBeUndefined();
  // 5 pixels outside the right side, within reach.
  const near = await arrow(board, 600, 400, 305, 260);
  expect(near.end).toMatchObject({ id: r });
});

test("where targets overlap, an end sticks to the one drawn last", { tag: "@regression" }, async ({ board }) => {
  await note(board, 300, 300, "under");
  await note(board, 460, 460, "over");
  const [, over] = await board.ids();
  const drawn = await arrow(board, 800, 600, 380, 380);
  expect(drawn.end).toMatchObject({ id: over });
});

test("Over a rectangle: the object an end would stick to is highlighted while drawing", async ({ board, page }) => {
  await rect(board, 500, 200, 700, 400);
  await board.press("a");
  await page.mouse.move(200, 600);
  await page.mouse.down();
  await page.mouse.move(600, 300, { steps: 4 });
  await board.frame();
  expect(await board.selectionPixels(500, 300, 3, 60)).toBeGreaterThan(0);
  await page.mouse.move(900, 600, { steps: 4 });
  await board.frame();
  expect(await board.selectionPixels(500, 300, 3, 60)).toBe(0);
  await page.mouse.up();
});

test("Move a connected note; Undo moving a connected note: the stuck end goes along, undone in one step", async ({ board, page }) => {
  await note(board, 300, 400, "A");
  await note(board, 800, 400, "B");
  const drawn = await arrow(board, 300, 400, 800, 400);
  await board.press("v");
  await page.mouse.move(850, 450);
  await page.mouse.down();
  await page.mouse.move(850, 650, { steps: 4 });
  await board.frame();
  // The end follows while dragging.
  expect(await arrowOf(board)).toMatchObject({ x1: 300, y1: 400, x2: 800, y2: 600 });
  await page.mouse.up();
  await board.frame();
  expect(await arrowOf(board)).toMatchObject({ x1: 300, y1: 400, x2: 800, y2: 600, end: drawn.end });
  await board.press("Control+z");
  expect((await board.objects())[1]).toMatchObject({ x: 700, y: 300 });
  expect(await arrowOf(board)).toMatchObject({ x2: 800, y2: 400 });
});

test("Resize a connected rectangle: an end on a side stays on that side", async ({ board }) => {
  await rect(board, 200, 200, 300, 300);
  await arrow(board, 600, 250, 300, 250);
  await board.press("v");
  await board.click(200, 250);
  // Twice as wide from the left side: the right side and the end stay.
  await board.drag([[196, 304], [96, 304]]);
  expect((await board.objects())[0]).toMatchObject({ x: 100, w: 200 });
  expect(await arrowOf(board)).toMatchObject({ x2: 300, y2: 250 });
  // Wider to the right: the end goes along.
  await board.drag([[304, 304], [404, 304]]);
  expect(await arrowOf(board)).toMatchObject({ x2: 400, y2: 250 });
});

test("Move everything: an arrow moved with both its rectangles stays stuck", async ({ board }) => {
  await rect(board, 200, 200, 300, 300);
  await rect(board, 600, 200, 700, 300);
  const drawn = await arrow(board, 250, 250, 650, 250);
  await board.press("Control+a");
  await board.drag([[200, 250], [200, 450]]);
  expect(await arrowOf(board)).toMatchObject({ y1: 450, y2: 450, start: drawn.start, end: drawn.end });
});

test("Delete a connected rectangle: the arrow stays in place, unstuck, until undone", async ({ board }) => {
  await rect(board, 200, 200, 300, 300);
  const [r] = await board.ids();
  await arrow(board, 250, 250, 600, 250);
  await board.press("v");
  await board.click(200, 250);
  await board.press("Delete");
  const [left] = await board.objects();
  expect(left).toMatchObject({ type: "connector", endHead: "arrow", x1: 250, y1: 250 });
  expect(left.start).toBeUndefined();
  await board.press("Control+z");
  expect(await arrowOf(board)).toMatchObject({ start: { id: r } });
});

test("an end dragged by its handle sticks to what it is dropped on, or to nothing", { tag: "@regression" }, async ({ board }) => {
  await rect(board, 200, 200, 300, 300);
  await rect(board, 600, 400, 700, 500);
  const [, b] = await board.ids();
  await arrow(board, 250, 250, 650, 250);
  await board.press("v");
  await board.click(450, 250);
  await board.drag([[650, 250], [650, 450]]);
  expect((await arrowOf(board)).end).toMatchObject({ id: b });
  // Its handle is where the arrow is seen to end, at the left side of the rectangle.
  await board.drag([[596, 423], [900, 650]]);
  expect((await arrowOf(board)).end).toBeUndefined();
  expect((await arrowOf(board)).start).toBeDefined();
});

test("an end stuck to a text keeps its place on the text box when the text grows", { tag: "@regression" }, async ({ board, page }) => {
  await board.press("t");
  await board.click(200, 500);
  await page.keyboard.type("Hi");
  await board.press("Escape");
  const [text] = await board.objects();
  const tx = (text.x as number) + 10;
  const ty = (text.y as number) + 10;
  const drawn = await arrow(board, 600, 300, tx, ty);
  expect(drawn.end).toMatchObject({ id: text.id });
  await board.press("v");
  // On the arrow's end: the text under it opens.
  await page.mouse.dblclick(tx, ty);
  await board.frame();
  await page.keyboard.press("End");
  await page.keyboard.type(" there, a longer text");
  await board.click(900, 700);
  const after = await arrowOf(board);
  expect(after.x2 as number).toBeGreaterThan(tx + 20);
  expect(after.end).toEqual(drawn.end);
});

test("Arrow from a diamond to a cylinder: the arrow sticks to both", async ({ board }) => {
  await board.chooseShape("Diamond");
  await board.drag([[200, 200], [400, 300]]);
  await board.chooseShape("Cylinder");
  await board.drag([[600, 180], [700, 380]]);
  const [diamond, cylinder] = await board.ids();
  const drawn = await arrow(board, 400, 250, 600, 250);
  expect(drawn).toMatchObject({ start: { id: diamond }, end: { id: cylinder }, x1: 400, y1: 250, x2: 600, y2: 250 });
});

test.describe("connection points", () => {
  /** Draws a rectangle from (400, 300) to (600, 460), and returns its id. */
  async function target(board: Board, key = "r"): Promise<string> {
    await board.press(key);
    await board.drag([[400, 300], [600, 460]]);
    return (await board.objects())[0].id;
  }
  const last = async (board: Board) => (await board.objects()).at(-1)!;

  test("Near a rectangle: its four points and its centre show, none filled, and close to one that is", async ({ board, page }) => {
    await target(board);
    await board.press("a");
    await page.mouse.move(200, 600);
    await page.mouse.down();
    await page.mouse.move(380, 380, { steps: 4 });
    await board.frame();
    const middles: [number, number][] = [[500, 300], [600, 380], [500, 460], [400, 380], [500, 380]];
    for (const [x, y] of middles) expect(await board.seenAt(x, y, 1)).toBe("#ffffff");
    await page.mouse.move(392, 380);
    await board.frame();
    expect(await board.seenAt(400, 380, 1)).toBe("#1971c2");
    await page.mouse.up();
  });

  test("The points of a cloud: an arrow to the left one ends on the outline, inside the box", async ({ board }) => {
    await board.press("r");
    await board.page.getByRole("toolbar", { name: "Shapes" }).getByRole("button", { name: "Cloud" }).click();
    await board.drag([[400, 300], [600, 460]]);
    await board.press("a");
    await board.drag([[150, 380], [396, 380]]);
    const [cloud, arrow] = await board.objects();
    const { x2, y2, end } = arrow as unknown as { x2: number; y2: number; end: { id: string } };
    expect(cloud.shape).toBe("cloud");
    expect(end.id).toBe(cloud.id);
    expect(y2).toBe(380);
    expect(x2).toBeGreaterThan(400.5);
    // Without the arrow, the cloud's own line is where its end was.
    await board.press("Control+z");
    expect(await board.objects()).toHaveLength(1);
    expect(await board.ink(x2, y2, 1)).toBeGreaterThan(200);
  });

  test("Close to the middle of a side; Several at one point: three arrows end there", async ({ board }) => {
    const id = await target(board);
    await board.press("a");
    for (const y of [200, 380, 600]) await board.drag([[150, y], [300, 380], [392, 381]]);
    const arrows = (await board.objects()).slice(1);
    expect(arrows).toHaveLength(3);
    for (const a of arrows) expect(a).toMatchObject({ x2: 400, y2: 380, end: { id, fx: 0, fy: 0.5 } });
  });

  test("A small box in a large one; Between two boxes: the arrow goes onto the nearest point", async ({ board }) => {
    await board.press("r");
    await board.drag([[300, 200], [900, 640]]);
    await board.press("r");
    await board.drag([[400, 300], [500, 400]]);
    await board.press("r");
    await board.drag([[528, 300], [628, 400]]);
    const [, small, beside] = await board.ids();
    await board.press("a");
    await board.drag([[200, 350], [300, 350], [392, 350]]);
    expect(await last(board)).toMatchObject({ x2: 400, y2: 350, end: { id: small, fx: 0, fy: 0.5 } });
    await board.press("a");
    await board.drag([[514, 700], [514, 500], [508, 350]]);
    expect(await last(board)).toMatchObject({ x2: 500, y2: 350, end: { id: small, fx: 1, fy: 0.5 } });
    await board.press("a");
    await board.drag([[514, 700], [514, 500], [520, 350]]);
    expect(await last(board)).toMatchObject({ x2: 528, y2: 350, end: { id: beside, fx: 0, fy: 0.5 } });
  });

  test("Arrows at a circle: from three places they stick to its centre and end around it", async ({ board }) => {
    const id = await target(board, "o");
    await board.press("a");
    for (const [x, y] of [[150, 380], [500, 650], [800, 200]]) await board.drag([[x, y], [450, 400], [506, 385]]);
    const arrows = (await board.objects()).slice(1);
    expect(arrows).toHaveLength(3);
    for (const a of arrows) expect(a).toMatchObject({ x2: 500, y2: 380, end: { id, fx: 0.5, fy: 0.5 } });
    // Nothing of them is drawn inside, and the first one's head is left of the circle.
    await board.press("Escape");
    expect(await board.ink(470, 380, 8)).toBe(0);
    expect(await board.ink(392, 380, 1)).toBeGreaterThan(200);
  });

  test("A small circle: an end near its middle sticks to the centre", async ({ board, page }) => {
    await board.press("o");
    await page.keyboard.down("Control");
    await board.drag([[500, 300], [520, 320]]);
    await page.keyboard.up("Control");
    await board.press("a");
    await board.drag([[200, 310], [400, 310], [507, 310]]);
    expect(await last(board)).toMatchObject({ x2: 510, y2: 310, end: { fx: 0.5, fy: 0.5 } });
  });

  test("An elbow from the centre: it leaves a wide rectangle by its lower side", async ({ board }) => {
    await target(board);
    await board.press("a");
    await (await board.style("Elbow")).click();
    await board.drag([[498, 382], [560, 650]]);
    await board.press("Escape");
    expect(await board.ink(500, 480, 2)).toBeGreaterThan(200);
    expect(await board.ink(620, 380, 4)).toBe(0);
  });

  /** Draws a rectangle with a red outline 4 wide, and an arrow of `width` along `way` to it. */
  async function wideArrow(board: Board, width: number, way: [number, number][]): Promise<void> {
    await board.press("r");
    await (await board.style("Red")).click();
    await board.width(4);
    await board.drag([[400, 300], [600, 460]]);
    await board.press("a");
    await (await board.style("Black")).click();
    await board.width(width);
    await board.drag(way);
    await board.press("Escape");
    // Away from the rectangle, which is highlighted under the pointer.
    await board.page.mouse.move(800, 650);
    await board.frame();
    // The whole left side of the outline is still to be seen.
    for (let y = 310; y <= 450; y += 4) expect(await board.seenAt(399, y, 0), `at ${y}`).toBe("#e03131");
  }

  test("A wide arrow at an outline: its head touches the outline and covers nothing of it", async ({ board }) => {
    await wideArrow(board, 24, [[150, 380], [300, 380], [398, 380]]);
    expect(await board.seenAt(396, 380, 0)).toBe("#1e1e1e");
  });

  test("At a slant: the head does not reach into the outline", async ({ board }) => {
    await wideArrow(board, 12, [[270, 120], [420, 380]]);
    const dark = [];
    for (let y = 310; y <= 350; y += 2) dark.push(await board.seenAt(396, y, 0));
    expect(dark).toContain("#1e1e1e");
  });

  test("Away from the points: the arrow sticks exactly where it is dropped", async ({ board }) => {
    const id = await target(board);
    await board.press("a");
    await board.drag([[150, 600], [450, 420]]);
    expect(await last(board)).toMatchObject({ x2: 450, y2: 420, end: { id, fx: 0.25, fy: 0.75 } });
  });

  test("Ctrl next to a point: the arrow sticks 5 pixels inside the side", async ({ board, page }) => {
    const id = await target(board);
    await board.press("a");
    await page.keyboard.down("Control");
    await board.drag([[150, 380], [405, 380]]);
    await page.keyboard.up("Control");
    expect(await last(board)).toMatchObject({ x2: 405, y2: 380, end: { id, fx: 0.025, fy: 0.5 } });
  });

  test("Move an end to a point: dropped 8 pixels above an ellipse", async ({ board }) => {
    const id = await target(board, "o");
    await board.press("a");
    await board.drag([[150, 200], [300, 200]]);
    await board.press("v");
    await board.click(200, 200);
    await board.drag([[300, 200], [400, 250], [500, 292]]);
    const { end } = (await last(board)) as unknown as { end: { id: string; fx: number; fy: number } };
    expect(end.id).toBe(id);
    expect(end.fx).toBeCloseTo(0.5, 5);
    expect(end.fy).toBeCloseTo(0, 5);
  });
});

test("Before the arrow is drawn: the object the start will stick to is highlighted with its points, and not once the pointer is gone", async ({ board, page }) => {
  await rect(board, 500, 200, 700, 400);
  await board.press("a");
  const marked = () => board.selectionPixels(500, 340, 4, 60);
  await page.mouse.move(200, 600);
  await expect.poll(marked).toBe(0);
  await page.mouse.move(560, 260);
  await expect.poll(marked).toBeGreaterThan(5);
  // The connection point in the middle of the left side.
  expect(await board.selectionPixels(500, 300, 6)).toBeGreaterThan(8);
  await page.mouse.move(200, 600);
  await expect.poll(marked).toBe(0);
  await page.mouse.move(560, 260);
  await expect.poll(marked).toBeGreaterThan(5);
  await board.press("n");
  await expect.poll(marked).toBe(0);
});

test("While the arrow is drawn: what its start sticks to stays highlighted until the release", async ({ board, page }) => {
  await rect(board, 500, 200, 700, 400);
  await board.press("a");
  await page.mouse.move(560, 260);
  await page.mouse.down();
  await page.mouse.move(300, 600, { steps: 4 });
  const marked = () => board.selectionPixels(700, 300, 4, 60);
  await expect.poll(marked).toBeGreaterThan(5);
  await page.mouse.up();
  await expect.poll(marked).toBe(0);
});
