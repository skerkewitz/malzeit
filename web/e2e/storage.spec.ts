// board-storage.
import { Board, expect, test } from "./fixtures";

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
  await expect(tab.page.getByRole("toolbar")).toBeVisible();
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

test("after a reload the board is back in the same view, with no history and no selection", async ({ board, page }) => {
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
  await expect(page.getByRole("toolbar")).toBeVisible();
  await board.frame();
  expect(await board.objects()).toEqual(objects);
  expect(await board.view()).toEqual(view);
  expect(await board.selection()).toEqual([]);
  await expect(board.button("Undo")).toBeDisabled();
  await expect(page).toHaveTitle("\u2022 malzeit");
});

test("a board with unsaved changes comes back unsaved, with its name, after the tab is closed", async ({ board, page }) => {
  const [chooser] = await Promise.all([page.waitForEvent("filechooser"), board.button("Open").click()]);
  const file = { malzeit: 1, objects: [{ id: "n", type: "note", x: 100, y: 100, w: 200, h: 200, text: "plan", color: "#ffec99" }] };
  await chooser.setFiles({ name: "architecture.malzeit", mimeType: "application/octet-stream", buffer: Buffer.from(JSON.stringify(file)) });
  await expect(page).toHaveTitle("architecture \u00b7 malzeit");
  await board.press("p");
  await board.drag([[400, 500], [600, 500]]);
  const objects = await board.objects();
  const reopened = new Board(await page.context().newPage());
  await page.close({ runBeforeUnload: true });
  await reopened.page.goto("/?test");
  await expect(reopened.page.getByRole("toolbar")).toBeVisible();
  expect(await reopened.objects()).toEqual(objects);
  await expect(reopened.page).toHaveTitle("\u2022 architecture \u00b7 malzeit");
});

test("a reload right after drawing keeps the stroke, and a note still being written", async ({ board, page }) => {
  await board.drag([[200, 400], [500, 400]]);
  await page.reload();
  await expect(page.getByRole("toolbar")).toBeVisible();
  expect((await board.objects()).map((o) => o.type)).toEqual(["stroke"]);
  await board.press("n");
  await board.click(700, 400);
  await page.keyboard.type("API");
  await page.reload();
  await expect(page.getByRole("toolbar")).toBeVisible();
  expect((await board.objects()).map((o) => [o.type, o.text])).toEqual([["stroke", undefined], ["note", "API"]]);
});

test("with two tabs, the board of the tab changed last is kept", async ({ board, page }) => {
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
  await page.waitForTimeout(600);
  const c = await newTab(board);
  expect(await c.ids()).toEqual(bIds);
});

test("a kept board that cannot be read is ignored", async ({ board, page }) => {
  await page.evaluate(() => localStorage.setItem("malzeit.board", "{broken"));
  await page.reload();
  await expect(page.getByRole("toolbar")).toBeVisible();
  expect(await board.objects()).toEqual([]);
  await board.drag([[200, 400], [500, 400]]);
  await keptIds(board, await board.ids());
});

test("when the browser refuses to keep the board, malzeit says so once and goes on", async ({ board, page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException("The quota has been exceeded.", "QuotaExceededError");
    };
  });
  await page.reload();
  await expect(page.getByRole("toolbar")).toBeVisible();
  await board.drag([[200, 400], [500, 400]]);
  const alert = page.getByRole("alert");
  await expect(alert).toContainText("Save it to a file");
  expect((await board.objects()).map((o) => o.type)).toEqual(["stroke"]);
  await page.getByRole("button", { name: "Dismiss" }).click();
  await board.drag([[200, 500], [500, 500]]);
  await page.waitForTimeout(600);
  await expect(alert).toHaveCount(0);
  expect(await board.objects()).toHaveLength(2);
});
