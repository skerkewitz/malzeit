// board-storage.
import { Board, expect, test, toolbar } from "./fixtures";
import { describe, save } from "./files";
import { FORMAT_VERSION } from "../src/engine/format";

async function note(board: Board, x: number, y: number, text: string): Promise<void> {
  await board.press("n");
  await board.click(x, y);
  await board.page.keyboard.type(text);
  await board.press("Escape");
}

/** Opens malzeit in another tab of the same browser. */
async function newTab(board: Board): Promise<Board> {
  const tab = new Board(await board.page.context().newPage());
  await tab.page.goto("/?test");
  await expect(toolbar(tab.page)).toBeVisible();
  await tab.frame();
  return tab;
}

/** Waits until the browser has kept a board with these object ids. */
async function keptIds(board: Board, ids: string[]): Promise<void> {
  await expect
    .poll(() =>
      board.page.evaluate(() => {
        try {
          return (JSON.parse(localStorage.getItem("malzeit.board") ?? "null").objects as { id: string }[]).map((o) => o.id);
        } catch {
          return null;
        }
      }),
    )
    .toEqual(ids);
}

test("Reload: the board is back in the same view, with no history and no selection", async ({ board, page }) => {
  await board.press("r");
  await board.drag([[200, 200], [300, 300]]);
  await note(board, 600, 400, "API");
  await page.mouse.move(600, 400);
  await page.mouse.wheel(0, -200);
  await board.frame();
  await board.press("Control+a");
  const objects = await board.objects();
  const view = await board.view();
  await page.reload();
  await expect(toolbar(page)).toBeVisible();
  await board.frame();
  expect(await board.objects()).toEqual(objects);
  expect(await board.view()).toEqual(view);
  expect(await board.selection()).toEqual([]);
  await expect(board.history("Undo")).toBeDisabled();
  await expect(page).toHaveTitle("\u2022 malzeit");
});

test("the browser keeps strokes in the newest file format, compact, and they come back the same", { tag: "@regression" }, async ({ board, page }) => {
  await board.drag([[200, 300], [260, 340], [330, 310], [400, 360]]);
  const objects = await board.objects();
  await keptIds(board, [objects[0]!.id]);
  const kept = await page.evaluate(() => JSON.parse(localStorage.getItem("malzeit.board")!) as { malzeit: number; objects: { points: unknown }[] });
  expect(kept.malzeit).toBe(FORMAT_VERSION);
  expect(kept.objects[0]!.points).toEqual(expect.any(String));
  await page.reload();
  await expect(toolbar(page)).toBeVisible();
  await board.frame();
  expect(await board.objects()).toEqual(objects);
});

test("Unsaved changes stay unsaved: the board comes back with its name after the tab is closed", async ({ board, page }) => {
  // Clicking Open only once the browser has answered a frame: see openFile in files.ts.
  const [chooser] = await Promise.all([page.waitForEvent("filechooser"), board.frame().then(() => board.menu("Open"))]);
  const file = { malzeit: 1, objects: [{ id: "n", type: "note", x: 100, y: 100, w: 200, h: 200, text: "plan", color: "#ffec99" }] };
  await chooser.setFiles({ name: "architecture.malzeit", mimeType: "application/octet-stream", buffer: Buffer.from(JSON.stringify(file)) });
  await expect(page).toHaveTitle("architecture \u00b7 malzeit");
  await board.press("p");
  await board.drag([[400, 500], [600, 500]]);
  const objects = await board.objects();
  const reopened = new Board(await page.context().newPage());
  await page.close({ runBeforeUnload: true });
  await reopened.page.goto("/?test");
  await expect(toolbar(reopened.page)).toBeVisible();
  expect(await reopened.objects()).toEqual(objects);
  await expect(reopened.page).toHaveTitle("\u2022 architecture \u00b7 malzeit");
});

test("Reload right after drawing: the stroke is kept, and a note still being written", async ({ board, page }) => {
  await board.drag([[200, 400], [500, 400]]);
  await page.reload();
  await expect(toolbar(page)).toBeVisible();
  expect((await board.objects()).map((o) => o.type)).toEqual(["stroke"]);
  await board.press("n");
  await board.click(700, 400);
  await page.keyboard.type("API");
  await page.reload();
  await expect(toolbar(page)).toBeVisible();
  expect((await board.objects()).map((o) => [o.type, o.text])).toEqual([["stroke", undefined], ["note", "API"]]);
});

test("Two tabs: the board of the tab changed last is kept", async ({ board, page }) => {
  const b = await newTab(board);
  await board.drag([[200, 400], [500, 400]]);
  await keptIds(board, await board.ids());
  await b.press("r");
  await b.drag([[200, 200], [300, 300]]);
  const bIds = await b.ids();
  await keptIds(board, bIds);
  // Panning in tab A, which did not change last, does not bring its board back.
  await page.mouse.move(600, 400);
  await page.mouse.wheel(0, -200);
  await expect.poll(async () => (await board.view()).zoom).toBeGreaterThan(1);
  await board.writesDone();
  const c = await newTab(board);
  expect(await c.ids()).toEqual(bIds);
});

const nameField = (board: Board) => board.page.getByRole("textbox", { name: "Board name" });

test("Save and rename in an older tab: the newer board stays kept with its own name, until the older one changes", async ({ board }) => {
  await describe(board);
  await board.drag([[200, 400], [500, 400]]);
  await board.kept();
  const b = await newTab(board);
  await b.press("r");
  await b.drag([[200, 200], [300, 300]]);
  await nameField(b).fill("newer");
  await b.kept({ name: "newer", unsaved: true });
  await save(board);
  await board.writesDone();
  await nameField(board).fill("older");
  await board.writesDone();
  await b.kept({ name: "newer", unsaved: true });
  const c = await newTab(board);
  expect(await c.ids()).toEqual(await b.ids());
  await expect(nameField(c)).toHaveValue("newer");
  // Its next change makes the older tab's board the kept one, with the name given there.
  await nameField(board).blur();
  await board.press("p");
  await board.drag([[200, 600], [500, 600]]);
  await board.kept({ name: "older", unsaved: true });
});

test("Rename in a tab with the same board: the name and the saved state are kept", async ({ board }) => {
  await board.drag([[200, 400], [500, 400]]);
  await board.kept();
  const b = await newTab(board);
  expect(await b.ids()).toEqual(await board.ids());
  await nameField(board).fill("plan");
  await board.kept({ name: "plan", unsaved: true });
  await save(board);
  await board.kept({ name: "plan", unsaved: false });
});

test("a kept board that cannot be read is ignored", { tag: "@regression" }, async ({ board, page }) => {
  // A write still waiting would put the board back as the page goes.
  await board.writesDone();
  await page.evaluate(() => localStorage.setItem("malzeit.board", "{broken"));
  await page.reload();
  await expect(toolbar(page)).toBeVisible();
  expect(await board.objects()).toEqual([]);
  // In its place comes a new board, with the grid on.
  await expect.poll(() => board.page.evaluate(() => (window as unknown as { malzeit: { grid(): unknown } }).malzeit.grid())).toEqual({ on: true, step: 20 });
  await board.drag([[200, 400], [500, 400]]);
  await keptIds(board, ["grid", ...(await board.ids())]);
});

test("Storage full: malzeit says so once and goes on", async ({ board, page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException("The quota has been exceeded.", "QuotaExceededError");
    };
  });
  await page.reload();
  await expect(toolbar(page)).toBeVisible();
  await board.drag([[200, 400], [500, 400]]);
  const alert = page.getByRole("alert");
  await expect(alert).toContainText("Save it to a file");
  expect((await board.objects()).map((o) => o.type)).toEqual(["stroke"]);
  await page.getByRole("button", { name: "Dismiss" }).click();
  await board.drag([[200, 500], [500, 500]]);
  await board.writesDone();
  await expect(alert).toHaveCount(0);
  expect(await board.objects()).toHaveLength(2);
});
