// The tooltip of every control (page-layout spec, "Tooltips", "When a tooltip shows", "Where a
// tooltip goes").
import { fingersOn } from "./fingers";
import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";

const tooltip = (page: Page) => page.getByRole("tooltip");

async function rectangle(board: { press(key: string): Promise<void>; drag(points: [number, number][]): Promise<void>; click(x: number, y: number): Promise<void> }): Promise<void> {
  await board.press("r");
  await board.drag([[200, 300], [400, 400]]);
  await board.press("v");
  await board.click(200, 350);
}

test("Name and key: one control of each bar", async ({ board, page }) => {
  expect(await board.tip(board.button("Eraser"))).toBe("Eraser [E]");
  expect(await board.tip(board.button("Recognise shapes"))).toBe("Recognise shapes Off");
  expect(await board.tip(page.getByRole("button", { name: "Main menu" }))).toBe("Main menu");
  expect(await board.tip(page.getByRole("button", { name: "Zoom in" }))).toBe("Zoom in");
  expect(await board.tip(page.getByRole("button", { name: "Collapse inspector" }))).toBe("Hide the inspector");
  await board.press("r");
  expect(await board.tip(board.toolRow("Shapes").getByRole("button", { name: "Ellipse" }))).toBe("Ellipse [O]");
  await rectangle(board);
  expect(await board.tip(board.quickBar().getByRole("button", { name: "Delete" }))).toBe("Delete [Delete]");
  expect(await board.tip(board.quickBar().getByRole("button", { name: "More", exact: true }))).toBe("More actions");
  expect(await board.tip(await board.setting("button", "Dashed"))).toBe("Dashed");
});

test("A control that cannot be used: Undo with nothing to undo shows its key", async ({ board }) => {
  await expect(board.history("Undo")).toBeDisabled();
  expect(await board.tip(board.history("Undo"))).toBe("Undo [Ctrl+Z]");
});

test("The setting in the second line: the pen in red says so", async ({ board }) => {
  await (await board.style("Red")).click();
  expect(await board.tip(board.button("Pen"))).toBe("Pen [P] Red, width 3");
});

test("A name or an icon in a menu: the cloud at an arrow's end says what it is, and Same again has no tooltip", async ({ board, page }) => {
  await rectangle(board);
  await board.drag([[418, 350], [500, 350], [600, 350]]);
  const menu = page.getByRole("menu", { name: "Add at the end" });
  expect(await board.tip(menu.getByRole("menuitem", { name: "Cloud" }))).toBe("Cloud");
  // From a control whose tooltip shows, the next one's would come at once.
  await menu.getByRole("menuitem", { name: "Same again" }).hover();
  await expect(tooltip(page)).toHaveCount(0);
});

test("No native tooltips: no control has a title of the browser's", async ({ board, page }) => {
  const titled = () => page.evaluate(() => [...document.querySelectorAll("[title]")].map((e) => e.outerHTML));
  expect(await titled()).toEqual([]);
  for (const key of ["r", "l", "t", "n"]) {
    await board.press(key);
    expect(await titled(), key).toEqual([]);
  }
  await rectangle(board);
  await expect(board.quickBar()).toBeVisible();
  expect(await titled()).toEqual([]);
});

test("With the keyboard: Tab to a control shows its tooltip, tied to it, and Tab again moves on", async ({ board, page }) => {
  await board.button("Text").focus();
  await page.keyboard.press("Tab");
  await expect(tooltip(page)).toHaveText(/^Note/);
  await expect(board.button("Note")).toHaveAccessibleDescription("N Yellow");
  await page.keyboard.press("Tab");
  await expect(tooltip(page)).toHaveText(/^Frame/);
  await expect(board.button("Note")).toHaveAccessibleDescription("");
});

test("After a delay, then at once: nothing right after the pointer arrives, the next control without a wait", async ({ board, page }) => {
  // The page's clock is the test's, so the wait is exact.
  await page.clock.install();
  await board.button("Text").hover();
  await page.clock.runFor(300);
  await expect(tooltip(page)).toBeHidden();
  await page.clock.runFor(150);
  await expect(tooltip(page)).toHaveText(/^Text/);
  await board.button("Note").hover();
  await expect(tooltip(page)).toHaveText(/^Note/);
});

test("What hides it: leaving the control, a press, and Escape, which still does its own work", async ({ board, page }) => {
  await rectangle(board);
  await board.tip(board.button("Select"));
  await page.mouse.move(480, 500);
  await expect(tooltip(page)).toBeHidden();
  await board.tip(board.button("Select"));
  await page.mouse.down();
  await expect(tooltip(page)).toBeHidden();
  await page.mouse.up();
  await expect(tooltip(page)).toBeHidden();
  await board.tip(board.button("Select"));
  expect(await board.selection()).toHaveLength(1);
  await page.keyboard.press("Escape");
  await expect(tooltip(page)).toBeHidden();
  expect(await board.selection()).toHaveLength(0);
});

test("the tooltip goes with its control", { tag: "@regression" }, async ({ board, page }) => {
  await rectangle(board);
  await board.tip(board.quickBar().getByRole("button", { name: "Pin the quick bar" }));
  // A click without the pointer, which stays on the pin, as when someone else in a room deletes it.
  await page.evaluate(() => (document.querySelector("[aria-label='Quick bar'] [aria-label='Delete']") as HTMLElement).click());
  await expect(board.quickBar()).toHaveCount(0);
  await expect(tooltip(page)).toBeHidden();
});

test("Above, or below at the top: beside its control and never over it, inside the window", async ({ board, page }) => {
  const size = page.viewportSize()!;
  for (const [control, above] of [[board.button("Pen"), false], [board.history("Redo"), true], [page.getByRole("button", { name: "Zoom out" }), true], [page.getByRole("button", { name: "Collapse inspector" }), false]] as const) {
    await board.tip(control);
    const tip = (await tooltip(page).boundingBox())!;
    const box = (await control.boundingBox())!;
    if (above) expect(tip.y + tip.height).toBeLessThan(box.y);
    else expect(tip.y).toBeGreaterThan(box.y + box.height);
    expect(tip.x).toBeGreaterThanOrEqual(0);
    expect(tip.x + tip.width).toBeLessThanOrEqual(size.width);
  }
});

test("Clicks go through: where the pen's tooltip hangs, the row below it is what a click reaches", async ({ board, page }) => {
  await board.tip(board.button("Pen"));
  const tip = (await tooltip(page).boundingBox())!;
  const under = await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.closest("[role=tooltip]") === null, [tip.x + tip.width / 2, tip.y + tip.height / 2]);
  expect(under).toBe(true);
});

test("No tooltip on touch: a tap picks the tool and shows none", async ({ board, page }) => {
  const fingers = await fingersOn(page);
  const box = (await board.button("Eraser").boundingBox())!;
  await page.clock.install();
  await fingers.press(1, [box.x + box.width / 2, box.y + box.height / 2]);
  await fingers.lift(1);
  await expect.poll(() => board.tool()).toBe("Eraser");
  await page.clock.runFor(1000);
  await expect(tooltip(page)).toBeHidden();
});

test("a setting that changes while its tooltip shows: the second line follows and the tooltip stays", { tag: "@regression" }, async ({ board, page }) => {
  const red = await board.style("Red");
  expect(await board.tip(board.button("Pen"))).toBe("Pen [P] Black, width 3");
  await tooltip(page).evaluate((box) => box.addEventListener("toggle", () => (box.dataset.toggled = "yes")));
  // Without the pointer, which would leave the button: as when the change comes from elsewhere.
  await red.evaluate((button: HTMLElement) => button.click());
  await expect(tooltip(page)).toContainText("Red, width 3");
  await expect(board.button("Pen")).toHaveAccessibleDescription("P Red, width 3");
  await expect(tooltip(page)).not.toHaveAttribute("data-toggled");
});
