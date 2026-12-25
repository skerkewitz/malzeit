// The dialog Keyboard shortcuts (keyboard-shortcuts spec).
import type { Page } from "@playwright/test";
import { expect, test, type Board } from "./fixtures";
import { MindmapPage } from "./mindmaps";
import { leaveZen, zen } from "./zen";

const dialog = (page: Page) => page.getByRole("dialog", { name: "Keyboard shortcuts" });

/** The keys that a part of the dialog gives for something. */
const keysFor = (page: Page, part: string, does: string) =>
  dialog(page)
    .getByRole("region", { name: part, exact: true })
    .locator(".item")
    .filter({ has: page.getByText(does, { exact: true }) })
    .locator("kbd");

async function rectangle(board: Board): Promise<void> {
  await board.press("r");
  await board.drag([[300, 300], [420, 380]]);
  await board.press("v");
  await board.click(300, 340);
  expect(await board.selection()).toHaveLength(1);
}

/** Nothing opened: the dialog would be there a frame after the key. */
async function nothingOpens(board: Board): Promise<void> {
  await board.frame();
  await expect(dialog(board.page)).toHaveCount(0);
}

test("Open it with the key: ? opens the dialog, and Escape leaves the board, the selection and the tool as they were", async ({ board, page }) => {
  await rectangle(board);
  const before = [await board.objects(), await board.selection(), await board.tool()];
  await board.press("?");
  await expect(dialog(page)).toBeVisible();
  await board.press("Escape");
  await expect(dialog(page)).toHaveCount(0);
  expect([await board.objects(), await board.selection(), await board.tool()]).toEqual(before);
});

test("Open it from the menu: the item opens the dialog, and Close closes it", async ({ board, page }) => {
  await board.menu("Keyboard shortcuts");
  await expect(dialog(page)).toBeVisible();
  await dialog(page).getByRole("button", { name: "Close" }).click();
  await expect(dialog(page)).toHaveCount(0);
});

test("The overview in a small window: Close is in the window, and the keys scroll", async ({ board, page }) => {
  await page.setViewportSize({ width: 600, height: 500 });
  await board.press("?");
  await expect(dialog(page).getByRole("button", { name: "Close" })).toBeInViewport({ ratio: 1 });
  const list = dialog(page).getByRole("group", { name: "All keys" });
  const { over, aside } = await list.evaluate((e) => ({ over: e.scrollHeight - e.clientHeight, aside: e.scrollWidth - e.clientWidth }));
  expect(over).toBeGreaterThan(0);
  expect(aside).toBe(0);
  await list.focus();
  await page.keyboard.press("End");
  await expect(keysFor(page, "In the Mermaid source", "Suggest what can stand at the cursor")).toBeInViewport();
});

test("A question mark in a note: it is part of the text", async ({ board, page }) => {
  await board.press("n");
  await board.click(400, 400);
  await page.keyboard.type("Lunch?");
  await nothingOpens(board);
  await board.press("Escape");
  expect((await board.objects())[0].text).toBe("Lunch?");
});

test("A question mark on a node of a mind map: it names the node", async ({ board, page }) => {
  const map = new MindmapPage(board);
  await map.open();
  await page.keyboard.type("?");
  await expect(map.editor().getByRole("textbox")).toHaveValue("?");
  await nothingOpens(board);
});

test("A question mark in Zen Mode: nothing opens, and Zen Mode stays on", async ({ board, page }) => {
  await zen(board);
  await board.press("?");
  await nothingOpens(board);
  await expect(leaveZen(page)).toBeVisible();
});

test("a question mark during a drag or in another dialog opens nothing", { tag: "@regression" }, async ({ board, page }) => {
  await rectangle(board);
  await page.mouse.move(300, 340);
  await page.mouse.down();
  await page.mouse.move(400, 440, { steps: 4 });
  await board.press("?");
  await nothingOpens(board);
  await page.mouse.up();
  await board.menu("What shapes mean");
  await board.press("?");
  await nothingOpens(board);
});

test("Look up a key: the note tool, Group, a sub-node and bold text", async ({ board, page }) => {
  await board.press("?");
  await expect(keysFor(page, "Tools", "Note")).toHaveText(["N"]);
  await expect(keysFor(page, "Arrange", "Group")).toHaveText(["Ctrl+G"]);
  await expect(keysFor(page, "In a mind map", "Add a sub-node")).toHaveText(["Tab"]);
  await expect(keysFor(page, "While writing Markdown", "Bold")).toHaveText(["Ctrl+B"]);
});

test("Two keys for one command: Redo shows both", async ({ board, page }) => {
  await board.press("?");
  await expect(keysFor(page, "Edit", "Redo")).toHaveText(["Ctrl+Y", "Ctrl+Shift+Z"]);
});

test("Look up Escape: what to do when lost", async ({ board, page }) => {
  await board.press("?");
  const edit = dialog(page).getByRole("region", { name: "Edit", exact: true });
  await expect(edit.locator(".item").filter({ hasText: /^Esc/ })).toContainText("Lost? Press Esc until you are back");
});

test("Look up Shift and Ctrl: larger steps with Shift, and a width in steps of 0.1 with Ctrl", async ({ board, page }) => {
  await board.press("?");
  const held = dialog(page).getByRole("region", { name: "While held" });
  await expect(held.locator(".item").filter({ hasText: /^Shift/ })).toContainText("with the arrow keys it takes larger steps");
  await expect(held.locator(".item").filter({ hasText: /^Ctrl/ })).toContainText("sets a width in steps of 0.1");
});

test("Look up Alt: what the held keys do, and where the keys of an action show", async ({ board, page }) => {
  await board.press("?");
  const held = dialog(page).getByRole("region", { name: "While held" });
  await expect(held.locator(".item").filter({ hasText: /^Alt/ })).toContainText("selects with a lasso. At a corner of the selection it scales");
  await expect(held.locator(".item").filter({ hasText: /^Alt/ })).toContainText("makes a corner of a polygon smooth or sharp");
  await expect(held.locator(".item").filter({ hasText: /^Space/ })).toContainText("moves the view");
  await expect(held).toContainText("the hint bar at the bottom shows the keys that change it");
});

test("The overview agrees with the menus: the menu, the More menu and the tooltips of the toolbar have the same keys", async ({ board, page }) => {
  await rectangle(board);
  await page.keyboard.press("Control+d");
  await page.keyboard.press("Control+a");
  /** What the open menu shows, as [name, key], of the items with a key. */
  const items = (menu: string) =>
    page
      .getByRole("menu", { name: menu, exact: true })
      .getByRole("menuitem")
      .evaluateAll((all) => all.map((e) => [e.getAttribute("aria-label") ?? "", e.textContent ?? ""]));
  await page.getByRole("button", { name: "Main menu" }).click();
  const shown = await items("Main menu");
  await board.press("Escape");
  await board.quickBar().getByRole("button", { name: "More", exact: true }).click();
  shown.push(...(await items("More")));
  await board.press("Escape");
  const tips = new Map<string, string>();
  for (const tool of ["Select", "Lasso", "Pen", "Highlighter", "Text", "Note", "Frame", "Eraser"]) tips.set(tool, await board.tip(board.toolbar().getByRole("button", { name: tool, exact: true })));
  await board.press("?");
  await expect(dialog(page)).toBeVisible();
  for (const [tool, tip] of tips) expect(tip).toContain(`[${await keysFor(page, "Tools", tool).first().textContent()}]`);
  const says: [string, string, string][] = [
    ["Open", "Board and view", "Open a file"],
    ["Save", "Board and view", "Save to a file"],
    ["Export", "Board and view", "Export as an image"],
    ["Keyboard shortcuts", "Board and view", "Keyboard shortcuts"],
    ["Copy", "Edit", "Copy"],
    ["Duplicate", "Edit", "Duplicate"],
    ["Copy style", "Style", "Copy style"],
    ["Group", "Arrange", "Group"],
  ];
  for (const [name, part, does] of says) {
    const key = await keysFor(page, part, does).first().textContent();
    const item = shown.find(([label]) => label === name);
    expect(item, name).toBeDefined();
    expect(item![1].endsWith(key!), `${name}: ${item![1]} and ${key}`).toBe(true);
  }
});

test("On macOS: the keys have the signs of macOS", async ({ board, page }) => {
  await page.addInitScript(() => Object.defineProperty(Navigator.prototype, "platform", { get: () => "MacIntel" }));
  await page.reload();
  await board.press("?");
  await expect(keysFor(page, "Arrange", "Group")).toHaveText(["⌘G"]);
  await expect(keysFor(page, "Arrange", "Ungroup, or remove a frame")).toHaveText(["⌘⇧G"]);
  await expect(dialog(page).getByRole("region", { name: "While held" }).locator("kbd")).toHaveText(["⇧", "⌘", "⌥", "Space"]);
  await expect(keysFor(page, "In the Mermaid source", "Suggest what can stand at the cursor")).toHaveText(["⌃Space"]);
});

test("Shift is the larger step everywhere: the width, its field, the colour picker and the board", async ({ board, page }) => {
  await rectangle(board);
  /** How far the up arrow key goes from where `read` is, without and with Shift. */
  const steps = async (read: () => Promise<number>, focus: () => Promise<void>): Promise<[number, number]> => {
    const gone: number[] = [];
    for (const key of ["ArrowUp", "Shift+ArrowUp"]) {
      await focus();
      const from = await read();
      await page.keyboard.press(key);
      await expect.poll(read).not.toBe(from);
      gone.push(Math.abs((await read()) - from));
    }
    return [gone[0], gone[1]];
  };
  const track = board.inspector().getByRole("slider", { name: "Width" });
  const exact = async () => Number(await board.widthField().inputValue());
  const y = async () => (await board.objects())[0].y as number;
  const found = [await steps(y, async () => {}), await steps(exact, () => track.focus()), await steps(exact, () => board.widthField().focus())];
  const brightness = (await board.picker("More colours")).getByRole("slider", { name: "Brightness" });
  found.push(await steps(async () => Number(await brightness.getAttribute("aria-valuenow")), () => brightness.focus()));
  for (const [plain, shift] of found) expect(shift).toBeGreaterThan(plain);
});
