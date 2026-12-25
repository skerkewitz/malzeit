// The text size control of the inspector and the quick bar (drawing-style, shape-text and
// connector-text specs).
import { expect, test, type Board } from "./fixtures";

type Page = Board["page"];

const group = (board: Board) => board.setting("group", "Text size");
const field = (board: Board) => board.setting("spinbutton", "Exact text size");
const pressed = async (board: Board) => (await group(board)).locator('[aria-pressed="true"]');

/** Types `size` into the field of the inspector and takes it with Enter. */
async function type(board: Board, size: number | string): Promise<void> {
  await (await field(board)).fill(String(size));
  await (await field(board)).press("Enter");
}

/** Writes "API" at (x, y) with the text tool and selects it with Select; its id. */
async function text(board: Board, page: Page, x = 400, y = 300): Promise<string> {
  await board.press("t");
  await board.click(x, y);
  await page.keyboard.type("API");
  await board.press("Escape");
  await board.press("v");
  const id = (await board.ids()).at(-1)!;
  await board.click(x + 10, y + 12);
  expect(await board.selection()).toEqual([id]);
  return id;
}

/** A rectangle with "Web", selected; its id. */
async function box(board: Board, page: Page): Promise<string> {
  await board.press("r");
  await board.drag([[600, 200], [900, 400]]);
  await board.press("v");
  await page.mouse.dblclick(750, 300);
  await page.keyboard.type("Web");
  await board.press("Escape");
  const id = (await board.ids()).at(-1)!;
  await board.click(600, 250);
  expect(await board.selection()).toEqual([id]);
  return id;
}

const object = async (board: Board, id: string) => (await board.objects()).find((o) => o.id === id)!;

test("A heading: 96 for the text tool, and the next text is as large", async ({ board, page }) => {
  await board.press("t");
  await (await board.style("Text size 96")).click();
  await expect(await field(board)).toHaveValue("96");
  await board.click(300, 300);
  await page.keyboard.type("Plan");
  await board.press("Escape");
  await board.click(300, 500);
  await page.keyboard.type("Next");
  await board.press("Escape");
  expect((await board.objects()).map((o) => o.size)).toEqual([96, 96]);
});

test("Type a text size: 48 with no size pressed, then the limits, and nothing for no number", async ({ board, page }) => {
  const id = await text(board, page);
  await type(board, 48);
  expect(await object(board, id)).toMatchObject({ size: 48 });
  await expect(await pressed(board)).toHaveCount(0);
  await type(board, 1000);
  expect(await object(board, id)).toMatchObject({ size: 400 });
  await expect(await field(board)).toHaveValue("400");
  // Again, when the size does not change.
  await type(board, 500);
  await expect(await field(board)).toHaveValue("400");
  await type(board, 1);
  expect(await object(board, id)).toMatchObject({ size: 4 });
  await type(board, "");
  await expect(await field(board)).toHaveValue("4");
  await type(board, 64);
  await expect(await board.style("Text size 64")).toHaveAttribute("aria-pressed", "true");
  // Each was one change.
  await board.press("Control+z");
  expect(await object(board, id)).toMatchObject({ size: 4 });
});

test("A size from the handles: the field shows it in tenths, and no size is pressed", async ({ board, page }) => {
  const id = await text(board, page);
  const { x2, y2 } = (await board.selectionBox())!;
  await board.drag([[x2 - 4, y2 - 4], [x2 + 27, y2 + 15]]);
  const { size } = await object(board, id);
  expect(size).toBeGreaterThan(24);
  await expect(await field(board)).toHaveValue(String(Math.round((size as number) * 10) / 10));
  await expect(await pressed(board)).toHaveCount(0);
});

test("Texts of different sizes: a text, a rectangle and an arrow show no size, and 40 goes to all three", async ({ board, page }) => {
  await text(board, page);
  await box(board, page);
  await board.press("a");
  await board.drag([[200, 550], [500, 550]]);
  await board.press("v");
  await board.press("Control+a");
  await expect(await field(board)).toHaveValue("");
  await expect(await pressed(board)).toHaveCount(0);
  await type(board, 40);
  expect((await board.objects()).map((o) => o.size ?? o.textSize)).toEqual([40, 40, 40]);
  await expect(await field(board)).toHaveValue("40");
});

test("Text size in the quick bar: 16, then a typed 50, and the control open until Escape", async ({ board, page }) => {
  const id = await text(board, page);
  const button = board.quickBar().getByRole("button", { name: "Text size", exact: true });
  await expect(button).toHaveText("24");
  await button.click();
  const popup = page.getByRole("dialog", { name: "Size of the text" });
  await popup.getByRole("button", { name: "Text size 16" }).click();
  expect(await object(board, id)).toMatchObject({ size: 16 });
  await popup.getByRole("spinbutton", { name: "Exact text size" }).fill("50");
  await popup.getByRole("spinbutton", { name: "Exact text size" }).press("Enter");
  expect(await object(board, id)).toMatchObject({ size: 50 });
  await expect(button).toHaveText("50");
  await board.press("Escape");
  await expect(popup).toHaveCount(0);
  expect(await board.selection()).toEqual([id]);
});

test("a size typed and left by a click on the board goes to the text it was typed for", { tag: "@regression" }, async ({ board, page }) => {
  const other = await text(board, page, 400, 550);
  const id = await text(board, page);
  await (await field(board)).fill("50");
  await board.click(410, 562);
  expect(await object(board, id)).toMatchObject({ size: 50 });
  expect(await object(board, other)).toMatchObject({ size: 24 });
});

test("a size typed in the quick bar and left by a click on the board is taken", { tag: "@regression" }, async ({ board, page }) => {
  const id = await text(board, page);
  await board.quickBar().getByRole("button", { name: "Text size", exact: true }).click();
  await board.quickBar().getByRole("spinbutton", { name: "Exact text size" }).fill("50");
  await board.click(200, 600);
  expect(await object(board, id)).toMatchObject({ size: 50 });
});

test("the exact text size shows five characters beside the five sizes, in the inspector and in the quick bar", { tag: "@regression" }, async ({ board, page }) => {
  await text(board, page);
  await board.quickBar().getByRole("button", { name: "Text size", exact: true }).click();
  const bar = board.page.getByRole("dialog", { name: "Size of the text" });
  for (const open of [async () => bar, () => board.open("Font")]) {
    const place = await open();
    const input = place.getByRole("spinbutton", { name: "Exact text size" });
    await input.fill("399.9");
    await input.press("Enter");
    await expect(input).toHaveValue("399.9");
    const { text: wide, room } = await input.evaluate((e) => ({ text: e.scrollWidth, room: e.clientWidth }));
    expect(wide).toBeLessThanOrEqual(room);
    // The field covers none of the five sizes: it is after them, and in the inspector above them.
    const [first, last, box] = [(await place.getByRole("button", { name: "Text size 16" }).boundingBox())!, (await place.getByRole("button", { name: "Text size 96" }).boundingBox())!, (await input.boundingBox())!];
    expect(last.x + last.width <= box.x || box.y + box.height <= first.y).toBe(true);
  }
});

test("the text tool's tooltip names the size", { tag: "@regression" }, async ({ board }) => {
  await board.press("t");
  await type(board, 30);
  expect(await board.tip(board.button("Text"))).toBe("Text [T] Black, size 30");
});
