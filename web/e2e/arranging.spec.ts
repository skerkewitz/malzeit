// arranging: groups, the drawing order and locks, and what the specs of selection, quick-bar,
// inspector, clipboard, eraser, board-files and undo-history say of them.
import { readFile } from "node:fs/promises";
import type { Locator } from "@playwright/test";
import { openFile } from "./files";
import { type Board, expect, test } from "./fixtures";

test.use({ permissions: ["clipboard-read", "clipboard-write"] });

const BLUE = "#d0ebff";
const GREEN = "#d3f9d8";
const ORANGE = "#ffe8cc";

/** A rectangle drawn from (x1, y1) to (x2, y2), filled with the fill named `fill`; its id. */
async function rect(board: Board, x1: number, y1: number, x2: number, y2: number, fill = "No fill"): Promise<string> {
  await board.press("r");
  await (await board.style(fill)).click();
  await board.drag([[x1, y1], [x2, y2]]);
  return (await board.ids()).at(-1)!;
}

/** An empty note with its middle at (x, y); its id. */
async function note(board: Board, x: number, y: number): Promise<string> {
  await board.press("n");
  await board.click(x, y);
  await board.press("Escape");
  return (await board.ids()).at(-1)!;
}

/** Selects what is at each of `points` with the Select tool, all together. */
async function select(board: Board, ...points: [number, number][]): Promise<void> {
  await board.press("v");
  await board.press("Escape");
  await board.press("Escape");
  for (const [i, [x, y]] of points.entries()) {
    if (i > 0) await board.page.keyboard.down("Shift");
    await board.click(x, y);
    if (i > 0) await board.page.keyboard.up("Shift");
  }
}

async function doubleClick(board: Board, x: number, y: number): Promise<void> {
  await board.page.mouse.dblclick(x, y);
  await board.frame();
}

function menu(board: Board): Locator {
  return board.page.getByRole("menu", { name: "More", exact: true });
}

async function openMore(board: Board, bar: Locator = board.quickBar()): Promise<string[]> {
  await bar.getByRole("button", { name: "More", exact: true }).click();
  return menu(board).getByRole("menuitem").evaluateAll((els) => els.map((el) => el.getAttribute("aria-label")!));
}

async function pick(board: Board, item: string): Promise<void> {
  await menu(board).getByRole("menuitem", { name: item, exact: true }).click();
  await board.frame();
}

async function placeOf(board: Board, id: string): Promise<[number, number]> {
  const o = (await board.objects()).find((x) => x.id === id)!;
  return [o.x as number, o.y as number];
}

/** Two notes with their middles at (300, 300) and (600, 300), as one selected group. */
async function twoNotes(board: Board): Promise<[string, string]> {
  const a = await note(board, 300, 300);
  const b = await note(board, 600, 300);
  await select(board, [300, 300], [600, 300]);
  await board.press("Control+g");
  return [a, b];
}

/** Three filled squares that overlap one after the other: blue, green, orange; all three
 * at (390, 390). */
async function threeSquares(board: Board, between = async (): Promise<unknown> => undefined): Promise<string[]> {
  const blue = await rect(board, 300, 300, 400, 400, "Light blue");
  await between();
  const green = await rect(board, 330, 330, 430, 430, "Light green");
  const orange = await rect(board, 360, 360, 460, 460, "Light orange");
  return [blue, green, orange];
}

// --- groups ----------------------------------------------------------------------------------

test("Group two objects: a click on one selects both, and a drag moves both", async ({ board }) => {
  const a = await rect(board, 200, 250, 300, 350);
  const b = await note(board, 600, 300);
  await select(board, [200, 300], [600, 300]);
  await board.press("Control+g");
  await board.click(400, 600);
  expect(await board.selection()).toEqual([]);
  await board.click(600, 300);
  expect(await board.selection()).toEqual([a, b]);
  const before = [await placeOf(board, a), await placeOf(board, b)];
  await board.drag([[600, 300], [640, 330]]);
  expect([await placeOf(board, a), await placeOf(board, b)]).toEqual(before.map(([x, y]) => [x + 40, y + 30]));
});

test("A group in a group: Ungroup takes the outer one apart and leaves the inner one", async ({ board }) => {
  const a = await rect(board, 200, 200, 300, 300);
  const b = await rect(board, 350, 200, 450, 300);
  const n = await note(board, 700, 300);
  await select(board, [200, 250], [350, 250]);
  await board.press("Control+g");
  await select(board, [200, 250], [700, 300]);
  await board.press("Control+g");
  await select(board, [700, 300]);
  expect(await board.selection()).toEqual([a, b, n]);
  await board.press("Control+Shift+g");
  await select(board, [700, 300]);
  expect(await board.selection()).toEqual([n]);
  await select(board, [200, 250]);
  expect(await board.selection()).toEqual([a, b]);
});

test("One member left; Erase one of a group: only the note touched goes, and the other counts as no group", async ({ board }) => {
  const [, b] = await twoNotes(board);
  await board.press("e");
  await board.click(300, 300);
  expect(await board.ids()).toEqual([b]);
  await select(board, [600, 300]);
  expect(await board.selection()).toEqual([b]);
  expect(await openMore(board)).not.toContain("Ungroup");
});

test("Into a group: the first double-click picks the note, the second opens it for writing", async ({ board }) => {
  await rect(board, 200, 250, 300, 350);
  const n = await note(board, 600, 300);
  await select(board, [200, 300], [600, 300]);
  await board.press("Control+g");
  await doubleClick(board, 600, 300);
  expect(await board.selection()).toEqual([n]);
  await expect(board.noteField()).toHaveCount(0);
  // The group it is in shows around it: a dashed group border 12 pixels outside the rectangle.
  expect(await board.selectionPixels(188, 300, 6, 100)).toBeGreaterThan(3);
  await doubleClick(board, 600, 300);
  await expect(board.noteField()).toBeVisible();
});

test("Change one member: a click inside the group picks another member, and a colour changes it alone", async ({ board }) => {
  const a = await rect(board, 200, 250, 300, 350);
  const b = await rect(board, 500, 250, 600, 350);
  await select(board, [200, 300], [500, 300]);
  await board.press("Control+g");
  await doubleClick(board, 200, 300);
  expect(await board.selection()).toEqual([a]);
  await board.click(500, 300);
  expect(await board.selection()).toEqual([b]);
  await (await board.style("Red")).click();
  expect((await board.objects()).map((o) => o.color)).toEqual(["#1e1e1e", "#e03131"]);
  await select(board, [200, 300]);
  expect(await board.selection()).toEqual([a, b]);
});

test("Back out with Escape: first the whole group, then nothing", async ({ board }) => {
  const [a, b] = await twoNotes(board);
  await doubleClick(board, 300, 300);
  expect(await board.selection()).toEqual([a]);
  await board.press("Escape");
  expect(await board.selection()).toEqual([a, b]);
  await board.press("Escape");
  expect(await board.selection()).toEqual([]);
});

test("A box around a part: a group is picked only when all of it is inside", async ({ board }) => {
  const [a, b] = await twoNotes(board);
  await board.press("Escape");
  await board.drag([[180, 180], [420, 420]]);
  expect(await board.selection()).toEqual([]);
  await board.drag([[180, 180], [720, 420]]);
  expect(await board.selection()).toEqual([a, b]);
});

test("One group selected: one frame with handles, and none around each note", async ({ board }) => {
  await twoNotes(board);
  // The notes are 200 wide: the first ends at x = 400, where its own frame would be.
  expect(await board.selectionPixels(400, 300, 8)).toBe(0);
  expect(await board.selectionPixels(200, 200, 10)).toBeGreaterThan(8);
  expect(await board.selectionPixels(700, 400, 10)).toBeGreaterThan(8);
});

test("Undo a group: the notes are single again, and redo groups them", async ({ board }) => {
  const [a, b] = await twoNotes(board);
  await board.press("Control+z");
  await select(board, [300, 300]);
  expect(await board.selection()).toEqual([a]);
  await board.press("Control+y");
  await select(board, [300, 300]);
  expect(await board.selection()).toEqual([a, b]);
});

test("Duplicate a group: the copies are a group of their own", async ({ board }) => {
  const a = await rect(board, 200, 250, 250, 300);
  const b = await note(board, 400, 300);
  await select(board, [200, 275], [400, 300]);
  await board.press("Control+g");
  await board.press("Control+d");
  const copies = (await board.ids()).filter((id) => id !== a && id !== b);
  const [x, y] = await placeOf(board, copies[1]);
  await select(board, [x + 80, y + 80]);
  expect(await board.selection()).toEqual(copies);
});

test("Group from the menu: Group makes way for Ungroup", async ({ board }) => {
  await note(board, 300, 300);
  await note(board, 600, 300);
  await select(board, [300, 300], [600, 300]);
  const before = await openMore(board);
  expect(before).toContain("Group");
  expect(before).not.toContain("Ungroup");
  await pick(board, "Group");
  const after = await openMore(board);
  expect(after).toContain("Ungroup");
  expect(after).not.toContain("Group");
});

// --- the drawing order -----------------------------------------------------------------------

test("Bring to front: Page Up puts the rectangle over what was drawn later", async ({ board }) => {
  const [blue, green, orange] = await threeSquares(board);
  expect(await board.colorAt(390, 390, 0)).toBe(ORANGE);
  await select(board, [310, 310]);
  await board.press("PageUp");
  expect(await board.colorAt(390, 390, 0)).toBe(BLUE);
  expect(await board.ids()).toEqual([green, orange, blue]);
});

test("Send to back: Page Down puts the last shape under the others", async ({ board }) => {
  const [blue, green, orange] = await threeSquares(board);
  await select(board, [450, 450]);
  await board.press("PageDown");
  expect(await board.colorAt(390, 390, 0)).toBe(GREEN);
  expect(await board.ids()).toEqual([orange, blue, green]);
});

test("One step: Shift+Page Up goes past the next shape that overlaps, and Shift+Page Down back", async ({ board }) => {
  const [blue, green, orange] = await threeSquares(board, () => note(board, 800, 600));
  await select(board, [310, 310]);
  await board.press("Shift+PageUp");
  const shapes = async () => (await board.objects()).filter((o) => o.type === "shape").map((o) => o.id);
  expect(await shapes()).toEqual([green, blue, orange]);
  expect(await board.colorAt(350, 350, 0)).toBe(BLUE);
  expect(await board.colorAt(390, 390, 0)).toBe(ORANGE);
  await board.press("Shift+PageDown");
  expect(await shapes()).toEqual([blue, green, orange]);
});

test("A group keeps its order: both come to the front, the text still on the rectangle", async ({ board, page }) => {
  const a = await rect(board, 300, 300, 420, 420, "Light blue");
  await board.press("t");
  await board.click(320, 340);
  await page.keyboard.type("Hi");
  await board.press("Escape");
  const text = (await board.ids()).at(-1)!;
  const over = await rect(board, 280, 280, 380, 380, "Light green");
  await board.press("v");
  await board.drag([[250, 250], [500, 500]]);
  // The box took all three; the green one goes out again.
  await page.keyboard.down("Shift");
  await board.click(285, 285);
  await page.keyboard.up("Shift");
  expect(await board.selection()).toEqual([a, text]);
  await board.press("Control+g");
  await board.press("PageUp");
  expect(await board.ids()).toEqual([over, a, text]);
});

test("Draw over what is in front: a new shape covers one brought to the front", async ({ board }) => {
  const [blue] = await threeSquares(board);
  await select(board, [310, 310]);
  await board.press("PageUp");
  const last = await rect(board, 350, 350, 480, 480, "Light orange");
  expect((await board.ids()).slice(-2)).toEqual([blue, last]);
  expect(await board.colorAt(390, 390, 0)).toBe(ORANGE);
  // And so does the next one, a note.
  const n = await note(board, 390, 390);
  expect((await board.ids()).at(-1)).toBe(n);
});

test("Undo bring to front: the shape is under the others again", async ({ board }) => {
  const ids = await threeSquares(board);
  await select(board, [310, 310]);
  await board.press("PageUp");
  await board.press("Control+z");
  expect(await board.ids()).toEqual(ids);
  expect(await board.colorAt(390, 390, 0)).toBe(ORANGE);
});

test("Arrange from a pinned bar: its rectangle comes to the front, and the ellipse stays selected", async ({ board, page }) => {
  const [blue, green, orange] = await threeSquares(board);
  await select(board, [310, 310]);
  await board.quickBar().getByRole("button", { name: "Pin the quick bar" }).click();
  await board.click(450, 450);
  expect(await board.selection()).toEqual([orange]);
  await openMore(board, page.getByRole("toolbar", { name: "Pinned quick bar" }));
  await pick(board, "Bring to front");
  expect(await board.ids()).toEqual([green, orange, blue]);
  expect(await board.selection()).toEqual([orange]);
});

// --- locks -----------------------------------------------------------------------------------

test("Lock and unlock with the key: a locked rectangle stays, an unlocked one moves", async ({ board }) => {
  const a = await rect(board, 300, 300, 400, 400, "Light blue");
  await select(board, [350, 350]);
  await board.press("Control+Shift+l");
  expect(await board.selection()).toEqual([a]);
  const before = await placeOf(board, a);
  await board.drag([[350, 350], [450, 380]]);
  expect(await placeOf(board, a)).toEqual(before);
  await board.click(350, 350);
  await board.press("Control+Shift+l");
  await board.drag([[350, 350], [450, 380]]);
  expect(await placeOf(board, a)).toEqual([before[0] + 100, before[1] + 30]);
});

test("Lock a group: neither of its objects moves", async ({ board }) => {
  const [a, b] = await twoNotes(board);
  await board.press("Control+Shift+l");
  const before = [await placeOf(board, a), await placeOf(board, b)];
  await board.drag([[300, 300], [350, 400]]);
  await board.drag([[600, 300], [650, 400]]);
  expect([await placeOf(board, a), await placeOf(board, b)]).toEqual(before);
});

test("Draw on a locked picture: a box that starts on it selects what lies on it", async ({ board }) => {
  await rect(board, 150, 150, 900, 600, "Light blue");
  await select(board, [500, 200]);
  await board.press("Control+Shift+l");
  const a = await note(board, 350, 380);
  const b = await note(board, 650, 380);
  await board.press("v");
  await board.drag([[200, 200], [800, 550]]);
  expect(await board.selection()).toEqual([a, b]);
});

test("Select all and delete: a locked note is left", async ({ board }) => {
  await note(board, 200, 300);
  const b = await note(board, 450, 300);
  await note(board, 700, 300);
  await select(board, [450, 300]);
  await board.press("Control+Shift+l");
  await board.press("Delete");
  await board.press("Control+a");
  expect(await board.selection()).toHaveLength(2);
  await board.press("Delete");
  expect(await board.ids()).toEqual([b]);
});

test("Click a locked object; A locked note selected; Locked objects in the menu: no handles, no colours, only Unlock", async ({ board }) => {
  const a = await rect(board, 300, 300, 400, 400, "Light blue");
  await select(board, [350, 350]);
  const corner = () => board.selectionPixels(296, 296, 5);
  const withHandle = await corner();
  await board.press("Control+Shift+l");
  await board.press("Escape");
  await board.click(350, 350);
  expect(await board.selection()).toEqual([a]);
  expect(await corner()).toBeGreaterThan(3);
  expect(await corner()).toBeLessThan(withHandle * 0.7);
  await expect(board.quickBar().getByRole("button", { name: "Unlock" })).toBeVisible();
  await expect(board.quickBar().getByRole("button", { name: "Line colour" })).toHaveCount(0);
  await expect(board.quickBar().getByRole("button", { name: "Delete" })).toHaveCount(0);
  expect(await openMore(board)).toEqual(["Copy", "Duplicate", "Copy style", "Copy link", "Unlock", "Convert to Mermaid", "Export…"]);
  await pick(board, "Unlock");
  expect((await board.objects())[0]).not.toHaveProperty("locked");
  await expect(board.quickBar().getByRole("button", { name: "Line colour" })).toBeVisible();
});

test("A locked note is not written in: neither a double-click nor the note tool opens it", async ({ board }) => {
  const n = await note(board, 400, 400);
  await select(board, [400, 400]);
  await board.press("Control+Shift+l");
  await doubleClick(board, 400, 400);
  await expect(board.noteField()).toHaveCount(0);
  await board.press("Enter");
  await expect(board.noteField()).toHaveCount(0);
  // The note tool puts a new note there instead.
  await board.press("n");
  await board.click(400, 400);
  await board.page.keyboard.type("new");
  await board.press("Escape");
  const objects = await board.objects();
  expect(objects).toHaveLength(2);
  expect(objects[0]).toMatchObject({ id: n, text: "" });
});

test("Unlock in the inspector: it offers Unlock, then the colours again", async ({ board }) => {
  const a = await rect(board, 300, 300, 400, 400, "Light blue");
  await select(board, [350, 350]);
  await board.press("Control+Shift+l");
  await expect(await board.style("Red")).toHaveCount(0);
  await board.inspector().getByRole("button", { name: "Unlock" }).click();
  await expect(await board.style("Red")).toBeVisible();
  const before = await placeOf(board, a);
  await board.drag([[350, 350], [380, 350]]);
  expect(await placeOf(board, a)).toEqual([before[0] + 30, before[1]]);
});

test("Paste a locked object: the copy moves, the original stays locked", async ({ board, page }) => {
  const a = await note(board, 300, 300);
  await select(board, [300, 300]);
  await board.press("Control+Shift+l");
  await board.press("Control+c");
  await page.mouse.move(700, 400);
  await board.press("Control+v");
  const [original, copy] = await board.objects();
  expect(original).toMatchObject({ id: a, locked: true });
  expect(copy).not.toHaveProperty("locked");
  await board.drag([[700, 400], [740, 400]]);
  expect(await placeOf(board, copy.id)).toEqual([(copy.x as number) + 40, copy.y]);
});

test("Erase over a locked shape: the stroke goes, the rectangle stays", async ({ board }) => {
  const a = await rect(board, 300, 300, 500, 500, "Light blue");
  await select(board, [350, 350]);
  await board.press("Control+Shift+l");
  await board.press("p");
  await board.drag([[350, 400], [400, 420], [450, 400]]);
  await board.press("e");
  await board.drag([[340, 380], [460, 430]], { steps: 20 });
  expect(await board.ids()).toEqual([a]);
});

test("Undo a lock: the note can be moved", async ({ board }) => {
  const a = await note(board, 300, 300);
  await select(board, [300, 300]);
  await board.press("Control+Shift+l");
  await board.press("Control+z");
  const before = await placeOf(board, a);
  await board.drag([[300, 300], [350, 300]]);
  expect(await placeOf(board, a)).toEqual([before[0] + 50, before[1]]);
});

// --- files -----------------------------------------------------------------------------------

test("Arranging comes back: a file holds the group, the lock and the order", async ({ board, page }) => {
  const [blue, green, orange] = await threeSquares(board);
  const n = await note(board, 800, 300);
  await select(board, [800, 300]);
  await board.press("Control+Shift+l");
  await select(board, [450, 450], [420, 340]);
  await board.press("Control+g");
  await select(board, [310, 310]);
  await board.press("PageUp");
  const before = await board.objects();
  const [download] = await Promise.all([page.waitForEvent("download"), board.press("Control+s")]);
  const text = await readFile(await download.path(), "utf8");
  await openFile(board, "arranged.malzeit", text);
  await expect.poll(() => board.objects()).toEqual(before);
  expect(before.map((o) => o.id)).toEqual([green, orange, n, blue]);
  expect(before[0].groups).toEqual(before[1].groups);
  expect(before[2].locked).toBe(true);
});

test("the More menu stays inside a low window and scrolls", { tag: "@regression" }, async ({ board, page }) => {
  await page.setViewportSize({ width: 1200, height: 420 });
  await rect(board, 300, 200, 400, 260);
  await select(board, [300, 230]);
  await openMore(board);
  const box = (await menu(board).boundingBox())!;
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.y + box.height).toBeLessThanOrEqual(420);
  await pick(board, "Delete");
  expect(await board.ids()).toEqual([]);
});
