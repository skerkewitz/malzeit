// selection, "Select connected"; quick-bar, "Select connected in the More menu"; and inspector,
// "Select connected in the inspector".
import type { Locator } from "@playwright/test";
import { type Board, expect, test } from "./fixtures";

/** Draws with the tool of `key` from corner to corner, with nothing snapping, and gives the new id. */
async function draw(board: Board, key: string, x1: number, y1: number, x2: number, y2: number): Promise<string> {
  await board.press(key);
  await board.page.keyboard.down("Control");
  await board.drag([[x1, y1], [x2, y2]]);
  await board.page.keyboard.up("Control");
  // Out of the name of a new frame.
  await board.press("Escape");
  return newest(board);
}

async function note(board: Board, x: number, y: number): Promise<string> {
  await board.press("n");
  await board.click(x, y);
  await board.page.keyboard.type("API");
  await board.press("Escape");
  return newest(board);
}

/** A frame goes below everything, so the newest object is not always the last. */
const known = new WeakMap<Board, Set<string>>();
async function newest(board: Board): Promise<string> {
  const before = known.get(board) ?? new Set();
  const ids = await board.ids();
  known.set(board, new Set(ids));
  const added = ids.filter((id) => !before.has(id));
  expect(added).toHaveLength(1);
  return added[0];
}

/** Selects what is at the places, one by one, with the Select tool. */
async function select(board: Board, ...places: [number, number][]): Promise<void> {
  await board.press("v");
  await board.press("Escape");
  for (const [i, [x, y]] of places.entries()) {
    if (i) await board.page.keyboard.down("Shift");
    await board.click(x, y);
    if (i) await board.page.keyboard.up("Shift");
  }
}

async function selects(board: Board, ...ids: string[]): Promise<void> {
  expect((await board.selection()).sort()).toEqual(ids.sort());
}

/** Select connected in the inspector. */
const button = (board: Board) => board.inspector().getByRole("button", { name: "Select connected", exact: true });
const item = (board: Board) => board.page.getByRole("menuitem", { name: "Select connected", exact: true });

async function openMore(board: Board, bar: Locator = board.quickBar()): Promise<void> {
  await bar.getByRole("button", { name: "More", exact: true }).click();
  await expect(board.page.getByRole("menuitem", { name: "Copy", exact: true })).toBeVisible();
}

test("A whole diagram: the command takes every box and arrow, against the arrows too, and nothing between them", async ({ board }) => {
  const a = await draw(board, "r", 200, 300, 280, 360);
  const b = await draw(board, "r", 500, 300, 580, 360);
  const c = await draw(board, "r", 800, 300, 880, 360);
  await draw(board, "r", 360, 380, 440, 440);
  const ab = await draw(board, "a", 280, 330, 500, 330);
  const cb = await draw(board, "a", 800, 330, 580, 330);
  const before = await board.boardChanges();
  await select(board, [200, 345]);
  await selects(board, a);
  await button(board).click();
  await selects(board, a, b, c, ab, cb);
  expect(await board.boardChanges()).toBe(before);
});

test("Two diagrams: one box of each selects both", async ({ board }) => {
  const a = await draw(board, "r", 200, 200, 280, 260);
  const b = await draw(board, "r", 500, 200, 580, 260);
  const ab = await draw(board, "a", 280, 230, 500, 230);
  const c = await draw(board, "r", 200, 400, 280, 460);
  const d = await draw(board, "r", 500, 400, 580, 460);
  const cd = await draw(board, "a", 280, 430, 500, 430);
  await select(board, [200, 250], [500, 450]);
  await selects(board, a, d);
  await button(board).click();
  await selects(board, a, b, ab, c, d, cd);
});

test("A group in the diagram: it is taken whole, and what is connected to its other member too", async ({ board }) => {
  const r = await draw(board, "r", 150, 300, 230, 360);
  const n1 = await note(board, 450, 250);
  const n2 = await note(board, 450, 480);
  const e = await draw(board, "o", 750, 440, 850, 520);
  await select(board, [450, 250], [450, 480]);
  await board.press("Control+g");
  const first = await draw(board, "a", 230, 330, 400, 260);
  const second = await draw(board, "a", 500, 480, 750, 480);
  await select(board, [150, 345]);
  await selects(board, r);
  await button(board).click();
  await selects(board, r, n1, n2, e, first, second);
});

test("A locked object in between: it stays out, and so does what is behind it", async ({ board }) => {
  const a = await draw(board, "r", 200, 300, 280, 360);
  await draw(board, "r", 500, 300, 580, 360);
  await draw(board, "r", 800, 300, 880, 360);
  const ab = await draw(board, "a", 280, 330, 500, 330);
  await draw(board, "a", 580, 330, 800, 330);
  await select(board, [500, 350]);
  await board.press("Control+Shift+l");
  await select(board, [200, 345]);
  await button(board).click();
  await selects(board, a, ab);
});

test("An arrow to a frame: the frame is selected and the note in it is not", async ({ board }) => {
  const r = await draw(board, "r", 150, 300, 230, 360);
  const f = await draw(board, "f", 450, 200, 850, 500);
  const n = await note(board, 650, 350);
  const arrow = await draw(board, "a", 230, 330, 450, 330);
  expect((await board.objects()).find((o) => o.id === n)).toMatchObject({ frame: f });
  await select(board, [150, 345]);
  await button(board).click();
  await selects(board, r, f, arrow);
});

test("Select connected from the menu: the item selects both boxes and the arrow, and is gone then", async ({ board }) => {
  const a = await draw(board, "r", 200, 300, 280, 360);
  const b = await draw(board, "r", 500, 300, 580, 360);
  const ab = await draw(board, "a", 280, 330, 500, 330);
  await select(board, [200, 345]);
  await openMore(board);
  await item(board).click();
  await selects(board, a, b, ab);
  await openMore(board);
  await expect(item(board)).toHaveCount(0);
});

test("Nothing connected: neither More nor the inspector has Select connected", async ({ board }) => {
  await draw(board, "r", 200, 300, 280, 360);
  await select(board, [200, 345]);
  await openMore(board);
  await expect(item(board)).toHaveCount(0);
  await expect(button(board)).toHaveCount(0);
});

test("Select connected from a pinned bar: the bar's diagram is selected in place of the ellipse", async ({ board }) => {
  const a = await draw(board, "r", 200, 300, 280, 360);
  const b = await draw(board, "r", 500, 300, 580, 360);
  const ab = await draw(board, "a", 280, 330, 500, 330);
  const e = await draw(board, "o", 750, 450, 850, 520);
  await select(board, [200, 345]);
  await board.quickBar().getByRole("button", { name: "Pin the quick bar" }).click();
  await select(board, [750, 485]);
  await selects(board, e);
  await openMore(board, board.page.getByRole("toolbar", { name: "Pinned quick bar" }));
  await item(board).click();
  await selects(board, a, b, ab);
});

test("Select connected in the inspector: the button selects both boxes and the arrow, and is gone then", async ({ board }) => {
  const a = await draw(board, "r", 200, 300, 280, 360);
  const b = await draw(board, "r", 500, 300, 580, 360);
  const ab = await draw(board, "a", 280, 330, 500, 330);
  await select(board, [200, 345]);
  expect(await board.tip(button(board))).toBe("Select connected Adds everything that lines and arrows connect to the selection");
  await button(board).click();
  await selects(board, a, b, ab);
  await expect(button(board)).toHaveCount(0);
});

test("the button follows undo and redo of the arrow, and the lasso gives way to Select", { tag: "@regression" }, async ({ board }) => {
  const a = await draw(board, "r", 200, 300, 280, 360);
  const b = await draw(board, "r", 500, 300, 580, 360);
  const ab = await draw(board, "a", 280, 330, 500, 330);
  await select(board, [200, 345]);
  await expect(button(board)).toBeVisible();
  await board.press("Control+z");
  await expect(button(board)).toHaveCount(0);
  await board.press("Control+y");
  await expect(button(board)).toBeVisible();
  await board.press("s");
  await button(board).click();
  await selects(board, a, b, ab);
  expect(await board.tool()).toBe("Select");
});

test("C is no key: the selection and the tool stay as they are", { tag: "@regression" }, async ({ board }) => {
  const a = await draw(board, "r", 200, 300, 280, 360);
  await draw(board, "r", 500, 300, 580, 360);
  await draw(board, "a", 280, 330, 500, 330);
  await select(board, [200, 345]);
  for (const key of ["c", "Shift+C"]) {
    await board.press(key);
    await selects(board, a);
    expect(await board.tool()).toBe("Select");
  }
  await openMore(board);
  expect((await item(board).textContent())!.trim()).toBe("Select connected");
});
