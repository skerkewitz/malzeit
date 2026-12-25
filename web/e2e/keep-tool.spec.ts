// Back to Select after a tool was used, and the tool selection lock
// (tool-selection spec, "Back to Select after use", "Back to Select after writing" and "Tool selection lock").
import { type Board, expect, kindOf, test } from "./fixtures";

test.use({ keepTool: false });

const lock = (board: Board) => board.button("Tool selection lock");
const words = (board: Board) => board.toolRow("Connector choices").getByRole("group", { name: "Words for the new arrow" });

/** Select is active with only the newest object selected. */
async function backToSelect(board: Board): Promise<void> {
  expect(await board.tool()).toBe("Select");
  expect(await board.selection()).toEqual((await board.ids()).slice(-1));
}

test("Back to Select after a rectangle: it is selected with its quick bar, and the next drag moves it", async ({ board }) => {
  await board.press("r");
  await board.drag([[200, 300], [300, 400]]);
  await backToSelect(board);
  await expect(board.quickBar()).toBeVisible();
  await board.drag([[200, 350], [250, 350]]);
  expect(await board.objects()).toMatchObject([{ type: "shape", x: 250, y: 300 }]);
});

test("Back to Select after each kind: line, arrow, ellipse and frame", { tag: "@regression" }, async ({ board }) => {
  let y = 200;
  for (const [key, kind] of [["l", "line"], ["a", "arrow"], ["o", "ellipse"], ["f", "frame"]] as const) {
    await board.press(key);
    await board.drag([[200, y], [300, y + 60]]);
    expect(await board.tool()).toBe("Select");
    const [id] = await board.selection();
    expect(kindOf((await board.objects()).find((o) => o.id === id)!)).toBe(kind);
    y += 120;
  }
});

test("Word for a new arrow: drawn between two rectangles, it takes its word from the quick bar", async ({ board, page }) => {
  for (const x of [200, 500]) {
    await board.press("r");
    await board.drag([[x, 300], [x + 100, 380]]);
  }
  await board.press("a");
  await expect(words(board)).toHaveCount(0);
  await board.drag([[300, 340], [500, 340]]);
  await backToSelect(board);
  await board.quickBar().getByRole("button", { name: "Word", exact: true }).click();
  await page.getByRole("menu", { name: "Word" }).getByRole("menuitemradio", { name: "reads" }).click();
  expect((await board.objects()).at(-1)).toMatchObject({ type: "connector", text: "reads" });
});

test("A note, then Select: a note and a text, with Escape or a press beside them", async ({ board, page }) => {
  for (const [key, x, end, selected] of [
    ["n", 200, () => board.press("Escape"), 1],
    ["n", 500, () => board.click(800, 600), 0],
    ["t", 200, () => board.press("Escape"), 1],
    ["t", 500, () => board.click(800, 600), 0],
  ] as const) {
    await board.press(key);
    await board.click(x, key === "n" ? 250 : 500);
    await page.keyboard.type("hello");
    expect(await board.tool()).toBe(key === "n" ? "Note" : "Text");
    await end();
    if (selected) await backToSelect(board);
    expect(await board.tool()).toBe("Select");
    expect(await board.selection()).toHaveLength(selected);
  }
  expect((await board.objects()).map((o) => o.text)).toEqual(["hello", "hello", "hello", "hello"]);
});

test("a tool picked while writing stays picked, also after a note", { tag: "@regression" }, async ({ board, page }) => {
  await board.press("n");
  await board.click(300, 300);
  await page.keyboard.type("a");
  await board.button("Shape").click();
  expect(await board.tool()).toBe("Shape");
  expect(await board.selection()).toEqual([]);
});

test("A colour while writing: the picker and the tool stay", async ({ board, page }) => {
  await board.press("t");
  await board.click(300, 300);
  await page.keyboard.type("a");
  const panel = await board.picker("More colours");
  const hex = panel.getByRole("textbox", { name: "Hex" });
  await hex.fill("#123456");
  await hex.press("Enter");
  expect(await board.tool()).toBe("Text");
  expect(await board.objects()).toMatchObject([{ type: "text", text: "a" }]);
});

test("Nothing made: a click with the shape tool and an empty text leave the tool active", async ({ board }) => {
  await board.press("r");
  await board.click(300, 300);
  expect(await board.tool()).toBe("Shape");
  await board.press("t");
  await board.click(300, 300);
  await board.press("Escape");
  expect(await board.tool()).toBe("Text");
  expect(await board.objects()).toEqual([]);
});

test("Pen and eraser stay: after a stroke and after erasing it", async ({ board }) => {
  await board.drag([[200, 300], [400, 300]]);
  expect(await board.tool()).toBe("Pen");
  await board.press("e");
  await board.drag([[300, 250], [300, 350]]);
  expect(await board.objects()).toEqual([]);
  expect(await board.tool()).toBe("Eraser");
});

test("Back to Select after a lasso: what it caught stays selected", async ({ board }) => {
  await board.drag([[300, 300], [350, 300]]);
  await board.press("s");
  await board.drag([[700, 500], [750, 500], [750, 550]]);
  expect(await board.tool()).toBe("Lasso");
  await board.drag([[250, 250], [400, 250], [400, 350], [250, 350]]);
  await backToSelect(board);
});

test("The tool selection lock keeps the tool: the button and Q switch it, and the frame tool then stays too", async ({ board }) => {
  await expect(lock(board)).toHaveAttribute("aria-pressed", "false");
  expect(await board.tip(lock(board))).toBe("Tool selection lock [Q] Off: back to Select after each object. Pen, highlighter, eraser and laser pointer always stay");
  await board.press("f");
  await lock(board).click();
  await expect(lock(board)).toHaveAttribute("aria-pressed", "true");
  expect(await board.tool()).toBe("Frame");
  await board.drag([[200, 200], [400, 300]]);
  expect(await board.tool()).toBe("Frame");
  expect(await board.selection()).toEqual([]);
  await board.press("a");
  await expect(words(board)).toBeVisible();
  await board.press("q");
  await expect(lock(board)).toHaveAttribute("aria-pressed", "false");
  await expect(words(board)).toHaveCount(0);
});

test("The tool selection lock after a reload: it is still on", async ({ board, page }) => {
  await board.press("q");
  await page.reload();
  await expect(lock(board)).toHaveAttribute("aria-pressed", "true");
});
