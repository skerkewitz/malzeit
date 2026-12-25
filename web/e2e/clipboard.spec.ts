// clipboard.
import { Board, expect, test, toolbar } from "./fixtures";

test.use({ permissions: ["clipboard-read", "clipboard-write"] });

async function note(board: Board, x: number, y: number, text: string): Promise<void> {
  await board.press("n");
  await board.click(x, y);
  await board.page.keyboard.type(text);
  await board.press("Escape");
}

async function rect(board: Board, x1: number, y1: number, x2: number, y2: number): Promise<void> {
  await board.press("r");
  await board.drag([[x1, y1], [x2, y2]]);
}

async function pasteAt(board: Board, x: number, y: number): Promise<void> {
  await board.page.mouse.move(x, y);
  await board.press("Control+v");
}

test("Cut a note: it is gone and a paste brings a copy back, selected", async ({ board }) => {
  await note(board, 300, 300, "API");
  const [cut] = await board.objects();
  await board.press("Control+a");
  await board.press("Control+x");
  expect(await board.objects()).toEqual([]);
  await pasteAt(board, 600, 400);
  const [pasted] = await board.objects();
  expect(pasted).toMatchObject({ type: "note", x: 500, y: 300, text: "API", color: cut.color });
  expect(pasted.id).not.toBe(cut.id);
  expect(await board.selection()).toEqual([pasted.id]);
  expect(await board.tool()).toBe("Select");
});

test("Paste twice: a rectangle lands under the pointer each time", async ({ board }) => {
  await rect(board, 200, 200, 300, 300);
  await board.press("Control+a");
  await board.press("Control+c");
  await pasteAt(board, 600, 300);
  await pasteAt(board, 800, 500);
  const objects = await board.objects();
  expect(objects.map((o) => [o.x, o.y, o.w, o.h])).toEqual([
    [200, 200, 100, 100],
    [550, 250, 100, 100],
    [750, 450, 100, 100],
  ]);
  expect(new Set(objects.map((o) => o.id)).size).toBe(3);
  // One undo takes back one paste.
  await board.press("Control+z");
  expect(await board.objects()).toHaveLength(2);
});

test("with the pointer off the canvas, a paste lands in the middle of the canvas", { tag: "@regression" }, async ({ board }) => {
  await rect(board, 200, 200, 300, 300);
  await board.press("Control+a");
  await board.press("Control+c");
  await board.button("Pen").hover();
  await board.press("Control+v");
  // The middle of the 960 x 800 canvas beside the open inspector.
  expect((await board.objects())[1]).toMatchObject({ x: 430, y: 350 });
  expect(await board.tool()).toBe("Select");
});

test("Between tabs: a note copied in one tab pastes into another", async ({ board, context }) => {
  await board.press("n");
  await (await board.style("Pink")).click();
  await note(board, 300, 300, "shared");
  await board.press("Control+a");
  await board.press("Control+c");
  const other = new Board(await context.newPage());
  await other.page.goto("/?test");
  await expect(toolbar(other.page)).toBeVisible();
  await pasteAt(other, 600, 400);
  // The other tab may also show the board kept in the browser; the paste is what is selected.
  const [pasted] = await other.selection();
  const copy = (await other.objects()).find((o) => o.id === pasted);
  expect(copy).toMatchObject({ type: "note", text: "shared", color: "#fcc2d7", x: 500, y: 300 });
});

test("Copy a connected pair: the arrow stays stuck to the rectangle copied with it", async ({ board }) => {
  await rect(board, 200, 200, 300, 300);
  await board.press("a");
  await board.drag([[250, 250], [500, 250]]);
  await board.press("Control+a");
  await board.press("Control+c");
  await pasteAt(board, 600, 600);
  const [, , pastedRect, pastedArrow] = await board.objects();
  expect(pastedArrow).toMatchObject({ type: "connector", endHead: "arrow", start: { id: pastedRect.id } });
  // It follows the pasted rectangle, not the first one.
  await board.press("Escape");
  await board.drag([[pastedRect.x as number, (pastedRect.y as number) + 50], [(pastedRect.x as number) - 100, (pastedRect.y as number) + 50]]);
  const [, firstArrow, , moved] = await board.objects();
  expect(moved.x1).toBe((pastedArrow.x1 as number) - 100);
  expect(firstArrow.x1).toBe(250);
});

/** The middle of the text `id` on the board. */
async function middleOf(board: Board, id: string): Promise<[number, number]> {
  const text = (await board.objects()).find((o) => o.id === id)!;
  const { w, h } = (await board.textSize(id))!;
  return [Math.round((text.x as number) + w / 2), Math.round((text.y as number) + h / 2)];
}

test("Paste a word: plain text from another program becomes a text centred under the pointer", async ({ board, page }) => {
  await page.evaluate(() => navigator.clipboard.writeText("deadline"));
  await pasteAt(board, 300, 400);
  const [text] = await board.objects();
  expect(text).toMatchObject({ type: "text", text: "deadline", size: 24, color: "#1e1e1e" });
  expect(await middleOf(board, text.id)).toEqual([300, 400]);
  expect(await board.selection()).toEqual([text.id]);
});

test("Paste Mermaid from a wiki: it becomes a diagram centred at the pointer", async ({ board, page }) => {
  await page.evaluate(() => navigator.clipboard.writeText("graph TD\nA --> B"));
  await pasteAt(board, 300, 400);
  await expect.poll(async () => (await board.objects()).length).toBe(1);
  const [diagram] = await board.objects();
  expect(diagram).toMatchObject({ type: "mermaid", source: "graph TD\nA --> B" });
  expect((diagram.x as number) + (diagram.w as number) / 2).toBeCloseTo(300, 0);
  expect((diagram.y as number) + (diagram.h as number) / 2).toBeCloseTo(400, 0);
  expect(await board.selection()).toEqual([diagram.id]);
  expect(await board.tool()).toBe("Select");
});

test("Text that only starts like Mermaid: it becomes a text centred under the pointer", async ({ board, page }) => {
  await page.evaluate(() => navigator.clipboard.writeText("graph paper is cheaper"));
  await pasteAt(board, 300, 400);
  await expect.poll(async () => (await board.objects()).length).toBe(1);
  const [text] = await board.objects();
  expect(text).toMatchObject({ type: "text", text: "graph paper is cheaper" });
  expect(await middleOf(board, text.id)).toEqual([300, 400]);
});

test("The same words from the board and from a mail: both are centred at the same place", async ({ board, page }) => {
  await page.evaluate(() => navigator.clipboard.writeText("first line\na much longer second line"));
  await pasteAt(board, 300, 400);
  await expect.poll(async () => (await board.objects()).length).toBe(1);
  await board.press("Control+c");
  await pasteAt(board, 300, 400);
  const [mail, copy] = await board.objects();
  expect(await middleOf(board, mail.id)).toEqual([300, 400]);
  expect(await middleOf(board, copy.id)).toEqual([300, 400]);
});

test("Paste with the pointer off the board: a text is centred in the middle of the canvas", async ({ board, page }) => {
  await page.evaluate(() => navigator.clipboard.writeText("deadline"));
  await toolbar(page).hover();
  await board.press("Control+v");
  const [text] = await board.objects();
  const { w, h } = await page.evaluate(() => {
    const { width, height } = [...document.querySelectorAll("canvas")].at(-1)!.getBoundingClientRect();
    return { w: width, h: height };
  });
  const [x, y] = await middleOf(board, text.id);
  const view = await board.view();
  expect(Math.abs(x - (view.x + w / 2))).toBeLessThanOrEqual(1);
  expect(Math.abs(y - (view.y + h / 2))).toBeLessThanOrEqual(1);
});

test("Copy a diagram into a chat: other programs get its source", async ({ board, page }) => {
  await board.page.mouse.move(400, 400);
  await board.press("m");
  await expect(page.getByRole("dialog", { name: "Mermaid source" })).toBeVisible();
  await board.press("Escape");
  await board.press("Control+c");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("flowchart LR\n  A[Start] --> B[End]");
});

test("Paste into a chat: other programs get the notes' texts, one per line", async ({ board, page }) => {
  await note(board, 300, 300, "one");
  await note(board, 700, 300, "two");
  await board.press("Control+a");
  await board.press("Control+c");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("one\ntwo");
});

test("Copy a frame into a chat: other programs get its name and the note's text", async ({ board, page }) => {
  await board.press("f");
  await board.drag([[200, 200], [600, 550]]);
  await board.press("v");
  await page.mouse.dblclick(600, 400);
  await page.keyboard.press("Control+a");
  await page.keyboard.type("Login");
  await board.press("Enter");
  await note(board, 400, 380, "one");
  await board.press("v");
  await board.click(600, 500);
  expect(await board.selection()).toHaveLength(1);
  await board.press("Control+c");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("Login\none");
});

test("Paste into a note: a paste while writing goes into the note", async ({ board, page }) => {
  await page.evaluate(() => navigator.clipboard.writeText("later"));
  await board.press("n");
  await board.click(400, 400);
  await page.keyboard.type("do ");
  await board.press("Control+v");
  await expect(board.noteField()).toHaveValue("do later");
  await board.press("Escape");
  expect(await board.objects()).toEqual([expect.objectContaining({ type: "note", text: "do later" })]);
});

test("Ctrl+C with nothing selected leaves the clipboard alone", { tag: "@regression" }, async ({ board, page }) => {
  await page.evaluate(() => navigator.clipboard.writeText("before"));
  await rect(board, 200, 200, 300, 300);
  await board.press("Control+c");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("before");
});

test("Copy a labelled arrow into a chat: its texts from the start to the end", async ({ board, page }) => {
  await board.press("a");
  await board.drag([[300, 300], [700, 300]]);
  await board.press("v");
  for (const [x, text] of [[500, "reads"], [310, "1"], [690, "n"]] as const) {
    await page.mouse.dblclick(x, 300);
    await page.keyboard.type(text);
    await board.press("Escape");
  }
  await board.press("Control+a");
  await board.press("Control+c");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("1\nreads\nn");
});

test("Copy labelled shapes into a chat: other programs get their texts, empty shapes add nothing", async ({ board, page }) => {
  for (const [kind, x, text] of [["Rectangle", 200, "API"], ["Diamond", 500, "ok?"], ["Ellipse", 800, ""]] as const) {
    await board.chooseShape(kind);
    await board.drag([[x, 300], [x + 200, 400]]);
    if (!text) continue;
    await board.press("v");
    await page.mouse.dblclick(x + 100, 350);
    await page.keyboard.type(text);
    await board.press("Escape");
  }
  await board.press("Control+a");
  await board.press("Control+c");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("API\nok?");
});
