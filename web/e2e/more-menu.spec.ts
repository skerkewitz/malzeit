// quick-bar, "The More menu": the actions on the bar's objects, each with its key.
import type { Locator } from "@playwright/test";
import { Board, expect, test } from "./fixtures";

test.use({ permissions: ["clipboard-read", "clipboard-write"] });

async function rect(board: Board, x1: number, y1: number, x2: number, y2: number): Promise<void> {
  await board.press("r");
  await board.drag([[x1, y1], [x2, y2]]);
}

async function note(board: Board, x: number, y: number, text: string): Promise<void> {
  await board.press("n");
  await board.click(x, y);
  await board.page.keyboard.type(text);
  await board.press("Escape");
}

/** Selects what is at (x, y) with the Select tool. */
async function select(board: Board, x: number, y: number): Promise<void> {
  await board.press("v");
  await board.click(x, y);
}

function menu(board: Board): Locator {
  return board.page.getByRole("menu", { name: "More", exact: true });
}

/** Opens More in `bar` (the selection's bar by default) and picks `item`. */
async function choose(board: Board, item: string, bar: Locator = board.quickBar()): Promise<void> {
  await bar.getByRole("button", { name: "More", exact: true }).click();
  await menu(board).getByRole("menuitem", { name: item, exact: true }).click();
  await board.frame();
}

/** The menu's lines as "label keys". */
async function lines(board: Board): Promise<string[]> {
  return menu(board)
    .getByRole("menuitem")
    .evaluateAll((els) => els.map((el) => [...el.querySelectorAll("span")].map((s) => s.textContent!.trim()).join(" ").trim()));
}

test("The items and their keys: clipboard, editing, arranging, Export… and Delete, in order", async ({ board }) => {
  await rect(board, 300, 300, 400, 400);
  await select(board, 300, 350);
  await board.quickBar().getByRole("button", { name: "More", exact: true }).click();
  expect(await lines(board)).toEqual([
    "Copy Ctrl+C",
    "Cut Ctrl+X",
    "Duplicate Ctrl+D",
    "Copy style Ctrl+Shift+C",
    "Copy link",
    "Edit text Enter",
    "Rotate right Shift+R",
    "Rotate left Shift+L",
    "Scale…",
    "Bring to front PgUp",
    "Bring forward Shift+PgUp",
    "Send backward Shift+PgDn",
    "Send to back PgDn",
    "Lock Ctrl+Shift+L",
    "Convert to Mermaid",
    "Export… Ctrl+Shift+E",
    "Delete Delete",
  ]);
  // Clipboard actions, editing, arranging, export and Delete are five groups.
  await expect(menu(board).getByRole("separator")).toHaveCount(4);
});

test("Edit the texts of an arrow from the menu: an entry for each of the three", async ({ board, page }) => {
  await board.press("a");
  await board.drag([[300, 300], [700, 300]]);
  await select(board, 450, 300);
  await board.quickBar().getByRole("button", { name: "More", exact: true }).click();
  expect(await lines(board)).toEqual(expect.arrayContaining(["Edit text Enter", "Edit text at start", "Edit text at end"]));
  await menu(board).getByRole("menuitem", { name: "Edit text at start" }).click();
  await page.keyboard.type("1");
  await board.press("Escape");
  const [arrow] = await board.objects();
  expect(arrow).toMatchObject({ startText: "1" });
  expect(arrow).not.toHaveProperty("text");
  expect((await board.connectorLabels(arrow.id)).map((l) => l.place)).toEqual(["startText"]);
});

test("Edit source in the menu: a diagram has Edit source and no Edit text, and it opens the editor", async ({ board, page }) => {
  await page.mouse.move(300, 400);
  await board.press("m");
  const editor = page.getByRole("dialog", { name: "Mermaid source" });
  await expect(editor).toBeVisible();
  await board.press("Escape");
  await expect(editor).toBeHidden();
  await board.quickBar().getByRole("button", { name: "More", exact: true }).click();
  expect(await lines(board)).toContain("Edit source Enter");
  expect((await lines(board)).join()).not.toContain("Edit text");
  await menu(board).getByRole("menuitem", { name: "Edit source" }).click();
  await expect(editor).toBeVisible();
  await expect(menu(board)).toHaveCount(0);
});

test("Copy from the menu: a paste adds a second note, and the menu is closed", async ({ board, page }) => {
  await note(board, 300, 300, "API");
  await select(board, 400, 400);
  await choose(board, "Copy");
  await expect(menu(board)).toHaveCount(0);
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("API");
  await page.mouse.move(700, 400);
  await board.press("Control+v");
  const objects = await board.objects();
  expect(objects.map((o) => [o.type, o.text])).toEqual([
    ["note", "API"],
    ["note", "API"],
  ]);
});

test("Cut from the menu: the note is gone, and a paste brings it back", async ({ board, page }) => {
  await note(board, 300, 300, "API");
  await select(board, 400, 400);
  await choose(board, "Cut");
  expect(await board.objects()).toEqual([]);
  await page.mouse.move(700, 400);
  await board.press("Control+v");
  expect(await board.objects()).toMatchObject([{ type: "note", text: "API" }]);
});

test("Duplicate from a pinned bar: the pinned rectangle is copied, not the selected ellipse", async ({ board }) => {
  await rect(board, 200, 300, 300, 400);
  await board.press("o");
  await board.drag([[600, 300], [700, 400]]);
  await select(board, 200, 350);
  await board.quickBar().getByRole("button", { name: "Pin the quick bar" }).click();
  await select(board, 600, 350);
  await choose(board, "Duplicate", board.page.getByRole("toolbar", { name: "Pinned quick bar" }));
  const objects = await board.objects();
  expect(objects.map((o) => [o.shape, o.x])).toEqual([
    ["rect", 200],
    ["ellipse", 600],
    ["rect", 340],
  ]);
  expect(await board.selection()).toEqual([objects[2].id]);
});

test("Edit text from the menu: typing writes into the rectangle", async ({ board }) => {
  await rect(board, 300, 300, 500, 400);
  await select(board, 300, 350);
  await choose(board, "Edit text");
  await board.page.keyboard.type("a");
  await board.press("Escape");
  expect(await board.objects()).toMatchObject([{ type: "shape", text: "a" }]);
});

test("Edit text for a note: Edit text in the menu opens the selected note for writing", async ({ board }) => {
  await note(board, 400, 400, "API");
  await select(board, 400, 400);
  await choose(board, "Edit text");
  await expect(board.noteField()).toBeFocused();
  await board.page.keyboard.type("s");
  await board.press("Escape");
  expect(await board.objects()).toMatchObject([{ type: "note", text: "APIs" }]);
});

test("Export from the menu: the export dialog opens for the selection", async ({ board }) => {
  await rect(board, 300, 300, 400, 400);
  await rect(board, 600, 300, 700, 400);
  await select(board, 300, 350);
  await choose(board, "Export…");
  const dialog = board.page.getByRole("dialog", { name: "Export" });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("The selected object");
});

test("export from a pinned bar exports its objects, not the selection", { tag: "@regression" }, async ({ board }) => {
  await rect(board, 200, 300, 300, 400);
  await rect(board, 600, 300, 700, 400);
  const [first] = await board.objects();
  await select(board, 200, 350);
  await board.quickBar().getByRole("button", { name: "Pin the quick bar" }).click();
  await select(board, 600, 350);
  await choose(board, "Export…", board.page.getByRole("toolbar", { name: "Pinned quick bar" }));
  await expect(board.page.getByRole("dialog", { name: "Export" })).toBeVisible();
  expect(await board.selection()).toEqual([first.id]);
});

test("Close the menu: Escape closes it, and the rectangle stays selected on the board", async ({ board }) => {
  await rect(board, 300, 300, 400, 400);
  await select(board, 300, 350);
  const [r] = await board.objects();
  await board.quickBar().getByRole("button", { name: "More", exact: true }).click();
  await expect(menu(board)).toBeVisible();
  await board.press("Escape");
  await expect(menu(board)).toHaveCount(0);
  expect(await board.selection()).toEqual([r.id]);
  // A click outside closes it too, without choosing.
  await board.quickBar().getByRole("button", { name: "More", exact: true }).click();
  await board.page.getByRole("button", { name: "Main menu" }).click();
  await expect(menu(board)).toHaveCount(0);
  expect(await board.objects()).toHaveLength(1);
});
