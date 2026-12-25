// Browser tests for the pointer-feedback spec, and for what the first press on a connected arrow and a
// press on its head do (move-and-resize spec).
import { expect, test, type Board, type BoardObject } from "./fixtures";
import { LOCKED, NEW_CORNER, NEW_NOTE, NEW_TEXT, SELECT_LESS, SELECT_MORE, SLIDE_TEXT } from "../src/engine/tools/pointers";

/** The picture in a pointer, since the browser writes the rest of it in its own way. */
const pictureIn = (cursor: string) => /url\("([^"]+)"\)/.exec(cursor)?.[1] ?? cursor;

const pointerOf = async (board: Board) => pictureIn(await board.page.evaluate(() => getComputedStyle(document.querySelectorAll("canvas")[1]!).cursor));

/** Checks the pointer, now or with the mouse at `at`. */
async function shows(board: Board, cursor: string, at?: [number, number]): Promise<void> {
  if (at) await board.page.mouse.move(...at);
  await expect.poll(() => pointerOf(board)).toBe(pictureIn(cursor));
}

async function draw(board: Board, key: string, ...points: [number, number][]): Promise<string> {
  await board.press(key);
  await board.drag(points);
  return (await board.ids()).at(-1)!;
}

const last = async (board: Board): Promise<BoardObject> => (await board.objects()).at(-1)!;

/** An arrow from the middle of the right side of one rectangle to that of the left side of another,
 * along y = 350 from x = 300 to x = 700, with nothing selected. */
async function connected(board: Board): Promise<string> {
  await draw(board, "r", [200, 300], [300, 400]);
  await draw(board, "r", [700, 300], [800, 400]);
  const id = await draw(board, "a", [300, 350], [500, 350], [700, 350]);
  expect(await last(board)).toMatchObject({ start: {}, end: {} });
  await board.press("v");
  await board.click(500, 650);
  expect(await board.selection()).toEqual([]);
  return id;
}

/** Two circles and an arrow from centre to centre, along y = 400, selected; its head is at about x = 640. */
async function circles(board: Board): Promise<void> {
  await draw(board, "o", [200, 340], [320, 460]);
  await draw(board, "o", [640, 340], [760, 460]);
  const id = await draw(board, "a", [260, 400], [500, 400], [700, 400]);
  expect(await last(board)).toMatchObject({ start: { fx: 0.5, fy: 0.5 }, end: { fx: 0.5, fy: 0.5 } });
  await board.press("v");
  await board.click(500, 650);
  await board.click(420, 400);
  expect(await board.selection()).toEqual([id]);
}

test("Shift over an object: a plus before the click, a minus after it, at once and without a move", async ({ board, page }) => {
  await draw(board, "n", [400, 400], [400, 400]);
  await board.press("Escape");
  await board.press("v");
  await board.click(800, 650);
  await shows(board, "move", [400, 400]);
  await page.keyboard.down("Shift");
  await shows(board, SELECT_MORE);
  await page.mouse.down();
  await page.mouse.up();
  await shows(board, SELECT_LESS);
  await page.keyboard.up("Shift");
  await shows(board, "move");
});

test("The pointer on a locked object; The pointer while writing: a padlock, and what a press does", async ({ board, page }) => {
  const id = await draw(board, "r", [300, 300], [400, 400]);
  await board.press("v");
  await board.click(300, 350);
  expect(await board.selection()).toEqual([id]);
  await board.press("Control+Shift+l");
  await board.press("Escape");
  await shows(board, LOCKED, [300, 350]);
  await draw(board, "r", [600, 300], [700, 400]);
  await board.press("v");
  await shows(board, "move", [600, 330]);
  await board.press("n");
  await board.click(900, 600);
  await page.keyboard.type("A");
  await board.press("Escape");
  await board.press("v");
  await page.mouse.dblclick(900, 600);
  await expect(board.noteField()).toHaveCount(1);
  await shows(board, "move", [600, 330]);
  await shows(board, "default", [600, 600]);
});

test("The parts of a connected arrow; A connected arrow that is not selected; A slip while selecting: what each part shows and does", async ({ board, page }) => {
  const id = await connected(board);
  await shows(board, "pointer", [400, 350]);
  await board.drag([[400, 350], [400, 355]]);
  expect(await board.selection()).toEqual([id]);
  expect((await last(board)).via).toBeUndefined();
  // Now that it is selected, the line takes a corner.
  await board.drag([[500, 350], [500, 250]]);
  expect((await last(board)).via).toHaveLength(1);
  await shows(board, "crosshair", [698, 350]);
  await shows(board, "grab", [500, 250]);
  await page.mouse.down();
  await page.mouse.move(500, 240, { steps: 3 });
  await shows(board, "grabbing");
  await page.mouse.up();
  await shows(board, "grab");
  await shows(board, NEW_CORNER, [440, 276]);
});

test("The line of a connected elbow: a two-way arrow across its segment", async ({ board }) => {
  await draw(board, "r", [200, 200], [300, 300]);
  await draw(board, "r", [700, 500], [800, 600]);
  await draw(board, "a", [300, 250], [500, 400], [700, 550]);
  await board.press("v");
  await board.click(500, 400);
  await board.quickBar().getByRole("button", { name: "Route", exact: true }).click();
  await board.page.getByRole("menuitemradio", { name: "Elbow", exact: true }).click();
  await shows(board, "ew-resize", [500, 330]);
});

test("The pointer on a text on the line", async ({ board, page }) => {
  await connected(board);
  await page.mouse.dblclick(500, 350);
  await page.keyboard.type("reads");
  await board.press("Escape");
  await board.click(400, 350);
  await shows(board, SLIDE_TEXT, [500, 350]);
});

test("The handle under the pointer: filled while the pointer is on it", async ({ board, page }) => {
  await draw(board, "r", [300, 300], [400, 400]);
  await board.press("v");
  await board.click(300, 350);
  // The handles are on the frame, 4 pixels outside the object.
  const filled = () => board.selectionPixels(406, 406, 3, 200);
  await page.mouse.move(600, 600);
  await expect.poll(filled).toBeLessThan(15);
  await page.mouse.move(405, 405);
  await expect.poll(filled).toBeGreaterThan(20);
  await page.mouse.move(600, 600);
  await expect.poll(filled).toBeLessThan(15);
});

test("Where a new corner would go: a faint circle on the line", async ({ board, page }) => {
  await connected(board);
  await board.click(400, 350);
  const circle = () => board.selectionPixels(400, 350, 7, 60);
  await page.mouse.move(400, 500);
  await expect.poll(circle).toBe(0);
  await page.mouse.move(400, 352);
  await expect.poll(circle).toBeGreaterThan(5);
  await page.mouse.move(400, 500);
  await expect.poll(circle).toBe(0);
});

test("The pointer with the Note tool", async ({ board }) => {
  await draw(board, "n", [400, 400], [400, 400]);
  await board.press("Escape");
  await board.press("n");
  await shows(board, NEW_NOTE, [800, 600]);
  await shows(board, "text", [400, 400]);
});

test("Take an arrow off a centre; A click on the head: only a drag takes it off", async ({ board }) => {
  await circles(board);
  await board.click(634, 402);
  expect((await last(board)).end).toMatchObject({ fx: 0.5, fy: 0.5 });
  await board.drag([[634, 402], [560, 600]]);
  const taken = await last(board);
  expect(taken.end).toBeUndefined();
  expect(taken.start).toMatchObject({ fx: 0.5, fy: 0.5 });
  expect(Math.hypot((taken.x2 as number) - 560, (taken.y2 as number) - 600)).toBeLessThan(10);
});

test("The pointer with the Text tool: a plus where a click starts a text, none on one it opens", async ({ board, page }) => {
  await board.press("t");
  await shows(board, NEW_TEXT, [400, 400]);
  await board.click(400, 400);
  await page.keyboard.type("API gateway");
  await board.press("Escape");
  await shows(board, "text", [420, 410]);
  await shows(board, NEW_TEXT, [800, 600]);
});
