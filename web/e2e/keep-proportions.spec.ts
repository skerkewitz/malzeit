// Keep proportions on shapes, images and notes, and Square and Circle in the chooser
// (move-and-resize, shape-tools, images, sticky-notes, inspector, shape-text and board-files
// specs; issue #171). The screenshot is 800 × 600 pixels, pasted at (400, 350) at two screen
// pixels per page pixel: a box from (200, 200) to (600, 500).
import { Board, expect, test, toolbar, type BoardObject } from "./fixtures";
import { openFile, save } from "./files";
import { images, pastePicture } from "./pictures";

async function rect(board: Board, x1: number, y1: number, x2: number, y2: number): Promise<void> {
  await board.press("r");
  await board.drag([[x1, y1], [x2, y2]]);
}

async function draw(board: Board, kind: string, x1: number, y1: number, x2: number, y2: number): Promise<void> {
  await board.chooseShape(kind);
  await board.drag([[x1, y1], [x2, y2]]);
}

/** Selects what is at (x, y) with the select tool. */
async function select(board: Board, x: number, y: number): Promise<void> {
  await board.press("v");
  await board.press("Escape");
  await board.click(x, y);
}

/** Drags the bottom right handle of the selection by (dx, dy). */
async function resize(board: Board, dx: number, dy: number): Promise<void> {
  const box = (await board.selectionBox())!;
  const [x, y] = [box.x2 - 4, box.y2 - 4];
  await board.drag([[x, y], [x + dx, y + dy]]);
}

async function screenshot(board: Board): Promise<void> {
  await pastePicture(board, "screenshot", 800, 600, 400, 350);
  await images(board);
}

const first = async (board: Board): Promise<BoardObject> => (await board.objects())[0]!;
const shape = (board: Board, name: string) => board.style(name);

test.describe("Keep proportions", () => {
  test("A rectangle keeps its proportions: with Keep proportions, a drag to the right alone makes it larger in both directions", async ({ board }) => {
    await rect(board, 200, 200, 400, 300);
    await select(board, 200, 250);
    await (await board.keepProportions()).click();
    expect(await first(board)).toMatchObject({ x: 200, y: 200, w: 200, h: 100, keepRatio: true });
    await resize(board, 100, 0);
    expect(await first(board)).toMatchObject({ x: 200, y: 200, w: 300, h: 150 });
  });

  test("A selection with a square: one square that keeps its proportions makes the whole selection keep them", async ({ board }) => {
    await draw(board, "Square", 200, 200, 300, 300);
    await draw(board, "Rectangle", 350, 200, 550, 300);
    await board.press("v");
    await board.press("Control+a");
    await resize(board, 175, 0);
    const [square, other] = await board.objects();
    expect(square.w).toBeCloseTo(square.h as number, 3);
    expect((other.w as number) / (other.h as number)).toBeCloseTo(2, 3);
    expect(square.w).toBeCloseTo(150, 0);
  });
});

test.describe("Square and Circle", () => {
  test("Draw a circle: equal sides without Shift, and a resize to the right alone keeps it a circle", async ({ board }) => {
    await draw(board, "Circle", 200, 200, 320, 280);
    expect(await first(board)).toMatchObject({ shape: "ellipse", x: 200, y: 200, w: 120, h: 120, keepRatio: true });
    await select(board, 200, 260);
    await resize(board, 60, 0);
    expect(await first(board)).toMatchObject({ w: 180, h: 180 });
  });

  test("Draw a square: a rectangle with sharp corners that keeps its proportions", async ({ board }) => {
    await draw(board, "Square", 200, 200, 280, 320);
    const square = await first(board);
    expect(square).toMatchObject({ shape: "rect", w: 120, h: 120, keepRatio: true });
    expect(square).not.toHaveProperty("radius");
  });

  test("Rectangle to square: the shorter side about the centre, the text stays, and the rectangle switches it off", async ({ board }) => {
    await rect(board, 200, 200, 400, 300);
    await board.press("v");
    await board.page.mouse.dblclick(300, 250);
    await board.page.keyboard.type("ok?");
    await board.press("Escape");
    await select(board, 200, 250);
    await (await shape(board, "Square")).click();
    expect(await first(board)).toMatchObject({ shape: "rect", x: 250, y: 200, w: 100, h: 100, text: "ok?", keepRatio: true });
    await expect(await board.keepProportions()).toHaveAttribute("aria-pressed", "true");
    await (await shape(board, "Rectangle")).click();
    const back = await first(board);
    expect(back).toMatchObject({ w: 100, h: 100 });
    expect(back).not.toHaveProperty("keepRatio");
    await expect(await shape(board, "Rectangle")).toHaveAttribute("aria-pressed", "true");
  });

  test("A circle shows as a circle: Circle is chosen while it keeps its proportions, the ellipse after", async ({ board }) => {
    await draw(board, "Circle", 200, 200, 300, 300);
    await select(board, 200, 250);
    await expect(await shape(board, "Circle")).toHaveAttribute("aria-pressed", "true");
    expect(await board.tip(board.quickBar().getByRole("button", { name: "Shape" }))).toBe("Shape Circle");
    await (await board.keepProportions()).click();
    await expect(await shape(board, "Ellipse")).toHaveAttribute("aria-pressed", "true");
  });
});

test.describe("Images and notes", () => {
  test("A pasted screenshot keeps its proportions; A pasted image: the box keeps the picture's proportions without Shift", async ({ board }) => {
    await screenshot(board);
    await expect(await board.keepProportions()).toHaveAttribute("aria-pressed", "true");
    await resize(board, -200, -200);
    expect((await images(board))[0]).toMatchObject({ x: 200, y: 200, w: 200, h: 150, keepRatio: true });
  });

  test("A flat box for a screenshot: with Keep proportions off, the box takes any proportions and Fill shows its middle", async ({ board }) => {
    await screenshot(board);
    await (await board.keepProportions()).click();
    await resize(board, 0, -250);
    const [image] = await images(board);
    expect(image).toMatchObject({ x: 200, y: 200, w: 400, h: 50 });
    expect(image).not.toHaveProperty("fit");
  });

  test("Crop keeps the window's proportions: in Crop the box keeps its proportions, and the picture stays", async ({ board }) => {
    await screenshot(board);
    await board.inspector().getByRole("group", { name: "Mode" }).getByRole("button", { name: "Crop", exact: true }).click();
    await board.press("Enter");
    await resize(board, -200, -150);
    expect((await images(board))[0]).toMatchObject({ x: 200, y: 200, w: 200, h: 150, fit: "crop", crop: { x: 0, y: 0, w: 400, h: 300 } });
  });

  test("A square note stays square: a note with Keep proportions grows in both directions", async ({ board }) => {
    await board.press("n");
    await board.click(400, 400);
    await board.page.keyboard.type("hi");
    await board.press("Escape");
    await select(board, 350, 350);
    expect(await first(board)).not.toHaveProperty("keepRatio");
    await (await board.keepProportions()).click();
    await resize(board, 100, 0);
    expect(await first(board)).toMatchObject({ type: "note", x: 300, y: 300, w: 300, h: 300, keepRatio: true });
  });
});

test.describe("Keep proportions in the inspector", () => {
  test("Keep proportions for two objects: a rectangle and a note keep them, the stroke stays as it is, and Ctrl+Z undoes it", async ({ board }) => {
    await board.press("p");
    await board.drag([[600, 500], [700, 550], [650, 600]]);
    await rect(board, 100, 200, 300, 300);
    await board.press("n");
    await board.click(500, 250);
    await board.press("Escape");
    await board.press("v");
    await board.press("Control+a");
    const before = await board.objects();
    await (await board.keepProportions()).click();
    const after = await board.objects();
    expect(after.map((o) => o.keepRatio ?? false)).toEqual([false, true, true]);
    expect(after.map(({ w, h }) => [w, h])).toEqual(before.map(({ w, h }) => [w, h]));
    await board.press("Control+z");
    expect(await board.objects()).toEqual(before);
  });

  test("Mixed: a square and a rectangle show a mixed lock, and a click makes both keep their proportions", async ({ board }) => {
    await draw(board, "Square", 200, 200, 300, 300);
    await draw(board, "Rectangle", 350, 200, 550, 300);
    await board.press("v");
    await board.press("Control+a");
    await expect(await board.keepProportions()).toHaveAttribute("aria-pressed", "mixed");
    await (await board.keepProportions()).click();
    expect((await board.objects()).map((o) => o.keepRatio)).toEqual([true, true]);
  });
});

test("A growing circle: text that grows makes a circle larger in both directions", async ({ board }) => {
  await draw(board, "Circle", 300, 200, 400, 300);
  await select(board, 300, 250);
  await (await board.style("Grow")).click();
  await board.page.mouse.dblclick(350, 250);
  await board.page.keyboard.type("word ".repeat(40).trim());
  await board.press("Escape");
  const circle = await first(board);
  expect(circle.h as number).toBeGreaterThan(100);
  expect(circle.w).toBeCloseTo(circle.h as number, 3);
  expect(circle).toMatchObject({ x: 300, y: 200 });
});

test("Kept proportions come back: a circle, a screenshot and a note keep their proportions after opening the file", async ({ board, browser, baseURL }) => {
  await draw(board, "Circle", 100, 600, 200, 700);
  await screenshot(board);
  await board.press("n");
  await board.click(800, 650);
  await board.press("Escape");
  await select(board, 750, 600);
  await (await board.keepProportions()).click();
  const objects = await board.objects();
  expect(objects.map((o) => o.keepRatio)).toEqual([true, true, true]);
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
