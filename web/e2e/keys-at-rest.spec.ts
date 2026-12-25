// Shift and Ctrl that go down or up during a drag while the pointer rests: the board shows at once what a release would
// leave (layout, "Place freely"; move-and-resize, connect-from-dots, connector-text and drawing-style on what each key
// does). tests/key-hints.test.ts makes the same comparison for every drag without the browser.
import { fingersOn } from "./fingers";
import { type Board, type BoardObject, expect, test } from "./fixtures";

type Points = [number, number][];
type Boxed = BoardObject & { x: number; y: number; w: number; h: number };

/** Two rectangles from (200, 200) to (320, 260) and from (400, 450) to (480, 500), the second one selected. */
async function rects(board: Board): Promise<void> {
  await board.press("r");
  await board.drag([[200, 200], [320, 260]]);
  await board.drag([[400, 450], [480, 500]]);
  await board.press("v");
  await board.click(400, 470);
  expect(await board.selection()).toHaveLength(1);
}

/** The object drawn last as it is now, during a drag too. */
const last = async (board: Board) => (await board.objects()).at(-1)! as Boxed & Record<string, unknown>;

async function press(board: Board, points: Points): Promise<void> {
  const { mouse } = board.page;
  await mouse.move(...points[0]);
  await mouse.down();
  for (const p of points.slice(1)) await mouse.move(...p, { steps: 4 });
  await board.frame();
}

/** Drags through `points` and changes `key` twice while the pointer rests at the last. Gives the object without the key and
 * with it, which is what the release leaves; one undo takes back the whole drag. */
async function changedAtRest(board: Board, points: Points, key: "Shift" | "Control"): Promise<{ without: Boxed; held: Boxed }> {
  const { keyboard, mouse } = board.page;
  const before = await board.objects();
  await press(board, points);
  const without = await last(board);
  await keyboard.down(key);
  const held = await last(board);
  expect(held).not.toEqual(without);
  await keyboard.up(key);
  expect(await last(board)).toEqual(without);
  await keyboard.down(key);
  await mouse.up();
  await keyboard.up(key);
  expect(await last(board)).toEqual(held);
  await board.press("Control+z");
  expect(await board.objects()).toEqual(before);
  return { without, held };
}

test("Ctrl while a rectangle moves takes effect at rest", { tag: "@regression" }, async ({ board }) => {
  await rects(board);
  const { without, held } = await changedAtRest(board, [[400, 470], [204, 482]], "Control");
  expect(without.x).toBe(200);
  expect(held.x).toBe(204);
});

test("Ctrl and Shift while a rectangle is resized take effect at rest", { tag: "@regression" }, async ({ board }) => {
  await rects(board);
  const { x1, x2, y2 } = (await board.selectionBox())!;
  // The bottom left corner, to 4 pixels from the right edge of the other rectangle.
  const { without, held } = await changedAtRest(board, [[x1 + 4, y2 - 4], [x1 + 4 - 84, y2 + 36]], "Control");
  expect([without.x, held.x]).toEqual([320, 316]);
  const corner: [number, number] = [x2 - 4, y2 - 4];
  const even = await changedAtRest(board, [corner, [corner[0] + 80, corner[1]]], "Shift");
  expect(even.without).toMatchObject({ w: 160, h: 50 });
  expect(even.held).toMatchObject({ w: 160, h: 100 });
});

test("Ctrl while the side of a text is dragged takes effect at rest", { tag: "@regression" }, async ({ board }) => {
  await board.press("r");
  await board.drag([[100, 400], [400, 500]]);
  await board.press("t");
  await board.click(100, 200);
  await board.textField().fill("The quick brown fox jumps over the lazy dog and runs away");
  await board.press("Escape");
  await board.press("v");
  await board.click(150, 215);
  const f = (await board.selectionBox())!;
  const [right, y] = [f.x2 - 4, (f.y1 + f.y2) / 2];
  const { without, held } = await changedAtRest(board, [[right, y], [right + 396 - (f.x2 - 8), y]], "Control");
  expect(without.w).toBeCloseTo(300, 5);
  expect(held.w).toBeCloseTo(296, 0);
});

test("Ctrl while a corner of a polygon is dragged takes effect at rest", { tag: "@regression" }, async ({ board }) => {
  await board.press("r");
  await board.drag([[600, 200], [700, 300]]);
  await board.chooseShape("Polygon");
  for (const [x, y] of [[300, 500], [400, 350], [500, 500]]) await board.click(x, y);
  await board.press("Enter");
  await board.press("v");
  await board.click(325, 462);
  expect(await board.selection()).toHaveLength(1);
  const { without, held } = await changedAtRest(board, [[500, 500], [596, 480]], "Control");
  expect(without.w).toBeCloseTo(300, 5);
  expect(held.w).toBeCloseTo(296, 5);
});

test("Ctrl while the text of an arrow is slid takes effect at rest", { tag: "@regression" }, async ({ board, page }) => {
  await board.press("a");
  await board.drag([[300, 400], [600, 400]]);
  await board.press("v");
  await page.mouse.dblclick(450, 400);
  await page.keyboard.type("reads");
  await board.press("Escape");
  const { without, held } = await changedAtRest(board, [[450, 400], [480, 400], [454, 400]], "Control");
  expect(without).not.toHaveProperty("textAt");
  expect(held).toHaveProperty("textAt");
});

test("Shift while an arrow is drawn from a dot takes effect at rest", { tag: "@regression" }, async ({ board, page }) => {
  await rects(board);
  await press(board, [[498, 475], [700, 500]]);
  // Level with Shift, and down to the pointer without it.
  const level = () => board.ink(650, 475);
  expect(await level()).toBe(0);
  await page.keyboard.down("Shift");
  await board.frame();
  expect(await level()).toBeGreaterThan(100);
  await page.keyboard.up("Shift");
  await board.frame();
  expect(await level()).toBe(0);
  await page.mouse.up();
});

test("A key held when the window loses the focus does not stay", { tag: "@regression" }, async ({ board, page }) => {
  await rects(board);
  await press(board, [[400, 470], [204, 482]]);
  await page.keyboard.down("Control");
  expect((await last(board)).x).toBe(204);
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  expect((await last(board)).x).toBe(200);
  await page.keyboard.up("Control");
  await page.mouse.up();
  expect((await last(board)).x).toBe(200);
});

test("A key moves nothing while fingers move the view", { tag: "@regression" }, async ({ board, page }) => {
  await rects(board);
  // A drag before, whose place must not count any more.
  await board.drag([[400, 470], [430, 520]]);
  const before = await board.objects();
  const fingers = await fingersOn(page);
  await fingers.press(1, [600, 400]);
  await fingers.press(2, [700, 400]);
  await fingers.move({ 1: [560, 380], 2: [760, 420] });
  await board.frame();
  const view = await board.view();
  await page.keyboard.down("Control");
  await page.keyboard.down("Shift");
  await board.frame();
  expect(await board.objects()).toEqual(before);
  expect(await board.view()).toEqual(view);
  await page.keyboard.up("Shift");
  await page.keyboard.up("Control");
  await fingers.lift(2);
  await fingers.lift(1);
  expect(await board.objects()).toEqual(before);
});

test("A finger beside a drag of the mouse: a key goes by the place of the mouse", { tag: "@regression" }, async ({ board, page }) => {
  await rects(board);
  await press(board, [[400, 470], [204, 482]]);
  const view = await board.view();
  const fingers = await fingersOn(page);
  await fingers.press(1, [600, 300]);
  await fingers.move({ 1: [650, 340] });
  await page.keyboard.down("Control");
  expect(await last(board)).toMatchObject({ x: 204, y: 462 });
  await fingers.lift(1);
  await page.keyboard.up("Control");
  expect((await last(board)).x).toBe(200);
  await page.mouse.up();
  expect(await board.view()).toEqual(view);
});

test("A key moves nothing after the page for looking ended the drag", { tag: "@regression" }, async ({ board, page }) => {
  await rects(board);
  const before = await board.objects();
  await press(board, [[400, 470], [204, 482]]);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setTouchEmulationEnabled", { enabled: true });
  await expect(page.getByText("View only")).toBeVisible();
  await page.keyboard.down("Control");
  await board.frame();
  expect(await board.objects()).toEqual(before);
  await page.keyboard.up("Control");
  await page.mouse.up();
  expect(await board.objects()).toEqual(before);
});

test("A pen stroke gets no point from a key", { tag: "@regression" }, async ({ board, page }) => {
  const draw = async (keys: string[]) => {
    await board.press("p");
    await press(board, [[300, 300], [400, 350], [500, 300]]);
    for (const key of keys) await page.keyboard.press(key);
    await page.mouse.up();
    const { points } = await last(board);
    await board.press("Control+z");
    return points;
  };
  expect(await draw(["Shift", "Control", "Shift"])).toEqual(await draw([]));
});

test("A segment of an elbow does not line up with Ctrl, and the hint bar names the key", { tag: "@regression" }, async ({ board, page }) => {
  await board.press("a");
  await board.toolRow("Connector choices").getByRole("button", { name: "Elbow", exact: true }).click();
  await board.drag([[200, 400], [600, 600]]);
  await board.press("v");
  await board.click(250, 400);
  // The first segment, to 4 pixels from the line of the last one.
  const way: Points = [[300, 400], [300, 500], [300, 596]];
  const { without, held } = await changedAtRest(board, way, "Control");
  const across = (o: Boxed) => {
    const [leg] = (o as unknown as { legs: { axis: string; t: number; d: number }[] }).legs;
    return 400 + 200 * leg!.t + leg!.d;
  };
  expect(across(without)).toBeCloseTo(600, 5);
  expect(across(held)).toBeCloseTo(596, 5);
  await press(board, way);
  await expect(page.getByRole("note", { name: "Keys", exact: true })).toHaveText("Ctrl snap to nothing Esc give up");
  await page.mouse.up();
});

test("Ctrl while the width is dragged takes effect at rest", { tag: "@regression" }, async ({ board, page }) => {
  await rects(board);
  const track = (await (await board.setting("slider", "Width")).boundingBox())!;
  const at = (stop: number): [number, number] => [track.x + 8 + ((track.width - 16) * stop) / 9, track.y + track.height / 2];
  await press(board, [at(3), at(3.3)]);
  await expect(await board.widthField()).toHaveValue("3");
  await page.keyboard.down("Control");
  await expect(await board.widthField()).toHaveValue("3.3");
  await page.keyboard.up("Control");
  await expect(await board.widthField()).toHaveValue("3");
  await page.keyboard.down("Control");
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await expect(await board.widthField()).toHaveValue("3");
  await page.mouse.up();
  await page.keyboard.up("Control");
});
