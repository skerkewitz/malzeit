// mermaid-diagrams, "A source that is too long": the source editor and the inspector say so, and what
// was typed stays until it is shortened or discarded (issue #379).
import { type Board, expect, test } from "./fixtures";
import { addDiagram, sourceEditor, sourceOf, sourceText } from "./sources";

const STARTER = "flowchart LR\n  A[Start] --> B[End]";
const LONG = `${STARTER}\n%% ${"x".repeat(53_000 - STARTER.length - 4)}`;
const WHY = "This source is too long: it has 53,000 characters, and 50,000 is the most.";

const notice = (board: Board) => board.page.getByRole("alert");
const inspectorText = (board: Board) => board.inspector().getByRole("textbox", { name: "Mermaid source" });

async function openEditor(board: Board): Promise<void> {
  await board.quickBar().getByRole("button", { name: "Edit source" }).click();
  await expect(sourceText(board.page)).toBeFocused();
}

test("Paste a source that is too long: the editor says so with both lengths, and the text goes to the board once it is short enough", async ({ board, page }) => {
  const id = await addDiagram(board, 300, 400);
  await openEditor(board);
  await sourceText(page).fill(LONG);
  await expect(sourceEditor(page).getByRole("status").filter({ hasText: WHY })).toBeVisible();
  await expect(sourceText(page)).toHaveValue(LONG);
  expect(await sourceOf(board, id)).toBe(STARTER);
  const short = `${STARTER}\n  B --> C`;
  await sourceText(page).fill(short);
  await expect(sourceEditor(page).getByText("too long")).toHaveCount(0);
  await expect.poll(() => sourceOf(board, id)).toBe(short);
  await board.press("Escape");
  await expect(sourceEditor(page)).toBeHidden();
  await expect(notice(board)).toHaveCount(0);
});

test("Close the editor on a source that is too long: a message says what the diagram kept, and the text is there again", async ({ board, page }) => {
  const id = await addDiagram(board, 300, 400);
  for (const close of [() => board.press("Escape"), () => board.click(300, 700)]) {
    await openEditor(board);
    await sourceText(page).fill(LONG);
    await close();
    await expect(sourceEditor(page)).toBeHidden();
    await expect(notice(board)).toContainText("too long, so the diagram keeps its last one that fits");
    expect(await sourceOf(board, id)).toBe(STARTER);
    await board.click(300, 400);
    await openEditor(board);
    await expect(sourceText(page)).toHaveValue(LONG);
    await expect(sourceEditor(page).getByText(WHY)).toBeVisible();
    await expect(notice(board)).toHaveCount(0);
    await board.press("Escape");
  }
});

test("Discard a source that is too long: the editor has the diagram's source again", async ({ board, page }) => {
  await addDiagram(board, 300, 400);
  await openEditor(board);
  await sourceText(page).fill(LONG);
  await sourceEditor(page).getByRole("button", { name: "Discard" }).click();
  await expect(sourceText(page)).toHaveValue(STARTER);
  await expect(sourceText(page)).toBeFocused();
  await board.press("Escape");
  await expect(sourceEditor(page)).toBeHidden();
  await expect(notice(board)).toHaveCount(0);
});

test("A source that is too long in the inspector: it says so, and keeps the text while another object is selected", async ({ board }) => {
  const id = await addDiagram(board, 300, 400);
  await inspectorText(board).fill(LONG);
  await expect(board.inspector().getByText(WHY)).toBeVisible();
  await board.press("Escape");
  await expect(inspectorText(board)).not.toBeFocused();
  await expect(inspectorText(board)).toHaveValue(LONG);
  await board.click(300, 700);
  await expect(notice(board)).toContainText("too long, so the diagram keeps its last one that fits");
  expect(await sourceOf(board, id)).toBe(STARTER);
  await board.click(300, 400);
  await expect(inspectorText(board)).toHaveValue(LONG);
  await board.inspector().getByRole("button", { name: "Discard" }).click();
  await expect(inspectorText(board)).toHaveValue(STARTER);
});

test("a mind map with a source that is too long opens in the source editor, as one with an error does", { tag: "@regression" }, async ({ board, page }) => {
  const id = await addDiagram(board, 300, 400, "mindmap\n  root((T))");
  await openEditor(board);
  await sourceText(page).fill(`mindmap\n  root((T))\n  %% ${"x".repeat(50_000)}`);
  await board.press("Escape");
  await expect(sourceEditor(page)).toBeHidden();
  const { x, y, w, h } = (await board.objects()).find((o) => o.id === id) as unknown as { x: number; y: number; w: number; h: number };
  await page.mouse.dblclick(x + w / 2, y + h / 2);
  await expect(sourceEditor(page).getByText("too long")).toBeVisible();
});
