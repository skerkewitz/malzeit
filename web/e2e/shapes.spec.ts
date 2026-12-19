// shape-tools.
import { expect, test } from "./fixtures";

test("a rectangle spans the two points of the drag, also dragged up and left", async ({ board }) => {
  await board.press("r");
  await board.drag([[400, 300], [200, 200]]);
  expect((await board.objects())[0]).toMatchObject({ type: "shape", shape: "rect", x: 200, y: 200, w: 200, h: 100 });
  expect(await board.ink(300, 200)).toBeGreaterThan(100);
  expect(await board.ink(400, 250)).toBeGreaterThan(100);
});

test("an ellipse touches the four sides of its box", async ({ board }) => {
  await board.press("o");
  await board.drag([[200, 200], [400, 300]]);
  expect((await board.objects())[0]).toMatchObject({ type: "shape", shape: "ellipse", x: 200, y: 200, w: 200, h: 100 });
  for (const [x, y] of [[300, 200], [400, 250], [300, 300], [200, 250]] as const) {
    expect(await board.ink(x, y)).toBeGreaterThan(100);
  }
  expect(await board.ink(200, 200, 2)).toBe(0);
});

test("a line goes from the first point to the second", async ({ board }) => {
  await board.press("l");
  await board.drag([[200, 200], [400, 300]]);
  expect((await board.objects())[0]).toMatchObject({ type: "line", x1: 200, y1: 200, x2: 400, y2: 300 });
  expect(await board.ink(300, 250)).toBeGreaterThan(100);
});

test("the rectangle follows the pointer while dragging", async ({ board, page }) => {
  await board.press("r");
  await page.mouse.move(200, 200);
  await page.mouse.down();
  await page.mouse.move(300, 300, { steps: 3 });
  await board.frame();
  expect(await board.ink(300, 250)).toBeGreaterThan(100);
  await page.mouse.move(500, 400, { steps: 3 });
  await board.frame();
  expect(await board.ink(300, 250)).toBe(0);
  expect(await board.ink(500, 300)).toBeGreaterThan(100);
  expect(await board.objects()).toEqual([]);
  await page.mouse.up();
  await board.frame();
  expect(await board.objects()).toHaveLength(1);
});

test("an arrow dragged to the right has its head on the right, pointing right", async ({ board }) => {
  await board.press("a");
  await board.drag([[200, 300], [500, 300]]);
  expect((await board.objects())[0]).toMatchObject({ type: "arrow", x1: 200, x2: 500 });
  // Medium width: the head lines are 17 long at 30 degrees, ending near (485, 291.5) and (485, 308.5).
  expect(await board.ink(486, 292)).toBeGreaterThan(100);
  expect(await board.ink(486, 308)).toBeGreaterThan(100);
  expect(await board.ink(214, 292)).toBe(0);
});

test("Shift makes an almost horizontal line horizontal", async ({ board, page }) => {
  await board.press("l");
  await page.keyboard.down("Shift");
  await board.drag([[200, 300], [400, 315]]);
  await page.keyboard.up("Shift");
  const [line] = await board.objects();
  expect(line.y2).toBe(300);
  expect(line.x2 as number).toBeCloseTo(200 + Math.hypot(200, 15));
});

test("Shift makes a square towards the drag", async ({ board, page }) => {
  await board.press("r");
  await page.keyboard.down("Shift");
  await board.drag([[200, 200], [320, 280]]);
  await page.keyboard.up("Shift");
  expect((await board.objects())[0]).toMatchObject({ x: 200, y: 200, w: 120, h: 120 });
});

test("pressing Shift during a drag changes the preview without a move", async ({ board, page }) => {
  await board.press("r");
  await page.mouse.move(200, 200);
  await page.mouse.down();
  await page.mouse.move(320, 260, { steps: 3 });
  await board.frame();
  expect(await board.ink(260, 320)).toBe(0);
  await page.keyboard.down("Shift");
  await board.frame();
  expect(await board.ink(260, 320)).toBeGreaterThan(100);
  await page.keyboard.up("Shift");
  await board.frame();
  expect(await board.ink(260, 320)).toBe(0);
  await page.mouse.up();
});

test("shapes are outlines: a stroke inside a rectangle stays visible", async ({ board }) => {
  await board.drag([[280, 250], [320, 250]]);
  await board.press("r");
  await board.drag([[200, 200], [400, 300]]);
  expect(await board.ink(300, 250)).toBeGreaterThan(100);
});

test("a click with a shape tool adds nothing", async ({ board }) => {
  for (const key of ["r", "o", "l", "a"]) {
    await board.press(key);
    await board.click(300, 300);
    await board.drag([[300, 300], [301, 301]]);
  }
  expect(await board.objects()).toEqual([]);
});
