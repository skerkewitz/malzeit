// Round and flat ends: "Flat ends" in drawing-style, "Ends in the inspector", "Ends in a style" in copy-style and "Flat ends
// at an outline" in connectors. The rules without a browser are in tests/line-ends.test.ts.
import { openFile } from "./files";
import { type Board, expect, test } from "./fixtures";

const RED = "#e03131";
const line = (more: object = {}) => ({ id: "l", type: "connector", x1: 300, y1: 400, x2: 500, y2: 400, color: RED, width: 16, ...more });
const arc = (more: object = {}) => ({ id: "s", type: "shape", shape: "arc", x: 600, y: 300, w: 200, h: 200, color: RED, width: 16, ...more });

async function open(board: Board, ...objects: object[]): Promise<void> {
  await openFile(board, "b.malzeit", JSON.stringify({ malzeit: 20, objects }));
  await expect.poll(async () => (await board.objects()).length).toBe(objects.length);
  await board.press("v");
}
async function at(board: Board, x: number, y: number): Promise<[number, number]> {
  const view = await board.view();
  return [(x - view.x) * view.zoom, (y - view.y) * view.zoom];
}
const click = async (board: Board, x: number, y: number) => board.click(...(await at(board, x, y)));
const get = async (board: Board, id = "l") => (await board.objects()).find((o) => o.id === id)!;
const ends = (board: Board) => board.setting("group", "Line ends");
const pick = (board: Board, name: "Round" | "Flat") => ends(board).then((group) => group.getByRole("button", { name: `${name} ends`, exact: true }));
/** Whether the board is red at (x, y), with nothing selected. */
async function red(board: Board, x: number, y: number): Promise<boolean> {
  await board.press("Escape");
  await board.page.mouse.move(...(await at(board, 700, 650)));
  await board.frame();
  return (await board.colorAt(...(await at(board, x, y)), 0)) === RED;
}

test("A scale with flat ends: the line stops at its end points", async ({ board }) => {
  await open(board, line());
  expect([await red(board, 505, 400), await red(board, 497, 406)]).toEqual([true, true]);
  await click(board, 400, 400);
  await expect(await pick(board, "Round")).toHaveAttribute("aria-pressed", "true");
  await (await pick(board, "Flat")).click();
  expect(await get(board)).toEqual(line({ ends: "flat" }));
  await expect(await pick(board, "Flat")).toHaveAttribute("aria-pressed", "true");
  expect([await red(board, 503, 400), await red(board, 295, 400), await red(board, 497, 406)]).toEqual([false, false, true]);
  await click(board, 400, 400);
  await (await pick(board, "Round")).click();
  expect(await get(board)).toEqual(line());
});

test("Flat dashes: dots stay round", async ({ board }) => {
  await open(board, line({ dash: "dashed", ends: "flat" }));
  // The corner of the first dash, which a round one leaves out.
  expect(await red(board, 301.5, 406.5)).toBe(true);
  await click(board, 304, 400);
  await (await board.style("Dotted")).click();
  expect(await get(board)).toMatchObject({ dash: "dotted", ends: "flat" });
  expect([await red(board, 300, 400), await red(board, 306.5, 406.5)]).toEqual([true, false]);
});

test("The next line ends flat too: picked for an arc", async ({ board }) => {
  await open(board, arc());
  await click(board, 700, 300);
  await (await pick(board, "Flat")).click();
  expect(await get(board, "s")).toEqual(arc({ ends: "flat" }));
  await board.press("Escape");
  await board.press("l");
  await expect(await pick(board, "Flat")).toHaveAttribute("aria-pressed", "true");
  await board.drag([[200, 550], [400, 550]]);
  expect((await board.objects()).at(-1)).toMatchObject({ type: "connector", ends: "flat" });
});

test("The ends come and go: with dots and with heads at both ends", async ({ board }) => {
  await open(board, line());
  await click(board, 400, 400);
  await expect(await ends(board)).toBeVisible();
  await expect(board.quickBar().getByRole("group", { name: "Line ends", exact: true })).toHaveCount(0);
  await (await board.style("Dotted")).click();
  await expect(await ends(board)).toHaveCount(0);
  await (await board.style("Solid")).click();
  await expect(await ends(board)).toBeVisible();
  for (const head of ["Start", "End"]) {
    await expect(await ends(board)).toBeVisible();
    await (await board.style(`${head}: Triangle`)).click();
  }
  await expect(await ends(board)).toHaveCount(0);
});

test("Flat ends go along: onto a line and an arc, which keeps its angles", async ({ board }) => {
  await open(board, arc({ ends: "flat", arcEnd: 30 }), line(), arc({ id: "o", x: 900, arcStart: 300 }));
  await click(board, 700, 300);
  await board.press("Control+Shift+c");
  await board.press("Control+a");
  await board.press("Control+Shift+v");
  expect(await get(board)).toMatchObject({ ends: "flat" });
  expect(await get(board, "o")).toMatchObject({ ends: "flat", arcStart: 300 });
  expect(await get(board, "o")).not.toHaveProperty("arcEnd");
});

test("A wide flat line at a diamond: no gap at the corners of its end", async ({ board }) => {
  // The line comes from the left at the height of a quarter of the diamond, where its side runs up to the right.
  await open(board, { ...arc({ id: "d", x: 500, y: 300, width: 2, color: "#1e1e1e" }), shape: "diamond" }, line({ ends: "flat", y1: 350, y2: 350, end: { id: "d", fx: 0.5, fy: 0.25 } }));
  // The side is at x = 500 + |y - 400|: at the line's lower edge 542 + 1, at its upper edge 558 - 1.
  for (const [x, y] of [[541, 356.5], [554, 343.5]] as const) expect(await red(board, x, y), `${x}, ${y}`).toBe(true);
});
