// The board's name at the top left and a new board from the menu (page-layout spec, "The board's
// name at the top left", "Rename the board", "Keys go into a focused text field"; board-files, "File name"
// and "Start a new board").
import { Board, expect, test, toolbar } from "./fixtures";
import { describe, openFile, save } from "./files";

function nameField(board: Board) {
  return board.page.getByRole("textbox", { name: "Board name" });
}

function question(board: Board) {
  return board.page.getByRole("dialog", { name: "Start a new board?" });
}

async function note(board: Board, x: number, y: number, text: string): Promise<void> {
  await board.press("n");
  await board.click(x, y);
  await board.page.keyboard.type(text);
  await board.press("Escape");
}

test("the name stays at the top left whatever is selected", { tag: "@regression" }, async ({ board }) => {
  await board.press("r");
  await board.drag([[200, 200], [300, 300]]);
  await expect(nameField(board)).toBeVisible();
  await expect(board.inspector().getByRole("textbox", { name: "Board name" })).toHaveCount(0);
  const box = (await nameField(board).boundingBox())!;
  expect(box.x).toBeLessThan(200);
  expect(box.y).toBeLessThan(60);
});

test("A board without a name: it shows the name the next save would use", async ({ board }) => {
  await expect(nameField(board)).toHaveValue("");
  await expect(nameField(board)).toHaveAttribute("placeholder", /^malzeit-\d{4}-\d\d-\d\d-\d{4}$/);
});

test("Rename the board: the file and the page title take the name", async ({ board, page }) => {
  await board.drag([[200, 400], [500, 400]]);
  await nameField(board).fill("  architecture ");
  expect((await save(board)).name).toBe("architecture.malzeit");
  await expect(page).toHaveTitle("architecture \u00b7 malzeit");
  // An emptied field leaves the board without a name again.
  await nameField(board).fill("");
  await expect(page).toHaveTitle("malzeit");
  expect((await save(board)).name).toMatch(/^malzeit-\d{4}-\d\d-\d\d-\d{4}\.malzeit$/);
});

test("Not a change to the board: renaming is not an undo step and not an unsaved change", async ({ board, page }) => {
  await describe(board);
  await board.drag([[200, 400], [500, 400]]);
  await save(board);
  await expect(page).toHaveTitle(/^malzeit-.* \u00b7 malzeit$/);
  await nameField(board).fill("sketch");
  await expect(page).toHaveTitle("sketch \u00b7 malzeit");
  await nameField(board).blur();
  await board.press("Control+z");
  // Undo took the stroke back, and the name stayed.
  expect(await board.objects()).toEqual([]);
  await expect(nameField(board)).toHaveValue("sketch");
});

test("Not a change to the board: a renamed board opens a file without a question", async ({ board, page }) => {
  await board.drag([[200, 400], [500, 400]]);
  const file = await save(board);
  await nameField(board).fill("  api  ");
  await nameField(board).press("Enter");
  await expect(page).toHaveTitle("api \u00b7 malzeit");
  await openFile(board, file.name, JSON.stringify(file.data));
  // No question about unsaved changes came up, and the file's board is open.
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(await board.objects()).toHaveLength(1);
});

test("Typing letters and Delete: a selected rectangle stays and the tool too", async ({ board }) => {
  await board.press("r");
  await board.drag([[200, 200], [300, 300]]);
  await board.press("v");
  await board.click(200, 250);
  const before = await board.objects();
  expect(await board.selection()).toEqual(before.map((o) => o.id));
  await nameField(board).click();
  await board.page.keyboard.type("r");
  await board.page.keyboard.press("Delete");
  await expect(nameField(board)).toHaveValue(/r$/);
  expect(await board.objects()).toEqual(before);
  expect(await board.tool()).toBe("Select");
  // Enter leaves the field, and the keys are the board's again.
  await board.page.keyboard.press("Enter");
  await expect(nameField(board)).not.toBeFocused();
});

test("Typing letters and Delete: keys typed in the name field reach no tool", async ({ board }) => {
  await board.drag([[200, 400], [500, 400]]);
  const before = await board.objects();
  await nameField(board).click();
  await board.page.keyboard.type("r");
  await board.page.keyboard.press("Delete");
  await board.page.keyboard.press("Control+z");
  expect(await board.tool()).toBe("Pen");
  expect(await board.objects()).toEqual(before);
});

test("the name comes back after a reload", { tag: "@regression" }, async ({ board, page }) => {
  await nameField(board).fill("retro");
  await board.kept({ name: "retro" });
  await page.reload();
  await expect(toolbar(page)).toBeVisible();
  await expect(nameField(board)).toHaveValue("retro");
});

test.describe("Start a new board", () => {
  test("Start over: an empty board without a name or history", async ({ board, page }) => {
    await note(board, 300, 300, "one");
    await note(board, 600, 300, "two");
    await nameField(board).fill("architecture");
    await page.mouse.move(600, 500);
    await page.mouse.wheel(0, -200);
    await board.menu("New board");
    await expect(question(board)).toContainText("not saved to a file is lost");
    await question(board).getByRole("button", { name: "New board" }).click();
    expect(await board.objects()).toEqual([]);
    expect(await board.view()).toEqual({ x: 0, y: 0, zoom: 1 });
    await board.press("Control+z");
    expect(await board.objects()).toEqual([]);
    await expect(nameField(board)).toHaveValue("");
    await expect(page).toHaveTitle("malzeit");
    expect((await save(board)).name).toMatch(/^malzeit-\d{4}-\d\d-\d\d-\d{4}\.malzeit$/);
  });

  test("Cancel: the board stays", async ({ board }) => {
    await board.drag([[200, 400], [500, 400]]);
    const before = await board.objects();
    await board.menu("New board");
    await question(board).getByRole("button", { name: "Cancel" }).click();
    expect(await board.objects()).toEqual(before);
    await board.menu("New board");
    await board.page.keyboard.press("Escape");
    await expect(question(board)).toHaveCount(0);
    expect(await board.objects()).toEqual(before);
  });

  test("After a reload: the board is still empty", async ({ board, page }) => {
    await board.drag([[200, 400], [500, 400]]);
    await board.kept();
    await board.menu("New board");
    await question(board).getByRole("button", { name: "New board" }).click();
    await expect.poll(() => board.objects()).toEqual([]);
    await board.kept({ name: null });
    await page.reload();
    await expect(toolbar(page)).toBeVisible();
    await board.frame();
    expect(await board.objects()).toEqual([]);
  });

  test("An empty board: it is replaced without a question", async ({ board }) => {
    await board.menu("New board");
    await expect(question(board)).toHaveCount(0);
    expect(await board.objects()).toEqual([]);
  });
});

test("Saved again: a board keeps the name of its first save", async ({ board, page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 19, 0, 4));
  await board.drag([[200, 400], [500, 400]]);
  expect((await save(board)).name).toBe("malzeit-2026-12-19-0004.malzeit");
  await page.clock.setFixedTime(new Date(2026, 11, 19, 19, 27));
  await board.drag([[200, 500], [500, 500]]);
  expect((await save(board)).name).toBe("malzeit-2026-12-19-0004.malzeit");
});
