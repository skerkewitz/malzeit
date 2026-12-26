// Copy style, Paste style and choosing its parts (copy-style spec; quick-bar spec, "Styles in the
// More menu").
import { type Board, type BoardObject, expect, test } from "./fixtures";
import { pastePicture } from "./pictures";

test.use({ permissions: ["clipboard-read", "clipboard-write"], keepTool: false });

const RED = "#e03131";
const BLACK = "#1e1e1e";

/** Draws with the key's tool in the colour and width named, freely; the new object. */
async function draw(board: Board, key: string, [x1, y1, x2, y2]: number[], color: string, width: number, style?: string): Promise<BoardObject> {
  await board.press(key);
  await (await board.style(color)).click();
  await board.width(width);
  if (style) await (await board.style(style)).click();
  await board.page.keyboard.down("Control");
  await board.drag([[x1, y1], [x2, y2]]);
  await board.page.keyboard.up("Control");
  await board.press("v");
  return (await board.objects()).at(-1)!;
}

const at = async (board: Board, o: BoardObject) => (await board.objects()).find((x) => x.id === o.id)!;
const notice = (board: Board) => board.page.getByRole("alert");
const list = (board: Board) => board.page.getByRole("dialog", { name: "Paste parts of style" });
const more = (board: Board) => board.quickBar().getByRole("button", { name: "More", exact: true }).click();
const items = async (board: Board) => (await board.page.getByRole("menuitem").evaluateAll((els) => els.map((e) => e.getAttribute("aria-label")))).filter((n) => n?.includes("tyle"));

/** A red dashed line 6 wide at y 200 and a black arrow 3 wide at y 300, the line's style copied and
 * the arrow selected. */
async function lineAndArrow(board: Board): Promise<BoardObject> {
  await draw(board, "l", [300, 200, 600, 200], "Red", 6, "Dashed");
  await board.click(400, 200);
  await board.press("Control+Shift+c");
  const arrow = await draw(board, "a", [300, 300, 600, 300], "Black", 3, "Solid");
  await board.click(400, 300);
  return arrow;
}

test("From arrow to arrow; Undo a paste: colour, width, line style and heads, in one step", async ({ board }) => {
  const arrow = await lineAndArrow(board);
  await board.press("Control+Shift+v");
  expect(await at(board, arrow)).toMatchObject({ color: RED, width: 6, dash: "dashed", endHead: "none", x1: 300, y1: 300, x2: 600, y2: 300 });
  await board.press("Control+z");
  expect(await at(board, arrow)).toEqual(arrow);
});

test("From an arrow to a shape: the outline is red and dashed, the fill stays, and new shapes are as before", async ({ board }) => {
  await lineAndArrow(board);
  await board.press("r");
  await (await board.style("Light blue")).click();
  const box = await draw(board, "r", [300, 400, 400, 460], "Black", 3);
  await board.click(350, 430);
  await board.press("Control+Shift+v");
  expect(await at(board, box)).toMatchObject({ color: RED, width: 6, outline: "dashed", fill: box.fill });
  expect(box.fill).toBeTruthy();
  await board.press("r");
  await board.drag([[600, 400], [700, 460]]);
  expect((await board.objects()).at(-1)).toMatchObject({ color: BLACK, width: 3 });
});

test("The clipboard stays: a copied note is pasted after a style was copied", async ({ board }) => {
  await board.press("n");
  await board.click(300, 300);
  await board.press("Escape");
  await board.press("Control+a");
  await board.press("Control+c");
  await draw(board, "r", [600, 400, 700, 460], "Red", 3);
  await board.click(600, 430);
  await board.press("Control+Shift+c");
  await board.press("Control+v");
  expect((await board.objects()).filter((o) => o.type === "note")).toHaveLength(2);
});

test("Style of several: only what they share is pasted", async ({ board }) => {
  await draw(board, "r", [300, 200, 400, 260], "Red", 3);
  await draw(board, "r", [500, 200, 600, 260], "Red", 8);
  await board.press("Control+a");
  await board.press("Control+Shift+c");
  const line = await draw(board, "l", [300, 400, 600, 400], "Black", 1);
  await board.click(400, 400);
  await board.press("Control+Shift+v");
  expect(await at(board, line)).toMatchObject({ color: RED, width: 1 });
});

test("Nothing to copy; Nothing copied yet: a notice says so", async ({ board }) => {
  await draw(board, "r", [600, 200, 700, 260], "Black", 3);
  await board.click(600, 230);
  await board.press("Control+Shift+v");
  await expect(notice(board)).toContainText("No style is copied yet");
  await pastePicture(board, "screenshot", 200, 150, 400, 400);
  await expect.poll(async () => (await board.objects()).length).toBe(2);
  await board.press("Control+Shift+c");
  await expect(notice(board)).toContainText("no style to copy");
});

test("Nothing fits: a note's style leaves a pen stroke unchanged", async ({ board }) => {
  await board.press("n");
  await board.click(300, 500);
  await board.press("Escape");
  await board.press("Control+a");
  await board.press("Control+Shift+c");
  const stroke = await draw(board, "p", [300, 200, 600, 200], "Black", 3);
  await board.click(400, 200);
  await board.press("Control+Shift+v");
  await expect(notice(board)).toContainText("Nothing of the copied style fits");
  expect(await at(board, stroke)).toEqual(stroke);
});

test("In a text: Ctrl+Shift+V while writing pastes text and no style", async ({ board, page }) => {
  await board.press("n");
  await board.click(300, 300);
  await page.keyboard.type("abc ");
  await board.press("Escape");
  await board.press("Control+a");
  await board.press("Control+Shift+c");
  await (await board.setting("button", "Pink")).click();
  await board.press("Enter");
  await board.press("Control+a");
  await board.press("Control+c");
  await board.press("End");
  await board.press("Control+Shift+v");
  await board.press("Escape");
  expect((await board.objects())[0]).toMatchObject({ color: "#fcc2d7", text: "abc abc " });
});

test("Only the colour: the other parts are unticked, and Enter pastes the rest", async ({ board, page }) => {
  const arrow = await lineAndArrow(board);
  await board.press("Control+Shift+Alt+v");
  await expect(list(board)).toBeVisible();
  const boxes = list(board).getByRole("checkbox");
  expect(await boxes.count()).toBe(4);
  for (const name of [/^Width/, /^Line style/]) await list(board).getByRole("checkbox", { name }).uncheck();
  // The last one by key: Space unticks and does not pan.
  await list(board).getByRole("checkbox", { name: /^End head/ }).focus();
  await page.keyboard.press("Space");
  await expect(list(board).getByRole("checkbox", { name: /^End head/ })).not.toBeChecked();
  await page.keyboard.press("Enter");
  await expect(list(board)).toHaveCount(0);
  expect(await at(board, arrow)).toEqual({ ...arrow, color: RED });
});

test("What the list shows: Line colour from Mixed to Red, and no width", async ({ board }) => {
  await draw(board, "r", [300, 200, 400, 260], "Black", 6);
  await draw(board, "r", [500, 200, 600, 260], "Blue", 6);
  await draw(board, "r", [300, 400, 400, 460], "Red", 6);
  await board.click(300, 430);
  await board.press("Control+Shift+c");
  await board.click(300, 230);
  await board.page.keyboard.down("Shift");
  await board.click(500, 230);
  await board.page.keyboard.up("Shift");
  await board.press("Control+Shift+Alt+v");
  await expect(list(board).getByRole("checkbox")).toHaveCount(1);
  await expect(list(board).locator("label")).toHaveText(/Line colour\s*Mixed\s*→\s*Red/);
});

test("Escape closes the list; Alike already: nothing changes, and no list opens where nothing would", async ({ board }) => {
  const arrow = await lineAndArrow(board);
  await board.press("Control+Shift+Alt+v");
  await expect(list(board)).toBeVisible();
  await board.press("Escape");
  await expect(list(board)).toHaveCount(0);
  expect(await at(board, arrow)).toEqual(arrow);
  expect(await board.selection()).toEqual([arrow.id]);
  await board.press("Control+Shift+Alt+v");
  await board.click(800, 600);
  await expect(list(board)).toHaveCount(0);
  await board.click(400, 200);
  await board.press("Control+Shift+Alt+v");
  await expect(notice(board)).toContainText("looks like the copied style already");
  await expect(list(board)).toHaveCount(0);
});

test("Before and after copying: More has Paste style once a style is copied, and opens the list", async ({ board }) => {
  await draw(board, "r", [300, 300, 400, 360], "Red", 6);
  await draw(board, "r", [600, 300, 700, 360], "Black", 6);
  await board.click(300, 330);
  await more(board);
  expect(await items(board)).toEqual(["Copy style"]);
  await board.page.getByRole("menuitem", { name: "Copy style" }).click();
  await more(board);
  expect(await items(board)).toEqual(["Copy style", "Paste style", "Paste parts of style\u2026"]);
  await board.press("Escape");
  await board.click(600, 330);
  await more(board);
  await board.page.getByRole("menuitem", { name: "Paste parts of style" }).click();
  await list(board).getByRole("button", { name: "Paste" }).click();
  expect((await board.objects())[1]).toMatchObject({ color: RED });
});

test("Paste style from a pinned bar: its own rectangle takes the style, the selected ellipse does not", async ({ board }) => {
  const rect = await draw(board, "r", [300, 300, 400, 360], "Black", 3);
  const line = await draw(board, "l", [300, 560, 500, 560], "Red", 3);
  const ellipse = await draw(board, "o", [600, 300, 700, 360], "Black", 3);
  await board.click(400, 560);
  await board.press("Control+Shift+c");
  await board.click(300, 330);
  await board.quickBar().getByRole("button", { name: "Pin the quick bar" }).click();
  await board.click(600, 330);
  expect(await board.selection()).toEqual([ellipse.id]);
  await board.page.getByRole("toolbar", { name: "Pinned quick bar" }).getByRole("button", { name: "More", exact: true }).click();
  await board.page.getByRole("menuitem", { name: "Paste style" }).click();
  expect(await at(board, rect)).toMatchObject({ color: line.color });
  expect(await at(board, ellipse)).toEqual(ellipse);
});

test("No style for an image: More has no Copy style", async ({ board }) => {
  await pastePicture(board, "screenshot", 400, 300);
  await more(board);
  await expect(board.page.getByRole("menuitem", { name: "Duplicate" })).toBeVisible();
  expect(await items(board)).toEqual([]);
});
