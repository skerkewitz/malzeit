// board-files, and opening in undo-history.
import { readFile } from "node:fs/promises";
import { Board, expect, test, type BoardObject } from "./fixtures";

/** Presses `key` (Ctrl+S by default) and returns the downloaded file's name and content. */
async function save(board: Board, key = "Control+s"): Promise<{ name: string; data: { malzeit: number; objects: BoardObject[] } }> {
  const [download] = await Promise.all([board.page.waitForEvent("download"), board.page.keyboard.press(key)]);
  return { name: download.suggestedFilename(), data: JSON.parse(await readFile((await download.path())!, "utf8")) };
}

/** Opens a file with the given name and content through the file chooser, which `trigger`
 * brings up (the Open button by default), and gives `answer` to the question before unsaved
 * changes are replaced. */
async function openFile(
  board: Board,
  name: string,
  content: string | Buffer,
  options: { trigger?: () => Promise<void>; answer?: "Replace" | "Cancel" } = {},
): Promise<void> {
  const [chooser] = await Promise.all([
    board.page.waitForEvent("filechooser"),
    options.trigger ? options.trigger() : board.button("Open").click(),
  ]);
  await chooser.setFiles({ name, mimeType: "application/octet-stream", buffer: Buffer.from(content) });
  if (options.answer) await question(board).getByRole("button", { name: options.answer }).click();
  await board.frame();
  await board.frame();
}

function question(board: Board) {
  return board.page.getByRole("dialog", { name: "Replace the board?" });
}

/** Drops a file with the given name and content on the page at (x, y). */
async function dropFile(board: Board, name: string, content: string, x: number, y: number): Promise<void> {
  await board.page.evaluate(
    ([name, content, x, y]) => {
      const data = new DataTransfer();
      data.items.add(new File([content], name));
      const target = document.elementFromPoint(x, y)!;
      for (const type of ["dragenter", "dragover", "drop"]) {
        target.dispatchEvent(new DragEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, dataTransfer: data }));
      }
    },
    [name, content, x, y] as const,
  );
  await board.frame();
  await board.frame();
}

/** The text of a .malzeit file with these objects. */
function boardFile(objects: object[], version = 1): string {
  return JSON.stringify({ malzeit: version, objects });
}

const NOTE = { type: "note", w: 200, h: 200, text: "", color: "#ffec99" };
const twoNotes = boardFile([
  { ...NOTE, id: "n1", x: 100, y: 100, text: "one" },
  { ...NOTE, id: "n2", x: 400, y: 100, text: "two" },
]);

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

test("the Open button replaces the board with the file's, nothing selected", async ({ board }) => {
  await board.drag([[200, 500], [400, 500]]);
  await board.press("Control+a");
  await openFile(board, "two.malzeit", twoNotes, { answer: "Replace" });
  expect((await board.objects()).map((o) => [o.id, o.text])).toEqual([["n1", "one"], ["n2", "two"]]);
  expect(await board.selection()).toEqual([]);
});

test("Ctrl+O opens the file chooser, also from a field", async ({ board, page }) => {
  await board.press("t");
  await board.click(200, 500);
  await page.keyboard.type("draft");
  await openFile(board, "two.malzeit", twoNotes, { trigger: () => page.keyboard.press("Control+o"), answer: "Replace" });
  expect((await board.objects()).map((o) => o.id)).toEqual(["n1", "n2"]);
});

test("a file dropped on the canvas opens", async ({ board }) => {
  await dropFile(board, "two.malzeit", twoNotes, 600, 500);
  expect((await board.objects()).map((o) => o.id)).toEqual(["n1", "n2"]);
});

test("a saved board comes back whole when the file is opened", async ({ board, browser, baseURL }) => {
  await board.drag([[100, 600], [200, 650], [300, 600]]);
  await board.button("Red").click();
  await board.press("l");
  await board.drag([[100, 200], [300, 200]]);
  await note(board, 800, 400, "API");
  await board.press("a");
  await board.drag([[600, 650], [800, 400]]);
  const objects = await board.objects();
  const { name, data } = await save(board);
  const context = await browser.newContext({ baseURL });
  const other = new Board(await context.newPage());
  await other.page.goto("/?test");
  await expect(other.page.getByRole("toolbar")).toBeVisible();
  await openFile(other, name, JSON.stringify(data));
  expect(await other.objects()).toEqual(objects);
  await context.close();
});

test("an opened board is saved under the file's name", async ({ board }) => {
  await openFile(board, "architecture.malzeit", twoNotes);
  await board.drag([[200, 600], [400, 600]]);
  expect((await save(board)).name).toBe("architecture.malzeit");
});

for (const [what, name, content, says] of [
  ["a picture", "photo.png", "\x89PNG\r\n\x1a\n\0\0\0\rIHDR", /not a malzeit board/],
  ["a newer format", "future.malzeit", boardFile([], 2), /newer version of malzeit/],
  ["an object malzeit cannot draw", "odd.malzeit", boardFile([{ id: "x", type: "hexagon" }]), /cannot draw/],
] as const) {
  test(`${what} is refused with a message and the board stays`, async ({ board, page }) => {
    await board.drag([[200, 500], [400, 500]]);
    const before = await board.objects();
    await openFile(board, name, content);
    await expect(page.getByRole("alert")).toContainText(says);
    expect(await board.objects()).toEqual(before);
    await page.getByRole("button", { name: "Dismiss" }).click();
    await expect(page.getByRole("alert")).toHaveCount(0);
  });
}

test("a small board opens centred at 100%", async ({ board }) => {
  await openFile(board, "one.malzeit", boardFile([{ ...NOTE, id: "n", x: 1000, y: 1000 }]));
  // The note's middle (1100, 1100) in the middle of the 920 x 800 canvas beside the inspector.
  expect(await board.view()).toEqual({ x: 640, y: 700, zoom: 1 });
});

test("a large board opens zoomed out so that everything shows", async ({ board }) => {
  const rect = { type: "rect", w: 100, h: 100, color: "#1e1e1e", width: 3 };
  await openFile(board, "wide.malzeit", boardFile([{ ...rect, id: "a", x: 0, y: 0 }, { ...rect, id: "b", x: 4700, y: 0 }]));
  const { x, y, zoom } = await board.view();
  expect(zoom).toBeLessThan(1);
  for (const cx of [0, 4800]) {
    const sx = (cx - x) * zoom;
    expect(sx).toBeGreaterThanOrEqual(0);
    expect(sx).toBeLessThanOrEqual(920);
  }
  expect((50 - y) * zoom).toBeCloseTo(400, 0);
});

test("an empty board opens at 100% from the origin", async ({ board, page }) => {
  await page.mouse.move(600, 400);
  await page.mouse.wheel(0, -300);
  await openFile(board, "empty.malzeit", boardFile([]));
  expect(await board.view()).toEqual({ x: 0, y: 0, zoom: 1 });
});

test("opening asks before unsaved changes are replaced, and Cancel keeps them", async ({ board, page }) => {
  await board.drag([[200, 500], [400, 500]]);
  await openFile(board, "two.malzeit", twoNotes);
  await expect(question(board)).toBeVisible();
  await expect(question(board)).toContainText('"two.malzeit"');
  await question(board).getByRole("button", { name: "Cancel" }).click();
  await expect(question(board)).toHaveCount(0);
  expect((await board.objects()).map((o) => o.type)).toEqual(["stroke"]);
  // Escape cancels too.
  await openFile(board, "two.malzeit", twoNotes);
  await expect(question(board)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(question(board)).toHaveCount(0);
  expect((await board.objects()).map((o) => o.type)).toEqual(["stroke"]);
});

test("Delete and Escape in the question leave the selected objects alone", async ({ board, page }) => {
  await board.drag([[200, 500], [400, 500]]);
  await board.press("v");
  await board.click(300, 500);
  const selected = await board.selection();
  expect(selected).toHaveLength(1);
  await openFile(board, "two.malzeit", twoNotes);
  await expect(question(board)).toBeVisible();
  await page.keyboard.press("Delete");
  await page.keyboard.press("Escape");
  await expect(question(board)).toHaveCount(0);
  expect((await board.objects()).map((o) => o.type)).toEqual(["stroke"]);
  expect(await board.selection()).toEqual(selected);
});

test("a saved board, a fresh one and an emptied one are replaced without a question", async ({ board }) => {
  await openFile(board, "two.malzeit", twoNotes);
  expect(await board.objects()).toHaveLength(2);
  await board.press("p");
  await board.drag([[200, 600], [400, 600]]);
  await save(board);
  await openFile(board, "two.malzeit", twoNotes);
  await expect(question(board)).toHaveCount(0);
  expect(await board.objects()).toHaveLength(2);
  await board.press("Control+a");
  await board.press("Delete");
  await openFile(board, "two.malzeit", twoNotes);
  await expect(question(board)).toHaveCount(0);
  expect(await board.objects()).toHaveLength(2);
});

test("the title names the board and marks unsaved changes", async ({ board, page }) => {
  await expect(page).toHaveTitle("malzeit");
  await board.drag([[200, 600], [400, 600]]);
  await expect(page).toHaveTitle("\u2022 malzeit");
  await openFile(board, "architecture.malzeit", twoNotes, { answer: "Replace" });
  await expect(page).toHaveTitle("architecture \u00b7 malzeit");
  await board.press("p");
  await board.drag([[200, 600], [400, 600]]);
  await expect(page).toHaveTitle("\u2022 architecture \u00b7 malzeit");
  await save(board);
  await expect(page).toHaveTitle("architecture \u00b7 malzeit");
});

test("a new board takes the saved name for the title", async ({ board, page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 18, 14, 30));
  await board.drag([[200, 600], [400, 600]]);
  await save(board);
  await expect(page).toHaveTitle("malzeit-2026-12-18-1430 \u00b7 malzeit");
});

test("opening a file starts a new history", async ({ board }) => {
  await board.drag([[200, 600], [400, 600]]);
  await openFile(board, "two.malzeit", twoNotes, { answer: "Replace" });
  await expect(board.button("Undo")).toBeDisabled();
  await board.press("Control+z");
  expect((await board.objects()).map((o) => o.id)).toEqual(["n1", "n2"]);
});
