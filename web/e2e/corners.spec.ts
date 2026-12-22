// The corners of rectangles: "Corner radius", "The radius when resizing", "Too large a radius",
// the rounded box and the chooser in shape-tools, the corners in the inspector and the quick bar,
// and corners in a file (board-files).
import { Board, expect, test, toolbar, type BoardObject } from "./fixtures";
import { openFile, save } from "./files";

async function rect(board: Board, x1: number, y1: number, x2: number, y2: number): Promise<void> {
  await board.press("r");
  await board.drag([[x1, y1], [x2, y2]]);
}

/** Selects what is at (x, y) with the select tool. */
async function select(board: Board, x: number, y: number): Promise<void> {
  await board.press("v");
  await board.press("Escape");
  await board.click(x, y);
}

/** Types `value` into the inspector's number field `name` and takes it with Enter. */
async function type(board: Board, name: string, value: number): Promise<void> {
  const field = board.inspector().getByRole("spinbutton", { name, exact: true });
  await field.fill(String(value));
  await field.press("Enter");
  await board.frame();
}

/** The quick bar's buttons, by name. */
async function buttons(board: Board): Promise<string[]> {
  return board.quickBar().getByRole("button").evaluateAll((els) => els.map((el) => el.getAttribute("aria-label") ?? ""));
}

const first = async (board: Board): Promise<BoardObject> => (await board.objects())[0]!;

test("A rounded box is a rectangle: the rounded box draws a rectangle with a radius of 16", async ({ board }) => {
  await board.chooseShape("Rounded box");
  await board.drag([[200, 200], [500, 260]]);
  expect(await first(board)).toMatchObject({ type: "shape", shape: "rect", x: 200, y: 200, w: 300, h: 60, radius: 16 });
  // The corner of the box is left out; the middle of the top edge is drawn.
  expect(await board.ink(201, 201, 1)).toBe(0);
  expect(await board.ink(350, 200)).toBeGreaterThan(100);
});

test("One radius; A rectangle with a radius shows as a rounded box: a radius of 20 rounds all four corners", async ({ board }) => {
  await rect(board, 200, 200, 400, 300);
  await select(board, 200, 250);
  await expect(board.style("Rectangle")).toHaveAttribute("aria-pressed", "true");
  await type(board, "Corner radius", 20);
  expect(await first(board)).toMatchObject({ shape: "rect", radius: 20 });
  await expect(board.style("Rounded box")).toHaveAttribute("aria-pressed", "true");
  await expect(board.inspector().getByRole("spinbutton", { name: "Corner radius" })).toHaveValue("20");
  await board.press("Escape");
  // On a quarter circle of 20 at every corner, at 45 degrees: 20 - 20 / sqrt(2), about 5.9, in.
  for (const [x, y] of [[205.9, 205.9], [394.1, 205.9], [394.1, 294.1], [205.9, 294.1]] as const) expect(await board.ink(x, y, 1), `${x}, ${y}`).toBeGreaterThan(100);
  expect(await board.ink(201, 201, 1)).toBe(0);
});

test("Each corner; One corner: the four fields set each corner, and the field for all says Mixed", async ({ board }) => {
  await rect(board, 200, 200, 400, 300);
  await select(board, 200, 250);
  await type(board, "Corner radius", 12);
  await board.style("Each corner").click();
  await type(board, "Top left radius", 0);
  expect(await first(board)).toMatchObject({ radius: [0, 12, 12, 12] });
  await expect(board.inspector().getByRole("spinbutton", { name: "Corner radius" })).toHaveValue("");
  await expect(board.inspector().getByRole("spinbutton", { name: "Corner radius" })).toHaveAttribute("placeholder", "Mixed");
  await type(board, "Top right radius", 30);
  await type(board, "Bottom right radius", 0);
  await type(board, "Bottom left radius", 30);
  expect(await first(board)).toMatchObject({ radius: [0, 30, 0, 30] });
  // Sharp at the top left and bottom right, round at the other two.
  await board.press("Escape");
  expect(await board.ink(201, 201, 1)).toBeGreaterThan(100);
  expect(await board.ink(399, 299, 1)).toBeGreaterThan(100);
  expect(await board.ink(399, 201, 1)).toBe(0);
  expect(await board.ink(201, 299, 1)).toBe(0);
});

test("Radius for two rectangles: a typed radius changes the rectangles, not the ellipse, and is undone", async ({ board }) => {
  await rect(board, 100, 200, 250, 300);
  await rect(board, 300, 200, 450, 300);
  await board.press("o");
  await board.drag([[500, 200], [650, 300]]);
  await board.press("v");
  await board.press("Control+a");
  await type(board, "Corner radius", 12);
  const [a, b, e] = await board.objects();
  expect(a).toMatchObject({ radius: 12 });
  expect(b).toMatchObject({ radius: 12 });
  expect(e).not.toHaveProperty("radius");
  await board.press("Escape");
  await board.press("Control+z");
  for (const o of await board.objects()) expect(o).not.toHaveProperty("radius");
});

test("Ellipse to rounded box: it becomes a filled rectangle with 16, and the rectangle makes it sharp", async ({ board }) => {
  await board.press("o");
  await board.style("Light blue").click();
  await board.drag([[200, 200], [400, 300]]);
  await select(board, 300, 250);
  await board.style("Rounded box").click();
  expect(await first(board)).toMatchObject({ shape: "rect", fill: "#d0ebff", radius: 16 });
  await board.style("Rectangle").click();
  const sharp = await first(board);
  expect(sharp).toMatchObject({ shape: "rect", fill: "#d0ebff" });
  expect(sharp).not.toHaveProperty("radius");
});

test("Resize a rounded box: twice as large, its radius is still 16", async ({ board }) => {
  await board.chooseShape("Rounded box");
  await board.drag([[200, 200], [400, 300]]);
  await select(board, 300, 200);
  const box = await board.selectionBox();
  const [x, y] = [box!.x2 - 4, box!.y2 - 4];
  await board.drag([[x, y], [x + 200, y + 100]]);
  expect(await first(board)).toMatchObject({ x: 200, y: 200, w: 400, h: 200, radius: 16 });
});

test("A pill; A pill from the quick bar: Pill makes half circles of the ends", async ({ board, page }) => {
  await rect(board, 200, 300, 400, 360);
  await select(board, 300, 300);
  expect(await buttons(board)).toContain("Corners");
  expect(await board.tip(board.quickBar().getByRole("button", { name: "Corners" }))).toBe("Corners None");
  await board.quickBar().getByRole("button", { name: "Corners" }).click();
  await page.getByRole("menu", { name: "Corners" }).getByRole("menuitemradio", { name: "Pill" }).click();
  await expect(page.getByRole("menu", { name: "Corners" })).toHaveCount(0);
  expect(await first(board)).toMatchObject({ radius: 9999 });
  expect(await board.tip(board.quickBar().getByRole("button", { name: "Corners" }))).toBe("Corners Pill");
  expect(await board.tip(board.quickBar().getByRole("button", { name: "Shape" }))).toBe("Shape Rounded box");
  await board.press("Escape");
  // Half circles of radius 30: the middle of each end is drawn, the corners of the box are not,
  // nor the point 10 in from them along the top.
  expect(await board.ink(200, 330)).toBeGreaterThan(100);
  expect(await board.ink(400, 330)).toBeGreaterThan(100);
  for (const [x, y] of [[202, 302], [210, 301], [398, 358]] as const) expect(await board.ink(x, y, 1), `${x}, ${y}`).toBe(0);
});

test("Room again: a radius too large for a small rectangle comes back when it is larger", async ({ board }) => {
  await rect(board, 200, 200, 240, 240);
  await select(board, 200, 220);
  await type(board, "Corner radius", 30);
  // Drawn with 20: at 45 degrees 20 - 20 / sqrt(2), about 5.9, in.
  await board.press("Escape");
  expect(await board.ink(205.9, 205.9, 1)).toBeGreaterThan(100);
  await select(board, 220, 200);
  const box = await board.selectionBox();
  const [x, y] = [box!.x2 - 4, box!.y2 - 4];
  await board.drag([[x, y], [x + 160, y + 160]]);
  expect(await first(board)).toMatchObject({ w: 200, h: 200, radius: 30 });
  // Drawn with 30: about 8.8 in.
  await board.press("Escape");
  expect(await board.ink(208.8, 208.8, 1)).toBeGreaterThan(100);
  expect(await board.ink(203, 203, 1)).toBe(0);
});

test("Corners and other shapes: a rectangle and a diamond have no corners in the quick bar", async ({ board }) => {
  await rect(board, 200, 300, 300, 400);
  await board.chooseShape("Diamond");
  await board.drag([[500, 300], [600, 400]]);
  await board.press("v");
  await board.press("Control+a");
  const names = await buttons(board);
  expect(names).toContain("Shape");
  expect(names).toContain("Fill");
  expect(names).not.toContain("Corners");
});

test("Corners come back: a rectangle round only at the top right opens with the same corners", async ({ board, browser, baseURL }) => {
  await rect(board, 200, 200, 400, 300);
  await select(board, 200, 250);
  await board.style("Each corner").click();
  await type(board, "Top right radius", 30);
  const objects = await board.objects();
  expect(objects[0]).toMatchObject({ radius: [0, 30, 0, 0] });
  const { name, data } = await save(board);
  expect(data.objects).toEqual(objects);
  const context = await browser.newContext({ baseURL: baseURL! });
  const other = new Board(await context.newPage());
  await other.page.goto("/?test");
  await expect(toolbar(other.page)).toBeVisible();
  await openFile(other, name, JSON.stringify(data));
  expect(await other.objects()).toEqual(objects);
  await context.close();
});
