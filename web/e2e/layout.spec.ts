// Where the controls are and what the menu and the bottom left controls do (page-layout spec;
// canvas-navigation, "Show and reset the zoom"; undo-history, "Undo and redo").
import { expect, test, toolbar } from "./fixtures";
import { readFile } from "node:fs/promises";
import { readFileSync } from "node:fs";

const VERSION = (JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as { version: string }).version;

test("On load; Bottom left on load: toolbar at the top centre, menu and name at the top left, zoom, undo and snapping at the bottom left, inspector on the right", async ({ board, page }) => {
  // Wide enough that the name leaves the toolbar in the middle (controls-apart.spec.ts has the others).
  await page.setViewportSize({ width: 1400, height: 800 });
  await board.frame();
  const width = 1160;
  const tools = (await toolbar(page).boundingBox())!;
  expect(Math.abs(tools.x + tools.width / 2 - width / 2)).toBeLessThan(2);
  expect(tools.y).toBeLessThan(30);
  for (const control of [page.getByRole("button", { name: "Main menu" }), page.getByRole("textbox", { name: "Board name" })]) {
    const box = (await control.boundingBox())!;
    expect(box.x).toBeLessThan(300);
    expect(box.y).toBeLessThan(40);
  }
  for (const control of [page.getByRole("group", { name: "Zoom" }), page.getByRole("group", { name: "History" }), page.getByRole("group", { name: "Snapping" })]) {
    const box = (await control.boundingBox())!;
    expect(box.x).toBeLessThan(400);
    expect(box.y + box.height).toBeGreaterThan(760);
  }
  await expect(page.getByRole("group", { name: "Zoom" }).getByRole("button")).toHaveCount(6);
  await expect(page.getByRole("button", { name: "Overview map" })).toHaveAttribute("aria-pressed", "false");
  await expect(page.getByRole("button", { name: "Grid", exact: true })).toHaveAttribute("aria-pressed", "false");
  await expect(page.getByRole("button", { name: "Snap to objects" })).toHaveAttribute("aria-pressed", "true");
  expect((await board.inspector().boundingBox())!.x).toBe(width);
});

test.describe("The menu", () => {
  test("Save from the menu: the file is downloaded and the menu closed", async ({ board, page }) => {
    await board.press("r");
    await board.drag([[200, 200], [300, 300]]);
    await page.getByRole("button", { name: "Main menu" }).click();
    const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("menuitem", { name: "Save", exact: true }).click()]);
    expect(download.suggestedFilename()).toMatch(/\.malzeit$/);
    const data = JSON.parse(await readFile((await download.path())!, "utf8")) as { objects: { type: string; shape?: string }[] };
    expect(data.objects.map((o) => [o.type, o.shape])).toEqual([["shape", "rect"]]);
    await expect(page.getByRole("menu")).toHaveCount(0);
  });

  test("Keys shown: Open, Save, Export and Keyboard shortcuts show their keys", async ({ board, page }) => {
    await board.frame();
    await page.getByRole("button", { name: "Main menu" }).click();
    await expect(page.getByRole("menuitem", { name: "Open", exact: true })).toContainText("Ctrl+O");
    await expect(page.getByRole("menuitem", { name: "Save", exact: true })).toContainText("Ctrl+S");
    await expect(page.getByRole("menuitem", { name: "Export", exact: true })).toContainText("Ctrl+Shift+E");
    await expect(page.getByRole("menuitem", { name: "Keyboard shortcuts", exact: true })).toContainText("?");
  });

  test("Close without choosing: Escape and a click elsewhere close the menu", async ({ board, page }) => {
    await board.press("r");
    await board.drag([[200, 200], [300, 300]]);
    await board.press("v");
    await board.click(200, 250);
    await page.getByRole("button", { name: "Main menu" }).click();
    await expect(page.getByRole("menu")).toBeVisible();
    // Escape closes the menu and nothing else: the rectangle stays selected.
    await board.press("Escape");
    await expect(page.getByRole("menu")).toHaveCount(0);
    expect(await board.selection()).toHaveLength(1);
    await page.getByRole("button", { name: "Main menu" }).click();
    await board.click(500, 500);
    await expect(page.getByRole("menu")).toHaveCount(0);
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });

  test("Which version is this: the last item is About malzeit with the version", async ({ board, page }) => {
    await board.frame();
    await page.getByRole("button", { name: "Main menu" }).click();
    const last = page.getByRole("menuitem").last();
    await expect(last).toContainText("About malzeit");
    await expect(last).toContainText(`v${VERSION}`);
  });

  test("Open the info page from the menu: in a new tab, with the server's build once and its limits", async ({ board, page, context }) => {
    await board.press("r");
    await board.drag([[200, 200], [300, 300]]);
    await page.getByRole("button", { name: "Main menu" }).click();
    const [info] = await Promise.all([context.waitForEvent("page"), page.getByRole("menuitem", { name: "About malzeit" }).click()]);
    await expect(info.getByRole("heading", { name: "malzeit", exact: true })).toBeVisible();
    await expect(info.getByRole("cell", { name: `v${VERSION}`, exact: true })).toHaveCount(1);
    await expect(info.getByText("Your tab")).toHaveCount(0);
    await expect(info.getByRole("row", { name: /Size of a room's board/ })).toContainText("20 MB");
    // Its style sheet got through the policy.
    expect(await info.evaluate(() => getComputedStyle(document.querySelector("table")!).borderCollapse)).toBe("collapse");
    await expect(page.getByRole("menu")).toHaveCount(0);
    expect(await board.objects()).toHaveLength(1);
  });

  test("Nothing is asked for before the click: the menu names the user guide and asks its site for nothing", async ({ board, page, context }) => {
    const asked: string[] = [];
    context.on("request", (r) => asked.push(new URL(r.url()).origin));
    await page.reload();
    await board.frame();
    await page.getByRole("button", { name: "Main menu" }).click();
    await expect(page.getByRole("menuitem", { name: "User guide" })).toHaveAttribute("href", "https://skerkewitz.github.io/malzeit/");
    await page.keyboard.press("Escape");
    await expect(page.getByRole("menu")).toHaveCount(0);
    expect([...new Set(asked)]).toEqual([new URL(page.url()).origin]);
  });

  test("Click the menu button: nothing is drawn and the menu opens", async ({ board, page }) => {
    expect(await board.tool()).toBe("Pen");
    await page.getByRole("button", { name: "Main menu" }).click();
    await expect(page.getByRole("menu")).toBeVisible();
    expect(await board.objects()).toEqual([]);
  });
});

test.describe("Zoom and undo at the bottom left", () => {
  test("Reset the zoom: the display sets 300% back to 100%", async ({ board, page }) => {
    for (let i = 0; i < 3; i++) await page.getByRole("button", { name: "Zoom in" }).click();
    await expect(board.zoomDisplay()).toHaveText("300%");
    await board.zoomDisplay().click();
    await expect(board.zoomDisplay()).toHaveText("100%");
  });

  test("Zoom in with the button: twice from 100% is 200%, around the middle of the board", async ({ board, page }) => {
    // A dot in the middle of the 960 x 800 board stays there.
    await board.press("o");
    await board.drag([[470, 390], [490, 410]]);
    for (let i = 0; i < 2; i++) await page.getByRole("button", { name: "Zoom in" }).click();
    await expect(board.zoomDisplay()).toHaveText("200%");
    await board.frame();
    expect(await board.ink(480, 380, 2)).toBeGreaterThan(100);
    await page.getByRole("button", { name: "Zoom out" }).click();
    await expect(board.zoomDisplay()).toHaveText("150%");
  });

  test("Nothing to undo: both buttons disabled on load", async ({ board }) => {
    await expect(board.history("Undo")).toBeDisabled();
    await expect(board.history("Redo")).toBeDisabled();
  });

  test("Undo with the button: the rectangle is gone and redo is enabled", async ({ board }) => {
    await board.press("r");
    await board.drag([[200, 200], [300, 300]]);
    await board.history("Undo").click();
    expect(await board.objects()).toEqual([]);
    await expect(board.history("Redo")).toBeEnabled();
    await board.history("Redo").click();
    expect(await board.objects()).toHaveLength(1);
  });
});
