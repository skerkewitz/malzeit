// Swap heads (drawing-style spec) in the quick bar's More menu and in the inspector.
import type { Locator } from "@playwright/test";
import { type Board, expect, test } from "./fixtures";

type Line = { id: string; startHead?: string; endHead?: string } & Record<string, unknown>;

/** Draws a connector with the connector tool as `key` ("a" or "l") picks it. */
async function draw(board: Board, y: number, key = "a"): Promise<Line> {
  await board.press(key);
  await board.drag([[250, y], [550, y]]);
  return (await lines(board)).at(-1)!;
}

const lines = async (board: Board) => (await board.objects()) as unknown as Line[];
/** The heads of all objects, in the order they were drawn. */
const heads = async (board: Board) => (await lines(board)).map((o) => [o.startHead ?? "none", o.endHead ?? "none"]);

async function select(board: Board, ...ys: number[]): Promise<void> {
  await board.press("v");
  await board.click(300, ys[0]);
  await board.page.keyboard.down("Shift");
  for (const y of ys.slice(1)) await board.click(300, y);
  await board.page.keyboard.up("Shift");
}

const item = (board: Board) => board.page.getByRole("menu", { name: "More", exact: true }).getByRole("menuitem", { name: "Swap heads", exact: true });
const inInspector = (board: Board) => board.setting("button", "Swap heads");

async function openMore(board: Board, bar: Locator = board.quickBar()): Promise<void> {
  await bar.getByRole("button", { name: "More", exact: true }).click();
  await expect(board.page.getByRole("menuitem", { name: "Copy", exact: true })).toBeVisible();
}

async function swap(board: Board, bar?: Locator): Promise<void> {
  await openMore(board, bar);
  await item(board).click();
  await board.frame();
}

test("An arrow points the other way; Swap heads from the menu: only the heads change, and the arrow stays selected", async ({ board }) => {
  await board.press("r");
  await board.drag([[550, 250], [700, 350]]);
  await board.press("a");
  await board.drag([[250, 300], [550, 300]]);
  await select(board, 300);
  await (await board.style("Dashed")).click();
  await (await board.style("Curved")).click();
  await openMore(board);
  await board.page.getByRole("menuitem", { name: "Edit text at start" }).click();
  await board.page.keyboard.type("1");
  await board.press("Escape");
  const before = (await lines(board))[1];
  expect(before).toMatchObject({ endHead: "arrow", dash: "dashed", route: "curve", startText: "1", end: { id: (await lines(board))[0].id } });
  await swap(board);
  expect((await lines(board))[1]).toEqual({ ...before, startHead: "arrow", endHead: "none" });
  expect(await board.selection()).toEqual([before.id]);
});

test("The next arrow: it has its head at the end after a swap, from the menu and from the inspector", async ({ board }) => {
  await draw(board, 300);
  await select(board, 300);
  await swap(board);
  await (await inInspector(board)).click();
  await (await inInspector(board)).click();
  expect(await heads(board)).toEqual([["arrow", "none"]]);
  await board.button("Connector").click();
  await board.drag([[250, 500], [550, 500]]);
  expect(await heads(board)).toEqual([["arrow", "none"], ["none", "arrow"]]);
});

test("Several connectors swap their heads: each its own, in one undo step", async ({ board }) => {
  await draw(board, 300);
  await draw(board, 400, "l");
  await draw(board, 500);
  await select(board, 500);
  await (await board.style("Start: Diamond")).click();
  await (await board.style("End: Circle")).click();
  const before = [["none", "arrow"], ["none", "none"], ["diamond", "circle"]];
  expect(await heads(board)).toEqual(before);
  await board.press("Escape");
  await select(board, 300, 400, 500);
  await swap(board);
  expect(await heads(board)).toEqual([["arrow", "none"], ["none", "none"], ["circle", "diamond"]]);
  await board.press("Control+z");
  expect(await heads(board)).toEqual(before);
});

test("Nothing to swap: no item and no button for a line, for equal heads and beside a rectangle", async ({ board }) => {
  await draw(board, 300, "l");
  await draw(board, 400);
  await board.press("r");
  await board.drag([[300, 500], [400, 560]]);
  const offered = async (): Promise<[number, number]> => {
    await openMore(board);
    const found: [number, number] = [await item(board).count(), await (await inInspector(board)).count()];
    await board.press("Escape");
    return found;
  };
  await select(board, 300);
  expect(await offered()).toEqual([0, 0]);
  await select(board, 400);
  expect(await offered()).toEqual([1, 1]);
  await (await board.style("Start: Arrow")).click();
  expect(await offered()).toEqual([0, 0]);
  await (await board.style("Start: No head")).click();
  await select(board, 400, 530);
  expect(await board.selection()).toHaveLength(2);
  expect(await offered()).toEqual([0, 0]);
});

test("Swap heads from a pinned bar: it swaps those of its own arrow", async ({ board }) => {
  await draw(board, 300);
  await draw(board, 500);
  await select(board, 300);
  await board.quickBar().getByRole("button", { name: "Pin the quick bar" }).click();
  await select(board, 500);
  await swap(board, board.page.getByRole("toolbar", { name: "Pinned quick bar" }));
  expect(await heads(board)).toEqual([["arrow", "none"], ["none", "arrow"]]);
});

test("Swap heads in the inspector: the heads shown turn round and back, and a tooltip says what it does", async ({ board }) => {
  await draw(board, 300);
  await select(board, 300);
  expect(await board.tip(await inInspector(board))).toBe("Swap heads The start gets the head of the end, and the end that of the start");
  await (await inInspector(board)).click();
  await expect(await board.style("Start: Arrow")).toHaveAttribute("aria-pressed", "true");
  await expect(await board.style("End: No head")).toHaveAttribute("aria-pressed", "true");
  await (await inInspector(board)).click();
  await expect(await board.style("Start: No head")).toHaveAttribute("aria-pressed", "true");
  await expect(await board.style("End: Arrow")).toHaveAttribute("aria-pressed", "true");
  // The popup of Start has it, too.
  await (await board.open("Start")).getByRole("button", { name: "Swap heads", exact: true }).click();
  expect(await heads(board)).toEqual([["arrow", "none"]]);
});

test("No swap for the connector tool: its heads are there without the button", async ({ board }) => {
  await board.press("a");
  await expect(await board.style("Start: No head")).toBeVisible();
  await expect(await board.style("End: Arrow")).toBeVisible();
  await expect(await inInspector(board)).toHaveCount(0);
});
