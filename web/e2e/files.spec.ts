// board-files, and opening in undo-history.
import { createHash } from "node:crypto";
import { Board, expect, test, toolbar, kindOf, type BoardObject } from "./fixtures";
import { dragFiles, dropEdge, dropLine, openFile, question, save } from "./files";
import { images, pastePicture } from "./pictures";
import { FORMAT_VERSION, storedObject } from "../src/engine/format";
import type { BoardObject as EngineObject } from "../src/engine/types";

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

/** The text of a .malzeit file with one image whose picture is a PNG header that declares
 * `width` × `height` pixels (images spec, "Received pictures with too many pixels"). */
function imageFile(width: number, height: number): string {
  const bytes = Buffer.alloc(33);
  Buffer.from("\x89PNG\r\n\x1a\n\0\0\0\rIHDR", "latin1").copy(bytes);
  bytes.writeUInt32BE(width, 16);
  bytes.writeUInt32BE(height, 20);
  const picture = `sha256-${createHash("sha256").update(bytes).digest("hex")}`;
  const image = { id: "i", type: "image", x: 0, y: 0, w: 300, h: 300, picture };
  return JSON.stringify({ malzeit: 2, objects: [image], images: { [picture]: { type: "image/png", data: bytes.toString("base64") } } });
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

/** An object as files of version 1 and 2 hold it: a shape as a `rect` or `ellipse` object
 * (board-files spec, "Files of older malzeit"). */
function oldForm(o: BoardObject): BoardObject {
  if (o.type !== "shape") return o;
  return { id: o.id, type: o.shape as string, x: o.x, y: o.y, w: o.w, h: o.h, color: o.color, width: o.width };
}

test("the engine reports one change per stroke and per undo, none while dragging", { tag: "@internal" }, async ({ board, page }) => {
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

test("Save with the key: Ctrl+S downloads the board as a .malzeit file", async ({ board }) => {
  await board.press("r");
  await board.drag([[200, 200], [300, 300]]);
  await note(board, 600, 400, "API");
  const { name, data } = await save(board);
  expect(name).toMatch(/^malzeit-\d{4}-\d{2}-\d{2}-\d{4}\.malzeit$/);
  // Every board in the newest version, also one malzeit 0.1.0 could show (ADR-6HRH9KN6).
  expect(data.malzeit).toBe(FORMAT_VERSION);
  expect(data.objects).toEqual(await board.objects());
  // Saving changes nothing on the board.
  await expect(board.history("Undo")).toBeEnabled();
  expect(await board.objects()).toHaveLength(2);
});

test("Save from the menu: Save downloads the board", async ({ board, page }) => {
  await board.drag([[200, 300], [400, 300]]);
  const [download] = await Promise.all([page.waitForEvent("download"), board.menu("Save")]);
  expect(download.suggestedFilename()).toMatch(/\.malzeit$/);
});

test("Save while writing: the note is finished and saved", async ({ board, page }) => {
  await board.press("n");
  await board.click(400, 400);
  await page.keyboard.type("API");
  const { data } = await save(board);
  await expect(board.noteField()).toHaveCount(0);
  expect(data.objects).toEqual([expect.objectContaining({ type: "note", text: "API" })]);
});

test("Everything comes back: a file holds every kind of object with all its properties", async ({ board, page }) => {
  await board.drag([[100, 600], [200, 650], [300, 600]]);
  await (await board.style("Red")).click();
  await board.width(6);
  await board.press("l");
  await board.drag([[100, 200], [300, 200]]);
  await board.press("o");
  await board.drag([[400, 180], [550, 280]]);
  await board.press("t");
  await board.click(100, 400);
  await page.keyboard.type("Hello");
  await board.press("Escape");
  await board.press("n");
  await (await board.style("Pink")).click();
  await board.closePopup();
  await board.click(800, 400);
  await page.keyboard.type("API");
  await board.deselect();
  await board.press("a");
  await board.drag([[600, 650], [800, 400]]);
  const { data } = await save(board);
  const objects = await board.objects();
  expect(objects.map(kindOf)).toEqual(["stroke", "line", "ellipse", "text", "note", "arrow"]);
  // The stroke's points as compact text (ADR-6HRH9JCS), the rest as on the board.
  expect(data.objects).toEqual(objects.map((o) => storedObject(o as unknown as EngineObject)));
  expect(data.objects[0]!.points).toEqual(expect.any(String));
  expect(data.objects[1]).toMatchObject({ color: "#e03131", width: 6 });
  expect(data.objects[4]).toMatchObject({ color: "#fcc2d7" });
  expect(data.objects[5]).toMatchObject({ end: { id: objects[4].id } });
});

/** The lines of `text` that `other` does not have. */
const linesNotIn = (text: string, other: string) => text.split("\n").filter((line) => !other.split("\n").includes(line));

test("Move one box: the file changes in the line of the box, and the browser keeps the board on one line", async ({ board }) => {
  await board.drag([[100, 600], [200, 650], [300, 600]]);
  await board.press("r");
  await board.drag([[200, 200], [300, 300]]);
  await note(board, 800, 400, "API");
  const before = await save(board);
  const id = (await board.objects())[1]!.id;
  await board.press("v");
  await board.drag([[200, 250], [260, 290]]);
  const after = await save(board);
  expect(after.data.objects.find((o) => o.id === id)).not.toEqual(before.data.objects.find((o) => o.id === id));
  const [gone, come] = [linesNotIn(before.text, after.text), linesNotIn(after.text, before.text)];
  expect(gone).toEqual([expect.stringContaining(`{"id":"${id}","type":"shape",`)]);
  expect(come).toEqual([expect.stringContaining(`{"id":"${id}","type":"shape",`)]);
  expect(after.text.endsWith("}\n")).toBe(true);
  await expect.poll(() => board.page.evaluate(() => localStorage.getItem("malzeit.board"))).toContain(id);
  expect(await board.page.evaluate(() => localStorage.getItem("malzeit.board"))).not.toContain("\n");
});

test("Add an object: the file has one line more", async ({ board }) => {
  await board.press("r");
  await board.drag([[200, 200], [300, 300]]);
  const before = await save(board);
  await board.press("r");
  await board.drag([[500, 200], [600, 300]]);
  const after = await save(board);
  expect(linesNotIn(before.text, after.text)).toEqual([]);
  expect(linesNotIn(after.text, before.text)).toHaveLength(1);
});

test("Take a change back; Save an opened board: the file is the same", async ({ board }) => {
  const shape = { id: "s", type: "shape", shape: "rect", x: 100, y: 100, w: 200, h: 100, color: "#1e1e1e", width: 3, fill: "#ffec99", text: "API", locked: false };
  await openFile(board, "plan.malzeit", boardFile([shape], FORMAT_VERSION));
  const before = await save(board);
  await board.press("v");
  await board.press("Control+a");
  await (await board.style("No fill")).click();
  await expect.poll(async () => (await board.objects())[0]!.fill).toBeUndefined();
  await board.press("Control+z");
  // The fill is back, behind the properties it stood before.
  expect(Object.keys((await board.objects())[0]!).at(-1)).toBe("fill");
  expect((await save(board)).text).toBe(before.text);
  await openFile(board, "plan.malzeit", before.text);
  expect((await save(board)).text).toBe(before.text);
});

test("New board: the file is named after the date and time", async ({ board, page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 18, 14, 30));
  await board.drag([[200, 300], [400, 300]]);
  expect((await save(board)).name).toBe("malzeit-2026-12-18-1430.malzeit");
});

test("Ctrl+S does nothing during a drag", { tag: "@regression" }, async ({ board, page }) => {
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

test("the browser's own save action does not run, also from a field", { tag: "@regression" }, async ({ board, page }) => {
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

test("Open with the button: the board is replaced by the file's, nothing selected", async ({ board }) => {
  await board.drag([[200, 500], [400, 500]]);
  await board.press("Control+a");
  await openFile(board, "two.malzeit", twoNotes, { answer: "Replace" });
  expect((await board.objects()).map((o) => [o.id, o.text])).toEqual([["n1", "one"], ["n2", "two"]]);
  expect(await board.selection()).toEqual([]);
});

test("Open with Ctrl+O: the file chooser opens, also from a field", async ({ board, page }) => {
  await board.press("t");
  await board.click(200, 500);
  await page.keyboard.type("draft");
  await openFile(board, "two.malzeit", twoNotes, { trigger: () => page.keyboard.press("Control+o"), answer: "Replace" });
  expect((await board.objects()).map((o) => o.id)).toEqual(["n1", "n2"]);
});

test("Open with Ctrl+O: it works as the first thing on a page just opened", async ({ board, page }) => {
  await openFile(board, "two.malzeit", twoNotes, { trigger: () => page.keyboard.press("Control+o") });
  expect((await board.objects()).map((o) => o.id)).toEqual(["n1", "n2"]);
});

test("Drop a file: a file dropped on the canvas opens", async ({ board }) => {
  await dropFile(board, "two.malzeit", twoNotes, 600, 500);
  expect((await board.objects()).map((o) => o.id)).toEqual(["n1", "n2"]);
});

test("Drag a picture over the board: the line says that it is added, beside the pointer", async ({ board }) => {
  await board.drag([[100, 600], [200, 650]]);
  await dragFiles(board, "dragover", [{ name: "shot.png", type: "image/png" }], 600, 400);
  await expect(dropLine(board)).toHaveText("Add the picture here");
  await expect(dropEdge(board)).toHaveCount(0);
  const at = (await dropLine(board).boundingBox())!;
  expect(at.x).toBeGreaterThan(600);
  expect(at.x).toBeLessThan(630);
  // At the right side of the window it goes to the left of the pointer.
  const { width } = board.page.viewportSize()!;
  await dragFiles(board, "dragover", [{ name: "shot.png", type: "image/png" }], width - 20, 400);
  await expect.poll(async () => (await dropLine(board).boundingBox())!.x + (await dropLine(board).boundingBox())!.width).toBeLessThan(width - 20);
});

test("Drag a board file over the board: the line and the edge say that it is replaced, until the file leaves", async ({ board }) => {
  await dragFiles(board, "dragover", [{ name: "two.malzeit", type: "" }]);
  await expect(dropLine(board)).toHaveText("A board file opens here");
  await expect(dropEdge(board)).toHaveCount(0);
  await dragFiles(board, "dragleave", []);
  await board.drag([[100, 600], [200, 650]]);
  await dragFiles(board, "dragover", [{ name: "two.malzeit", type: "" }]);
  await expect(dropLine(board)).toHaveText("A board file replaces this board");
  await expect(dropEdge(board)).toBeVisible();
  await dragFiles(board, "dragleave", []);
  await expect(dropLine(board)).toHaveCount(0);
  await expect(dropEdge(board)).toHaveCount(0);
  // A drop takes them away too.
  await dropFile(board, "two.malzeit", twoNotes, 600, 500);
  await expect(question(board)).toBeVisible();
  await expect(dropLine(board)).toHaveCount(0);
});

test("Drag a document over the board: the line says that malzeit cannot open it", async ({ board }) => {
  await board.drag([[100, 600], [200, 650]]);
  await dragFiles(board, "dragover", [{ name: "notes.txt", type: "text/plain" }]);
  await expect(dropLine(board)).toHaveText("malzeit cannot open this kind of file");
  await expect(dropEdge(board)).toHaveCount(0);
});

test("Drag a file that may be a board: the line names what happens to a board file and to a picture", async ({ board }) => {
  await board.drag([[100, 600], [200, 650]]);
  await dragFiles(board, "dragover", [{ name: "board.json", type: "application/json" }]);
  await expect(dropLine(board)).toHaveText("A board file replaces this board, a picture is added to it");
  await expect(dropEdge(board)).toHaveCount(0);
});

test("Everything comes back: a saved board comes back whole in another browser", async ({ board, browser, baseURL }) => {
  await board.drag([[100, 600], [200, 650], [300, 600]]);
  await (await board.style("Red")).click();
  await board.press("l");
  await board.drag([[100, 200], [300, 200]]);
  await note(board, 800, 400, "API");
  await board.press("a");
  await board.drag([[600, 650], [800, 400]]);
  const objects = await board.objects();
  const { name, data } = await save(board);
  const context = await browser.newContext({ baseURL: baseURL! });
  const other = new Board(await context.newPage());
  await other.page.goto("/?test");
  await expect(toolbar(other.page)).toBeVisible();
  await openFile(other, name, JSON.stringify(data));
  expect(await other.objects()).toEqual(objects);
  await context.close();
});

test("Opened board: it is saved under the file's name", async ({ board }) => {
  await openFile(board, "architecture.malzeit", twoNotes);
  await board.drag([[200, 600], [400, 600]]);
  expect((await save(board)).name).toBe("architecture.malzeit");
});

for (const [scenario, what, name, content, says] of [
  ["A picture", "a picture", "photo.png", "\x89PNG\r\n\x1a\n\0\0\0\rIHDR", /not a malzeit board/],
  ["A newer format", "a newer format", "future.malzeit", boardFile([], FORMAT_VERSION + 1), /newer version of malzeit/],
  ["An object malzeit cannot draw", "an object malzeit cannot draw", "odd.malzeit", boardFile([{ id: "x", type: "hexagon" }]), /cannot draw/],
  ["A file with a picture of too many pixels", "a picture of 30,000 by 30,000 pixels", "huge.malzeit", imageFile(30_000, 30_000), /cannot draw/],
] as const) {
  test(`${scenario}: ${what} is refused with a message and the board stays`, async ({ board, page }) => {
    await board.drag([[200, 500], [400, 500]]);
    const before = await board.objects();
    await openFile(board, name, content);
    await expect(page.getByRole("alert")).toContainText(says);
    expect(await board.objects()).toEqual(before);
    await page.getByRole("button", { name: "Dismiss" }).click();
    await expect(page.getByRole("alert")).toHaveCount(0);
  });
}

test("A file with a picture of too many pixels: a picture within 16 million pixels opens", async ({ board }) => {
  // The same file as the refused one above, with a picture of 4000 by 4000 pixels.
  await openFile(board, "large.malzeit", imageFile(4000, 4000));
  expect((await board.objects()).map(kindOf)).toEqual(["image"]);
});

test("A small board: it opens centred at 100%", async ({ board }) => {
  await openFile(board, "one.malzeit", boardFile([{ ...NOTE, id: "n", x: 1000, y: 1000 }]));
  // The note's middle (1100, 1100) in the middle of the 960 x 800 canvas beside the inspector.
  expect(await board.view()).toEqual({ x: 620, y: 700, zoom: 1 });
});

test("A large board: it opens zoomed out so that everything shows", async ({ board }) => {
  const rect = { type: "rect", w: 100, h: 100, color: "#1e1e1e", width: 3 };
  await openFile(board, "wide.malzeit", boardFile([{ ...rect, id: "a", x: 0, y: 0 }, { ...rect, id: "b", x: 4700, y: 0 }]));
  const { x, y, zoom } = await board.view();
  expect(zoom).toBeLessThan(1);
  for (const cx of [0, 4800]) {
    const sx = (cx - x) * zoom;
    expect(sx).toBeGreaterThanOrEqual(0);
    expect(sx).toBeLessThanOrEqual(960);
  }
  expect((50 - y) * zoom).toBeCloseTo(400, 0);
});

test("an empty board opens at 100% from the origin", { tag: "@regression" }, async ({ board, page }) => {
  await page.mouse.move(600, 400);
  await page.mouse.wheel(0, -300);
  await openFile(board, "empty.malzeit", boardFile([]));
  expect(await board.view()).toEqual({ x: 0, y: 0, zoom: 1 });
});

test("Cancel: opening asks before unsaved changes are replaced, and Cancel keeps them", async ({ board, page }) => {
  await board.drag([[200, 500], [400, 500]]);
  await openFile(board, "two.malzeit", twoNotes);
  await expect(question(board)).toBeVisible();
  await expect(question(board)).toContainText('"two.malzeit"');
  await question(board).getByRole("button", { name: "Cancel" }).click();
  await expect(question(board)).toHaveCount(0);
  expect((await board.objects()).map(kindOf)).toEqual(["stroke"]);
  // Escape cancels too.
  await openFile(board, "two.malzeit", twoNotes);
  await expect(question(board)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(question(board)).toHaveCount(0);
  expect((await board.objects()).map(kindOf)).toEqual(["stroke"]);
});

test("Delete and Escape in the question leave the selected objects alone", { tag: "@regression" }, async ({ board, page }) => {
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
  expect((await board.objects()).map(kindOf)).toEqual(["stroke"]);
  expect(await board.selection()).toEqual(selected);
});

test("Saved board: a saved board, a fresh one and an emptied one are replaced without a question", async ({ board }) => {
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

test("After a change: the title names the board and marks unsaved changes", async ({ board, page }) => {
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

test("After a change: a new board takes the saved name for the title", async ({ board, page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 18, 14, 30));
  await board.drag([[200, 600], [400, 600]]);
  await save(board);
  await expect(page).toHaveTitle("malzeit-2026-12-18-1430 \u00b7 malzeit");
});

test("Open a file: opening a file starts a new history", async ({ board }) => {
  await board.drag([[200, 600], [400, 600]]);
  await openFile(board, "two.malzeit", twoNotes, { answer: "Replace" });
  await expect(board.history("Undo")).toBeDisabled();
  await board.press("Control+z");
  expect((await board.objects()).map((o) => o.id)).toEqual(["n1", "n2"]);
});

test.describe("Shapes in files", () => {
  test("Shapes come back: a dashed cylinder filled light grey, with large growing text", async ({ board, browser, baseURL, page }) => {
    await board.press("r");
    await (await board.style("Light grey")).click();
    await (await board.style("Dashed")).click();
    await board.chooseShape("Cylinder");
    await board.drag([[300, 200], [450, 400]]);
    await board.press("v");
    await page.mouse.dblclick(375, 300);
    await page.keyboard.type("orders");
    await board.press("Escape");
    await board.click(300, 300);
    await (await board.style("Text size 36")).click();
    await (await board.style("Grow")).click();
    const objects = await board.objects();
    expect(objects[0]).toMatchObject({ shape: "cylinder", fill: "#f1f3f5", outline: "dashed", text: "orders", textSize: 36, fit: "grow" });
    const { name, data } = await save(board);
    expect(data.malzeit).toBe(FORMAT_VERSION);
    expect(data.objects).toEqual(objects);
    const context = await browser.newContext({ baseURL: baseURL! });
    const other = new Board(await context.newPage());
    await other.page.goto("/?test");
    await expect(toolbar(other.page)).toBeVisible();
    await openFile(other, name, JSON.stringify(data));
    expect(await other.objects()).toEqual(objects);
    await context.close();
  });

  test("Plain shapes: they are saved as shapes in the newest format", async ({ board }) => {
    await board.press("r");
    await board.drag([[200, 200], [300, 300]]);
    await board.press("o");
    await board.drag([[400, 200], [500, 300]]);
    const { data } = await save(board);
    expect(data.malzeit).toBe(FORMAT_VERSION);
    expect(data.objects.map(kindOf)).toEqual(["rect", "ellipse"]);
    expect(data.objects[0]).toMatchObject({ type: "shape", shape: "rect" });
  });

  test("An old file: a board of malzeit 0.2.0 with an image and plain shapes opens with shapes that take a fill and text", async ({ board, page }) => {
    await board.press("r");
    await board.drag([[200, 200], [400, 300]]);
    await board.press("o");
    await board.drag([[200, 400], [400, 500]]);
    await pastePicture(board, "screenshot", 200, 150, 700, 500);
    await images(board);
    await board.press("Escape");
    const { name, data } = await save(board);
    // What malzeit 0.2.0 writes and reads: rectangles and ellipses in their old form.
    const old = { malzeit: 2, objects: data.objects.map(oldForm), images: data.images };
    expect(old.objects.map((o) => o.type)).toEqual(["rect", "ellipse", "image"]);
    await openFile(board, name, JSON.stringify(old));
    const objects = await board.objects();
    expect(objects.map(kindOf)).toEqual(["rect", "ellipse", "image"]);
    expect(objects[0]).toEqual({ ...old.objects[0], type: "shape", shape: "rect" });
    const { x, y, zoom } = await board.view();
    const at = (bx: number, by: number): [number, number] => [(bx - x) * zoom, (by - y) * zoom];
    await board.press("v");
    await board.click(...at(200, 250));
    await (await board.style("Light blue")).click();
    await page.mouse.dblclick(...at(300, 250));
    await page.keyboard.type("API");
    await board.press("Escape");
    expect((await board.objects())[0]).toMatchObject({ fill: "#d0ebff", text: "API" });
  });
});
