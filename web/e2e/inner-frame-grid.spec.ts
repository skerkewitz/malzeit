// What a frame in a frame snaps to (frames spec, "Frames snap to the grid around them" and "The grids
// of a frame"). "Shop" lies off the board's grid, so its lines and the board's never meet.
import { openFile } from "./files";
import { type Board, type BoardObject, expect, test } from "./fixtures";

test.use({ keepTool: false });

type Boxed = BoardObject & { x: number; y: number; w: number; h: number; grids?: object[] };
type P = [number, number];

const squares = (step: number, more: object = {}) => ({ kind: "squares", step, color: "#1e1e1e", opacity: 0.1, ...more });
const columns = { kind: "columns", count: 4, align: "stretch", gutter: 20, margin: 20, size: 60, offset: 0, color: "#e03131", opacity: 0.1 };
const frame = (id: string, x: number, y: number, w: number, h: number, more: object = {}) => ({ id, type: "frame", x, y, w, h, name: id, ...more });
const GRID = { id: "grid", type: "grid", on: true, step: 20 };

/** From (207, 207) to (707, 607): its squares of 20 are at 207, 227, 247 and so on. */
const shop = (grids: object[] = [squares(20)]) => frame("Shop", 207, 207, 500, 400, grids.length ? { grids } : {});
const till = (x: number, y: number, w = 160, h = 160, more: object = {}) => frame("Till", x, y, w, h, { frame: "Shop", grids: [squares(10)], ...more });

/** Opens `objects` on a board with its grid on and snapping to objects off. */
async function open(board: Board, objects: object[]): Promise<void> {
  await openFile(board, "frames.malzeit", JSON.stringify({ malzeit: 19, objects: [GRID, ...objects] }));
  await expect.poll(async () => (await board.objects()).length).toBe(objects.length);
  await board.page.getByRole("button", { name: "Snap to objects", exact: true }).click();
}

const get = async (board: Board, id: string) => (await board.objects()).find((o) => o.id === id) as Boxed;
const place = async (board: Board, id: string) => {
  const { x, y, w, h } = await get(board, id);
  return [x, y, x + w, y + h].map((v) => Math.round(v * 1000) / 1000);
};

/** Drags on the board from `a` to `b`. */
async function drag(board: Board, a: P, b: P): Promise<void> {
  const v = await board.view();
  await board.drag([a, b].map(([x, y]) => [x - v.x, y - v.y] as P));
}

/** Draws a frame from `a` to `b`; its id. */
async function drawFrame(board: Board, a: P, b: P): Promise<string> {
  const before = await board.ids();
  await board.press("f");
  await drag(board, a, b);
  return (await board.ids()).find((id) => !before.includes(id))!;
}

/** Drags `id`, a frame, by its left edge below its middle. */
async function move(board: Board, id: string, dx: number, dy: number): Promise<void> {
  const { x, y, h } = await get(board, id);
  await board.press("Escape");
  await board.press("v");
  await drag(board, [x, y + h - 30], [x + dx, y + h - 30 + dy]);
}

test("Draw a frame in a frame; A new inner frame takes the squares around it: it is on the lines of the outer frame and has them too", async ({ board }) => {
  await open(board, [shop([squares(20, { color: "#1971c2", opacity: 0.4 }), columns, squares(10, { hidden: true })])]);
  const id = await drawFrame(board, [290, 290], [450, 453]);
  // Across, the first column's edge and the squares; down, only the squares.
  expect((await place(board, id)).filter((_, i) => i % 2)).toEqual([287, 447]);
  expect(await get(board, id)).toMatchObject({ frame: "Shop", grids: [squares(20, { color: "#1971c2", opacity: 0.4 })] });
});

test("the frame of the issue lands on the lines, also one drawn backwards", { tag: "@regression" }, async ({ board }) => {
  await open(board, [shop()]);
  expect(await place(board, await drawFrame(board, [290, 290], [450, 450]))).toEqual([287, 287, 447, 447]);
  expect(await place(board, await drawFrame(board, [650, 550], [530, 470]))).toEqual([527, 467, 647, 547]);
});

test("Move and resize an inner frame: it stays on the lines of the outer frame", async ({ board }) => {
  await open(board, [shop(), till(290, 290)]);
  await move(board, "Till", 31, 12);
  expect(await place(board, "Till")).toEqual([327, 307, 487, 467]);
  await drag(board, [487, 467], [534, 521]);
  expect(await place(board, "Till")).toEqual([327, 307, 527, 527]);
});

test("Columns around an inner frame: its edge goes onto a column", async ({ board }) => {
  // The columns are 100 wide: 227 to 327, 347 to 447, 467 to 567 and 587 to 687.
  await open(board, [shop([columns]), till(260, 290)]);
  await move(board, "Till", 84, 13);
  expect(await place(board, "Till")).toEqual([347, 303, 507, 463]);
});

test("No grid around an inner frame; No squares around a new inner frame: it goes as far as the pointer, and a new one has no grid", async ({ board }) => {
  await open(board, [shop([]), till(290, 290)]);
  await move(board, "Till", 31, 13);
  expect(await place(board, "Till")).toEqual([321, 303, 481, 463]);
  const id = await drawFrame(board, [531, 291], [613, 352]);
  expect(await place(board, id)).toEqual([531, 291, 613, 352]);
  expect((await get(board, id)).grids).toBeUndefined();
});

test("A large frame over a small one: it stays on the board's grid", async ({ board }) => {
  await open(board, [frame("Till", 407, 307, 100, 100, { grids: [squares(20)] }), frame("Shop", 200, 700, 400, 300, { grids: [squares(20)] })]);
  await move(board, "Shop", 63, -487);
  expect(await place(board, "Shop")).toEqual([260, 220, 660, 520]);
});

test("Out of a frame: a frame dragged out of another goes onto the board's grid", async ({ board }) => {
  await open(board, [shop(), till(287, 287)]);
  await move(board, "Till", 465, 14);
  expect(await place(board, "Till")).toEqual([760, 300, 920, 460]);
  expect((await get(board, "Till")).frame).toBeUndefined();
});

test("Smaller than a frame in it: the outer frame stays on the board's grid", async ({ board }) => {
  await open(board, [frame("Shop", 200, 200, 500, 400), till(253, 253, 200, 200)]);
  await board.press("v");
  const v = await board.view();
  await board.click(200 - v.x, 570 - v.y);
  await drag(board, [700, 600], [396, 393]);
  expect(await place(board, "Shop")).toEqual([200, 200, 400, 400]);
});

test("A frame and a note moved together: one grid holds for both, and they stay as far apart", async ({ board }) => {
  const note = { id: "n", type: "note", x: 500, y: 330, w: 100, h: 100, text: "", color: "#ffec99", frame: "Shop" };
  await open(board, [shop(), till(290, 290), note]);
  await board.press("v");
  const v = await board.view();
  await board.click(290 - v.x, 420 - v.y);
  await board.page.keyboard.down("Shift");
  await board.click(550 - v.x, 380 - v.y);
  await board.page.keyboard.up("Shift");
  expect([...(await board.selection())].sort()).toEqual(["Till", "n"]);
  await drag(board, [550, 380], [573, 391]);
  expect(await place(board, "Till")).toEqual([307, 307, 467, 467]);
  expect(await place(board, "n")).toEqual([517, 347, 617, 447]);
});
