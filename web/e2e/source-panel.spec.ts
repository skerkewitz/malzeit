// mermaid-diagrams: the source editor beside a board that stays usable, and what ends an edit with
// text in it that has not reached the board yet (issue #192, ADR-6HZZE9HR).
import { type Board, expect, openMenu, test } from "./fixtures";
import { question, save } from "./files";
import { addDiagram, drawn, endlessPause, sourceEditor, sourceOf, sourceText } from "./sources";

const STARTER = "flowchart LR\n  A[Start] --> B[End]";
const TYPED = "\n  B --> C";
const WHOLE = STARTER + TYPED;

const place = async (board: Board, id: string) => (await board.objects()).find((o) => o.id === id) as unknown as { x: number; y: number; w: number; h: number };

/** A diagram at (300, 400) whose source editor is open with `TYPED` in it, which the board does not have. */
async function typing(board: Board): Promise<string> {
  const { page } = board;
  const id = await addDiagram(board, 300, 400);
  await page.addInitScript(endlessPause);
  await page.reload();
  await expect.poll(() => board.ids()).toEqual([id]);
  await expect.poll(() => drawn(page, id)).toBe("drawn");
  await board.press("v");
  // Something to undo, since the page starts without a history.
  await board.press("g");
  await board.press("g");
  await page.mouse.dblclick(300, 400);
  await expect(sourceText(page)).toBeFocused();
  await page.keyboard.press("Control+End");
  await page.keyboard.type(TYPED);
  await expect(sourceText(page)).toHaveValue(WHOLE);
  expect(await sourceOf(board, id)).toBe(STARTER);
  return id;
}

const more = async (board: Board, item: string) => {
  await board.quickBar().getByRole("button", { name: "More", exact: true }).click();
  await board.page.getByRole("menuitem", { name: item, exact: true }).click();
};

// --- the page stays usable --------------------------------------------------------------------

test("Look around while editing: the wheel zooms, the middle button pans, and the typed keys go on into the editor", async ({ board, page }) => {
  const id = await addDiagram(board, 300, 400);
  await page.mouse.dblclick(300, 400);
  const before = await board.view();
  await page.mouse.move(500, 700);
  await page.mouse.wheel(0, 200);
  await expect.poll(async () => (await board.view()).zoom).toBeLessThan(before.zoom);
  const zoomed = await board.view();
  await board.drag([[500, 700], [560, 720]], { button: "middle" });
  expect((await board.view()).x).not.toBe(zoomed.x);
  await page.getByRole("button", { name: "Zoom in" }).click();
  await expect(sourceEditor(page)).toBeVisible();
  // Letters that are tools on the board, and Delete.
  await page.keyboard.press("Control+End");
  await page.keyboard.type("\n  %% pen");
  await page.keyboard.press("Delete");
  await expect.poll(() => sourceOf(board, id)).toBe(`${STARTER}\n  %% pen`);
  expect(await board.tool()).toBe("Select");
});

test("Click beside the diagram: the editor closes and keeps what was typed", async ({ board, page }) => {
  const id = await typing(board);
  await board.click(300, 700);
  await expect(sourceEditor(page)).toBeHidden();
  expect(await sourceOf(board, id)).toBe(WHOLE);
});

test("Pick a tool while editing: the editor closes, also for the tool that is active already", async ({ board, page }) => {
  const id = await typing(board);
  await board.button("Pen").click();
  await expect(sourceEditor(page)).toBeHidden();
  expect(await sourceOf(board, id)).toBe(WHOLE);
  expect(await board.tool()).toBe("Pen");
  await board.press("v");
  await page.mouse.dblclick(300, 400);
  await expect(sourceEditor(page)).toBeVisible();
  await board.button("Select").click();
  await expect(sourceEditor(page)).toBeHidden();
});

test("Edit another diagram: a double-click on it switches the editor, and both keep their text", async ({ board, page }) => {
  const other = await addDiagram(board, 300, 650, "flowchart LR\n  X --> Y");
  const first = await addDiagram(board, 300, 300);
  await page.mouse.dblclick(300, 300);
  await page.keyboard.press("Control+End");
  await page.keyboard.type(TYPED);
  await page.mouse.dblclick(300, 650);
  await expect(sourceText(page)).toHaveValue("flowchart LR\n  X --> Y");
  await expect(sourceEditor(page)).toHaveCount(1);
  expect(await sourceOf(board, first)).toBe(WHOLE);
  await page.keyboard.press("Control+End");
  await page.keyboard.type("\n  Y --> Z");
  await board.press("Escape");
  expect(await sourceOf(board, other)).toBe("flowchart LR\n  X --> Y\n  Y --> Z");
  expect(await sourceOf(board, first)).toBe(WHOLE);
});

test("no key pressed in the editor is the board's, wherever in it the focus is", { tag: "@regression" }, async ({ board, page }) => {
  const id = await addDiagram(board, 300, 400);
  await page.mouse.dblclick(300, 400);
  await expect(sourceText(page)).toBeFocused();
  for (const focus of [sourceText(page), sourceEditor(page).getByRole("button", { name: "Close" })]) {
    await focus.focus();
    for (const key of ["p", "m", "g", "Delete", "Backspace", "Control+a", "Control+d", "Control+z", "Control+y", "Control+g", "Control+Shift+L", "Alt+a", "PageUp"]) await page.keyboard.press(key);
  }
  await expect(sourceEditor(page)).toBeVisible();
  expect(await board.ids()).toEqual([id]);
  expect(await board.tool()).toBe("Select");
  expect((await board.objects())[0]).not.toHaveProperty("locked");
});

test("a second click on Edit source keeps the one editor and what is in it", { tag: "@regression" }, async ({ board, page }) => {
  const id = await typing(board);
  await board.quickBar().getByRole("button", { name: "Edit source" }).click();
  await expect(sourceEditor(page)).toHaveCount(1);
  await expect(sourceText(page)).toHaveValue(WHOLE);
  await expect(sourceText(page)).toBeFocused();
  await board.press("Escape");
  expect(await sourceOf(board, id)).toBe(WHOLE);
});

// --- what is typed reaches the board ----------------------------------------------------------

test("Undo while editing: the editor closes, undo takes the whole edit back, and redo brings it again with the last keys", async ({ board, page }) => {
  const id = await typing(board);
  await board.history("Undo").click();
  await expect(sourceEditor(page)).toBeHidden();
  expect(await sourceOf(board, id)).toBe(STARTER);
  await board.history("Redo").click();
  expect(await sourceOf(board, id)).toBe(WHOLE);
});

test("Redo while editing: the edit counts as a change, so there is nothing to redo and the text stays", { tag: "@regression" }, async ({ board, page }) => {
  const id = await addDiagram(board, 300, 400);
  await board.press("g");
  await board.press("Control+z");
  await page.mouse.dblclick(300, 400);
  await page.keyboard.press("Control+End");
  await page.keyboard.type(TYPED);
  await board.history("Redo").click();
  await expect(sourceEditor(page)).toBeHidden();
  expect(await sourceOf(board, id)).toBe(WHOLE);
  await expect(board.history("Redo")).toBeDisabled();
});

test("Save while editing: the file has the last keys", async ({ board, page }) => {
  await typing(board);
  const { data } = await save(board);
  expect(data.objects.find((o) => o.type === "mermaid")?.source).toBe(WHOLE);
  await expect(sourceEditor(page)).toBeHidden();
});

/** What a user can do beside an open editor that ends the edit. */
const ENDS: [string, (board: Board) => Promise<unknown>][] = [
  ["Escape", (b) => b.press("Escape")],
  ["Close", (b) => sourceEditor(b.page).getByRole("button", { name: "Close" }).click()],
  ["the Escape key on the board", (b) => b.page.evaluate(() => (document.activeElement as HTMLElement).blur()).then(() => b.press("Escape"))],
  ["exporting", (b) => b.press("Control+Shift+E")],
  ["Open", (b) => Promise.all([b.page.waitForEvent("filechooser"), b.frame().then(() => b.press("Control+o"))])],
  ["What shapes mean", (b) => openMenu(b.page, "What shapes mean")],
  ["New board", (b) => openMenu(b.page, "New board")],
  ["Insert legend", (b) => openMenu(b.page, "Insert legend")],
  ["inserting a diagram", async (b) => {
    await b.toolbar().getByRole("button", { name: "Choose the diagram type" }).click();
    await b.toolRow("Diagram types").getByRole("button", { name: "Mind map" }).click();
    await expect.poll(async () => (await b.objects()).length).toBe(2);
  }],
  ["converting to shapes", (b) => more(b, "Convert to shapes")],
  ["Lock", (b) => more(b, "Lock")],
  ["the box in the inspector", (b) => b.inspector().getByRole("textbox", { name: "Mermaid source" }).focus()],
];

for (const [what, act] of ENDS) {
  test(`${what} closes the source editor with the last keys on the board`, { tag: "@regression" }, async ({ board, page }) => {
    const id = await typing(board);
    await act(board);
    await expect(sourceEditor(page)).toBeHidden();
    expect(await sourceOf(board, id)).toBe(WHOLE);
  });
}

test("Close the page while editing: the diagram has the last keys when the page opens again", async ({ board, page }) => {
  const id = await typing(board);
  await page.reload();
  await expect.poll(() => sourceOf(board, id)).toBe(WHOLE);
  await expect(sourceEditor(page)).toHaveCount(0);
});

test("a board file dropped while a source is typed asks before it takes the place of the board", { tag: "@regression" }, async ({ board, page }) => {
  const id = await typing(board);
  await save(board);
  await page.mouse.dblclick(300, 400);
  await page.keyboard.press("Control+End");
  await page.keyboard.type("\n  C --> D");
  await page.evaluate(() => {
    const data = new DataTransfer();
    data.items.add(new File([JSON.stringify({ malzeit: 1, objects: [] })], "b.malzeit"));
    document.querySelector("canvas")!.dispatchEvent(new DragEvent("drop", { bubbles: true, cancelable: true, dataTransfer: data }));
  });
  await question(board).getByRole("button", { name: "Cancel" }).click();
  await expect(sourceEditor(page)).toBeHidden();
  expect(await sourceOf(board, id)).toBe(`${WHOLE}\n  C --> D`);
});

test("Delete while editing: the editor closes, and undo brings the diagram back with the last keys", async ({ board, page }) => {
  const id = await typing(board);
  await board.quickBar().getByRole("button", { name: "Delete" }).click();
  await expect(sourceEditor(page)).toBeHidden();
  expect(await board.ids()).toEqual([]);
  await board.press("Control+z");
  expect(await sourceOf(board, id)).toBe(WHOLE);
  await board.press("Control+z");
  expect(await sourceOf(board, id)).toBe(STARTER);
});

test.describe("with the clipboard", () => {
  test.use({ permissions: ["clipboard-read", "clipboard-write"] });

  test("Copy while editing: the copy has the last keys, and the editor stays open", async ({ board, page }) => {
    const id = await typing(board);
    await more(board, "Copy");
    await expect(sourceEditor(page)).toBeVisible();
    await expect(sourceText(page)).toBeFocused();
    await board.press("Escape");
    await page.mouse.move(700, 600);
    await board.press("Control+v");
    const [first, copy] = await board.objects();
    expect([first.id, first.source, copy.source]).toEqual([id, WHOLE, WHOLE]);
  });

  test("Cut and Duplicate take the last keys along", { tag: "@regression" }, async ({ board, page }) => {
    const id = await typing(board);
    await more(board, "Duplicate");
    await expect.poll(async () => (await board.objects()).map((o) => o.source)).toEqual([WHOLE, WHOLE]);
    await expect(sourceEditor(page)).toBeHidden();
    await board.press("Control+z");
    expect(await board.ids()).toEqual([id]);
    await page.mouse.dblclick(300, 400);
    await page.keyboard.press("Control+End");
    await page.keyboard.type("\n  C --> D");
    // The wider diagram leaves no room beside it, and the editor covers its quick bar.
    await sourceEditor(page).evaluate((el: HTMLElement) => Object.assign(el.style, { margin: "0", left: "600px", top: "440px", height: "300px" }));
    await more(board, "Cut");
    await expect(sourceEditor(page)).toBeHidden();
    expect(await board.ids()).not.toContain(id);
    await page.mouse.move(400, 400);
    await board.press("Control+v");
    expect((await board.objects()).map((o) => o.source)).toEqual([`${WHOLE}\n  C --> D`]);
  });
});

test("Move the diagram while editing; Undo a move during an edit: the editor stays open, no key is lost, and undo takes back the steps one by one", async ({ board, page }) => {
  const id = await typing(board);
  const { x, y, w } = await place(board, id);
  await board.drag([[300, 400], [300, 500], [300, 550]]);
  await expect(sourceEditor(page)).toBeVisible();
  expect(await sourceOf(board, id)).toBe(WHOLE);
  const moved = await place(board, id);
  expect(moved.y).toBeGreaterThan(y + 100);
  expect(moved.x).toBeCloseTo(x, -1);
  await expect(sourceText(page)).toBeFocused();
  // The drawing with the third box is there, at the size it needs.
  await expect.poll(async () => (await place(board, id)).w).toBeGreaterThan(w + 20);
  await page.keyboard.type("\n  C --> D");
  await board.press("Escape");
  expect(await sourceOf(board, id)).toBe(`${WHOLE}\n  C --> D`);
  await board.press("Control+z");
  expect(await sourceOf(board, id)).toBe(WHOLE);
  expect((await place(board, id)).y).toBe(moved.y);
  await board.press("Control+z");
  expect((await place(board, id)).y).toBe(y);
  expect(await sourceOf(board, id)).toBe(WHOLE);
  await board.press("Control+z");
  expect(await sourceOf(board, id)).toBe(STARTER);
});

test("a diagram whose editor closes right after the last key still gets the size of its new source, in the same step", { tag: "@regression" }, async ({ board, page }) => {
  const id = await typing(board);
  const before = await place(board, id);
  await board.click(300, 700);
  await expect(sourceEditor(page)).toBeHidden();
  await expect.poll(async () => (await place(board, id)).w).toBeGreaterThan(before.w + 20);
  await board.press("Control+z");
  expect(await place(board, id)).toEqual(before);
  await board.press("Control+Shift+z");
  expect((await place(board, id)).w).toBeGreaterThan(before.w + 20);
  expect(await sourceOf(board, id)).toBe(WHOLE);
});

test("keys typed while the diagram is dragged are not lost either", { tag: "@regression" }, async ({ board, page }) => {
  const id = await addDiagram(board, 300, 400);
  await page.mouse.dblclick(300, 400);
  await page.keyboard.press("Control+End");
  await page.mouse.move(300, 400);
  await page.mouse.down();
  await page.mouse.move(300, 450);
  await sourceText(page).focus();
  await page.keyboard.type(TYPED);
  const typed = Date.now();
  // The pause ends during the drag, which goes on.
  await expect.poll(() => Date.now() - typed).toBeGreaterThan(400);
  await page.mouse.move(300, 500);
  await page.mouse.up();
  await expect(sourceEditor(page)).toBeVisible();
  await expect.poll(() => sourceOf(board, id)).toBe(WHOLE);
  await board.press("Escape");
  expect(await sourceOf(board, id)).toBe(WHOLE);
});

test("undo beside the inspector's source box keeps the keys typed there before and after", { tag: "@regression" }, async ({ board, page }) => {
  const id = await addDiagram(board, 300, 400);
  const text = board.inspector().getByRole("textbox", { name: "Mermaid source" });
  await text.click();
  await page.keyboard.press("Control+End");
  await page.keyboard.type(TYPED);
  await board.history("Undo").click();
  await expect(text).toHaveValue(STARTER);
  await expect(text).toBeFocused();
  await page.keyboard.press("Control+End");
  await page.keyboard.type("\n  B --> D");
  await expect.poll(() => sourceOf(board, id)).toBe(`${STARTER}\n  B --> D`);
  await board.click(300, 700);
  expect(await sourceOf(board, id)).toBe(`${STARTER}\n  B --> D`);
});
