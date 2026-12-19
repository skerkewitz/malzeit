// inspector.
import { Board, expect, test } from "./fixtures";

function inspector(board: Board) {
  return board.page.getByRole("complementary", { name: "Inspector" });
}

function source(board: Board) {
  return inspector(board).getByRole("textbox", { name: "Mermaid source" });
}

async function canvasWidth(board: Board): Promise<number> {
  return board.page.evaluate(() => document.querySelector("canvas")!.clientWidth);
}

/** Inserts the starter diagram at (x, y), closes its editor and returns its id. */
async function diagram(board: Board, x = 400, y = 400): Promise<string> {
  await board.page.mouse.move(x, y);
  await board.press("m");
  const editor = board.page.getByRole("dialog", { name: "Mermaid source" });
  await expect(editor).toBeVisible();
  await board.press("Escape");
  await expect(editor).toBeHidden();
  return (await board.ids()).at(-1)!;
}

test("the inspector is open on the first visit and the board ends at its edge", async ({ board }) => {
  await expect(inspector(board)).toBeVisible();
  expect((await inspector(board).boundingBox())!).toMatchObject({ x: 920, width: 280 });
  expect(await canvasWidth(board)).toBe(920);
  // A stroke up to the panel's edge is all on the board.
  await board.drag([[700, 400], [918, 400]]);
  expect(await board.ink(916, 400)).toBeGreaterThan(100);
});

test("collapsing leaves a strip, widens the board and keeps the drawing in place", async ({ board }) => {
  await board.drag([[700, 400], [900, 400]]);
  await inspector(board).getByRole("button", { name: "Collapse inspector" }).click();
  await board.frame();
  expect((await inspector(board).boundingBox())!.width).toBe(28);
  expect(await canvasWidth(board)).toBe(1172);
  expect(await board.ink(800, 400)).toBeGreaterThan(100);
  await expect(inspector(board).getByText("Select a Mermaid diagram")).toBeHidden();
  await inspector(board).getByRole("button", { name: "Expand inspector" }).click();
  await board.frame();
  expect(await canvasWidth(board)).toBe(920);
  expect(await board.ink(800, 400)).toBeGreaterThan(100);
});

test("the inspector stays collapsed after a reload", async ({ board, page }) => {
  await inspector(board).getByRole("button", { name: "Collapse inspector" }).click();
  await page.reload();
  await expect(page.getByRole("toolbar")).toBeVisible();
  await expect(inspector(board).getByRole("button", { name: "Expand inspector" })).toBeVisible();
  expect(await canvasWidth(board)).toBe(1172);
});

test("with a diagram selected the inspector shows its source and opens the editor", async ({ board, page }) => {
  await diagram(board);
  await expect(source(board)).toHaveValue("flowchart LR\n  A[Start] --> B[End]");
  await inspector(board).getByRole("button", { name: "Open editor" }).click();
  await expect(page.getByRole("dialog", { name: "Mermaid source" })).toBeVisible();
});

test("with a rectangle selected the inspector shows the hint and no text box", async ({ board }) => {
  await diagram(board, 600, 300);
  await board.press("r");
  await board.drag([[100, 500], [300, 650]]);
  await board.press("v");
  await board.click(100, 550);
  expect(await board.selection()).toHaveLength(1);
  await expect(inspector(board).getByText("Select a Mermaid diagram to see and edit its source here, an image to see its details and name it, or pen strokes to tidy them up into shapes.")).toBeVisible();
  await expect(source(board)).toHaveCount(0);
});

test("keys typed into the inspector while the board catches up are kept", async ({ board, page }) => {
  await diagram(board);
  await source(board).fill("");
  // A class diagram: Mermaid first loads its code, so drawing it takes a while.
  await page.keyboard.type("classDiagram\n  A <|-- B");
  // Past the pause the board takes the text and Mermaid starts; the user types on meanwhile.
  await page.waitForTimeout(310);
  await page.keyboard.type("\n  B <|-- C\n  C <|-- D", { delay: 15 });
  await page.waitForTimeout(600);
  await expect(source(board)).toHaveValue("classDiagram\n  A <|-- B\n  B <|-- C\n  C <|-- D");
});

test("letters and Delete typed into the inspector change the source, not the board", async ({ board }) => {
  const id = await diagram(board);
  await source(board).click();
  await source(board).press("Control+End");
  await board.page.keyboard.type("r");
  await board.page.keyboard.press("Delete");
  await board.page.keyboard.press("Backspace");
  await board.page.keyboard.type("\n  B --> r");
  await expect.poll(async () => (await board.objects()).find((o) => o.id === id)?.source).toBe("flowchart LR\n  A[Start] --> B[End]\n  B --> r");
  expect(await board.tool()).toBe("Select");
  expect(await board.selection()).toEqual([id]);
  await expect(source(board)).toBeFocused();
  // Leaving the text box ends the edit: one undo takes it back.
  await board.click(100, 700);
  await board.press("Control+z");
  expect((await board.objects()).find((o) => o.id === id)?.source).toBe("flowchart LR\n  A[Start] --> B[End]");
});
