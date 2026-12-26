// Escape during a drag (giving-up spec, issue #390): each kind of drag is made, seen to change something, and given up.
import { type Board, type BoardObject, expect, test } from "./fixtures";
import { images, pastePicture } from "./pictures";
import { addDiagram, sourceEditor, sourceText } from "./sources";
import { leaveZen, zen } from "./zen";

type Point = [number, number];

const state = async (board: Board) => ({ objects: await board.objects(), selection: await board.selection(), view: await board.view(), changes: await board.boardChanges() });

/** Presses at the first of `points` and moves through the others, without a release. */
async function hold(board: Board, ...points: Point[]): Promise<void> {
  const { mouse } = board.page;
  await mouse.move(...points[0]);
  await mouse.down();
  for (const p of points.slice(1)) await mouse.move(...p, { steps: 3 });
  await board.frame();
}

/** Moves on with the button held and lets go. */
async function letGo(board: Board): Promise<void> {
  await board.page.mouse.move(850, 650, { steps: 3 });
  await board.page.mouse.up();
  await board.frame();
}

/** Drags through `points` and gives that up: everything is as before at once, and stays so. With `shows` the
 * drag had changed the board on screen. */
async function giveUp(board: Board, points: Point[], shows = true): Promise<void> {
  const before = await state(board);
  await hold(board, ...points);
  if (shows) expect(await board.objects()).not.toEqual(before.objects);
  await board.press("Escape");
  expect(await state(board)).toEqual(before);
  await letGo(board);
  expect(await state(board)).toEqual(before);
}

const last = async (board: Board): Promise<BoardObject> => (await board.objects()).at(-1)!;

test.describe("with the tool not kept", () => {
  test.use({ keepTool: false });

  for (const [key, tool] of [["r", "Shape"], ["l", "Line"], ["a", "Arrow"], ["f", "Frame"]] as const) {
    test(`Give up drawing: ${tool} adds nothing, stays active, and draws with the next drag`, async ({ board }) => {
      await board.press(key);
      const active = await board.tool();
      await giveUp(board, [[300, 300], [500, 450]], false);
      expect(await board.ink(400, 300, 3)).toBe(0);
      expect(await board.tool()).toBe(active);
      await expect(board.history("Undo")).toBeDisabled();
      await board.drag([[300, 300], [500, 450]]);
      expect(await board.objects()).toHaveLength(1);
      expect(await board.tool()).toBe("Select");
    });
  }

  test("Give up placing a note: nothing opens, for a text neither", async ({ board }) => {
    for (const key of ["n", "t"]) {
      await board.press(key);
      const active = await board.tool();
      await giveUp(board, [[300, 300], [320, 320]], false);
      await expect(board.page.locator("textarea")).toHaveCount(0);
      expect(await board.tool()).toBe(active);
    }
  });
});

test("Give up moving: the rectangle and the arrow stuck to it go back, and the note is selected again", async ({ board }) => {
  await board.press("r");
  await board.drag([[300, 300], [400, 400]]);
  await board.press("a");
  await board.drag([[600, 350], [400, 350]]);
  await board.press("n");
  await board.click(700, 550);
  await board.press("Escape");
  await board.press("v");
  await board.click(700, 550);
  expect(await board.selection()).toHaveLength(1);
  await giveUp(board, [[300, 320], [250, 500]]);
  // The next press starts anew.
  await board.drag([[300, 320], [250, 500]]);
  expect((await board.objects())[0]).toMatchObject({ x: 250, y: 480 });
});

test("Give up reshaping: the corner of a rectangle", async ({ board }) => {
  await board.press("r");
  await board.drag([[300, 300], [400, 400]]);
  await board.press("v");
  await board.click(300, 350);
  await giveUp(board, [[404, 404], [500, 480]]);
});

test("Give up reshaping: the end of a line, a new control point, one that is there, and the text", async ({ board }) => {
  await board.press("l");
  await board.drag([[300, 500], [700, 500]]);
  await board.press("v");
  await board.click(400, 500);
  await giveUp(board, [[700, 500], [650, 300]]);
  await giveUp(board, [[500, 500], [500, 580]]);
  await board.drag([[500, 500], [500, 580]]);
  await giveUp(board, [[500, 580], [450, 420]]);
  await board.press("Control+z");
  await board.page.mouse.dblclick(420, 500);
  await board.page.keyboard.type("reads");
  await board.press("Escape");
  const { x, y, w, h } = (await board.connectorLabels((await last(board)).id))[0].box;
  await giveUp(board, [[x + w / 2, y + h / 2], [x + w / 2 + 90, y + h / 2]]);
});

test("Give up reshaping: a stuck arrow bent by its body, and a segment of an elbow", async ({ board }) => {
  await board.press("r");
  await board.drag([[600, 300], [700, 400]]);
  await board.press("a");
  await board.drag([[300, 350], [600, 350]]);
  await board.press("v");
  await board.click(400, 350);
  await giveUp(board, [[400, 350], [420, 450]]);
  await board.press("a");
  await board.toolRow("Connector choices").getByRole("button", { name: "Elbow", exact: true }).click();
  await board.drag([[200, 500], [500, 650]]);
  await board.press("v");
  await board.click(230, 500);
  expect(await last(board)).toMatchObject({ route: "elbow" });
  await giveUp(board, [[350, 575], [420, 575]]);
});

test("Give up reshaping: the side of a text, and a corner of a polygon", async ({ board }) => {
  await board.press("t");
  await board.click(200, 300);
  await board.page.keyboard.type("The quick brown fox jumps");
  await board.press("Escape");
  await board.press("v");
  await board.click(250, 315);
  const frame = (await board.selectionBox())!;
  const middle = (frame.y1 + frame.y2) / 2;
  await giveUp(board, [[frame.x2 - 4, middle], [frame.x2 - 120, middle]]);
  await board.chooseShape("Polygon");
  for (const [x, y] of [[300, 600], [400, 450], [500, 600]]) await board.click(x, y);
  await board.press("Enter");
  await board.press("v");
  await board.click(350, 525);
  await giveUp(board, [[400, 450], [600, 420]]);
});

test("Give up selecting: a box, a lasso, and a click with Shift leave the selection as it was", async ({ board, page }) => {
  await board.press("r");
  await board.drag([[200, 300], [300, 400]]);
  await board.press("n");
  await board.click(600, 350);
  await board.press("Escape");
  await board.press("v");
  await board.click(200, 350);
  const selected = await board.selection();
  expect(selected).toHaveLength(1);
  const around: Point[] = [[450, 200], [750, 200], [750, 500], [450, 500]];
  await giveUp(board, [around[0], around[2]], false);
  await page.keyboard.down("Alt");
  await giveUp(board, around, false);
  await page.keyboard.up("Alt");
  await page.keyboard.down("Shift");
  await giveUp(board, [[600, 350]], false);
  await page.keyboard.up("Shift");
  // The Lasso tool stays, also with nothing picked by it.
  await board.press("s");
  await giveUp(board, around, false);
  expect(await board.tool()).toBe("Lasso");
  expect(await board.selection()).toEqual(selected);
});

test("Give up an arrow from a connect dot: no arrow and no menu, over an object and over the empty board", async ({ board, page }) => {
  await board.press("r");
  await board.drag([[200, 300], [300, 400]]);
  await board.drag([[600, 300], [700, 400]]);
  await board.press("v");
  await board.click(200, 350);
  await giveUp(board, [[318, 350], [600, 350]], false);
  await giveUp(board, [[318, 350], [450, 500]], false);
  await expect(page.getByRole("menu")).toHaveCount(0);
  // A press on the dot alone.
  await giveUp(board, [[318, 350]], false);
});

test("Hold Escape down: the selection stays until the next press of it", async ({ board, page }) => {
  await board.press("r");
  await board.drag([[300, 300], [400, 400]]);
  await board.press("v");
  await board.click(300, 350);
  await hold(board, [300, 350], [350, 450]);
  await page.keyboard.down("Escape");
  await page.keyboard.down("Escape");
  await page.mouse.up();
  await page.keyboard.down("Escape");
  await board.frame();
  expect(await board.selection()).toHaveLength(1);
  await page.keyboard.up("Escape");
  await board.press("Escape");
  expect(await board.selection()).toEqual([]);
});

test("Give up after writing: the note keeps its text and is closed", async ({ board, page }) => {
  await board.press("r");
  await board.drag([[300, 300], [400, 400]]);
  await board.press("n");
  await board.click(700, 500);
  await board.press("Escape");
  await board.press("v");
  await page.mouse.dblclick(700, 500);
  await page.keyboard.type("API");
  await hold(board, [300, 350], [350, 450]);
  await board.press("Escape");
  await letGo(board);
  await expect(board.noteField()).toHaveCount(0);
  expect(await board.objects()).toMatchObject([{ x: 300, y: 300 }, { type: "note", text: "API" }]);
  expect(await board.selection()).toEqual([]);
});

test("Give up beside the source editor: the diagram goes back with what was typed, and the editor stays open", async ({ board, page }) => {
  const id = await addDiagram(board, 300, 400);
  await page.mouse.dblclick(300, 400);
  await expect(sourceText(page)).toBeFocused();
  await sourceText(page).fill("flowchart LR\n  A --> B\n  B --> C");
  const source = async () => (await board.objects()).find((o) => o.id === id)!.source;
  await expect.poll(source).toContain("B --> C");
  await expect.poll(() => page.evaluate((id) => (window as unknown as { malzeit: { diagramSettled(id: string): boolean } }).malzeit.diagramSettled(id), id)).toBe(true);
  await board.frame();
  await giveUp(board, [[300, 400], [330, 480]]);
  await expect(sourceEditor(page)).toBeVisible();
  expect(await source()).toContain("B --> C");
});

test("Give up a stroke: it is dropped and not recognised", async ({ board }) => {
  await board.press("p");
  await board.button("Recognise shapes").click();
  await giveUp(board, [[300, 300], [600, 300]], false);
  expect(await board.ink(450, 300, 3)).toBe(0);
  await expect(board.history("Undo")).toBeDisabled();
  await board.drag([[300, 300], [600, 300]]);
  expect(await board.objects()).toMatchObject([{ type: "connector" }]);
});

test("Give up erasing: the strokes come back in their order", async ({ board }) => {
  for (const x of [300, 400, 500]) await board.drag([[x, 200], [x, 400]]);
  await board.press("e");
  await giveUp(board, [[250, 300], [450, 300]]);
  expect(await board.ink(300, 250, 2)).toBeGreaterThan(100);
  expect(await board.objects()).toHaveLength(3);
});

test("No step for a drag given up: what could be undone and redone is as before", async ({ board }) => {
  await board.press("r");
  await board.drag([[300, 300], [400, 400]]);
  await board.drag([[500, 300], [600, 400]]);
  await board.press("Control+z");
  await board.press("v");
  await giveUp(board, [[300, 350], [200, 500]]);
  await board.press("Control+y");
  expect(await board.objects()).toMatchObject([{ x: 300 }, { x: 500 }]);
  await board.press("Control+z");
  await board.press("Control+z");
  expect(await board.objects()).toEqual([]);
  await expect(board.history("Undo")).toBeDisabled();
});

test("Give up panning: with the middle button and with Space, the view goes back", async ({ board, page }) => {
  const before = await board.view();
  for (const space of [false, true]) {
    const button = space ? "left" : "middle";
    await page.mouse.move(300, 300);
    if (space) await page.keyboard.down("Space");
    await page.mouse.down({ button });
    await page.mouse.move(400, 350, { steps: 3 });
    expect((await board.view()).x).toBe(before.x - 100);
    await board.press("Escape");
    expect(await board.view()).toEqual(before);
    await page.mouse.move(500, 500, { steps: 3 });
    await page.mouse.up({ button });
    if (space) await page.keyboard.up("Space");
    expect(await board.view()).toEqual(before);
  }
  expect(await board.objects()).toEqual([]);
});

test("Give up a drag with zooming: the zoom goes back too", async ({ board, page }) => {
  const before = await board.view();
  await board.press("r");
  await hold(board, [300, 300], [400, 400]);
  await page.mouse.wheel(0, -200);
  await expect.poll(async () => (await board.view()).zoom).toBeGreaterThan(1);
  await board.press("Escape");
  expect(await board.view()).toEqual(before);
  await letGo(board);
  expect(await board.objects()).toEqual([]);
});

test("Give up one corner: the polygon keeps the two it had and goes on", async ({ board }) => {
  await board.chooseShape("Polygon");
  await board.click(300, 500);
  await board.click(400, 300);
  await hold(board, [600, 300], [650, 320]);
  await board.press("Escape");
  await board.page.mouse.up();
  await board.click(500, 500);
  await board.press("Enter");
  expect(await board.objects()).toMatchObject([{ shape: "polygon", x: 300, y: 300, w: 200, h: 200, corners: [[0, 1], [0.5, 0], [1, 1]] }]);
});

test("with an arrow stuck to the image: it follows the box that stays, and Ctrl+Z takes all of cropping back @regression", async ({ board, page }) => {
  await pastePicture(board, "screenshot", 800, 600, 400, 350);
  await images(board);
  await board.press("a");
  await board.drag([[800, 350], [600, 350]]);
  await board.press("v");
  const before = await board.objects();
  await page.mouse.dblclick(400, 350);
  await board.drag([[604, 504], [554, 454]]);
  const once = await board.objects();
  expect(once[1].x2).not.toBe(before[1].x2);
  await giveUp(board, [[554, 454], [454, 404]]);
  await board.press("Escape");
  expect(await board.objects()).toEqual(once);
  await board.press("Control+z");
  expect(await board.objects()).toEqual(before);
  await board.press("Control+y");
  expect(await board.objects()).toEqual(once);
});

test("Give up a drag while cropping: the drag before it stays, and the second Escape ends cropping", async ({ board, page }) => {
  await pastePicture(board, "screenshot", 800, 600, 400, 350);
  await images(board);
  await page.mouse.dblclick(400, 350);
  await board.drag([[400, 350], [350, 320]]);
  const once = await board.objects();
  await giveUp(board, [[350, 320], [420, 400]]);
  await expect(page.getByText("finish cropping")).toBeVisible();
  // The box as well.
  await giveUp(board, [[604, 504], [500, 450]]);
  await board.press("Escape");
  await expect(page.getByText("finish cropping")).toHaveCount(0);
  expect(await board.objects()).toEqual(once);
  await board.press("Control+z");
  expect((await board.objects())[0]).not.toHaveProperty("crop");
});

test("Give up panning in Zen Mode: the view goes back, and the next Escape leaves Zen Mode", async ({ board, page }) => {
  await zen(board);
  await page.mouse.move(600, 400);
  await page.mouse.down({ button: "middle" });
  await page.mouse.move(700, 450, { steps: 3 });
  await board.frame();
  expect((await board.view()).x).toBe(-100);
  await board.press("Escape");
  await page.mouse.up({ button: "middle" });
  expect((await board.view()).x).toBe(0);
  await expect(leaveZen(page)).toBeVisible();
  // The left button, after K.
  await board.press("k");
  const before = await board.view();
  await hold(board, [600, 400], [700, 450]);
  expect((await board.view()).x).toBe(before.x - 100);
  await page.keyboard.down("Escape");
  await page.keyboard.down("Escape");
  await page.keyboard.up("Escape");
  await expect.poll(() => board.view()).toEqual(before);
  await letGo(board);
  expect(await board.view()).toEqual(before);
  await expect(leaveZen(page)).toBeVisible();
  await board.press("Escape");
  await expect(leaveZen(page)).toHaveCount(0);
  expect(await board.view()).toEqual(before);
});

test("a drag and Zen Mode: Z does nothing during a drag, Escape gives it up without Zen Mode, and Zen Mode on and off leaves the board @regression", async ({ board, page }) => {
  await board.press("r");
  await board.drag([[300, 300], [400, 400]]);
  await board.press("v");
  await board.click(300, 350);
  const before = await state(board);
  await hold(board, [300, 350], [350, 450]);
  await board.press("z");
  await expect(leaveZen(page)).toHaveCount(0);
  expect((await board.objects())[0].x).toBe(350);
  await board.press("Escape");
  expect(await state(board)).toEqual(before);
  await expect(leaveZen(page)).toHaveCount(0);
  // With the button still held.
  await zen(board);
  await letGo(board);
  // Z does nothing while a trail is drawn either.
  await hold(board, [600, 400], [700, 450]);
  await board.press("z");
  await expect(leaveZen(page)).toBeVisible();
  await board.press("Escape");
  await letGo(board);
  await board.press("z");
  await expect(leaveZen(page)).toHaveCount(0);
  const { selection, ...rest } = before;
  expect(await state(board)).toEqual({ ...rest, selection: [] });
  expect(selection).toHaveLength(1);
  await board.drag([[300, 350], [350, 450]]);
  expect((await board.objects())[0]).toMatchObject({ x: 350, y: 400 });
});
