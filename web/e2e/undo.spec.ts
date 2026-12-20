// undo-history.
import { expect, test } from "./fixtures";

test("Nothing to undo: the undo and redo buttons are disabled on load", async ({ board }) => {
  await expect(board.history("Undo")).toBeDisabled();
  await expect(board.history("Redo")).toBeDisabled();
});

test("Undo a rectangle: Ctrl+Z removes it and Ctrl+Y brings it back", async ({ board }) => {
  await board.press("r");
  await board.drag([[200, 200], [400, 300]]);
  await expect(board.history("Undo")).toBeEnabled();
  await board.press("Control+z");
  expect(await board.objects()).toEqual([]);
  expect(await board.ink(300, 200)).toBe(0);
  await expect(board.history("Redo")).toBeEnabled();
  await board.press("Control+y");
  expect(await board.objects()).toHaveLength(1);
  expect(await board.ink(300, 200)).toBeGreaterThan(100);
});

test("Undo a rectangle: Ctrl+Shift+Z and Meta work too, and the buttons do the same", async ({ board }) => {
  await board.drag([[200, 200], [400, 200]]);
  await board.press("Meta+z");
  expect(await board.objects()).toEqual([]);
  await board.press("Control+Shift+z");
  expect(await board.objects()).toHaveLength(1);
  await board.history("Undo").click();
  expect(await board.objects()).toEqual([]);
  await board.history("Redo").click();
  expect(await board.objects()).toHaveLength(1);
});

test("Undo an eraser drag: one drag is one step", async ({ board }) => {
  for (const x of [300, 400, 500]) await board.drag([[x, 200], [x, 400]]);
  await board.press("e");
  await board.drag([[200, 300], [600, 300]]);
  expect(await board.objects()).toEqual([]);
  await board.press("Control+z");
  const back = await board.objects();
  expect(back.map((o) => (o.points as number[])[0])).toEqual([300, 400, 500]);
});

test("Draw after undo: a new change ends redo", async ({ board }) => {
  await board.drag([[200, 200], [400, 200]]);
  await board.press("Control+z");
  await board.drag([[200, 300], [400, 300]]);
  await expect(board.history("Redo")).toBeDisabled();
  await board.press("Control+y");
  expect(await board.objects()).toEqual([expect.objectContaining({ points: expect.arrayContaining([200, 300]) })]);
});

test("Undo after panning: the view stays where it is", async ({ board }) => {
  await board.drag([[200, 200], [400, 200]]);
  await board.drag([[600, 600], [500, 500]], { button: "middle" });
  const view = await board.view();
  await board.press("Control+z");
  expect(await board.view()).toEqual(view);
});

test("adding, changing and removing a text are steps of their own", { tag: "@regression" }, async ({ board, page }) => {
  await board.press("t");
  await board.click(200, 300);
  await page.keyboard.type("one");
  await board.press("Escape");
  await board.click(210, 312);
  await page.keyboard.type("two");
  await board.press("Escape");
  await board.click(210, 312);
  await page.keyboard.press("Control+a");
  await page.keyboard.press("Backspace");
  await board.press("Escape");
  expect(await board.objects()).toEqual([]);
  await board.press("Control+z");
  expect((await board.objects())[0]).toMatchObject({ text: "onetwo" });
  await board.press("Control+z");
  expect((await board.objects())[0]).toMatchObject({ text: "one" });
  await board.press("Control+z");
  expect(await board.objects()).toEqual([]);
});
