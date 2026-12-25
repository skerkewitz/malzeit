// move-and-resize, and moving in undo-history.
import { expect, test, type Board } from "./fixtures";

async function rect(board: Board, x1: number, y1: number, x2: number, y2: number): Promise<void> {
  await board.press("r");
  await board.drag([[x1, y1], [x2, y2]]);
}

async function note(board: Board, x: number, y: number, text: string): Promise<void> {
  await board.press("n");
  await board.click(x, y);
  await board.page.keyboard.type(text);
  await board.press("Escape");
}

/** Drags the bottom right handle of the selection by (dx, dy). */
async function dragCorner(board: Board, dx: number, dy: number, shift = false): Promise<void> {
  const box = await board.selectionBox();
  // The handle's middle is half a handle inside the box of everything drawn in blue.
  const [x, y] = [box!.x2 - 4, box!.y2 - 4];
  if (shift) await board.page.keyboard.down("Shift");
  await board.drag([[x, y], [x + dx, y + dy]]);
  if (shift) await board.page.keyboard.up("Shift");
}

test("Move a note: dragging an unselected note selects and moves it", async ({ board }) => {
  await note(board, 400, 400, "API");
  await board.press("v");
  await board.drag([[400, 400], [500, 400]]);
  expect((await board.objects())[0]).toMatchObject({ x: 400, y: 300 });
  expect(await board.selection()).toEqual(await board.ids());
});

test("a press that moves less than 3 pixels moves nothing", { tag: "@regression" }, async ({ board }) => {
  await note(board, 400, 400, "API");
  await board.press("v");
  await board.drag([[400, 400], [402, 400]], { steps: 1 });
  expect((await board.objects())[0]).toMatchObject({ x: 300, y: 300 });
});

test("Move two objects: dragging one of them moves both, undone in one step", async ({ board }) => {
  await board.press("p");
  await board.drag([[200, 200], [250, 220], [300, 250]]);
  await rect(board, 400, 300, 500, 400);
  const [stroke] = await board.objects();
  await board.press("Control+a");
  // In the middle of the stroke: its first point is within reach of the frame's corner handle.
  await board.drag([[250, 220], [300, 320]]);
  const [moved, r] = await board.objects();
  expect(r).toMatchObject({ x: 450, y: 400, w: 100, h: 100 });
  const before = stroke.points as number[];
  const after = moved.points as number[];
  expect(after[0] - before[0]).toBeCloseTo(50);
  expect(after[1] - before[1]).toBeCloseTo(100);
  await board.press("Control+z");
  expect(await board.objects()).toEqual([stroke, expect.objectContaining({ x: 400, y: 300 })]);
  expect(await board.selection()).toHaveLength(2);
});

test("the Lasso tool moves what is selected", { tag: "@regression" }, async ({ board }) => {
  await note(board, 400, 400, "API");
  await board.press("s");
  await board.drag([[250, 250], [550, 250], [550, 550], [250, 550], [250, 260]]);
  await board.drag([[400, 400], [400, 500]]);
  expect((await board.objects())[0]).toMatchObject({ x: 300, y: 400 });
});

test("Larger rectangle: the corner handle scales from the opposite corner, widths stay", async ({ board }) => {
  await rect(board, 300, 300, 400, 400);
  await board.press("Control+a");
  await dragCorner(board, 50, 100);
  expect((await board.objects())[0]).toMatchObject({ x: 300, y: 300, w: 150, h: 200, width: 3 });
  await board.press("Control+z");
  expect((await board.objects())[0]).toMatchObject({ x: 300, y: 300, w: 100, h: 100 });
});

test("Shift keeps the proportions", { tag: "@regression" }, async ({ board }) => {
  await rect(board, 300, 300, 400, 400);
  await board.press("Control+a");
  await dragCorner(board, 50, 100, true);
  expect((await board.objects())[0]).toMatchObject({ x: 300, y: 300, w: 200, h: 200 });
});

test("the selection does not turn over", { tag: "@regression" }, async ({ board }) => {
  await rect(board, 300, 300, 400, 400);
  await board.press("Control+a");
  await dragCorner(board, -300, -300);
  const [r] = await board.objects();
  expect(r).toMatchObject({ x: 300, y: 300 });
  expect(r.w as number).toBeGreaterThan(0);
  expect(r.h as number).toBeGreaterThan(0);
});

test("Note text refits: a note made twice as large lays out its text again", async ({ board }) => {
  await note(board, 300, 300, "API");
  await board.press("Control+a");
  await dragCorner(board, 200, 200);
  expect((await board.objects())[0]).toMatchObject({ x: 200, y: 200, w: 400, h: 400 });
  // The text is halfway down the larger note, at its left, as a new note reads Markdown.
  expect(await board.darkPixels(245, 400, 30)).toBeGreaterThan(20);
  expect(await board.darkPixels(400, 400, 40)).toBe(0);
});

test("Text keeps its proportions: its size scales", async ({ board, page }) => {
  await board.press("t");
  await board.click(300, 300);
  await page.keyboard.type("Hello");
  await board.press("Escape");
  await board.press("Control+a");
  const before = (await board.selectionBox())!;
  const width = before.x2 - before.x1 - 16;
  await dragCorner(board, width, 0);
  expect((await board.objects())[0].size as number).toBeCloseTo(48, 0);
  const after = (await board.selectionBox())!;
  expect(after.x2 - after.x1 - 16).toBeCloseTo(2 * width, -1);
  // The rotate handle reaches 21.5 pixels above the frame, at any size.
  expect(after.y2 - after.y1 - 37.5).toBeCloseTo(2 * (before.y2 - before.y1 - 37.5), -1);
});

test("Longer arrow: the end handle of a selected arrow moves its end, the start stays", async ({ board }) => {
  await board.press("a");
  await board.drag([[300, 500], [400, 500]]);
  await board.press("v");
  await board.click(350, 500);
  await board.drag([[400, 500], [500, 500]]);
  expect((await board.objects())[0]).toMatchObject({ x1: 300, y1: 500, x2: 500, y2: 500 });
  // An end grabbed a few pixels off does not jump to the pointer.
  await board.drag([[497, 503], [597, 503]]);
  expect((await board.objects())[0]).toMatchObject({ x2: 600, y2: 500 });
  await board.press("Control+z");
  expect((await board.objects())[0]).toMatchObject({ x2: 500, y2: 500 });
});

test("Shift turns a dragged end in 45 degree steps", { tag: "@regression" }, async ({ board, page }) => {
  await board.press("l");
  await board.drag([[300, 500], [400, 500]]);
  await board.press("v");
  await board.click(350, 500);
  await page.keyboard.down("Shift");
  // 43 degrees up from the start: Shift makes it 45.
  await board.drag([[400, 500], [450, 360]]);
  await page.keyboard.up("Shift");
  const [line] = await board.objects();
  const angle = (Math.atan2((line.y2 as number) - 500, (line.x2 as number) - 300) * 180) / Math.PI;
  expect(angle).toBeCloseTo(-45, 5);
});
