// eraser.
import { expect, kindOf, test, type Board } from "./fixtures";

test("Wipe over two strokes: a drag across them removes both", async ({ board, page }) => {
  await board.drag([[300, 200], [300, 400]]);
  await board.drag([[500, 200], [500, 400]]);
  await board.press("e");
  await page.mouse.move(200, 300);
  await page.mouse.down();
  await page.mouse.move(400, 300, { steps: 4 });
  await board.frame();
  // The first is gone as soon as the pointer has passed it.
  expect(await board.ink(300, 250)).toBe(0);
  expect(await board.ink(500, 250)).toBeGreaterThan(100);
  await page.mouse.move(600, 300, { steps: 4 });
  await page.mouse.up();
  await board.frame();
  expect(await board.objects()).toEqual([]);
});

test("a fast flick does not jump over a thin line", { tag: "@regression" }, async ({ board, page }) => {
  await board.width(1.5);
  await board.drag([[400, 200], [400, 400]]);
  await board.press("e");
  await page.mouse.move(100, 300);
  await page.mouse.down();
  await page.mouse.move(700, 300);
  await page.mouse.up();
  await board.frame();
  expect(await board.objects()).toEqual([]);
});

test("Click on a line: it is removed", async ({ board }) => {
  await board.press("l");
  await board.drag([[200, 200], [400, 400]]);
  await board.press("e");
  await board.click(304, 300);
  expect(await board.objects()).toEqual([]);
});

test("Drag inside a rectangle: away from its outline the rectangle stays", async ({ board }) => {
  await board.press("r");
  await board.drag([[200, 200], [600, 500]]);
  await board.press("e");
  await board.drag([[250, 250], [550, 450], [300, 400]]);
  expect(await board.objects()).toHaveLength(1);
});

test("Pick the eraser: it shows as a circle", async ({ board, page }) => {
  await page.mouse.move(400, 400);
  await board.press("e");
  const cursor = await page.evaluate(() => getComputedStyle(document.querySelectorAll("canvas")[1]).cursor);
  expect(cursor).toContain("data:image/svg+xml");
  expect(decodeURIComponent(cursor)).toContain("<circle");
});

/** Writes `text` into the shape at (x, y) with the Select tool. */
async function label(board: Board, x: number, y: number, text: string): Promise<void> {
  await board.press("v");
  await board.page.mouse.dblclick(x, y);
  await board.page.keyboard.type(text);
  await board.press("Escape");
}

test("Click inside a filled shape: a click in the middle of a filled diamond removes it", async ({ board }) => {
  await board.press("r");
  await (await board.style("Light blue")).click();
  await board.chooseShape("Diamond");
  await board.drag([[200, 200], [400, 300]]);
  await board.press("e");
  await board.click(300, 250);
  expect(await board.objects()).toEqual([]);
});

test("Over a shape's text: a drag across the text of an outlined rectangle leaves the rectangle and its text", async ({ board }) => {
  await board.press("r");
  await board.drag([[200, 200], [400, 300]]);
  await label(board, 300, 250, "API");
  await board.press("e");
  await board.drag([[260, 250], [340, 250]]);
  expect(await board.objects()).toEqual([expect.objectContaining({ text: "API" })]);
});

test("Point at a line before erasing: it is faint while the pointer is on it, and stays", async ({ board, page }) => {
  await board.press("l");
  await board.drag([[200, 200], [500, 200]]);
  await board.press("e");
  await page.mouse.move(700, 500);
  await expect.poll(() => board.ink(300, 200)).toBe(255);
  await page.mouse.move(400, 203);
  await expect.poll(() => board.ink(300, 200)).toBeLessThan(120);
  expect(await board.ink(300, 200)).toBeGreaterThan(40);
  await page.mouse.move(700, 500);
  await expect.poll(() => board.ink(300, 200)).toBe(255);
  // Another tool leaves nothing faint behind.
  await page.mouse.move(400, 203);
  await expect.poll(() => board.ink(300, 200)).toBeLessThan(120);
  await board.press("v");
  await expect.poll(() => board.ink(300, 200)).toBe(255);
  expect(await board.objects()).toHaveLength(1);
});

test("Point at what the eraser passes over: a locked outline and the inside of an unfilled shape look as before", async ({ board, page }) => {
  await board.press("r");
  await board.drag([[200, 200], [400, 400]]);
  await board.press("e");
  await page.mouse.move(300, 300);
  await board.frame();
  expect(await board.ink(200, 300)).toBe(255);
  // Not locked, its outline would be faint.
  await page.mouse.move(200, 350);
  await expect.poll(() => board.ink(200, 300)).toBeLessThan(120);
  await board.press("v");
  await board.click(200, 350);
  await board.press("Control+Shift+l");
  await board.press("e");
  await page.mouse.move(200, 351);
  await board.frame();
  expect(await board.ink(200, 300)).toBe(255);
});

/** A rectangle filled light blue, with a mark of the highlighter across its middle from x = 250 to 350. */
async function markedBox(board: Board): Promise<void> {
  await board.press("r");
  await (await board.style("Light blue")).click();
  await board.drag([[200, 200], [500, 400]]);
  await board.press("h");
  await board.drag([[250, 300], [350, 300]]);
  expect((await board.objects()).map(kindOf)).toEqual(["rect", "stroke"]);
}
const kinds = async (board: Board) => (await board.objects()).map(kindOf);

test("A mark over a filled box: a click takes the mark, and the next one the box", async ({ board }) => {
  await markedBox(board);
  await board.press("e");
  await board.click(300, 300);
  expect(await kinds(board)).toEqual(["rect"]);
  await board.click(300, 300);
  expect(await kinds(board)).toEqual([]);
});

test("A mark behind a filled box: a click takes the box", async ({ board }) => {
  await markedBox(board);
  await board.press("v");
  await board.click(300, 300);
  await board.press("Shift+PageDown");
  expect(await kinds(board)).toEqual(["stroke", "rect"]);
  await board.press("e");
  await board.click(300, 300);
  expect(await kinds(board)).toEqual(["stroke"]);
});

test("A small movement on a mark; On beyond the mark: the box goes only where the mark did not cover it", async ({ board, page }) => {
  await markedBox(board);
  await board.press("e");
  await page.mouse.move(300, 300);
  await page.mouse.down();
  await page.mouse.move(303, 301, { steps: 3 });
  await page.mouse.move(340, 300, { steps: 5 });
  await page.mouse.up();
  expect(await kinds(board)).toEqual(["rect"]);
  await board.press("Control+z");
  await board.drag([[300, 300], [300, 370]], { steps: 10 });
  expect(await kinds(board)).toEqual([]);
  await board.press("Control+z");
  expect(await kinds(board)).toEqual(["rect", "stroke"]);
});

test("Point at a mark over a filled box: only what a click would take is faint", async ({ board, page }) => {
  await markedBox(board);
  await board.press("e");
  // The box beside the mark, and the mark on it, each away from the pointer.
  const colours = async () => [await board.colorAt(450, 370), await board.colorAt(260, 300)];
  await page.mouse.move(700, 600);
  await board.frame();
  const [box, mark] = await colours();
  await page.mouse.move(320, 300);
  await expect.poll(async () => (await colours())[1]).not.toBe(mark);
  expect((await colours())[0]).toBe(box);
  await page.mouse.move(400, 230);
  await expect.poll(async () => (await colours())[0]).not.toBe(box);
  await page.mouse.move(700, 600);
  await expect.poll(colours).toEqual([box, mark]);
});
