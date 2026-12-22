// The help on what shapes mean, and the legend (shape-meanings spec).
import type { Page } from "@playwright/test";
import { type Board, expect, test } from "./fixtures";

const help = (page: Page) => page.getByRole("dialog", { name: "What shapes and arrows mean" });

async function draw(board: Board, name: string, x: number, y: number): Promise<void> {
  await board.chooseShape(name);
  await board.drag([[x, y], [x + 120, y + 80]]);
}

const texts = async (board: Board) => (await board.objects()).filter((o) => o.type === "text").map((o) => o.text);

test("Open the help: every shape and word with an example and a sentence", async ({ board, page }) => {
  await board.menu("What shapes mean");
  await expect(help(page)).toContainText("The arrow starts at whoever acts");
  await expect(help(page).locator("dt")).toHaveText(["Start / end", "Step", "Decision", "Person", "System", "Data store", "Document", "yes", "no", "calls", "reads", "writes", "sends", "depends on"]);
  for (const says of await help(page).locator("dd").allTextContents()) expect(says).toMatch(/^[A-Z].+\.$/);
  // Each example is drawn: some of its canvas is dark.
  const dark = await help(page).locator("canvas").evaluateAll((all) => all.map((c) => {
    const { width, height } = c as HTMLCanvasElement;
    return (c as HTMLCanvasElement).getContext("2d")!.getImageData(0, 0, width, height).data.filter((v, i) => i % 4 === 3 && v > 200).length;
  }));
  expect(dark).toHaveLength(14);
  for (const count of dark) expect(count).toBeGreaterThan(500);
});

test("Close the help: Escape and Enter close it, and the board stays as it was", async ({ board, page }) => {
  await board.press("r");
  await board.drag([[300, 300], [500, 420]]);
  await board.press("v");
  await board.click(300, 360);
  const before = [await board.objects(), await board.selection()];
  for (const key of ["Escape", "Enter"]) {
    await board.menu("What shapes mean");
    await expect(help(page)).toBeVisible();
    await page.keyboard.press(key);
    await expect(help(page)).toHaveCount(0);
    expect([await board.objects(), await board.selection()]).toEqual(before);
  }
});

test("The help in a small window: Close is in sight and the explanations scroll", async ({ board, page }) => {
  await board.menu("What shapes mean");
  await page.setViewportSize({ width: 600, height: 500 });
  await expect(help(page).getByRole("button", { name: "Close" })).toBeInViewport({ ratio: 1 });
  const last = help(page).getByText("Does not work without what it points at.");
  await expect(last).not.toBeInViewport();
  await last.scrollIntoViewIfNeeded();
  await expect(last).toBeInViewport();
});

test("What a data store is: the tooltip in the row says it", async ({ board }) => {
  await board.press("r");
  expect(await board.tip(board.toolRow("Shapes").getByRole("button", { name: "Data store" }))).toBe("Data store Where data is kept");
});

test("A legend for what is used; Undo a legend; Export with a legend: a row for each, one step, not selected", async ({ board, page }) => {
  await draw(board, "Step", 100, 250);
  await draw(board, "Decision", 300, 250);
  await draw(board, "Step", 560, 250);
  await draw(board, "Rectangle", 740, 250);
  await board.press("a");
  await board.drag([[410, 290], [570, 290]]);
  await board.toolRow("Connector choices").getByRole("button", { name: "yes", exact: true }).click();
  const before = await board.objects();
  await board.menu("Insert legend");
  expect(await texts(board)).toEqual([
    "**Legend**",
    "**Step**: Something that is done",
    "**Decision**: A question; each arrow that leaves it is an answer",
    "**yes**: The way on when the answer is yes",
  ]);
  const legend = (await board.objects()).slice(before.length);
  expect(legend).toHaveLength(7);
  for (const o of legend) expect(o.groups).toEqual(legend[0].groups);
  expect(await board.selection()).toEqual([]);
  await board.menu("Export");
  await expect(page.getByRole("dialog", { name: "Export" })).toContainText("The whole board");
  await page.keyboard.press("Escape");
  await board.press("Control+z");
  expect(await board.objects()).toEqual(before);
});

test("From the help; Another meaning later: the legend is added and then stays as it is", async ({ board, page }) => {
  await draw(board, "System", 300, 250);
  await board.menu("What shapes mean");
  await help(page).getByRole("button", { name: "Insert legend" }).click();
  await expect(help(page)).toHaveCount(0);
  const legend = await texts(board);
  expect(legend).toEqual(["**Legend**", "**System**: A program or service that does something"]);
  await draw(board, "Person", 600, 250);
  expect(await texts(board)).toEqual(legend);
});

test("Only plain shapes: a message says there is nothing to explain", async ({ board, page }) => {
  await draw(board, "Rectangle", 300, 250);
  const before = await board.objects();
  await board.menu("Insert legend");
  await expect(page.getByText("Nothing on this board has a meaning yet")).toBeVisible();
  expect(await board.objects()).toEqual(before);
});

test("A legend below the window; A legend with room: the view changes only when it has to", async ({ board }) => {
  await draw(board, "System", 300, 250);
  const start = await board.view();
  await board.menu("Insert legend");
  expect(await board.view()).toEqual(start);
  await board.press("Control+z");
  await draw(board, "Step", 300, 660);
  await board.menu("Insert legend");
  const view = await board.view();
  expect(view).not.toEqual(start);
  for (const o of (await board.objects()) as unknown as { x: number; y: number; h?: number }[]) {
    expect((o.y - view.y) * view.zoom).toBeGreaterThan(0);
    expect((o.y + (o.h ?? 20) - view.y) * view.zoom).toBeLessThan(800);
  }
});
