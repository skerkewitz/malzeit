// board-files, and opening in undo-history.
import { readFile } from "node:fs/promises";
import { expect, test, type Board, type BoardObject } from "./fixtures";

/** Presses `key` (Ctrl+S by default) and returns the downloaded file's name and content. */
async function save(board: Board, key = "Control+s"): Promise<{ name: string; data: { malzeit: number; objects: BoardObject[] } }> {
  const [download] = await Promise.all([board.page.waitForEvent("download"), board.page.keyboard.press(key)]);
  return { name: download.suggestedFilename(), data: JSON.parse(await readFile((await download.path())!, "utf8")) };
}

async function note(board: Board, x: number, y: number, text: string): Promise<void> {
  await board.press("n");
  await board.click(x, y);
  await board.page.keyboard.type(text);
  await board.press("Escape");
}

test("the engine reports one change per stroke and per undo, none while dragging", async ({ board, page }) => {
  expect(await board.boardChanges()).toBe(0);
  await page.mouse.move(200, 300);
  await page.mouse.down();
  await page.mouse.move(400, 350, { steps: 5 });
  await board.frame();
  expect(await board.boardChanges()).toBe(0);
  await page.mouse.up();
  await board.frame();
  expect(await board.boardChanges()).toBe(1);
  await board.press("Control+z");
  expect(await board.boardChanges()).toBe(2);
  // Nothing left to undo: no change.
  await board.press("Control+z");
  expect(await board.boardChanges()).toBe(2);
  await board.press("Control+y");
  expect(await board.boardChanges()).toBe(3);
});

test("Ctrl+S downloads the board as a .malzeit file", async ({ board }) => {
  await board.press("r");
  await board.drag([[200, 200], [300, 300]]);
  await note(board, 600, 400, "API");
  const { name, data } = await save(board);
  expect(name).toMatch(/^malzeit-\d{4}-\d{2}-\d{2}-\d{4}\.malzeit$/);
  expect(data.malzeit).toBe(1);
  expect(data.objects).toEqual(await board.objects());
  // Saving changes nothing on the board.
  await expect(board.button("Undo")).toBeEnabled();
  expect(await board.objects()).toHaveLength(2);
});

test("the Save button downloads the board too", async ({ board, page }) => {
  await board.drag([[200, 300], [400, 300]]);
  const [download] = await Promise.all([page.waitForEvent("download"), board.button("Save").click()]);
  expect(download.suggestedFilename()).toMatch(/\.malzeit$/);
});

test("Ctrl+S while writing a note finishes it and saves it", async ({ board, page }) => {
  await board.press("n");
  await board.click(400, 400);
  await page.keyboard.type("API");
  const { data } = await save(board);
  await expect(board.noteField()).toHaveCount(0);
  expect(data.objects).toEqual([expect.objectContaining({ type: "note", text: "API" })]);
});

test("a file holds every kind of object with all its properties", async ({ board, page }) => {
  await board.drag([[100, 600], [200, 650], [300, 600]]);
  await board.button("Red").click();
  await board.button("Thick").click();
  await board.press("l");
  await board.drag([[100, 200], [300, 200]]);
  await board.press("o");
  await board.drag([[400, 150], [550, 250]]);
  await board.press("t");
  await board.click(100, 400);
  await page.keyboard.type("Hello");
  await board.press("Escape");
  await board.press("n");
  await board.button("Pink").click();
  await board.click(800, 400);
  await page.keyboard.type("API");
  await board.press("Escape");
  await board.press("a");
  await board.drag([[600, 650], [800, 400]]);
  const { data } = await save(board);
  const objects = await board.objects();
  expect(objects.map((o) => o.type)).toEqual(["stroke", "line", "ellipse", "text", "note", "arrow"]);
  expect(data.objects).toEqual(objects);
  expect(data.objects[1]).toMatchObject({ color: "#e03131", width: 6 });
  expect(data.objects[4]).toMatchObject({ color: "#fcc2d7" });
  expect(data.objects[5]).toMatchObject({ end: { id: objects[4].id } });
});

test("a new board is named after the date and time", async ({ board, page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 18, 14, 30));
  await board.drag([[200, 300], [400, 300]]);
  expect((await save(board)).name).toBe("malzeit-2026-12-18-1430.malzeit");
});

test("Ctrl+S does nothing during a drag", async ({ board, page }) => {
  let downloads = 0;
  page.on("download", () => downloads++);
  await page.mouse.move(200, 300);
  await page.mouse.down();
  await page.mouse.move(300, 300, { steps: 3 });
  await page.keyboard.press("Control+s");
  await page.mouse.up();
  await board.frame();
  expect(downloads).toBe(0);
  expect(await board.objects()).toHaveLength(1);
});

test("the browser's own save action does not run, also from a field", async ({ board, page }) => {
  await page.evaluate(() => {
    const w = window as unknown as { prevented: boolean[] };
    w.prevented = [];
    window.addEventListener("keydown", (e) => {
      if (e.key.toLowerCase() === "s" && e.ctrlKey) w.prevented.push(e.defaultPrevented);
    });
  });
  await board.drag([[200, 300], [400, 300]]);
  await save(board);
  await board.press("t");
  await board.click(200, 500);
  await save(board);
  expect(await page.evaluate(() => (window as unknown as { prevented: boolean[] }).prevented)).toEqual([true, true]);
});
