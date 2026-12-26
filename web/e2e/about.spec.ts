// The description and the tags of a board, and that saving asks for the description
// (board-description spec; board-files, undo-history).
import { readFileSync } from "node:fs";
import type { Locator } from "@playwright/test";
import { expect, test, type Board } from "./fixtures";
import { describe, descriptionDialog as dialog, openFile, question, save } from "./files";

const field = (board: Board) => dialog(board).getByRole("textbox", { name: "Description" });
const tagField = (board: Board) => dialog(board).getByRole("textbox", { name: "Tags" });
const tags = (board: Board): Locator => dialog(board).getByRole("list", { name: "Tags of the board" }).getByRole("listitem");
const button = (board: Board, name: string) => dialog(board).getByRole("button", { name, exact: true });

async function rect(board: Board): Promise<void> {
  await board.press("r");
  await board.drag([[200, 200], [400, 300]]);
  await board.press("v");
}

const none = { id: "about", type: "about" };
const LOGIN = { ...none, description: "How login works", "tag:api": "API", "tag:login": "login" };

test("Describe a board: the dialog shows the description and the tags again, and the board is unsaved", async ({ board, page }) => {
  await describe(board, "How login works", "login", "API");
  await expect(page).toHaveTitle(/^\u2022/);
  await board.menu("Description and tags");
  await expect(field(board)).toHaveValue("How login works");
  await expect(tags(board)).toHaveText(["API", "login"]);
  expect(await board.about()).toEqual(LOGIN);
});

test("The same tag in other letters: API stays, and there is no second one", async ({ board }) => {
  await describe(board, "How login works", "API", "api");
  expect(await board.about()).toEqual({ ...none, description: "How login works", "tag:api": "API" });
  await describe(board, "How login works", "Api");
  expect(await board.about()).toEqual({ ...none, description: "How login works", "tag:api": "API" });
});

test("Described before the reload: the board has the description and the tag again", async ({ board, page }) => {
  await describe(board, "How login works", "API", "login");
  await board.writesDone();
  await page.reload();
  await expect.poll(() => board.about()).toEqual(LOGIN);
});

test("Take a tag out: the other one stays", async ({ board }) => {
  await describe(board, "How login works", "API", "login");
  await board.menu("Description and tags");
  await button(board, "Remove tag API").click();
  await expect(tags(board)).toHaveText(["login"]);
  await button(board, "Done").click();
  expect(await board.about()).toEqual({ ...none, description: "How login works", "tag:login": "login" });
});

test("Cancel the description: nothing changed, and there is nothing to undo; Escape does the same", async ({ board, page }) => {
  for (const leave of [() => button(board, "Cancel").click(), () => page.keyboard.press("Escape")]) {
    await board.menu("Description and tags");
    await field(board).fill("How login works");
    await tagField(board).fill("API");
    await tagField(board).press(",");
    await expect(tags(board)).toHaveText(["API"]);
    await leave();
    await expect(dialog(board)).toHaveCount(0);
    expect(await board.about()).toEqual(none);
    await expect(board.history("Undo")).toBeDisabled();
  }
});

test("Twenty tags: the field takes no more and says so", async ({ board }) => {
  await board.menu("Description and tags");
  for (let i = 1; i <= 20; i++) {
    await tagField(board).fill(`tag ${i}`);
    await tagField(board).press("Enter");
  }
  await expect(tags(board)).toHaveCount(20);
  await expect(tagField(board)).toBeDisabled();
  await expect(tagField(board)).toHaveAttribute("placeholder", "A board has at most 20 tags");
  await button(board, "Remove tag tag 7").click();
  await expect(tagField(board)).toBeEnabled();
});

test("a tag that is still being typed counts", { tag: "@regression" }, async ({ board }) => {
  await board.menu("Description and tags");
  await tagField(board).fill(" API ");
  await button(board, "Done").click();
  expect(await board.about()).toEqual({ ...none, "tag:api": "API" });
});

test("The first save: the dialog asks for the description, and the file is saved with it", async ({ board, page }) => {
  await rect(board);
  let downloads = 0;
  page.on("download", () => downloads++);
  await page.keyboard.press("Control+s");
  await expect(field(board)).toBeFocused();
  await expect(button(board, "Save")).toBeDisabled();
  await page.keyboard.type("How login works");
  await page.keyboard.press("Tab");
  await page.keyboard.type("API");
  await page.keyboard.press("Enter");
  expect(downloads).toBe(0);
  const [file] = await Promise.all([page.waitForEvent("download"), page.keyboard.press("Enter")]);
  const { objects } = JSON.parse(readFileSync((await file.path())!, "utf8")) as { objects: object[] };
  expect(objects).toEqual([{ ...none, description: "How login works", "tag:api": "API" }, expect.objectContaining({ shape: "rect" })]);
  await expect(page).not.toHaveTitle(/\u2022/);
});

test("Cancel the save: no file, no description, and the changes are still unsaved", async ({ board, page }) => {
  await rect(board);
  let downloads = 0;
  page.on("download", () => downloads++);
  await page.keyboard.press("Control+s");
  await field(board).fill("How login works");
  await button(board, "Cancel").click();
  expect(await board.about()).toEqual(none);
  await expect(page).toHaveTitle(/^\u2022/);
  // The next save is the first file.
  await save(board);
  expect(downloads).toBe(1);
});

test("Blanks are no description: Save cannot be clicked, nor does Enter save", async ({ board, page }) => {
  await rect(board);
  await page.keyboard.press("Control+s");
  await field(board).fill("   ");
  await expect(button(board, "Save")).toBeDisabled();
  await tagField(board).press("Enter");
  await expect(dialog(board)).toBeVisible();
  await field(board).fill("  x ");
  await expect(button(board, "Save")).toBeEnabled();
});

test("Save again: the file comes without a question", async ({ board, page }) => {
  await rect(board);
  await save(board);
  await board.drag([[200, 250], [260, 250]]);
  await Promise.all([page.waitForEvent("download"), page.keyboard.press("Control+s")]);
  await expect(dialog(board)).toHaveCount(0);
});

test("Save in Zen Mode: it asks, saves, and Zen Mode stays on", async ({ board, page }) => {
  await rect(board);
  await board.press("z");
  await expect(page.getByRole("button", { name: "Leave Zen Mode" })).toBeVisible();
  expect((await save(board)).data.about).toMatchObject({ description: "A board of the tests" });
  await expect(page.getByRole("button", { name: "Leave Zen Mode" })).toBeVisible();
});

test("The description comes back; A new board has no description; Search the files: it is in the fourth line, all of it", async ({ board, page }) => {
  await rect(board);
  await describe(board, "How login works", "API", "login");
  const { text } = await save(board);
  const found = text.split("\n").flatMap((line, i) => (/login/i.test(line) ? [[i + 1, JSON.parse(line)]] : []));
  expect(found).toEqual([[4, LOGIN]]);
  await board.menu("New board");
  await page.getByRole("dialog").getByRole("button", { name: "New board" }).click();
  await expect.poll(() => board.about()).toEqual(none);
  await openFile(board, "login.malzeit", text);
  await expect.poll(() => board.about()).toEqual(LOGIN);
});

test("An old board has no description: the one before goes, and saving asks", async ({ board, page }) => {
  await describe(board, "How login works", "API");
  await openFile(board, "old.malzeit", readFileSync(new URL("../tests/fixtures/0.7.0.malzeit", import.meta.url), "utf8"), { answer: "Replace" });
  await expect.poll(async () => (await board.objects()).length).toBeGreaterThan(5);
  expect(await board.about()).toEqual(none);
  await page.keyboard.press("Control+s");
  await expect(field(board)).toHaveValue("");
  await expect(button(board, "Save")).toBeDisabled();
});

test("Only a description to lose: opening a file asks first", async ({ board }) => {
  await describe(board, "How login works");
  await openFile(board, "empty.malzeit", JSON.stringify({ malzeit: 1, objects: [] }));
  await expect(question(board)).toBeVisible();
  await question(board).getByRole("button", { name: "Cancel" }).click();
  expect(await board.about()).toMatchObject({ description: "How login works" });
});

test("Undo a description: one step takes it and both tags back, and Ctrl+Y brings them again", async ({ board }) => {
  await describe(board, "How login works", "API", "login");
  await board.press("Control+z");
  expect(await board.about()).toEqual(none);
  await expect(board.history("Undo")).toBeDisabled();
  await board.press("Control+y");
  expect(await board.about()).toEqual(LOGIN);
});

test("Copy everything and export: neither has the description", async ({ board, page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await board.press("n");
  await board.click(400, 400);
  await page.keyboard.type("Lunch");
  await board.press("Escape");
  await describe(board, "How login works", "API");
  await board.menu("Export");
  const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("dialog", { name: "Export" }).getByRole("button", { name: "Download SVG" }).click()]);
  const svg = readFileSync((await file.path())!, "utf8");
  expect(svg).toContain("Lunch");
  expect(svg).not.toMatch(/login|API/);
  await board.press("Control+a");
  await board.press("Control+c");
  await board.menu("New board");
  await page.getByRole("dialog").getByRole("button", { name: "New board" }).click();
  await expect.poll(() => board.objects()).toEqual([]);
  await board.press("Control+v");
  await expect.poll(async () => (await board.objects()).map((o) => o.text)).toEqual(["Lunch"]);
  expect(await board.about()).toEqual(none);
});
