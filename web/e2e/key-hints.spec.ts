// The hint bar (key-hints spec; page-layout, "Where the keys of the present
// action show" and "Switch the key hints"). tests/key-hints.test.ts compares what the tools name with what the keys do.
import type { Page } from "@playwright/test";
import { fingersOn } from "./fingers";
import { openMenu, type Board, expect, test } from "./fixtures";
import { images, pastePicture } from "./pictures";

const line = (page: Page) => page.getByRole("note", { name: "Keys", exact: true });
const held = (page: Page) => line(page).locator(".held kbd");

/** Presses at the first of `points` and moves to the others, without a release. */
async function hold(board: Board, ...points: [number, number][]): Promise<void> {
  const { mouse } = board.page;
  await mouse.move(...points[0]);
  await mouse.down();
  for (const p of points.slice(1)) await mouse.move(...p, { steps: 3 });
  await board.frame();
}

async function release(board: Board): Promise<void> {
  await board.page.mouse.up();
  await board.frame();
}

test("Draw an arrow; Not without an action: the line is there from the press to the release", async ({ board, page }) => {
  await board.press("r");
  await board.drag([[500, 300], [600, 400]]);
  await board.press("a");
  await page.mouse.move(300, 300);
  await board.frame();
  await expect(line(page)).toHaveCount(0);
  await hold(board, [200, 300], [350, 320]);
  await expect(line(page)).toHaveText("Shift steps of 45° Ctrl end exactly here Esc give up");
  await release(board);
  await expect(line(page)).toHaveCount(0);
});

test("Only keys that do something: Shift for a rectangle, and Escape for both", async ({ board, page }) => {
  await board.press("r");
  await hold(board, [300, 300], [400, 350]);
  await expect(line(page)).toHaveText("Shift equal sides Esc give up");
  await release(board);
  await board.press("Control+z");
  await board.chooseShape("Circle");
  await hold(board, [300, 300], [400, 350]);
  await expect(line(page)).toHaveText("Esc give up");
  await release(board);
  expect(await board.objects()).toHaveLength(1);
});

test("Only Escape for the pen; No hint bar for a click: it comes once the pointer has moved", async ({ board, page }) => {
  await board.press("p");
  await hold(board, [300, 300]);
  await expect(line(page)).toHaveCount(0);
  await page.mouse.move(400, 350, { steps: 3 });
  await expect(line(page)).toHaveText("Esc give up");
  await release(board);
  await expect(line(page)).toHaveCount(0);
  expect(await board.objects()).toHaveLength(1);
});

test("Escape while the view is moved: the hint bar names it, also with a polygon begun", async ({ board, page }) => {
  await board.chooseShape("Polygon");
  await board.click(300, 500);
  for (const end of [() => page.mouse.up({ button: "middle" }), () => board.press("Escape")]) {
    await page.mouse.move(500, 500);
    await page.mouse.down({ button: "middle" });
    await page.mouse.move(560, 540, { steps: 3 });
    await expect(line(page)).toHaveText("Esc give up");
    await end();
    // The polygon's own keys are back.
    await expect(line(page)).toContainText("take back a corner");
    await page.mouse.up({ button: "middle" });
  }
});

test("Move and resize: Ctrl while a rectangle moves, Shift, Alt and Ctrl while it is resized", async ({ board, page }) => {
  await board.press("r");
  await board.drag([[200, 200], [300, 300]]);
  await board.drag([[500, 500], [600, 600]]);
  await board.press("v");
  await hold(board, [200, 250], [230, 280]);
  await expect(line(page)).toHaveText("Ctrl snap to nothing Esc give up");
  await release(board);
  const { x2, y2 } = (await board.selectionBox())!;
  await hold(board, [x2 - 4, y2 - 4], [x2 + 30, y2 + 40]);
  await expect(line(page)).toHaveText("Shift keep the proportions Alt scale as a picture Ctrl snap to nothing Esc give up");
  await release(board);
});

test("The keys of a polygon: they come with the corners and go when it is given up", async ({ board, page }) => {
  await board.chooseShape("Polygon");
  await board.click(300, 500);
  await expect(line(page)).toHaveText("Shift steps of 45° Alt smooth corner Ctrl snap to nothing Backspace Ctrl+Z take back a corner Esc give up");
  await board.click(400, 300);
  await board.click(500, 500);
  await expect(line(page)).toContainText("Enter Double-click finish");
  await board.press("Backspace");
  await expect(line(page)).not.toContainText("finish");
  await board.press("Escape");
  await expect(line(page)).toHaveCount(0);
});

test("Hold Shift: it is highlighted, and the line keeps its size and place", async ({ board, page }) => {
  await board.press("r");
  await hold(board, [300, 300], [400, 350]);
  const before = await line(page).boundingBox();
  await expect(held(page)).toHaveCount(0);
  await page.keyboard.down("Shift");
  await expect(held(page)).toHaveText("Shift");
  // Not by its colour alone.
  expect(await line(page).locator(".held .does").evaluate((e) => getComputedStyle(e).textDecorationLine)).toBe("underline");
  expect(await line(page).boundingBox()).toEqual(before);
  await page.keyboard.up("Shift");
  await expect(held(page)).toHaveCount(0);
  await release(board);
});

test("Crop with the key hints off: Enter and Esc show until cropping ends", async ({ board, page }) => {
  await openMenu(page, "Key hints", "menuitemcheckbox");
  await pastePicture(board, "screenshot", 800, 600, 400, 350);
  await images(board);
  await page.mouse.dblclick(400, 350);
  await expect(line(page)).toHaveText("Enter Esc finish cropping");
  await hold(board, [400, 350], [350, 320]);
  await expect(line(page)).toHaveText("Esc give up");
  await release(board);
  await expect(line(page)).toHaveText("Enter Esc finish cropping");
  await board.press("Enter");
  await expect(line(page)).toHaveCount(0);
});

test("Crop by touch: no line, until the mouse is used", async ({ board, page }) => {
  await pastePicture(board, "screenshot", 800, 600, 400, 350);
  await images(board);
  const fingers = await fingersOn(page);
  const crop = (await board.quickBar().getByRole("button", { name: "Crop", exact: true }).boundingBox())!;
  await fingers.press(1, [crop.x + crop.width / 2, crop.y + crop.height / 2]);
  await fingers.lift(1);
  // Cropping is open: Reset has taken the button's place.
  await expect(board.quickBar().getByRole("button", { name: "Reset", exact: true })).toBeVisible();
  await expect(line(page)).toHaveCount(0);
  await page.mouse.click(400, 350);
  await expect(line(page)).toBeVisible();
});

test("Keys and the viewing page: the line of a polygon goes when a finger becomes the main input", async ({ board, page }) => {
  await board.chooseShape("Polygon");
  await board.click(300, 500);
  await expect(line(page)).toBeVisible();
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setTouchEmulationEnabled", { enabled: true });
  await expect(page.getByText("View only")).toBeVisible();
  await expect(line(page)).toHaveCount(0);
});

test("In a narrow window: the line of a polygon wraps above the controls", async ({ board, page }) => {
  const inspector = (await board.inspector().boundingBox())!;
  await board.chooseShape("Polygon");
  await page.setViewportSize({ width: 480 + Math.round(inspector.width), height: 800 });
  // Below the tool option bar, which wraps here and reaches down to about 300.
  for (const [x, y] of [[100, 500], [200, 400], [300, 500]]) await board.click(x, y);
  await expect(line(page)).toContainText("finish");
  const box = (await line(page).boundingBox())!;
  const history = (await page.getByRole("group", { name: "History" }).boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(480);
  expect(box.y + box.height).toBeLessThanOrEqual(history.y);
});

test("A press on the hint bar: a corner is set where it is", async ({ board, page }) => {
  await board.chooseShape("Polygon");
  await board.click(300, 500);
  await board.click(400, 300);
  const box = (await line(page).boundingBox())!;
  const at: [number, number] = [Math.round(box.x + box.width / 2), Math.round(box.y + box.height / 2)];
  await board.click(...at);
  await board.press("Enter");
  const [made] = (await board.objects()) as unknown as { y: number; h: number }[];
  expect(made.y + made.h).toBe(at[1]);
});

test("Switch them off: no line after a reload, and the menu shows Off", async ({ board, page }) => {
  const item = page.getByRole("menuitemcheckbox", { name: "Key hints" });
  await page.getByRole("button", { name: "Main menu" }).click();
  await expect(item).toHaveAttribute("aria-checked", "true");
  await item.click();
  await expect(page.getByRole("menu")).toHaveCount(0);
  await page.reload();
  await board.press("r");
  await hold(board, [300, 300], [400, 350]);
  await expect(line(page)).toHaveCount(0);
  await release(board);
  await page.getByRole("button", { name: "Main menu" }).click();
  await expect(item).toHaveAttribute("aria-checked", "false");
  await expect(item).toContainText("Off");
  await item.click();
  await hold(board, [500, 300], [600, 350]);
  await expect(line(page)).toContainText("Shift equal sides");
  await release(board);
});
