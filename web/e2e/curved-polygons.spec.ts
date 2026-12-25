// Smooth corners of polygons (shape-tools, move-and-resize, selection, shape-text, inspector, copy-style, undo-history,
// board-export and board-files specs).
import { readFile } from "node:fs/promises";
import { openFile, save } from "./files";
import { Board, expect, test, type BoardObject } from "./fixtures";

type Polygon = BoardObject & { x: number; y: number; w: number; h: number; corners: [number, number][]; smooth?: number[] };
type Arrow = BoardObject & { x2: number; y2: number; end: { id: string } };

const SQUARE = [[0, 0], [1, 0], [1, 1], [0, 1]];
const TRIANGLE = [[0.5, 0], [1, 1], [0, 1]];
/** A polygon with its box at (300, 300), 200 by 200. */
const polygon = (corners: number[][], smooth: number[] = [], more: object = {}) => ({ id: "p", type: "shape", shape: "polygon", x: 300, y: 300, w: 200, h: 200, color: "#1e1e1e", width: 3, corners, ...(smooth.length && { smooth }), ...more });

/** Opens a board with `objects`, puts its places where they are on the page, and selects them. */
async function open(board: Board, ...objects: object[]): Promise<void> {
  await openFile(board, "polygon.malzeit", JSON.stringify({ malzeit: 20, objects }));
  const { x, y, zoom } = await board.view();
  expect(zoom).toBe(1);
  await board.drag([[600, 400], [600 + x, 400 + y]], { button: "middle" });
  await expect.poll(() => board.view()).toEqual({ x: 0, y: 0, zoom: 1 });
  await board.press("v");
  await board.press("Control+a");
  await board.frame();
}

async function withAlt(board: Board, act: () => Promise<unknown>): Promise<void> {
  await board.page.keyboard.down("Alt");
  await act();
  await board.page.keyboard.up("Alt");
  await board.frame();
}

const altClick = (board: Board, x: number, y: number) => withAlt(board, () => board.click(x, y));
const at = async (board: Board, i = 0) => (await board.objects())[i] as Polygon;
const smooth = async (board: Board) => (await at(board)).smooth;

test("Set a smooth corner: Alt with one of three clicks", async ({ board }) => {
  await board.chooseShape("Polygon");
  await board.click(300, 500);
  await altClick(board, 400, 300);
  await board.click(500, 500);
  await board.press("Enter");
  expect(await at(board)).toMatchObject({ corners: [[0, 1], [0.5, 0], [1, 1]], smooth: [1] });
  // The lower side is straight, and the others bulge beside where straight ones would be.
  expect(await board.ink(400, 500, 2)).toBeGreaterThan(50);
  expect(await board.ink(350, 400, 2)).toBe(0);
});

test("Make a corner smooth: the outline curves there, and the lower side stays", async ({ board }) => {
  await open(board, polygon(TRIANGLE));
  await altClick(board, 400, 300);
  expect(await at(board)).toEqual(polygon(TRIANGLE, [0]));
  expect(await board.ink(400, 500, 2)).toBeGreaterThan(50);
  expect(await board.ink(350, 400, 2)).toBe(0);
});

test("Make a corner sharp again: a double-click with Alt changes nothing, a click does", async ({ board, page }) => {
  await open(board, polygon(TRIANGLE, [0]));
  await withAlt(board, () => page.mouse.dblclick(400, 300));
  expect(await at(board)).toEqual(polygon(TRIANGLE, [0]));
  await altClick(board, 400, 300);
  expect(await at(board)).toEqual(polygon(TRIANGLE));
});

test("Drag a corner with Alt: it moves and stays sharp", async ({ board }) => {
  await open(board, polygon(TRIANGLE));
  await withAlt(board, () => board.drag([[500, 500], [560, 540], [600, 560]]));
  expect(await at(board)).toMatchObject({ x: 300, y: 300, w: 300, h: 260 });
  expect(await smooth(board)).toBeUndefined();
});

test("Switch a corner at an angle: the top, which is on the right", async ({ board }) => {
  await open(board, polygon(TRIANGLE, [], { angle: 90 }));
  await altClick(board, 500, 400);
  expect(await at(board)).toEqual(polygon(TRIANGLE, [0], { angle: 90 }));
});

test("Add a corner to a curve; The handle on a curve: it is further out than the corners, and the new one is smooth", async ({ board }) => {
  await open(board, polygon(SQUARE, [0, 1, 2, 3]));
  // The handle lies on the outline, which bulges out here.
  // The line of the frame is at 512.
  let x = 515;
  while ((await board.selectionPixels(x, 400, 1)) === 0 && x < 540) x++;
  expect(x).toBeGreaterThan(517);
  expect(x).toBeLessThan(530);
  await board.drag([[x + 2, 400], [600, 420]]);
  const { corners, smooth } = await at(board);
  expect(corners).toHaveLength(5);
  expect(smooth).toEqual([0, 1, 2, 3, 4]);
});

test("Remove a corner before a smooth one: that one stays smooth", async ({ board, page }) => {
  await open(board, polygon(SQUARE, [2]));
  await page.mouse.dblclick(300, 300);
  await board.frame();
  expect(await at(board)).toMatchObject({ corners: [[1, 0], [1, 1], [0, 1]], smooth: [1] });
});

test("A curve at the rotate handle: a drag from its middle rotates", async ({ board }) => {
  // The upper side bulges to 5 pixels above the middle of the handle, so both are in reach there.
  await open(board, polygon(SQUARE, [0, 1, 2, 3], { x: 300, y: 400, w: 480 }));
  await board.drag([[540, 358], [640, 390]]);
  const o = (await at(board)) as Polygon & { angle: number };
  expect(o.angle).toBeGreaterThan(5);
  expect(o.corners).toHaveLength(4);
});

test("Draw a box around a curve: only one around all of it selects", async ({ board }) => {
  await open(board, polygon(SQUARE, [0, 1, 2, 3]));
  await board.press("Escape");
  await board.drag([[290, 290], [510, 510]]);
  expect(await board.selection()).toEqual([]);
  await board.drag([[260, 260], [540, 540]]);
  expect(await board.selection()).toEqual(["p"]);
});

test("An arrow at a side that curves; Undo a smooth corner: the end goes to the new outline, and back with it", async ({ board }) => {
  // With a dent on top; the arrow ends on the side from there to the right.
  await open(board, polygon([[0, 0], [0.5, 0.5], [1, 0], [1, 1], [0, 1]]));
  await board.press("a");
  await board.drag([[600, 200], [500, 300], [450, 350]]);
  await board.press("v");
  const before = await board.objects();
  expect(before[1]).toMatchObject({ x2: 450, y2: 350, end: { id: "p" } });
  await board.click(300, 450);
  await altClick(board, 400, 400);
  expect(await smooth(board)).toEqual([1]);
  const arrow = (await board.objects())[1] as Arrow;
  expect(arrow.end.id).toBe("p");
  expect(arrow.y2).toBeGreaterThan(352);
  expect(await board.ink(arrow.x2, arrow.y2, 3)).toBeGreaterThan(50);
  await board.press("Control+z");
  expect(await board.objects()).toEqual(before);
});

test("Rest on a corner: the tooltip says what it is and what the clicks do", async ({ board, page }) => {
  await open(board, polygon(SQUARE));
  const tip = page.getByRole("tooltip");
  await page.mouse.move(500, 300);
  await expect(tip).toContainText("Sharp corner");
  await expect(tip).toContainText("Alt+click");
  await expect(tip).toContainText("double-click removes");
  await altClick(board, 500, 300);
  await page.mouse.move(560, 250);
  await expect(tip).toHaveCount(0);
  await page.mouse.move(500, 300);
  await expect(tip).toContainText("Smooth corner");
});

test("a triangle's corner says nothing of removing it", { tag: "@regression" }, async ({ board, page }) => {
  await open(board, polygon(TRIANGLE));
  await page.mouse.move(400, 300);
  await expect(page.getByRole("tooltip")).toContainText("Sharp corner");
  await expect(page.getByRole("tooltip")).not.toContainText("removes");
});

test("Text in a drop: it is inside the outline and touches no side", async ({ board }) => {
  await open(board, polygon(TRIANGLE, [1, 2], { text: "check the address and pack the order", font: "sans" }));
  await board.press("Escape");
  expect(await board.darkPixels(400, 460, 40)).toBeGreaterThan(200);
  // Between the outline and the text, on both sides and below.
  for (const [x, y] of [[320, 480], [480, 480], [328, 500], [472, 500], [400, 512]]) expect(await board.ink(x, y, 2), `${x}, ${y}`).toBe(0);
});

test("Make all corners smooth: neither is chosen for a mix, and one undo brings the mix back", async ({ board }) => {
  await open(board, polygon(SQUARE, [2]));
  const button = (name: string) => board.inspector().getByRole("group", { name: "Corners of the polygon" }).getByRole("button", { name: `All corners ${name}`, exact: true });
  for (const name of ["sharp", "smooth"]) await expect(button(name)).toHaveAttribute("aria-pressed", "false");
  await button("smooth").click();
  expect(await smooth(board)).toEqual([0, 1, 2, 3]);
  await expect(button("smooth")).toHaveAttribute("aria-pressed", "true");
  await board.press("Control+z");
  expect(await smooth(board)).toEqual([2]);
  await button("sharp").click();
  expect(await at(board)).toEqual(polygon(SQUARE));
});

test("Paste a style on a curved polygon: it is red and keeps its sharp corners", async ({ board }) => {
  await open(board, polygon(SQUARE), polygon(SQUARE, [0, 1, 2, 3], { id: "r", color: "#e03131", x: 700 }));
  await board.press("Escape");
  // Its lower side bulges out.
  await board.click(800, 525);
  expect(await board.selection()).toEqual(["r"]);
  await board.press("Control+Shift+c");
  await board.press("Escape");
  await board.click(300, 350);
  await board.press("Control+Shift+v");
  expect(await at(board)).toEqual(polygon(SQUARE, [], { color: "#e03131" }));
});

test("A curve in an SVG: it has curves, and is larger than the box by what is outside", async ({ board, page }) => {
  await open(board, polygon(SQUARE, [0, 1, 2, 3], { fill: "#d0ebff" }));
  await board.press("Escape");
  await board.press("Control+Shift+E");
  const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("dialog", { name: "Export" }).getByRole("button", { name: "Download SVG" }).click()]);
  const svg = await readFile((await file.path())!, "utf8");
  expect(svg).toMatch(/<path[^>]*d="M[^"]*C[^"]*C[^"]*C[^"]*C/);
  // 200 with 24 around it would be 248.
  expect(Number(/<svg[^>]* width="([\d.]+)"/.exec(svg)![1])).toBeGreaterThan(280);
});

test("Smooth corners come back: from a file", async ({ board, browser, baseURL }) => {
  await open(board, polygon(TRIANGLE));
  await altClick(board, 500, 500);
  const { name, data } = await save(board);
  expect(data.objects).toEqual([polygon(TRIANGLE, [1])]);
  expect(data.malzeit).toBeGreaterThanOrEqual(20);
  const context = await browser.newContext({ baseURL: baseURL! });
  const other = new Board(await context.newPage());
  await other.page.goto("/?test");
  await openFile(other, name, JSON.stringify(data));
  expect(await other.objects()).toEqual(data.objects);
  await context.close();
});

test("Hold Alt for a smooth corner: the hint bar names it, and the outline curves at the pointer", async ({ board, page }) => {
  await board.chooseShape("Polygon");
  await board.click(300, 300);
  await board.click(500, 300);
  await page.mouse.move(400, 500);
  await board.frame();
  const hints = page.getByRole("note", { name: "Keys", exact: true });
  await expect(hints).toContainText("Alt smooth corner");
  await expect(hints.locator(".held kbd")).toHaveCount(0);
  expect(await board.ink(450, 400, 2)).toBeGreaterThan(50);
  await page.keyboard.down("Alt");
  await expect(hints.locator(".held kbd")).toHaveText("Alt");
  await expect.poll(() => board.ink(450, 400, 2)).toBe(0);
  await page.keyboard.up("Alt");
  await expect.poll(() => board.ink(450, 400, 2)).toBeGreaterThan(50);
});

test("a see-through curved polygon shows its curve outside the box too, as one picture @regression", async ({ board }) => {
  // With a fill and an outline it fades on a sheet of its own, which has to be as large as the curve.
  await open(board, { ...polygon(SQUARE, [0, 1, 2, 3], { x: 300, y: 400 }), fill: "#ff0000", opacity: 0.5 });
  await board.press("Escape");
  const inside = await board.colorAt(400, 500, 0);
  expect(inside).not.toEqual(await board.colorAt(700, 700, 0));
  expect(await board.colorAt(400, 392, 0)).toEqual(inside);
});

test("Alt on the corner of a polygon switches it, and on the corner of its frame scales the curve @regression", async ({ board, page }) => {
  await open(board, polygon(SQUARE));
  await altClick(board, 500, 500);
  expect((await at(board)).smooth).toEqual([2]);
  // The handle of the frame is 12 pixels further out. A click on it with Alt changes nothing.
  await altClick(board, 512, 512);
  expect(await at(board)).toEqual(polygon(SQUARE, [2]));
  await page.keyboard.down("Alt");
  await board.drag([[512, 512], [612, 612]]);
  await page.keyboard.up("Alt");
  expect(await at(board)).toMatchObject({ x: 300, y: 300, w: 300, h: 300, width: 4.5, smooth: [2], corners: SQUARE });
  // The same corner is now at (600, 600).
  await altClick(board, 600, 600);
  expect(await at(board)).toEqual(polygon(SQUARE, [], { w: 300, h: 300, width: 4.5, textSize: 36 }));
});
