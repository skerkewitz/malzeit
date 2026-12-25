// The arrow keys move the selection (move-and-resize spec, "Move with the arrow keys" and "A run of arrow keys";
// undo-history and key-hints; ADR-6J3HXCZ2). In a room: arrow-keys-room.spec.ts.
import { type Board, type BoardObject, expect, test } from "./fixtures";
import { images, pastePicture } from "./pictures";
import { zen } from "./zen";

type Boxed = BoardObject & { x: number; y: number; w: number; h: number; frame?: string };

/** Draws with the tool of `key` between two points, exactly there; the new object's id. */
async function draw(board: Board, key: string, from: [number, number], to: [number, number], freely = true): Promise<string> {
  const before = await board.ids();
  await board.press(key);
  if (freely) await board.page.keyboard.down("Control");
  await board.drag([from, to]);
  if (freely) await board.page.keyboard.up("Control");
  return (await board.ids()).find((id) => !before.includes(id))!;
}

async function get(board: Board, id: string): Promise<Boxed> {
  return (await board.objects()).find((o) => o.id === id) as Boxed;
}

/** How far `id` is from where it was as `was`. */
async function moved(board: Board, was: Boxed): Promise<[number, number]> {
  const { x, y } = await get(board, was.id);
  return [x - was.x, y - was.y].map((d) => Math.round(d * 1000) / 1000) as [number, number];
}

const line = (board: Board) => board.page.getByRole("note", { name: "Keys", exact: true });

/** Waits until the pause has ended the run; the hint bar goes with it. */
async function paused(board: Board): Promise<void> {
  await expect(line(board)).toHaveCount(0);
}

/** A rectangle, selected with the Select tool. */
async function rectangle(board: Board): Promise<Boxed> {
  const id = await draw(board, "r", [303, 303], [500, 420]);
  await board.press("v");
  await board.click(303, 350);
  expect(await board.selection()).toEqual([id]);
  return get(board, id);
}

test("One unit and ten: exact steps with the grid on, at another zoom", async ({ board, page }) => {
  const was = await rectangle(board);
  await page.mouse.move(700, 600);
  await page.mouse.wheel(0, -300);
  expect((await board.view()).zoom).not.toBe(1);
  await board.press("ArrowRight");
  expect(await moved(board, was)).toEqual([1, 0]);
  await board.press("Shift+ArrowDown");
  expect(await moved(board, was)).toEqual([1, 10]);
  await board.press("ArrowLeft");
  await board.press("ArrowUp");
  expect(await moved(board, was)).toEqual([0, 9]);
  await expect(board.quickBar()).toBeVisible();
});

test("Undo a run of arrow keys; Move with the keys: one Ctrl+Z, one Ctrl+Y, and the hint bar names Shift until the pause", async ({ board }) => {
  const was = await rectangle(board);
  for (let i = 0; i < 5; i++) await board.press("ArrowRight");
  await board.press("ArrowDown");
  await expect(line(board)).toHaveText("Shift steps of 10");
  await board.press("Control+z");
  expect(await moved(board, was)).toEqual([0, 0]);
  await paused(board);
  await board.press("Control+y");
  expect(await moved(board, was)).toEqual([5, 1]);
  // A pause between them makes two changes.
  await board.press("ArrowRight");
  await paused(board);
  await board.press("ArrowRight");
  await paused(board);
  await board.press("Control+z");
  expect(await moved(board, was)).toEqual([6, 1]);
});

test("What goes along: a frame with its note, a group, and the ends of an arrow", async ({ board, page }) => {
  await board.press("g");
  const frame = await draw(board, "f", [200, 200], [500, 500]);
  const inside = await draw(board, "r", [250, 250], [350, 350]);
  const [one, two] = [await draw(board, "r", [560, 200], [600, 240]), await draw(board, "r", [620, 200], [660, 240])];
  const target = await draw(board, "r", [700, 400], [800, 500]);
  const arrow = await draw(board, "a", [300, 300], [750, 450], false);
  await board.press("v");
  await board.click(560, 220);
  await page.keyboard.down("Shift");
  await board.click(620, 220);
  await page.keyboard.up("Shift");
  await board.press("Control+g");
  await page.keyboard.down("Shift");
  await board.click(200, 450);
  await page.keyboard.up("Shift");
  expect((await board.selection()).sort()).toEqual([frame, one, two].sort());
  const was = await Promise.all([frame, inside, one, two, target].map((id) => get(board, id)));
  const line = (await get(board, arrow)) as unknown as Record<string, number> & { start: { id: string }; end: { id: string } };
  expect([line.start.id, line.end.id]).toEqual([inside, target]);
  await board.press("Shift+ArrowUp");
  await paused(board);
  expect(await Promise.all(was.map((o) => moved(board, o)))).toEqual([[0, -10], [0, -10], [0, -10], [0, -10], [0, 0]]);
  expect(await get(board, arrow)).toMatchObject({ x1: line.x1, y1: line.y1 - 10, x2: line.x2, y2: line.y2, start: line.start, end: line.end });
  expect(await get(board, inside)).toMatchObject({ frame });
});

test("Locked and stuck: neither a locked note nor a stuck arrow alone moves", async ({ board }) => {
  const was = await rectangle(board);
  await board.press("Control+Shift+l");
  await board.press("ArrowRight");
  expect(await moved(board, was)).toEqual([0, 0]);
  await board.press("Control+Shift+l");
  const arrow = await draw(board, "a", [400, 360], [800, 600], false);
  await board.press("v");
  await board.click(700, 540);
  expect(await board.selection()).toEqual([arrow]);
  const before = await get(board, arrow);
  await board.press("Shift+ArrowRight");
  expect(await get(board, arrow)).toEqual(before);
  await expect(line(board)).toHaveCount(0);
});

test("The keys belong to something else: writing, a menu, a focused button, a drag, Zen Mode", async ({ board, page }) => {
  await board.press("n");
  await board.click(400, 400);
  await page.keyboard.type("ab");
  await board.press("ArrowLeft");
  await page.keyboard.type("-");
  await board.press("Escape");
  await board.press("v");
  await board.click(400, 330);
  const was = (await board.objects())[0] as Boxed;
  expect(was).toMatchObject({ text: "a-b" });
  await board.quickBar().getByRole("button", { name: "More", exact: true }).click();
  await expect(page.getByRole("menu")).toBeVisible();
  await board.press("ArrowDown");
  await board.press("Escape");
  await expect(page.getByRole("menu")).toHaveCount(0);
  const button = page.getByRole("button", { name: "Zoom in", exact: true });
  await button.focus();
  await board.press("ArrowDown");
  await button.blur();
  expect(await moved(board, was)).toEqual([0, 0]);
  // A click on a button does not take the keys away from the board.
  await button.click();
  await board.press("ArrowDown");
  expect(await moved(board, was)).toEqual([0, 1]);
  await board.press("Control+z");
  const { x1, y1, x2, y2 } = (await board.selectionBox())!;
  const [x, y] = [(x1 + x2) / 2, y1 + (y2 - y1) / 5];
  await page.keyboard.down("Control");
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 60, y, { steps: 3 });
  await page.keyboard.up("Control");
  await board.frame();
  const dragged = await moved(board, was);
  await board.press("ArrowDown");
  expect(await moved(board, was)).toEqual(dragged);
  await page.mouse.up();
  await board.press("Control+z");
  await zen(board);
  await board.press("ArrowDown");
  expect(await moved(board, was)).toEqual([0, 0]);
});

test("Past a frame; Into a frame: only where the note is at the end of the run counts", async ({ board, page }) => {
  await board.press("g");
  const frame = await draw(board, "f", [400, 200], [460, 500]);
  const id = await draw(board, "r", [340, 300], [380, 340]);
  await board.press("v");
  await board.click(340, 320);
  const was = await get(board, id);
  // Each press while the key is down is a repeat, as of a held key.
  await page.keyboard.down("Shift");
  for (let i = 0; i < 12; i++) await page.keyboard.down("ArrowRight");
  await page.keyboard.up("ArrowRight");
  await page.keyboard.up("Shift");
  await paused(board);
  expect(await moved(board, was)).toEqual([120, 0]);
  expect((await get(board, id)).frame).toBeUndefined();
  await board.press("Control+z");
  expect(await moved(board, was)).toEqual([0, 0]);
  for (let i = 0; i < 7; i++) await board.press("Shift+ArrowRight");
  expect((await get(board, id)).frame).toBeUndefined();
  await paused(board);
  expect((await get(board, id)).frame).toBe(frame);
});

test("What is done next is a change of its own, and keeps the move @regression", async ({ board, page }) => {
  const was = await rectangle(board);
  await board.press("ArrowRight");
  // The wheel over the width makes a change without a press of a key or the mouse.
  const track = board.inspector().getByRole("slider", { name: "Width" });
  await track.hover();
  await board.press("ArrowRight");
  const { width } = await get(board, was.id);
  await page.mouse.wheel(0, -100);
  await expect.poll(async () => (await get(board, was.id)).width).not.toBe(width);
  await paused(board);
  expect(await moved(board, was)).toEqual([2, 0]);
  await board.press("Control+z");
  expect(await get(board, was.id)).toMatchObject({ width });
  expect(await moved(board, was)).toEqual([2, 0]);
  await board.press("Control+z");
  expect(await moved(board, was)).toEqual([0, 0]);
});

test("A move is kept when the page is left at once @regression", async ({ board, page }) => {
  const was = await rectangle(board);
  await board.press("ArrowRight");
  await page.reload();
  await expect.poll(async () => (await board.objects()).length).toBe(1);
  expect(await moved(board, was)).toEqual([1, 0]);
});

test("An arrow key ends cropping, which is a change of its own @regression", async ({ board }) => {
  await pastePicture(board, "screenshot", 800, 600, 400, 350);
  await images(board);
  await board.quickBar().getByRole("button", { name: "Crop", exact: true }).click();
  await board.drag([[400, 350], [350, 320]]);
  await board.press("ArrowRight");
  await paused(board);
  const now = async () => (await images(board))[0];
  expect(await now()).toMatchObject({ x: 201, y: 200, fit: "crop", crop: { x: -50, y: -30 } });
  await board.press("Control+z");
  expect(await now()).toMatchObject({ x: 200, y: 200, fit: "crop" });
  await board.press("Control+z");
  expect(await now()).not.toHaveProperty("crop");
});

test("Escape gives up a drag after a run: the run stays, keys during the drag do nothing, and the next go on from the old place @regression", async ({ board, page }) => {
  const was = await rectangle(board);
  await board.press("Shift+ArrowRight");
  // The press ends the run before the pause does.
  await page.keyboard.down("Control");
  await page.mouse.move(was.x + 10, 350);
  await page.mouse.down();
  await page.mouse.move(was.x + 80, 450, { steps: 3 });
  await board.frame();
  expect(await moved(board, was)).toEqual([80, 100]);
  await page.keyboard.up("Control");
  const dragged = await moved(board, was);
  await board.press("ArrowDown");
  expect(await moved(board, was)).toEqual(dragged);
  await board.press("Escape");
  expect(await moved(board, was)).toEqual([10, 0]);
  expect(await board.selection()).toEqual([was.id]);
  await board.press("ArrowDown");
  expect(await moved(board, was)).toEqual([10, 1]);
  await page.mouse.up();
  await paused(board);
  await board.press("Control+z");
  expect(await moved(board, was)).toEqual([10, 0]);
  await board.press("Control+z");
  expect(await moved(board, was)).toEqual([0, 0]);
});
