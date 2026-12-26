// text-tool.
import { expect, test } from "./fixtures";

test("Write a label; Escape: a click opens a field at that spot, and the text appears in the selected style", async ({ board, page }) => {
  await (await board.style("Red")).click();
  await board.press("t");
  await board.click(200, 300);
  await expect(board.textField()).toBeFocused();
  await page.keyboard.type("API");
  await board.press("Escape");
  await expect(board.textField()).toHaveCount(0);
  expect(await board.objects()).toEqual([expect.objectContaining({ type: "text", x: 200, y: 300, text: "API", size: 24, color: "#e03131" })]);
  expect(await board.colorAt(210, 315, 8)).toBe("#e03131");
});

test("Two lines: Enter starts a new line, and the text shows on two lines", async ({ board, page }) => {
  await board.press("t");
  await board.click(200, 300);
  await page.keyboard.type("one");
  await page.keyboard.press("Enter");
  await page.keyboard.type("two");
  await board.press("Escape");
  expect((await board.objects())[0]).toMatchObject({ text: "one\ntwo" });
  // Lines are 30 high at size 24: ink in the first line and in the second.
  expect(await board.ink(210, 315, 6)).toBeGreaterThan(100);
  expect(await board.ink(210, 345, 6)).toBeGreaterThan(100);
});

test("Click outside: the text is finished and no new field opens", async ({ board, page }) => {
  await board.press("t");
  await board.click(200, 300);
  await page.keyboard.type("API");
  await board.click(600, 500);
  await expect(board.textField()).toHaveCount(0);
  expect(await board.objects()).toHaveLength(1);
});

test("Open and close without typing: an empty text is not kept", async ({ board, page }) => {
  await board.press("t");
  await board.click(200, 300);
  await board.press("Escape");
  await board.click(400, 300);
  await page.keyboard.type("   ");
  await board.press("Escape");
  expect(await board.objects()).toEqual([]);
});

test("Fix a typo: a click on a text opens it with the caret at the end", async ({ board, page }) => {
  await board.press("t");
  await board.click(200, 300);
  await page.keyboard.type("APi");
  await board.press("Escape");
  await board.click(215, 312);
  await expect(board.textField()).toHaveValue("APi");
  expect(await board.textField().evaluate((f: HTMLTextAreaElement) => f.selectionStart)).toBe(3);
  await page.keyboard.press("Backspace");
  await page.keyboard.type("I");
  await board.press("Escape");
  expect(await board.objects()).toEqual([expect.objectContaining({ text: "API" })]);
});

test("emptying a text removes it", { tag: "@regression" }, async ({ board, page }) => {
  await board.press("t");
  await board.click(200, 300);
  await page.keyboard.type("x");
  await board.press("Escape");
  await board.click(205, 312);
  await page.keyboard.press("Backspace");
  await board.press("Escape");
  expect(await board.objects()).toEqual([]);
});

test("Space in a text; Typing a letter in a text: tool letters, space and Ctrl+Z go into the text", async ({ board, page }) => {
  await board.press("t");
  await board.click(200, 300);
  await page.keyboard.type("a b r");
  expect(await board.tool()).toBe("Text");
  expect(await board.view()).toEqual({ x: 0, y: 0, zoom: 1 });
  await board.press("Escape");
  expect((await board.objects())[0]).toMatchObject({ text: "a b r" });
  await board.click(210, 312);
  await page.keyboard.press("Control+z");
  await expect(board.textField()).toBeVisible();
  await board.press("Escape");
  expect(await board.objects()).toHaveLength(1);
});

test("Zoom while writing: the field stays over its place", async ({ board, page }) => {
  await board.press("t");
  await board.click(200, 300);
  await page.keyboard.type("API");
  // Over the field itself: the wheel zooms there too.
  await page.mouse.move(215, 312);
  expect(await page.evaluate(() => document.elementFromPoint(215, 312)?.tagName)).toBe("TEXTAREA");
  await page.mouse.wheel(0, -200);
  await board.frame();
  const { zoom, x, y } = await board.view();
  expect(zoom).toBeGreaterThan(1);
  const box = (await board.textField().boundingBox())!;
  expect(box.x).toBeCloseTo((200 - x) * zoom, 0);
  expect(box.y).toBeCloseTo((300 - y) * zoom, 0);
  expect(await board.textField().evaluate((f) => parseFloat(getComputedStyle(f).fontSize))).toBeCloseTo(24 * zoom, 1);
  await board.press("Escape");
  expect(await board.objects()).toHaveLength(1);
});

test("the text being edited is not drawn twice", { tag: "@regression" }, async ({ board, page }) => {
  await board.press("t");
  await board.click(200, 300);
  await page.keyboard.type("API");
  await board.press("Escape");
  await board.click(210, 312);
  // Only the field shows the text; the canvases are empty.
  expect(await board.ink(215, 312, 10)).toBe(0);
  await board.press("Escape");
  expect(await board.ink(215, 312, 10)).toBeGreaterThan(100);
});
