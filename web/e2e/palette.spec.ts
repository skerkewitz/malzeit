// The palette of the board: adding, naming and taking out colours, in the file and with undo
// (drawing-style, undo-history and board-files specs).
import { readFile } from "node:fs/promises";
import type { Locator } from "@playwright/test";
import { type Board, expect, test } from "./fixtures";
import { openFile, save } from "./files";

const VIOLET = "#7048e8";
const MALZEITS = ["Black", "Red", "Blue", "Green", "Orange", "Grey", "White", "Light grey", "Light red", "Light blue", "Light green", "Light orange", "Note yellow", "Note orange", "Note pink", "Note purple", "Note blue", "Note green"];

const names = (group: Locator) => group.getByRole("button").evaluateAll((all) => all.map((b) => b.getAttribute("aria-label")));

/** The names of the colours in the palette, by its rows. */
async function palette(board: Board): Promise<(string | null)[]> {
  await board.moreColours().click();
  const panel = board.colours("More colours");
  const rows = await Promise.all((await panel.getByRole("group", { name: /colours/i }).all()).map(names));
  await board.press("Escape");
  await expect(panel).toHaveCount(0);
  return rows.flat();
}

/** Adds `color` under `name` in the picker of More colours, and leaves that open. */
async function add(board: Board, color: string, name: string): Promise<Locator> {
  const panel = await board.picker(board.moreColours());
  await panel.getByRole("textbox", { name: "Hex" }).fill(color);
  await panel.getByRole("textbox", { name: "Name in the palette" }).fill(name);
  await panel.getByRole("textbox", { name: "Name in the palette" }).press("Enter");
  return panel;
}

/** Opens Edit palette… from More colours. */
async function edit(board: Board): Promise<Locator> {
  await board.moreColours().click();
  const panel = board.colours("More colours");
  await panel.getByRole("button", { name: "Edit palette…" }).click();
  return panel;
}

async function takeOut(board: Board, name: string): Promise<void> {
  const panel = await edit(board);
  await panel.getByRole("button", { name: `Take ${name} out of the palette`, exact: true }).click();
  await board.press("Escape");
}

test.beforeEach(async ({ board }) => {
  await board.press("p");
});

test("A colour with a name: the picker says that the palette has it, and it has a row of its own", async ({ board }) => {
  const panel = await add(board, VIOLET, "Brand");
  await expect(panel).toContainText("In the palette: Brand");
  await expect(panel.getByRole("textbox", { name: "Name in the palette" })).toHaveCount(0);
  await panel.getByRole("button", { name: "Back to the palette" }).click();
  expect(await names(panel.getByRole("group", { name: "Colours of this board" }))).toEqual(["Brand"]);
  await expect(panel.getByRole("button", { name: "Brand" })).toHaveAttribute("aria-pressed", "true");
  await board.press("Escape");
  expect(await palette(board)).toEqual([...MALZEITS, "Brand"]);
});

test("A colour without a name: it has its hex value, without the opacity, and is not under Recently used", async ({ board }) => {
  const panel = await board.picker(board.moreColours());
  await panel.getByRole("textbox", { name: "Hex" }).fill(VIOLET);
  await board.press("Escape");
  const again = await board.picker(board.moreColours());
  await again.getByRole("textbox", { name: "Opacity in percent" }).fill("50");
  await again.getByRole("textbox", { name: "Opacity in percent" }).press("Enter");
  await again.getByRole("button", { name: "Add to the palette" }).click();
  await again.getByRole("button", { name: "Back to the palette" }).click();
  expect(await names(again.getByRole("group", { name: "Colours of this board" }))).toEqual([VIOLET]);
  await expect(again.getByRole("group", { name: "Recently used" })).toHaveCount(0);
  await board.press("Escape");
  await board.moreColours().click();
  await expect(again.getByRole("group", { name: "Colours of this board" })).toBeVisible();
  await expect(again.getByRole("group", { name: "Recently used" })).toHaveCount(0);
});

test("A see-through colour of the palette: it is not under Recently used, and is there once the palette has it no more", async ({ board }) => {
  const seeThrough = async () => {
    const panel = await board.picker(board.moreColours());
    await panel.getByRole("textbox", { name: "Hex" }).fill(`${VIOLET}80`);
    return panel;
  };
  await seeThrough();
  await board.press("Escape");
  const panel = board.colours("More colours");
  await board.moreColours().click();
  const recent = panel.getByRole("group", { name: "Recently used" });
  await expect(recent.getByRole("button", { name: `${VIOLET}, 50%` })).toBeVisible();
  await board.press("Escape");
  await add(board, VIOLET, "Brand");
  await panel.getByRole("button", { name: "Back to the palette" }).click();
  await expect(panel.getByRole("button", { name: "Brand", exact: true })).toBeVisible();
  await expect(recent).toHaveCount(0);
  await board.press("Escape");
  await takeOut(board, "Brand");
  await board.moreColours().click();
  await expect(recent.getByRole("button", { name: `${VIOLET}, 50%` })).toBeVisible();
});

test("Another name: the palette and the tooltips call red Late, also when the panel closes over the field", async ({ board }) => {
  const panel = await edit(board);
  await panel.getByRole("textbox", { name: "Name of Red", exact: true }).fill("Late");
  await board.page.mouse.click(300, 500);
  await expect(panel).toHaveCount(0);
  expect((await palette(board))[1]).toBe("Late");
  expect(await board.tip(await board.style("Late"))).toBe("Late");
  // An empty name gives malzeit's back.
  const again = await edit(board);
  const field = again.getByRole("textbox", { name: "Name of Late" });
  await field.fill("");
  await field.press("Enter");
  await expect(again.getByRole("textbox", { name: "Name of Red", exact: true })).toHaveValue("Red");
});

test("a name is kept when Escape closes the panel", { tag: "@regression" }, async ({ board }) => {
  const panel = await edit(board);
  await panel.getByRole("textbox", { name: "Name of Red", exact: true }).fill("Late");
  await board.press("Escape");
  await expect(panel).toHaveCount(0);
  expect((await palette(board))[1]).toBe("Late");
});

test("Taken out: the palette has no Red, and the red rectangle stays", async ({ board }) => {
  await board.press("r");
  await (await board.style("Red")).click();
  await board.drag([[300, 300], [500, 400]]);
  await board.press("p");
  await takeOut(board, "Red");
  expect(await palette(board)).toEqual(MALZEITS.filter((name) => name !== "Red"));
  expect((await board.objects())[0]).toMatchObject({ color: "#e03131" });
});

test("malzeit's colours again: Red is back in its place, and Brand stays", async ({ board }) => {
  await add(board, VIOLET, "Brand");
  await board.press("Escape");
  await takeOut(board, "Red");
  const panel = await edit(board);
  await panel.getByRole("button", { name: "Bring back malzeit's colours" }).click();
  await expect(panel.getByRole("button", { name: "Bring back malzeit's colours" })).toHaveCount(0);
  await board.press("Escape");
  expect(await palette(board)).toEqual([...MALZEITS, "Brand"]);
});

test("A colour of the board in reach: Brand takes Red's place in the row, also in the inspector", async ({ board }) => {
  await add(board, VIOLET, "Brand");
  await board.press("Escape");
  await expect(await board.style("Brand")).toHaveCount(0);
  await takeOut(board, "Red");
  for (const name of ["Black", "Blue", "Green", "Orange", "Grey", "Brand"]) await expect(await board.style(name)).toBeVisible();
  await expect(await board.style("Red")).toHaveCount(0);
});

test("Undo a colour taken out: Ctrl+Z brings it back, Ctrl+Y takes it out again", async ({ board }) => {
  await takeOut(board, "Red");
  await board.press("Control+z");
  expect(await palette(board)).toEqual(MALZEITS);
  await board.press("Control+y");
  expect(await palette(board)).not.toContain("Red");
});

test("The palette comes back; A new board starts anew: from the file, and after a reload", async ({ board, page }) => {
  await add(board, VIOLET, "Brand");
  await board.press("Escape");
  await takeOut(board, "Red");
  const changed = [...MALZEITS.filter((name) => name !== "Red"), "Brand"];
  await expect.poll(() => page.evaluate(() => localStorage.getItem("malzeit.board"))).toContain('"#e03131":false');
  await page.reload();
  await expect(board.toolbar()).toBeVisible();
  await board.press("p");
  expect(await palette(board)).toEqual(changed);
  const { data } = await save(board);
  await board.menu("New board");
  await board.page.getByRole("dialog", { name: "Start a new board?" }).getByRole("button", { name: "New board" }).click();
  expect(await palette(board)).toEqual(MALZEITS);
  await openFile(board, "brand.malzeit", JSON.stringify(data));
  expect(await palette(board)).toEqual(changed);
});

test("A file without a palette; Only the palette to lose: malzeit asks, and then its colours are there", async ({ board }) => {
  await add(board, VIOLET, "Brand");
  await board.press("Escape");
  await openFile(board, "old.malzeit", await readFile("tests/fixtures/develop-218.malzeit"), { answer: "Replace" });
  await board.press("p");
  expect(await palette(board)).toEqual(MALZEITS);
});

test("the picker with its last row is wholly inside a window 720 high", { tag: "@regression" }, async ({ board }) => {
  await board.press("r");
  await board.drag([[300, 300], [500, 400]]);
  await board.press("v");
  await board.click(300, 350);
  const panel = await board.picker(board.quickBar().getByRole("button", { name: "Fill", exact: true }));
  await board.frame();
  const row = (await panel.getByRole("textbox", { name: "Name in the palette" }).or(panel.getByText("In the palette")).first().boundingBox())!;
  expect(row.y + row.height).toBeLessThanOrEqual(board.page.viewportSize()!.height);
});
