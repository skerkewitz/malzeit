// The inspector's heading: "What is selected" and "The short ID" in the inspector spec.
import { Board, expect, test } from "./fixtures";
import { openFile } from "./files";

const line = { color: "#1e1e1e", width: 3 };
const rect = (id: string, x: number, more: Record<string, unknown> = {}) => ({ id, type: "shape", shape: "rect", x, y: 200, w: 100, h: 100, ...line, ...more });
const note = (id: string, x: number) => ({ id, type: "note", x, y: 400, w: 100, h: 100, text: "", color: "#ffec99" });
const mermaid = (source: string) => ({ id: "m", type: "mermaid", x: 100, y: 200, w: 300, h: 200, source });
const ID = "3f2a91bc-5d1e-4c07-9a3b-0e6f7d8c9b1a";
const OTHER = "91bc3f2a-5d1e-4c07-9a3b-0e6f7d8c9b1a";

/** Opens a board with `objects` and selects them all. */
async function open(board: Board, ...objects: ({ id: string } & Record<string, unknown>)[]): Promise<void> {
  await openFile(board, "b.malzeit", JSON.stringify({ malzeit: 17, objects }));
  await expect.poll(async () => (await board.objects()).map((o) => o.id)).toEqual(objects.map((o) => o.id));
  await board.press("v");
  await board.press("Control+a");
}

/** Selects the object `id` alone, by a click on its left edge. */
async function pick(board: Board, id: string): Promise<void> {
  const o = (await board.objects()).find((o) => o.id === id)! as unknown as Record<string, number>;
  const view = await board.view();
  await board.click((o.x - view.x) * view.zoom, (o.y + 20 - view.y) * view.zoom);
  expect(await board.selection()).toEqual([id]);
}

const heading = (board: Board) => board.inspector().getByRole("heading", { level: 3 }).first();
const about = (board: Board) => board.inspector().getByRole("button", { name: "About this object" });
/** The menu's item with the ID; it stays in sight after a click. */
async function idItem(board: Board) {
  if ((await about(board).getAttribute("aria-expanded")) !== "true") await about(board).click();
  return board.page.getByRole("menuitem", { name: /^Copy the ID/ });
}

test("One object: a note and a rectangle say what they are, with the start of their IDs", async ({ board }) => {
  await open(board, rect(ID, 100), note(OTHER, 100));
  await pick(board, OTHER);
  await expect(heading(board)).toHaveText("Note");
  await expect(await idItem(board)).toContainText("91bc3f2a");
  await pick(board, ID);
  await expect(heading(board)).toHaveText("Rectangle");
  await expect(await idItem(board)).toContainText("3f2a91bc");
  await (await board.setting("button", "Diamond")).click();
  await expect(heading(board)).toHaveText("Diamond");
});

test("A line that gets a head: the heading changes from Line to Arrow", async ({ board }) => {
  await open(board, { id: "c", type: "connector", x1: 100, y1: 100, x2: 300, y2: 100, ...line });
  await expect(heading(board)).toHaveText("Line");
  await (await board.setting("button", "End: Arrow")).click();
  await expect(heading(board)).toHaveText("Arrow");
});

test("A Mermaid diagram: its type is read after settings and remarks", async ({ board }) => {
  await open(board, mermaid("---\ntitle: Login\n---\n%% who asks whom\nsequenceDiagram\n  A->>B: hi"));
  await expect(heading(board)).toHaveText("Sequence diagram (Mermaid)");
  await open(board, { ...mermaid("nothing Mermaid knows"), id: "x" });
  await expect(heading(board)).toHaveText("Mermaid diagram");
});

test("Several of one kind: 3 notes, and no ID", async ({ board }) => {
  await open(board, note("a", 100), note("b", 250), note("c", 400));
  await expect(heading(board)).toHaveText("3 notes");
  await expect(about(board)).toHaveCount(0);
});

test("Mixed objects: their number, and the kinds in the tooltip", async ({ board }) => {
  await open(board, rect("r", 100), note("a", 100), note("b", 250));
  await expect(heading(board)).toContainText("3 objects");
  expect(await board.tip(heading(board))).toBe("3 objects 2 notes, 1 rectangle");
  await expect(board.inspector().getByRole("heading", { name: "3 objects (2 notes, 1 rectangle)" })).toBeVisible();
});

test("A locked object is named too: Note, and that it is locked", async ({ board }) => {
  await open(board, { ...note(ID, 100), locked: true });
  await pick(board, ID);
  await expect(heading(board)).toHaveText("Note");
  await expect(board.inspector().getByText("Locked", { exact: true })).toBeVisible();
  await expect(await idItem(board)).toContainText("3f2a91bc");
});

test.describe("the clipboard", () => {
  test.use({ permissions: ["clipboard-read", "clipboard-write"] });
  const clipboard = (board: Board) => board.page.evaluate(() => navigator.clipboard.readText());

  test("Copy the ID: eight characters, also without a secure context, and the keys stay the board's", async ({ board, page }) => {
    await open(board, rect(ID, 100), rect(OTHER, 300));
    await pick(board, ID);
    await (await idItem(board)).click();
    await expect(await idItem(board)).toContainText("Copied");
    await expect(board.inspector().locator("[aria-live=polite]")).toHaveText("Copied");
    expect(await clipboard(board)).toBe("3f2a91bc");
    // As on a page at a network address, where the clipboard's own interface is missing.
    await page.evaluate(() => Object.defineProperty(window, "isSecureContext", { value: false }));
    await pick(board, OTHER);
    await (await idItem(board)).click();
    await expect.poll(() => clipboard(board)).toBe("91bc3f2a");
    await board.press("r");
    expect(await board.tool()).toBe("Shape");
  });

  test("Another object after copying: its own ID shows, not Copied", async ({ board, page }) => {
    await page.clock.install();
    await open(board, rect(ID, 100), rect(OTHER, 300));
    await pick(board, ID);
    await (await idItem(board)).click();
    await expect(await idItem(board)).toContainText("Copied");
    await pick(board, OTHER);
    await expect(await idItem(board)).toContainText("91bc3f2a");
    await pick(board, ID);
    await expect(await idItem(board)).toContainText("3f2a91bc");
    await (await idItem(board)).click();
    await page.clock.runFor(2000);
    await expect(await idItem(board)).toContainText("3f2a91bc");
  });

  test("the ID's button works from the keyboard", { tag: "@regression" }, async ({ board, page }) => {
    await open(board, rect(ID, 100));
    await about(board).focus();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Tab");
    await expect(await idItem(board)).toBeFocused();
    await page.keyboard.press("Enter");
    expect(await clipboard(board)).toBe("3f2a91bc");
    await expect(page.getByRole("textbox", { name: "Shape text" })).toHaveCount(0);
    await expect(await idItem(board)).toBeFocused();
  });
});

test("a long name takes a second line, and the menu with the ID stays in the inspector", { tag: "@regression" }, async ({ board }) => {
  await open(board, { ...rect(ID, 100), shape: "trapezoid-down" });
  await expect(heading(board)).toHaveText("Trapezoid upside down");
  const right = (await board.inspector().boundingBox())!;
  const id = (await about(board).boundingBox())!;
  const name = (await heading(board).boundingBox())!;
  expect(id.x + id.width).toBeLessThanOrEqual(right.x + right.width);
  expect(name.x + name.width).toBeLessThanOrEqual(id.x);
  expect(await heading(board).evaluate((h) => h.scrollWidth - h.clientWidth)).toBe(0);
});
