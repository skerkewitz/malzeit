// selection, and selecting in tool-selection and undo-history.
import { openFile } from "./files";
import { expect, test, type Board, kindOf } from "./fixtures";

async function rect(board: Board, x1: number, y1: number, x2: number, y2: number): Promise<void> {
  await board.press("r");
  await board.drag([[x1, y1], [x2, y2]]);
}

async function stroke(board: Board, points: [number, number][]): Promise<void> {
  await board.press("p");
  await board.drag(points);
}

async function note(board: Board, x: number, y: number, text: string): Promise<void> {
  await board.press("n");
  await board.click(x, y);
  await board.page.keyboard.type(text);
  await board.press("Escape");
}

async function shiftClick(board: Board, x: number, y: number): Promise<void> {
  await board.page.keyboard.down("Shift");
  await board.click(x, y);
  await board.page.keyboard.up("Shift");
}

test("Select a rectangle; Click on empty space: a click on an outline selects, a click on empty space clears", async ({ board }) => {
  await rect(board, 300, 300, 400, 400);
  await board.press("v");
  await board.click(302, 350);
  expect(await board.selection()).toEqual(await board.ids());
  await board.click(350, 350);
  expect(await board.selection()).toEqual([]);
});

test("where objects overlap, the click chooses the one drawn last", { tag: "@regression" }, async ({ board }) => {
  await note(board, 400, 400, "under");
  // Centred outside the first note, so the note tool places a new one; they overlap from 460 to 500.
  await note(board, 560, 560, "over");
  await board.press("v");
  await board.click(480, 480);
  expect(await board.selection()).toEqual([(await board.ids())[1]]);
});

test("Two objects; Take one out: Shift adds an object to the selection and takes it out again", async ({ board }) => {
  await stroke(board, [[200, 200], [300, 200]]);
  await note(board, 600, 400, "API");
  const [s, n] = await board.ids();
  await board.press("v");
  await board.click(250, 200);
  await shiftClick(board, 600, 400);
  expect(await board.selection()).toEqual([s, n]);
  await shiftClick(board, 600, 400);
  expect(await board.selection()).toEqual([s]);
});

test("Box around two shapes: a box selects the objects entirely inside it", async ({ board, page }) => {
  await rect(board, 200, 200, 260, 260);
  await rect(board, 300, 200, 360, 260);
  await rect(board, 400, 200, 500, 260);
  const [a, b] = await board.ids();
  await board.press("v");
  await page.mouse.move(180, 180);
  await page.mouse.down();
  await page.mouse.move(450, 300, { steps: 4 });
  await board.frame();
  // The box shows while dragging.
  expect(await board.selectionPixels(180, 240, 2)).toBeGreaterThan(0);
  await page.mouse.up();
  await board.frame();
  expect(await board.selection()).toEqual([a, b]);
  expect(await board.selectionPixels(180, 240, 2)).toBe(0);
});

test("a Shift box adds to the selection", { tag: "@regression" }, async ({ board }) => {
  await rect(board, 200, 200, 260, 260);
  await rect(board, 400, 400, 460, 460);
  const [a, b] = await board.ids();
  await board.press("v");
  await board.click(202, 230);
  // The box starts below the selection, clear of its quick bar.
  await board.page.keyboard.down("Shift");
  await board.drag([[380, 380], [480, 480]]);
  await board.page.keyboard.up("Shift");
  expect(await board.selection()).toEqual([a, b]);
});

test("Lasso around a stroke: the Lasso tool selects what its loop encloses, not what it crosses", async ({ board }) => {
  await stroke(board, [[200, 300], [230, 310], [260, 300]]);
  await stroke(board, [[400, 300], [500, 310], [600, 300]]);
  const [enclosed] = await board.ids();
  await board.press("s");
  expect(await board.tool()).toBe("Lasso");
  await board.drag([[150, 250], [500, 250], [500, 350], [150, 350], [150, 260]]);
  expect(await board.selection()).toEqual([enclosed]);
});

test("Alt with Select: a Select drag is a lasso while Alt is held", async ({ board, page }) => {
  await note(board, 400, 400, "API");
  await board.press("v");
  // A box from the first point to the last would be tiny and select nothing.
  const loop: [number, number][] = [[250, 250], [550, 250], [550, 550], [250, 550], [250, 260]];
  await page.keyboard.down("Alt");
  await board.drag(loop);
  await page.keyboard.up("Alt");
  expect(await board.selection()).toEqual(await board.ids());
  expect(await board.tool()).toBe("Select");
  await board.click(800, 600);
  await board.drag(loop);
  expect(await board.selection()).toEqual([]);
});

test("Select all; Back to drawing: Ctrl+A makes Select active and selects everything, P clears it", async ({ board }) => {
  await stroke(board, [[200, 200], [300, 200]]);
  await rect(board, 400, 200, 500, 300);
  await board.press("p");
  await board.press("Control+a");
  expect(await board.tool()).toBe("Select");
  expect(await board.selection()).toEqual(await board.ids());
  await board.press("p");
  expect(await board.tool()).toBe("Pen");
  expect(await board.selection()).toEqual([]);
});

test("Escape clears the selection", { tag: "@regression" }, async ({ board }) => {
  await rect(board, 300, 300, 400, 400);
  await board.press("Control+a");
  await board.press("Escape");
  expect(await board.selection()).toEqual([]);
});

test("One rectangle selected: a frame with four corner handles", async ({ board }) => {
  await rect(board, 300, 300, 400, 400);
  await board.press("Control+a");
  for (const [x, y] of [[296, 296], [404, 296], [404, 404], [296, 404]]) {
    expect(await board.selectionPixels(x, y, 5)).toBeGreaterThan(10);
  }
  // Between the handles only the thin frame.
  expect(await board.selectionPixels(350, 296, 2)).toBeGreaterThan(0);
  expect(await board.selectionPixels(350, 296, 2)).toBeLessThan(10);
});

test("One arrow selected: a handle on each end, a segment handle halfway, and no frame", async ({ board }) => {
  await board.press("a");
  await board.drag([[300, 500], [500, 500]]);
  await board.press("v");
  await board.click(350, 500);
  expect(await board.selectionPixels(300, 500, 6)).toBeGreaterThan(10);
  expect(await board.selectionPixels(500, 500, 6)).toBeGreaterThan(10);
  expect(await board.selectionPixels(400, 500, 4)).toBeGreaterThan(5);
  const box = await board.selectionBox();
  expect(box!.x1).toBeGreaterThan(290);
  expect(box!.x2).toBeLessThan(510);
  expect(box!.y1).toBeGreaterThan(490);
});

test("several selected objects each show a frame", { tag: "@regression" }, async ({ board }) => {
  await rect(board, 200, 200, 300, 300);
  await rect(board, 500, 200, 600, 300);
  await board.press("Control+a");
  // The frame of each object, apart from the frame of the whole selection.
  expect(await board.selectionPixels(304, 250, 2)).toBeGreaterThan(0);
  expect(await board.selectionPixels(496, 250, 2)).toBeGreaterThan(0);
});

test("Delete two objects: Delete and Backspace remove the selection", async ({ board }) => {
  await stroke(board, [[200, 200], [300, 200]]);
  await note(board, 600, 400, "API");
  await board.press("Control+a");
  await board.press("Delete");
  expect(await board.objects()).toEqual([]);
  expect(await board.selection()).toEqual([]);
  await rect(board, 300, 300, 400, 400);
  await board.press("Control+a");
  await board.press("Backspace");
  expect(await board.objects()).toEqual([]);
  await board.press("Control+z");
  expect((await board.objects()).map(kindOf)).toEqual(["rect"]);
});

test("Edit a note from Select: a double-click opens it for writing and Select stays", async ({ board, page }) => {
  await note(board, 400, 400, "API");
  await board.press("v");
  await page.mouse.dblclick(400, 400);
  await board.frame();
  await expect(board.noteField()).toBeFocused();
  await page.keyboard.type(" v2");
  await board.press("Escape");
  expect(await board.tool()).toBe("Select");
  expect((await board.objects())[0]).toMatchObject({ type: "note", text: "API v2" });
  // The next click selects again.
  await board.click(400, 400);
  expect(await board.selection()).toEqual(await board.ids());
});

test("a double-click on a text opens it for writing", { tag: "@regression" }, async ({ board, page }) => {
  await board.press("t");
  await board.click(200, 500);
  await page.keyboard.type("Hello");
  await board.press("Escape");
  const [text] = await board.objects();
  await board.press("v");
  await page.mouse.dblclick((text.x as number) + 10, (text.y as number) + 10);
  await board.frame();
  await expect(board.textField()).toBeFocused();
  await page.keyboard.type("!");
  // A click outside finishes it, as with the text tool, and selects nothing new.
  await board.click(700, 700);
  await expect(board.textField()).toHaveCount(0);
  expect(await board.objects()).toEqual([expect.objectContaining({ type: "text", text: "Hello!" })]);
  expect(await board.tool()).toBe("Select");
});

for (const type of ["note", "text"] as const) {
  test(`a double-click and Enter open the ${type} they are for, also with its middle under another`, { tag: "@regression" }, async ({ board, page }) => {
    const low = type === "note" ? { type, x: 300, y: 300, w: 200, h: 200, color: "#ffec99" } : { type, x: 300, y: 390, size: 40, color: "#1e1e1e" };
    const high = { ...low, x: low.x + 60 };
    const objects = [{ ...low, id: "low", text: "low low low low" }, { ...high, id: "high", text: "high high high" }];
    await openFile(board, "two.malzeit", JSON.stringify({ malzeit: 19, objects }));
    await expect.poll(() => board.ids()).toEqual(["low", "high"]);
    const v = await board.view();
    const field = type === "note" ? board.noteField() : board.textField();
    await board.press("v");
    await page.mouse.dblclick(320 - v.x, 410 - v.y);
    await expect(field).toHaveValue("low low low low");
    await page.keyboard.type("1");
    await board.press("Escape");
    await board.press("Escape");
    await board.click(320 - v.x, 410 - v.y);
    expect(await board.selection()).toEqual(["low"]);
    await board.press("Enter");
    await expect(field).toBeFocused();
    await page.keyboard.type("2");
    await board.press("Escape");
    expect((await board.objects()).map((o) => o.text)).toEqual(["low low low low12", "high high high"]);
  });
}

test("Enter on a note: Enter opens the selected note for writing and Select stays", async ({ board, page }) => {
  await note(board, 400, 400, "API");
  await board.press("v");
  await board.click(400, 400);
  await board.press("Enter");
  await board.frame();
  await expect(board.noteField()).toBeFocused();
  await page.keyboard.type("s");
  await board.press("Escape");
  expect((await board.objects())[0]).toMatchObject({ type: "note", text: "APIs" });
  expect(await board.tool()).toBe("Select");
});

test("Enter on a text: Enter opens the selected text for writing", async ({ board, page }) => {
  await board.press("t");
  await board.click(200, 500);
  await page.keyboard.type("Hello");
  await board.press("Escape");
  const [text] = await board.objects();
  await board.press("v");
  await board.click((text.x as number) + 10, (text.y as number) + 10);
  await board.press("Enter");
  await board.frame();
  await expect(board.textField()).toBeFocused();
  await page.keyboard.type("!");
  await board.press("Escape");
  expect(await board.objects()).toEqual([expect.objectContaining({ type: "text", text: "Hello!" })]);
});

test("Enter on two notes: Enter opens neither of two selected notes", async ({ board }) => {
  await note(board, 300, 400, "one");
  await note(board, 700, 400, "two");
  await board.press("v");
  await board.press("Control+a");
  await board.press("Enter");
  await board.frame();
  await expect(board.noteField()).toHaveCount(0);
  expect((await board.selection()).length).toBe(2);
  expect((await board.objects()).map((o) => o.text)).toEqual(["one", "two"]);
});

test("Undo a move: the selection is kept through undo", async ({ board }) => {
  await rect(board, 300, 300, 400, 400);
  await board.press("v");
  await board.drag([[302, 350], [402, 350]]);
  expect((await board.objects())[0]).toMatchObject({ x: 400, y: 300 });
  await board.press("Control+z");
  expect((await board.objects())[0]).toMatchObject({ x: 300, y: 300 });
  expect(await board.selection()).toEqual(await board.ids());
});

test("Letter in a note: Ctrl+A, Delete, Backspace and Escape act on the field while a note is written", async ({ board, page }) => {
  await rect(board, 200, 200, 300, 300);
  await note(board, 600, 400, "API");
  await board.press("v");
  await page.mouse.dblclick(600, 400);
  await board.frame();
  await board.press("Control+a");
  expect(await board.selection()).toEqual([]);
  await board.press("Backspace");
  await board.press("Escape");
  expect((await board.objects()).map((o) => [kindOf(o), o.text])).toEqual([["rect", undefined], ["note", ""]]);
  expect(await board.tool()).toBe("Select");
});

test("a note opened with a double-click follows the zoom", { tag: "@regression" }, async ({ board, page }) => {
  await note(board, 400, 400, "API");
  await board.press("v");
  await page.mouse.dblclick(400, 400);
  await board.frame();
  await page.mouse.move(700, 600);
  await page.mouse.wheel(0, -200);
  await board.frame();
  const { x, zoom } = await board.view();
  expect(zoom).toBeGreaterThan(1);
  const box = (await board.noteField().boundingBox())!;
  expect(box.x).toBeCloseTo((316 - x) * zoom, 0);
  await expect(board.noteField()).toBeFocused();
  expect(await board.tool()).toBe("Select");
  await board.press("Escape");
});

test("Select a filled shape: a click in the middle of a filled cloud selects it", async ({ board }) => {
  await board.press("r");
  await (await board.style("Light grey")).click();
  await board.chooseShape("Cloud");
  await board.drag([[200, 200], [500, 400]]);
  await board.press("v");
  await board.click(350, 300);
  expect(await board.selection()).toEqual(await board.ids());
});

test("Inside an outlined shape: a click in the middle of an outlined rectangle selects nothing", async ({ board }) => {
  await rect(board, 200, 200, 500, 400);
  await board.press("v");
  await board.click(350, 300);
  expect(await board.selection()).toEqual([]);
});
