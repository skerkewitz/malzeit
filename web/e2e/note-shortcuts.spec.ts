// Keys that help with Markdown while a note is open for writing (formatted-text spec,
// "Formatting keys while writing", "Formatting several lines", "Lists continue on Enter",
// "Writing keys are one undo step").
import type { Locator } from "@playwright/test";
import { Board, expect, test } from "./fixtures";

/** Places a new note at (400, 400) and types `text` into it; returns its field. */
async function write(board: Board, text: string): Promise<Locator> {
  await board.press("n");
  await board.click(400, 400);
  await board.page.keyboard.type(text);
  return board.noteField();
}

/** Selects the last `n` characters before the caret. */
async function selectBack(board: Board, n: number): Promise<void> {
  for (let i = 0; i < n; i++) await board.page.keyboard.press("Shift+ArrowLeft");
}

const selected = (field: Locator) =>
  field.evaluate((f: HTMLTextAreaElement) => f.value.slice(f.selectionStart, f.selectionEnd));

test("Bold a selected word: Ctrl+B puts the marks around it and takes them away again", async ({ board, page }) => {
  const field = await write(board, "ship today");
  await selectBack(board, 5);
  await page.keyboard.press("Control+b");
  await expect(field).toHaveValue("ship **today**");
  expect(await selected(field)).toBe("today");
  await page.keyboard.press("Control+b");
  await expect(field).toHaveValue("ship today");
  expect(await selected(field)).toBe("today");
  await board.press("Escape");
  expect((await board.objects())[0]).toMatchObject({ text: "ship today", markdown: true });
});

test("Italic without a selection: Ctrl+I puts an empty pair with the caret between", async ({ board, page }) => {
  const field = await write(board, "");
  await page.keyboard.press("Control+i");
  await page.keyboard.type("soon");
  await expect(field).toHaveValue("*soon*");
});

test("Formatting keys in a plain note: Ctrl+B changes nothing", async ({ board, page }) => {
  await board.press("n");
  await (await board.style("Plain")).click();
  await board.click(400, 400);
  await page.keyboard.type("ship today");
  await selectBack(board, 5);
  await page.keyboard.press("Control+b");
  // Enter starts a plain line too: what comes after it shows the key was handled.
  await page.keyboard.press("ArrowRight");
  await page.keyboard.type("\n- a\nb");
  await expect(board.noteField()).toHaveValue("ship today\n- a\nb");
});

test("Bold two items: each line is marked after its marker", async ({ board, page }) => {
  const field = await write(board, "- a");
  // Shift+Enter starts a plain line, so the second marker is typed by hand.
  await page.keyboard.press("Shift+Enter");
  await page.keyboard.type("- b");
  await page.keyboard.press("Control+a");
  await page.keyboard.press("Control+b");
  await expect(field).toHaveValue("- **a**\n- **b**");
});

test("The next item of a checklist: Enter starts an empty box", async ({ board, page }) => {
  const field = await write(board, "- [x] slides\n");
  await expect(field).toHaveValue("- [x] slides\n- [ ] ");
  await page.keyboard.type("room");
  await expect(field).toHaveValue("- [x] slides\n- [ ] room");
});

test("The next number: Enter counts on", async ({ board }) => {
  const field = await write(board, "1. agenda\nnotes");
  await expect(field).toHaveValue("1. agenda\n2. notes");
});

test("An empty item ends the list: its marker goes", async ({ board }) => {
  const field = await write(board, "- a\n\nb");
  await expect(field).toHaveValue("- a\nb");
});

test("Undo a formatting key: Ctrl+Z in the field takes back only the marks", async ({ board, page }) => {
  const field = await write(board, "ship today");
  await selectBack(board, 5);
  await page.keyboard.press("Control+b");
  await expect(field).toHaveValue("ship **today**");
  await page.keyboard.press("Control+z");
  await expect(field).toHaveValue("ship today");
  // Enter in a list is one step as well.
  await page.keyboard.press("End");
  await page.keyboard.type("\n- a\n");
  await expect(field).toHaveValue("ship today\n- a\n- ");
  await page.keyboard.press("Control+z");
  await expect(field).toHaveValue("ship today\n- a");
});
