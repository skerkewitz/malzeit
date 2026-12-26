// Links that lead to an object of the same board: formatted-text spec, "Links on the board" to "Dead links"; clipboard spec, "Copies keep
// their links"; inspector spec, "Copy a link to an object"; quick-bar spec, "Copy link in the More menu"; board-export spec, "Links on
// the board in an SVG" (ADR-6J688RHJ). In a room: board-links-room.spec.ts.
import { readFile } from "node:fs/promises";
import { ctrlClick, firstRun, frame, FRAME, inSight, note, NOTE, open, shape, SHAPE } from "./boardLinks";
import { type Board, expect, test } from "./fixtures";
import { leaveZen, zen } from "./zen";

test.use({ permissions: ["clipboard-read", "clipboard-write"] });

const clipboard = (board: Board) => board.page.evaluate(() => navigator.clipboard.readText());
const runs = (board: Board, id = NOTE) =>
  board.page.evaluate((id) => (window as unknown as { malzeit: { noteLayout(id: string): { lines: { runs: { text: string; link?: string }[] }[] } } }).malzeit.noteLayout(id).lines.flatMap((l) => l.runs.map((r) => [r.text, r.link ?? null])), id);
const text = async (board: Board, id = NOTE) => (await board.objects()).find((o) => o.id === id)!.text;

/** The tooltip on the board at `at`, as Board.tip gives a control's. */
async function tipAt(board: Board, at: [number, number]): Promise<string> {
  await board.page.mouse.move(at[0], at[1] + 200);
  await board.page.mouse.move(...at);
  const tip = board.page.getByRole("tooltip");
  await expect(tip).toBeVisible();
  return (await tip.locator(".ui-tooltip-name, .ui-tooltip-key, .ui-tooltip-detail").allTextContents()).map((s) => s.trim()).join(" | ");
}

async function choose(board: Board, item: string): Promise<void> {
  await board.quickBar().getByRole("button", { name: "More", exact: true }).click();
  await board.page.getByRole("menuitem", { name: item, exact: true }).click();
  await board.frame();
}

test("A link to an object: typed by hand it shows its text as a link", async ({ board }) => {
  await open(board, frame("Retro"));
  await board.press("n");
  await board.click(500, 400);
  await board.page.keyboard.type("[Retro](#3f2a91bc)");
  await board.press("Escape");
  expect(await runs(board, (await board.ids()).at(-1)!)).toEqual([["Retro", "#3f2a91bc"]]);
});

test("A name is no address: the note shows it as typed", async ({ board }) => {
  await open(board, frame("Retro"), note("[Retro](#Retro)"));
  const typed = await runs(board);
  expect(typed.map(([text]) => text).join("")).toBe("[Retro](#Retro)");
  expect(typed.every(([, link]) => link === null)).toBe(true);
});

test("Go to a frame; The target in the tooltip: the view moves there, and nothing else happens", async ({ board, page, context }) => {
  await open(board, frame("Retro"), note("[topics](#3f2a91bc)"));
  const at = await firstRun(board);
  expect(await tipAt(board, at)).toBe("Go to | Ctrl+click | Retro");
  const tabs: string[] = [];
  context.on("page", (p) => tabs.push(p.url()));
  const [objects, changes] = [await board.objects(), await board.boardChanges()];
  expect(await inSight(board, FRAME)).toBe(false);
  await ctrlClick(board, at);
  expect(await inSight(board, FRAME)).toBe(true);
  expect((await board.view()).zoom).toBe(1);
  expect(await board.selection()).toEqual([]);
  expect(await board.objects()).toEqual(objects);
  expect(await board.boardChanges()).toBe(changes);
  expect(tabs).toEqual([]);
  expect(new URL(page.url()).hash).toBe("");
});

test("Go to an object in Zen Mode: the shape is in sight and Zen Mode stays on", async ({ board, page }) => {
  await open(board, shape(), note("[there](#c07a3b5d)"));
  await zen(board);
  await ctrlClick(board, await firstRun(board));
  expect(await inSight(board, SHAPE)).toBe(true);
  await expect(leaveZen(page)).toBeVisible();
});

test("a target under the toolbar comes out from under it, and in Zen Mode it is in sight there", { tag: "@regression" }, async ({ board }) => {
  await open(board, shape(550, 5), note("[there](#c07a3b5d)"));
  const start = await board.view();
  await ctrlClick(board, await firstRun(board));
  const moved = await board.view();
  expect(moved.y).toBeLessThan(start.y);
  await open(board, shape(550, 5), note("[there](#c07a3b5d)"));
  const again = await board.view();
  await zen(board);
  await ctrlClick(board, await firstRun(board));
  expect(await board.view()).toEqual(again);
});

test("The target is deleted; The target comes back: the link is faint and does nothing, and works again after an undo", async ({ board, page }) => {
  await open(board, shape(50, 300), note("[MMMMMM](#c07a3b5d)"));
  const at = await firstRun(board);
  const lit = await board.darkPixels(...at, 12);
  expect(lit).toBeGreaterThan(20);
  await board.click(50, 350);
  await board.press("Delete");
  expect(await board.ids()).toEqual([NOTE]);
  await page.mouse.move(100, 700);
  expect(await board.darkPixels(...at, 12)).toBeLessThan(lit / 4);
  expect(await tipAt(board, at)).toBe("Dead link | The object is not on this board");
  const [view, changes] = [await board.view(), await board.boardChanges()];
  await page.keyboard.down("Control");
  await expect(page.locator("canvas").last()).not.toHaveCSS("cursor", "pointer");
  await page.keyboard.up("Control");
  await ctrlClick(board, at);
  expect(await board.view()).toEqual(view);
  expect(await board.selection()).toEqual([]);
  expect(await board.boardChanges()).toBe(changes);
  await board.press("Control+z");
  expect(await board.ids()).toEqual([SHAPE, NOTE]);
  expect(await tipAt(board, at)).toBe("Go to | Ctrl+click | Rectangle");
  // The shape out of the window, the note still in it.
  await board.drag([[600, 700], [300, 700]], { button: "middle" });
  expect(await inSight(board, SHAPE)).toBe(false);
  await ctrlClick(board, await firstRun(board));
  expect(await inSight(board, SHAPE)).toBe(true);
});

test("Copy a note with its target: the link in the copy leads to the new frame", async ({ board }) => {
  await open(board, frame("Retro", 700, 300), note("[Retro](#3f2a91bc)"));
  await board.press("Control+a");
  await board.press("Control+d");
  const objects = await board.objects();
  expect(objects).toHaveLength(4);
  const [copied, copy] = objects.filter((o) => o.id !== FRAME && o.id !== NOTE).sort((a) => (a.type === "frame" ? -1 : 1));
  expect(copy.text).toBe(`[Retro](#${copied.id.slice(0, 8)})`);
  expect(await text(board)).toBe("[Retro](#3f2a91bc)");
});

test("Copy a note alone: the link in the copy leads to the same frame", async ({ board, page }) => {
  await open(board, frame("Retro"), note("[Retro](#3f2a91bc)"));
  await board.click(410, 310);
  await board.press("Control+c");
  await page.mouse.move(800, 600);
  await board.press("Control+v");
  await expect.poll(async () => (await board.objects()).length).toBe(3);
  expect((await board.objects()).at(-1)!.text).toBe("[Retro](#3f2a91bc)");
});

test("Copy a link to a frame: pasted into a note it shows the frame's name as a link", async ({ board, page }) => {
  await open(board, frame("Retro *2*", 700, 300));
  await board.press("Control+a");
  // As on a page at a network address, where the clipboard's own interface is missing.
  await page.evaluate(() => Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true }));
  await board.inspector().getByRole("button", { name: "About this object" }).click();
  const item = page.getByRole("menuitem", { name: "Copy link", exact: true });
  await item.click();
  await expect(item).toContainText("Copied");
  await expect(page.getByRole("menuitem", { name: /^Copy the ID/ })).not.toContainText("Copied");
  await board.press("Escape");
  await board.press("n");
  await board.click(300, 500);
  await board.press("Control+v");
  await expect(board.noteField()).toHaveValue("[Retro \\*2\\*](#3f2a91bc)");
  await board.press("Escape");
  expect(await runs(board, (await board.ids()).at(-1)!)).toEqual([["Retro *2*", "#3f2a91bc"]]);
});

test("A link to an object without text: it goes by its kind", async ({ board, page }) => {
  await open(board, shape(500, 300));
  await board.press("Control+a");
  await board.inspector().getByRole("button", { name: "About this object" }).click();
  await page.getByRole("menuitem", { name: "Copy link", exact: true }).click();
  expect(await clipboard(board)).toBe("[Rectangle](#c07a3b5d)");
});

test("Copy link from the menu; No link to several objects: More has it for one object", async ({ board, page }) => {
  await open(board, shape(500, 300, { text: "API" }), shape(800, 300, { id: FRAME }));
  await board.click(500, 350);
  await choose(board, "Copy link");
  expect(await clipboard(board)).toBe("[API](#c07a3b5d)");
  await board.press("Control+a");
  await board.quickBar().getByRole("button", { name: "More", exact: true }).click();
  await expect(page.getByRole("menuitem", { name: "Copy", exact: true })).toBeVisible();
  await expect(page.getByRole("menuitem", { name: "Copy link", exact: true })).toHaveCount(0);
});

async function svg(board: Board): Promise<string> {
  await board.press("Control+Shift+E");
  const dialog = board.page.getByRole("dialog", { name: "Export" });
  const [file] = await Promise.all([board.page.waitForEvent("download"), dialog.getByRole("button", { name: "Download SVG" }).click()]);
  return readFile((await file.path())!, "utf8");
}

test("A link to an exported frame: it leads to the element that holds the frame", async ({ board, context }) => {
  await open(board, frame("Retro", 700, 300), note("[topics](#3f2a91bc)"));
  const file = await svg(board);
  const page = await context.newPage();
  const found = await page.evaluate((svg) => {
    const doc = new DOMParser().parseFromString(svg, "image/svg+xml");
    const link = doc.querySelector("a")!;
    return [link.textContent, link.getAttribute("target"), doc.getElementById(link.getAttribute("href")!.slice(1))?.textContent];
  }, file);
  await page.close();
  expect(found).toEqual(["topics", null, expect.stringContaining("Retro")]);
});

test("A link to something that is not in the picture: text without a link, looking as on the board", async ({ board }) => {
  await open(board, frame("Retro", 700, 300), note("[topics](#3f2a91bc)"));
  await board.click(410, 310);
  const file = await svg(board);
  expect(file).toContain(">topics</text>");
  expect(file).not.toContain("<a ");
  expect(file).not.toContain("stroke-dasharray");
});
