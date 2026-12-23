// drawing-style, "The width control" and "A width is one change"; quick-bar and inspector on the
// width and the text size.
import type { Locator } from "@playwright/test";
import { type Board, expect, test } from "./fixtures";

const STOPS = [1, 1.5, 2, 3, 4, 6, 8, 12, 16, 24];

/** A rectangle from (200, 300) to (400, 400), selected with the Select tool; its id. */
async function rect(board: Board): Promise<string> {
  await board.press("r");
  await board.page.keyboard.down("Control");
  await board.drag([[200, 300], [400, 400]]);
  await board.page.keyboard.up("Control");
  await board.press("v");
  await board.click(200, 350);
  return (await board.ids()).at(-1)!;
}

const track = (board: Board, within: Locator = board.inspector()) => within.getByRole("slider", { name: "Width" });

/** Where stop `i` of the track is on the page, or a place between stops for a fraction. */
async function stop(board: Board, i: number, within?: Locator): Promise<[number, number]> {
  const box = (await track(board, within).boundingBox())!;
  return [box.x + 8 + ((box.width - 16) * i) / (STOPS.length - 1), box.y + box.height / 2];
}

async function widthOf(board: Board, id: string): Promise<number> {
  return (await board.objects()).find((o) => o.id === id)!.width as number;
}

test("Click a stop: the last one makes the rectangle 24 wide", async ({ board }) => {
  const id = await rect(board);
  await board.click(...(await stop(board, 9)));
  expect(await widthOf(board, id)).toBe(24);
  await expect(board.widthField()).toHaveValue("24");
});

test("Drag with Shift: the width lies between two stops, in tenths", async ({ board, page }) => {
  const id = await rect(board);
  await page.keyboard.down("Shift");
  await board.drag([await stop(board, 3), await stop(board, 3.5)]);
  await page.keyboard.up("Shift");
  const w = await widthOf(board, id);
  expect(w).toBeGreaterThan(3);
  expect(w).toBeLessThan(4);
  expect(Math.round(w * 10)).toBe(w * 10);
});

test("The wheel: two turns up go two stops, and the board does not zoom", async ({ board, page }) => {
  const id = await rect(board);
  const view = await board.view();
  await page.mouse.move(...(await stop(board, 3)));
  await page.mouse.wheel(0, -100);
  await page.mouse.wheel(0, -100);
  await expect.poll(() => widthOf(board, id)).toBe(6);
  expect(await board.view()).toEqual(view);
  await board.press("Control+z");
  expect(await widthOf(board, id)).toBe(3);
});

test("The wheel with Shift: one turn down takes 0.1 off", async ({ board, page }) => {
  const id = await rect(board);
  await page.mouse.move(...(await stop(board, 3)));
  await page.keyboard.down("Shift");
  await page.mouse.wheel(0, 100);
  await page.keyboard.up("Shift");
  await expect.poll(() => widthOf(board, id)).toBe(2.9);
});

test("Keys: the right arrow goes a stop, Shift with the left arrow 0.1 back", async ({ board, page }) => {
  await track(board).focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Shift+ArrowLeft");
  await expect(board.widthField()).toHaveValue("3.9");
  // The keys are one change once they rest; the pen takes the width then.
  await expect.poll(() => board.tip(board.button("Pen"))).toBe("Pen [P] Black, width 3.9");
  await board.drag([[200, 500], [500, 500]]);
  expect((await board.objects())[0]).toMatchObject({ type: "stroke", width: 3.9 });
});

test("Type a width: 5 lies between the stops 4 and 6, and 80 is kept at 50", async ({ board }) => {
  const id = await rect(board);
  await board.width(5);
  expect(await widthOf(board, id)).toBe(5);
  const knob = (await track(board).locator(".knob").boundingBox())!;
  const middle = knob.x + knob.width / 2;
  expect(middle).toBeGreaterThan((await stop(board, 4))[0] + 2);
  expect(middle).toBeLessThan((await stop(board, 5))[0] - 2);
  await board.width(80);
  expect(await widthOf(board, id)).toBe(50);
  await expect(board.widthField()).toHaveValue("50");
});

test("The exact width shows in full, in the side panel and in the quick bar's menu @regression", async ({ board, page }) => {
  await rect(board);
  await board.quickBar().getByRole("button", { name: "Width" }).click();
  const popup = page.getByRole("dialog", { name: "Line width" });
  for (const place of [board.inspector(), popup]) {
    const field = place.getByRole("spinbutton", { name: "Exact width" });
    // 49.9 is the largest width with a decimal.
    for (const width of ["1.5", "12.5", "49.9", "50"]) {
      await field.fill(width);
      await field.press("Enter");
      await expect(field).toHaveValue(width);
      // The scroll width counts the text and the room the browser keeps for the number arrows.
      const { text, room } = await field.evaluate((e) => ({ text: e.scrollWidth, room: e.clientWidth }));
      expect(text, `${width} in ${room} pixels`).toBeLessThanOrEqual(room);
    }
    expect((await track(board, place).boundingBox())!.width).toBeGreaterThan(100);
  }
});

test("One drag, one step: the rectangle shows the stops on the way, and Ctrl+Z takes back the drag", async ({ board, page }) => {
  const id = await rect(board);
  // The left side's line, 12 wide, reaches 5 pixels inside the rectangle; 3 wide it does not.
  expect(await board.ink(206, 350, 0)).toBe(0);
  await page.mouse.move(...(await stop(board, 3)));
  await page.mouse.down();
  await page.mouse.move(...(await stop(board, 5)), { steps: 4 });
  await board.frame();
  expect(await widthOf(board, id)).toBe(3);
  await page.mouse.move(...(await stop(board, 7)), { steps: 4 });
  await board.frame();
  expect(await board.ink(206, 350, 0)).toBeGreaterThan(100);
  await page.mouse.up();
  await board.frame();
  expect(await widthOf(board, id)).toBe(12);
  await board.press("Control+z");
  expect(await widthOf(board, id)).toBe(3);
  expect(await board.ink(206, 350, 0)).toBe(0);
});

test("Different widths: no knob and an empty field, and 4 goes to both", async ({ board }) => {
  await board.press("l");
  await board.drag([[200, 200], [500, 200]]);
  await rect(board);
  await board.width(6);
  await board.click(350, 200);
  await board.width(1.5);
  await board.press("Control+a");
  expect((await board.objects()).map((o) => o.width)).toEqual([1.5, 6]);
  await expect(track(board).locator(".knob")).toHaveCount(0);
  await expect(board.widthField()).toHaveValue("");
  await board.width(4);
  expect((await board.objects()).map((o) => o.width)).toEqual([4, 4]);
});

test("The width from the bar: a stop picked in the quick bar, and the control open until Escape", async ({ board, page }) => {
  const id = await rect(board);
  await board.quickBar().getByRole("button", { name: "Width" }).click();
  const popup = page.getByRole("dialog", { name: "Line width" });
  await board.click(...(await stop(board, 5, popup)));
  expect(await widthOf(board, id)).toBe(6);
  await expect(popup).toBeVisible();
  await board.press("Escape");
  await expect(popup).toHaveCount(0);
  expect(await board.selection()).toEqual([id]);
});

/** A red text "API" at (400, 300), selected; its id. */
async function text(board: Board): Promise<string> {
  await board.style("Red").click();
  await board.press("t");
  await board.click(400, 300);
  await board.page.keyboard.type("API");
  await board.press("Escape");
  await board.press("v");
  await board.press("Control+a");
  return (await board.ids())[0];
}

test("A text alone: the line colour red and Text size in the quick bar, no width", async ({ board }) => {
  await text(board);
  const bar = board.quickBar();
  expect(await board.tip(bar.getByRole("button", { name: "Line colour" }))).toBe("Line colour Red");
  await expect(bar.getByRole("button", { name: "Text size" })).toBeVisible();
  await expect(bar.getByRole("button", { name: "Width" })).toHaveCount(0);
  await expect(bar.getByRole("button", { name: "Delete" })).toBeVisible();
  await expect(bar.getByRole("button", { name: "More", exact: true })).toBeVisible();
});

test("Text size in the quick bar: Small makes the text 16", async ({ board, page }) => {
  const id = await text(board);
  await board.quickBar().getByRole("button", { name: "Text size" }).click();
  await page.getByRole("menuitemradio", { name: "Small" }).click();
  expect((await board.objects()).find((o) => o.id === id)).toMatchObject({ size: 16 });
});

test("The text tool active: colours and text sizes, medium selected, and no width", async ({ board }) => {
  await board.press("t");
  await expect(board.style("Black")).toHaveAttribute("aria-pressed", "true");
  await expect(board.style("Medium text")).toHaveAttribute("aria-pressed", "true");
  await expect(track(board)).toHaveCount(0);
});
