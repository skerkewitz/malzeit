// frames, the layout grids of a frame: squares, columns and rows, and the Grids popover and the
// inspector that change them (quick-bar spec "Grids popover", inspector spec "Frame details").
// The board is at 100% with its corner at the page's, so a page pixel is a canvas unit.
import { readFile } from "node:fs/promises";
import type { Locator } from "@playwright/test";
import { type Board, type BoardObject, expect, test } from "./fixtures";
import { openFile } from "./files";

// The frame tool goes back to Select, and each object is drawn after its key.
test.use({ keepTool: false });

type Grid = Record<string, unknown> & { kind: string };
type Frame = BoardObject & { x: number; y: number; w: number; h: number; grids?: Grid[] };
type Boxed = BoardObject & { x: number; y: number; w: number; h: number };

const RED = "#e03131";
const BLUE = "#1971c2";
const BLACK = "#1e1e1e";

/** Draws with the tool of `key` from (x1, y1) to (x2, y2) exactly, with Ctrl held so that nothing
 * snaps; the new object's id. */
async function draw(board: Board, key: string, x1: number, y1: number, x2: number, y2: number): Promise<string> {
  const before = await board.ids();
  await board.press(key);
  await board.page.keyboard.down("Control");
  await board.drag([[x1, y1], [x2, y2]]);
  await board.page.keyboard.up("Control");
  return (await board.ids()).find((id) => !before.includes(id))!;
}

/** The frame from (100, 200) to (500, 500), 400 wide and 300 high, selected. */
const frameAt100 = (board: Board) => draw(board, "f", 100, 200, 500, 500);

async function get<T extends BoardObject>(board: Board, id: string): Promise<T> {
  return (await board.objects()).find((o) => o.id === id) as T;
}

const gridsOf = async (board: Board, id: string) => (await get<Frame>(board, id)).grids ?? [];

const popover = (board: Board) => board.page.getByRole("dialog", { name: "Frame grids" });

/** Opens the Grids popover of the selected frame. */
async function openGrids(board: Board): Promise<Locator> {
  await board.quickBar().getByRole("button", { name: "Grids", exact: true }).click();
  await expect(popover(board)).toBeVisible();
  return popover(board);
}

/** The controls of grid `n`, counted from 1, in `where`. */
const gridIn = (where: Locator, n: number) => where.getByRole("group", { name: `Grid ${n}`, exact: true });

/** Types `value` into the number field `name` of `grid` and leaves it. */
async function fill(grid: Locator, name: string, value: number): Promise<void> {
  const field = grid.getByRole("spinbutton", { name, exact: true });
  await field.fill(String(value));
  await field.blur();
}

async function choose(grid: Locator, name: string, label: string): Promise<void> {
  await grid.getByRole("combobox", { name, exact: true }).selectOption({ label });
}

/** Adds a grid in the open popover; its controls. */
async function addGrid(board: Board): Promise<Locator> {
  const where = popover(board);
  await where.getByRole("button", { name: "Add grid" }).click();
  return gridIn(where, await where.getByRole("group", { name: /^Grid \d+$/ }).count());
}

/** Adds a grid of squares of `step` in the open popover. */
async function addSquares(board: Board, step: 10 | 20 | 40): Promise<void> {
  const grid = await addGrid(board);
  await choose(grid, "Kind", "Squares");
  await grid.getByRole("combobox", { name: "Size" }).selectOption(String(step));
}

/** Whether the board's canvas has a colour other than white at (x, y): a column, a row or a line. */
async function tinted(board: Board, x: number, y: number): Promise<boolean> {
  await board.frame();
  return board.page.evaluate(
    ([x, y]) => {
      const c = document.querySelector("canvas")!;
      const dpr = c.width / c.clientWidth;
      const [r, g, b, a] = c.getContext("2d")!.getImageData(Math.round(x * dpr), Math.round(y * dpr), 1, 1).data;
      return a > 0 && Math.min(r, g, b) < 250;
    },
    [x, y],
  );
}

/** Whether a line of squares crosses (x, y), within a few pixels to the left and right. */
async function lineNear(board: Board, x: number, y: number): Promise<boolean> {
  for (let dx = -2; dx <= 2; dx += 0.5) if (await tinted(board, x + dx, y)) return true;
  return false;
}

/** Which of the points across y show a band: "#" for tinted, "." for white. */
async function across(board: Board, xs: number[], y: number): Promise<string> {
  let out = "";
  for (const x of xs) out += (await tinted(board, x, y)) ? "#" : ".";
  return out;
}

async function snapToObjectsOff(board: Board): Promise<void> {
  await board.page.getByRole("button", { name: "Snap to objects" }).click();
}

/** Moves what is at (x, y), a point on its line, by (dx, dy), letting it snap. */
async function move(board: Board, x: number, y: number, dx: number, dy: number): Promise<void> {
  await board.press("v");
  await board.drag([[x, y], [x + dx, y + dy]], { steps: 8 });
}

// --- the quick bar and the inspector ---------------------------------------------------------

test("A frame: Fill, Grids, Delete and More", async ({ board }) => {
  await frameAt100(board);
  const names = await board.quickBar().getByRole("button").evaluateAll((els) => els.map((e) => e.getAttribute("aria-label") ?? e.textContent?.trim()));
  expect(names).toEqual(["Fill", "Grids", "Delete", "More", "Pin the quick bar"]);
});

test("Open the grids: a popover beside the frame with its grid of squares and Add grid", async ({ board }) => {
  await board.press("g");
  await draw(board, "f", 300, 250, 600, 550);
  const where = await openGrids(board);
  const box = (await where.boundingBox())!;
  expect(box.x).toBeGreaterThan(600);
  const grid = gridIn(where, 1);
  await expect(where.getByRole("group", { name: /^Grid \d+$/ })).toHaveCount(1);
  await expect(grid.getByRole("combobox", { name: "Kind" })).toHaveValue("squares");
  await expect(grid.getByRole("combobox", { name: "Size" })).toHaveValue("20");
  await expect(grid.getByRole("group", { name: "Grid colour" }).getByRole("button", { name: "Black" })).toHaveAttribute("aria-pressed", "true");
  await expect(grid.getByRole("spinbutton", { name: "Opacity" })).toHaveValue("10");
  await expect(where.getByRole("button", { name: "Add grid" })).toBeVisible();
});

test("Add a grid; The values of columns: 12 red columns, gutter and margin 20, no width or offset", async ({ board }) => {
  const f = await frameAt100(board);
  await openGrids(board);
  const grid = await addGrid(board);
  expect(await gridsOf(board, f)).toEqual([{ kind: "columns", count: 12, align: "stretch", gutter: 20, margin: 20, size: 60, offset: 0, color: RED, opacity: 0.1 }]);
  await expect(grid.getByRole("combobox", { name: "Kind" })).toHaveValue("columns");
  await expect(grid.getByRole("spinbutton", { name: "Count" })).toHaveValue("12");
  await expect(grid.getByRole("combobox", { name: "Type" })).toHaveValue("stretch");
  await expect(grid.getByRole("spinbutton", { name: "Gutter" })).toHaveValue("20");
  await expect(grid.getByRole("spinbutton", { name: "Margin" })).toHaveValue("20");
  await expect(grid.getByRole("spinbutton", { name: "Width" })).toHaveCount(0);
  await expect(grid.getByRole("spinbutton", { name: "Offset" })).toHaveCount(0);
  // Columns of 11.67 from 120, gutters of 20: the margin, the first column, the first gutter.
  expect(await across(board, [110, 125, 141], 350)).toBe(".#.");
});

test("Columns become rows: 8 blue rows with gutter and margin 20", async ({ board }) => {
  const f = await frameAt100(board);
  await openGrids(board);
  const grid = await addGrid(board);
  await grid.getByRole("group", { name: "Grid colour" }).getByRole("button", { name: "Blue" }).click();
  await choose(grid, "Kind", "Rows");
  expect(await gridsOf(board, f)).toEqual([{ kind: "rows", count: 8, align: "stretch", gutter: 20, margin: 20, size: 60, offset: 0, color: BLUE, opacity: 0.1 }]);
  // Rows 15 high from 220: the margin, the first row, the first gutter, the second row.
  expect(await Promise.all([210, 227, 245, 262].map((y) => tinted(board, 300, y)))).toEqual([false, true, false, true]);
});

test("Remove a grid: only the squares are left", async ({ board }) => {
  await board.press("g");
  const f = await frameAt100(board);
  await openGrids(board);
  await addGrid(board);
  expect(await tinted(board, 125, 350)).toBe(true);
  await gridIn(popover(board), 2).getByRole("button", { name: "Remove grid" }).click();
  expect(await gridsOf(board, f)).toEqual([{ kind: "squares", step: 20, color: BLACK, opacity: 0.1 }]);
  expect(await tinted(board, 125, 350)).toBe(false);
  expect(await lineNear(board, 140, 350)).toBe(true);
});

test("Undo a new grid: the frame has its squares and no columns", async ({ board }) => {
  await board.press("g");
  const f = await frameAt100(board);
  await openGrids(board);
  await addGrid(board);
  expect(await gridsOf(board, f)).toHaveLength(2);
  await board.press("Control+z");
  expect(await gridsOf(board, f)).toEqual([{ kind: "squares", step: 20, color: BLACK, opacity: 0.1 }]);
});

test("A frame selected; Change in the inspector: the grids in the inspector, and a count there shows in the popover", async ({ board }) => {
  const f = await frameAt100(board);
  await openGrids(board);
  await addGrid(board);
  const inspector = board.inspector();
  await expect(inspector.getByRole("textbox", { name: "Name" })).toHaveValue("Frame 1");
  const grid = gridIn(inspector, 1);
  await expect(grid.getByRole("combobox", { name: "Kind" })).toHaveValue("columns");
  await expect(grid.getByRole("spinbutton", { name: "Count" })).toHaveValue("12");
  await fill(grid, "Count", 6);
  expect((await gridsOf(board, f))[0]).toMatchObject({ count: 6 });
  await expect(gridIn(popover(board), 1).getByRole("spinbutton", { name: "Count" })).toHaveValue("6");
});

// --- where columns and rows are --------------------------------------------------------------

test("Stretched columns; Columns on the left; Columns in the middle; Columns on the right: the columns where the values put them", async ({ board }) => {
  await frameAt100(board);
  await openGrids(board);
  const grid = await addGrid(board);
  await fill(grid, "Count", 4);
  // 120 to 195, 215 to 290, 310 to 385, 405 to 480.
  expect(await across(board, [110, 157, 205, 250, 300, 350, 395, 440, 490], 350)).toBe(".#.#.#.#.");
  await choose(grid, "Type", "Left");
  await expect(grid.getByRole("spinbutton", { name: "Width" })).toBeVisible();
  await expect(grid.getByRole("spinbutton", { name: "Offset" })).toBeVisible();
  await expect(grid.getByRole("spinbutton", { name: "Gutter" })).toBeVisible();
  await expect(grid.getByRole("spinbutton", { name: "Margin" })).toHaveCount(0);
  await fill(grid, "Count", 3);
  await fill(grid, "Width", 60);
  await fill(grid, "Gutter", 10);
  await fill(grid, "Offset", 30);
  // 130 to 190, 200 to 260, 270 to 330.
  expect(await across(board, [120, 160, 195, 230, 265, 300, 340], 350)).toBe(".#.#.#.");
  await choose(grid, "Type", "Center");
  await expect(grid.getByRole("spinbutton", { name: "Offset" })).toHaveCount(0);
  await fill(grid, "Count", 2);
  await fill(grid, "Width", 100);
  await fill(grid, "Gutter", 20);
  // 190 to 290 and 310 to 410.
  expect(await across(board, [180, 240, 300, 360, 420], 350)).toBe(".#.#.");
  await choose(grid, "Type", "Right");
  await fill(grid, "Width", 50);
  await fill(grid, "Gutter", 10);
  await fill(grid, "Offset", 20);
  // 370 to 420 and 430 to 480.
  expect(await across(board, [360, 395, 425, 455, 490], 350)).toBe(".#.#.");
});

test("Stretched rows; Rows at the top: the rows where the values put them", async ({ board }) => {
  const f = await frameAt100(board);
  await openGrids(board);
  const grid = await addGrid(board);
  await choose(grid, "Kind", "Rows");
  await fill(grid, "Count", 3);
  await fill(grid, "Gutter", 0);
  await fill(grid, "Margin", 0);
  expect((await gridsOf(board, f))[0]).toMatchObject({ kind: "rows", count: 3, align: "stretch", gutter: 0, margin: 0 });
  expect(await Promise.all([210, 300, 490].map((y) => tinted(board, 300, y)))).toEqual([true, true, true]);
  await choose(grid, "Type", "Top");
  await fill(grid, "Count", 2);
  await fill(grid, "Height", 40);
  await fill(grid, "Gutter", 10);
  await fill(grid, "Offset", 0);
  // 200 to 240 and 250 to 290.
  expect(await Promise.all([220, 245, 270, 300].map((y) => tinted(board, 300, y)))).toEqual([true, false, true, false]);
});

test("Too many columns: cut at the frame's edge, and none outside it", async ({ board }) => {
  await frameAt100(board);
  await openGrids(board);
  const grid = await addGrid(board);
  await choose(grid, "Type", "Left");
  await fill(grid, "Count", 5);
  await fill(grid, "Width", 100);
  await fill(grid, "Offset", 0);
  // 100 to 200, 220 to 320, 340 to 440, 460 to 500; beyond it the board.
  expect(await across(board, [150, 210, 270, 330, 390, 450, 480, 520, 600], 350)).toBe("#.#.#.#..");
});

test("No room: no columns, and a rectangle goes as far as the pointer", async ({ board }) => {
  await draw(board, "f", 100, 200, 200, 500);
  await openGrids(board);
  const grid = await addGrid(board);
  await fill(grid, "Count", 10);
  expect(await across(board, [110, 130, 150, 170, 190], 350)).toBe(".....");
  const r = await draw(board, "r", 130, 300, 150, 320);
  await snapToObjectsOff(board);
  await move(board, 140, 300, 7, 3);
  const moved = await get<Boxed>(board, r);
  expect([moved.x, moved.y]).toEqual([137, 303]);
});

test("Wider frame: the stretched columns fill it, and what it holds stays", async ({ board }) => {
  const f = await frameAt100(board);
  await openGrids(board);
  await fill(await addGrid(board), "Count", 4);
  const r = await draw(board, "r", 150, 300, 180, 330);
  await board.press("v");
  await board.click(300, 199);
  await board.page.keyboard.down("Control");
  await board.drag([[500, 500], [900, 500]]);
  await board.page.keyboard.up("Control");
  expect(await get<Frame>(board, f)).toMatchObject({ x: 100, w: 800 });
  // 120 to 295, 315 to 490, 510 to 685, 705 to 880.
  expect(await across(board, [110, 200, 305, 400, 500, 600, 695, 800, 890], 420)).toBe(".#.#.#.#.");
  expect(await get<Boxed>(board, r)).toMatchObject({ x: 150, y: 300, w: 30, h: 30 });
});

// --- how they look -----------------------------------------------------------------------------

test("Red columns: light red in a column, white in a gutter, nothing outside the frame", async ({ board }) => {
  await frameAt100(board);
  await openGrids(board);
  await addGrid(board);
  await board.frame();
  // Red at 10% over the white of the frame.
  expect(await board.colorAt(125, 350, 0)).toMatch(/^#fce[9ab]e[9ab]$/);
  expect(await board.colorAt(141, 350, 0)).toBe("#ffffff");
  expect(await board.ink(125, 520, 0)).toBe(0);
  expect(await board.ink(90, 350, 0)).toBe(0);
});

test("Hide the columns; Show them again: hidden they neither show nor pull, shown they are back", async ({ board }) => {
  const f = await frameAt100(board);
  await openGrids(board);
  const grid = await addGrid(board);
  await fill(grid, "Count", 4);
  await grid.getByRole("button", { name: "Hide grid" }).click();
  expect((await gridsOf(board, f))[0]).toMatchObject({ count: 4, hidden: true });
  expect(await across(board, [157, 250, 350], 350)).toBe("...");
  const r = await draw(board, "r", 150, 300, 200, 320);
  await snapToObjectsOff(board);
  await move(board, 175, 300, 67, 0);
  expect((await get<Boxed>(board, r)).x).toBe(217);
  await board.click(300, 199);
  await openGrids(board);
  await gridIn(popover(board), 1).getByRole("button", { name: "Show grid" }).click();
  expect((await gridsOf(board, f))[0]).not.toHaveProperty("hidden");
  expect(await across(board, [110, 157, 205, 250], 450)).toBe(".#.#");
});

test("Squares of two sizes: things lie on the smaller", async ({ board }) => {
  await frameAt100(board);
  await openGrids(board);
  await addSquares(board, 40);
  await addSquares(board, 10);
  await board.press("Escape");
  await board.press("r");
  await board.drag([[203, 298], [315, 364]]);
  const r = (await board.objects()).at(-1) as Boxed;
  expect([r.x, r.y, r.x + r.w, r.y + r.h]).toEqual([200, 300, 320, 360]);
});

// --- snapping ----------------------------------------------------------------------------------

test("Move onto a column; The right edge; Columns over squares: edges go onto the columns' edges, before the squares", async ({ board }) => {
  await frameAt100(board);
  await openGrids(board);
  await fill(await addGrid(board), "Count", 4);
  const r = await draw(board, "r", 150, 300, 200, 320);
  await move(board, 175, 300, 67, 0);
  expect((await get<Boxed>(board, r)).x).toBe(215);
  await move(board, 240, 300, 27, 0);
  expect((await get<Boxed>(board, r)).x + 50).toBe(290);
  await board.click(300, 199);
  await openGrids(board);
  await addSquares(board, 10);
  await board.press("Escape");
  await move(board, 265, 300, 213 - 240, 0);
  expect((await get<Boxed>(board, r)).x).toBe(215);
});

test("Draw on the columns: the rectangle's sides are on the columns' edges", async ({ board }) => {
  await frameAt100(board);
  await openGrids(board);
  await fill(await addGrid(board), "Count", 4);
  await board.press("Escape");
  await board.press("r");
  await board.drag([[122, 250], [193, 320]]);
  const r = (await board.objects()).at(-1) as Boxed;
  expect([r.x, r.x + r.w]).toEqual([120, 195]);
});

/** The frame from y 200 to 500 with three rows of 100 and nothing between them: middles at 250, 350, 450. */
async function lanes(board: Board): Promise<void> {
  await frameAt100(board);
  await openGrids(board);
  const grid = await addGrid(board);
  await choose(grid, "Kind", "Rows");
  await fill(grid, "Count", 3);
  await fill(grid, "Gutter", 0);
  await fill(grid, "Margin", 0);
  await board.press("Escape");
}

/** Whether the line that shows a middle runs through (x, y) on the live canvas. */
async function guided(board: Board, x: number, y: number): Promise<boolean> {
  return board.page.evaluate(
    ([px, py]) => {
      const c = [...document.querySelectorAll("canvas")].at(-1)!;
      const r = c.getBoundingClientRect();
      const s = c.width / r.width;
      const d = c.getContext("2d")!.getImageData((px - r.x) * s, (py - r.y - 2) * s, 1, 4 * s).data;
      return [...d.keys()].some((i) => i % 4 === 0 && d[i] > 200 && d[i + 1] < 110 && d[i + 3] > 100);
    },
    [x, y],
  );
}

test("Centre in a row; A neighbour off the middle: the middle goes onto the row's middle, with a line across the frame", async ({ board, page }) => {
  await lanes(board);
  const r = await draw(board, "r", 200, 300, 250, 340);
  await page.keyboard.press("v");
  await page.mouse.move(225, 300);
  await page.mouse.down();
  await page.mouse.move(225, 320);
  await page.mouse.move(225, 334);
  await expect.poll(() => guided(board, 450, 350)).toBe(true);
  await page.mouse.up();
  await expect.poll(() => guided(board, 450, 350)).toBe(false);
  expect((await get<Boxed>(board, r)).y).toBe(330);
  // Its middle at 355, by hand; the next one comes to 351.
  await board.press("Delete");
  await draw(board, "r", 200, 335, 250, 375);
  const next = await draw(board, "r", 350, 300, 400, 340);
  await move(board, 375, 300, 0, 31);
  expect((await get<Boxed>(board, next)).y).toBe(330);
});

test("A line along a lane; Shapes are not drawn to middles: only an arrow's loose ends go onto the row's middle", async ({ board }) => {
  await lanes(board);
  await board.press("a");
  await board.drag([[150, 347], [400, 354]]);
  expect((await board.objects()).at(-1)).toMatchObject({ y1: 350, y2: 350 });
  await board.press("r");
  await board.drag([[200, 220], [260, 253]]);
  const r = (await board.objects()).at(-1) as Boxed;
  expect(r.y + r.h).toBe(253);
});

// --- files and export ------------------------------------------------------------------------

test("Save and open grids: a hidden grid of squares and blue columns come back", async ({ board, page }) => {
  await board.press("g");
  const f = await frameAt100(board);
  await openGrids(board);
  await gridIn(popover(board), 1).getByRole("button", { name: "Hide grid" }).click();
  const columns = await addGrid(board);
  await columns.getByRole("group", { name: "Grid colour" }).getByRole("button", { name: "Blue" }).click();
  await fill(columns, "Count", 4);
  const grids = await gridsOf(board, f);
  const [download] = await Promise.all([page.waitForEvent("download"), page.keyboard.press("Control+s")]);
  const text = await readFile((await download.path())!, "utf8");
  await board.menu("New board");
  await page.getByRole("dialog").getByRole("button", { name: "New board" }).click();
  await expect.poll(() => board.objects()).toEqual([]);
  await openFile(board, "grids.malzeit", text);
  expect(await gridsOf(board, f)).toEqual(grids);
  expect(grids).toMatchObject([{ kind: "squares", hidden: true }, { kind: "columns", count: 4, color: BLUE }]);
});

test("An old frame with a grid: a file of format 10 opens with squares of 40, black at 10%", async ({ board }) => {
  const old = { malzeit: 10, objects: [{ id: "f", type: "frame", x: 100, y: 200, w: 400, h: 300, name: "Login", grid: 40 }] };
  await openFile(board, "old.malzeit", JSON.stringify(old));
  expect(await gridsOf(board, "f")).toEqual([{ kind: "squares", step: 40, color: BLACK, opacity: 0.1 }]);
  // Opening a file shows all of it: the line 40 from the frame's left edge, where the view put it.
  const v = await board.view();
  expect(await lineNear(board, (140 - v.x) * v.zoom, (350 - v.y) * v.zoom)).toBe(true);
});

test("Export a frame with columns: the image has the frame and its name, and no columns", async ({ board, page }) => {
  await frameAt100(board);
  await openGrids(board);
  await addGrid(board);
  await board.press("Escape");
  await board.menu("Export");
  const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("dialog", { name: "Export" }).getByRole("button", { name: "Download SVG" }).click()]);
  const svg = await readFile((await file.path())!, "utf8");
  expect(svg).toContain("Frame 1");
  expect(svg).not.toContain(RED);
});
