// The words offered for arrows: for a new one in the tool option bar of the connector tool (connector-text and
// tool-selection specs), and for selected connectors in the quick bar (quick-bar spec).
import { type Board, expect, test } from "./fixtures";

const WORDS = ["yes", "no", "calls", "reads", "writes", "sends", "depends on"];
type Drag = [number, number][];
/** Arrows between the rectangles of `boxes`: from the first to the second, and on to the third. */
const AB: Drag = [[250, 340], [400, 340]];
const BC: Drag = [[500, 340], [650, 340]];

/** Three rectangles 100 by 80 in a row, with the connector tool active as Arrow. */
async function boxes(board: Board): Promise<void> {
  await board.press("r");
  for (const x of [150, 400, 650]) await board.drag([[x, 300], [x + 100, 380]]);
  await board.press("a");
}

/** The words and Own… in the tool option bar. */
const row = (board: Board) => board.toolRow("Connector choices").getByRole("group", { name: "Words for the new arrow" });
const word = (board: Board, name: string) => row(board).getByRole("button", { name, exact: true });

async function offered(board: Board, on: boolean): Promise<void> {
  for (const name of [...WORDS, "Own…"]) await expect(word(board, name)).toHaveAttribute("aria-disabled", String(!on));
}

/** The text on the line of each connector, in drawing order; null for none. */
async function texts(board: Board): Promise<unknown[]> {
  return (await board.objects()).filter((o) => o.type === "connector").map((o) => o.text ?? null);
}

const field = (board: Board) => board.page.getByRole("textbox", { name: "Connector text" });

/** Opens Word in the quick bar and returns its menu. */
async function wordMenu(board: Board) {
  await board.quickBar().getByRole("button", { name: "Word", exact: true }).click();
  return board.page.getByRole("menu", { name: "Word" });
}

test("Grey until an arrow is drawn: a grey word does nothing, and an arrow between two rectangles makes them black", async ({ board }) => {
  await boxes(board);
  await offered(board, false);
  const before = await board.boardChanges();
  await word(board, "reads").dispatchEvent("click");
  await board.frame();
  expect(await board.boardChanges()).toBe(before);
  await board.drag(AB);
  await offered(board, true);
});

test("Pick a word: it is on the line as a change of its own, and the tool stays", async ({ board }) => {
  await boxes(board);
  await board.drag(AB);
  await word(board, "reads").click();
  expect(await texts(board)).toEqual(["reads"]);
  expect(await board.tool()).toBe("Connector");
  await offered(board, false);
  await board.press("Control+z");
  expect(await texts(board)).toEqual([null]);
  await board.press("Control+y");
  expect(await texts(board)).toEqual(["reads"]);
});

test("Several arrows in a row: nothing is in the way, and the word goes onto the last", async ({ board }) => {
  await boxes(board);
  await board.drag(AB);
  await board.drag(BC);
  await board.drag([[700, 380], [700, 450], [200, 450], [200, 380]]);
  expect(await texts(board)).toEqual([null, null, null]);
  await word(board, "calls").click();
  expect(await texts(board)).toEqual([null, null, "calls"]);
});

test("Arrows and lines without an offer: a loose arrow and a line without a head", async ({ board }) => {
  await boxes(board);
  await board.drag([[250, 340], [330, 500]]);
  expect(await texts(board)).toEqual([null]);
  await offered(board, false);
  await board.press("l");
  await board.drag(AB);
  expect(await texts(board)).toEqual([null, null]);
  await offered(board, false);
});

test("Escape ends the offer: the words are grey, and Enter then writes nothing", async ({ board }) => {
  await boxes(board);
  await board.drag(AB);
  await offered(board, true);
  await board.press("Escape");
  await offered(board, false);
  // Only the offer: the tool ends with the next press.
  expect(await board.tool()).toBe("Connector");
  await board.press("Enter");
  await expect(field(board)).toHaveCount(0);
  expect(await texts(board)).toEqual([null]);
});

test("Undo the arrow: it is gone, and redo brings no offer back", async ({ board }) => {
  await boxes(board);
  await board.drag(AB);
  await offered(board, true);
  await board.press("Control+z");
  expect(await texts(board)).toEqual([]);
  await offered(board, false);
  await board.press("Control+y");
  expect(await texts(board)).toEqual([null]);
  await offered(board, false);
});

test("Another tool ends the offer: R is still the shape tool, and A starts without words", async ({ board }) => {
  await boxes(board);
  await board.drag(AB);
  await board.press("r");
  expect(await board.tool()).toBe("Shape");
  await board.press("a");
  await offered(board, false);
});

test("Write a word of one's own: Enter opens the arrow, and the next drag draws at once", async ({ board, page }) => {
  await boxes(board);
  await board.drag(AB);
  await board.press("Enter");
  await expect(field(board)).toBeFocused();
  await offered(board, false);
  await page.keyboard.type("asks");
  await board.drag(BC);
  await expect(field(board)).toHaveCount(0);
  expect(await texts(board)).toEqual(["asks", null]);
  expect(await board.tool()).toBe("Connector");
  await offered(board, true);
});

test("writing a word of one's own ends with Escape, follows the view, and leaves the tool", { tag: "@regression" }, async ({ board, page }) => {
  await boxes(board);
  await board.drag(AB);
  await board.press("Enter");
  await page.keyboard.type("asks");
  const before = (await field(board).boundingBox())!;
  await page.mouse.move(700, 600);
  await page.mouse.wheel(0, -300);
  await expect.poll(async () => (await field(board).boundingBox())!.x).not.toBeCloseTo(before.x, 0);
  await board.press("Escape");
  await expect(field(board)).toHaveCount(0);
  expect(await texts(board)).toEqual(["asks"]);
  expect(await board.tool()).toBe("Connector");
});

test("Own word from the tool option bar: Own… opens the arrow and the tool stays", async ({ board, page }) => {
  await boxes(board);
  await board.drag(AB);
  await word(board, "Own…").click();
  await expect(field(board)).toBeFocused();
  await page.keyboard.type("asks");
  await board.press("Escape");
  expect(await texts(board)).toEqual(["asks"]);
  expect(await board.tool()).toBe("Connector");
});

test("A word by keyboard: Tab reaches it and Enter picks it", async ({ board, page }) => {
  await boxes(board);
  await board.drag(AB);
  const writes = word(board, "writes");
  for (let i = 0; i < 60 && !(await writes.evaluate((el) => el === document.activeElement)); i++) await page.keyboard.press("Tab");
  await expect(writes).toBeFocused();
  await board.press("Enter");
  expect(await texts(board)).toEqual(["writes"]);
  await expect(field(board)).toHaveCount(0);
});

test("What a word's tooltip says: its meaning and the rule, or what to do first", async ({ board }) => {
  await boxes(board);
  expect(await board.tip(word(board, "reads"))).toBe('Write "reads" on the arrow First draw an arrow from one object to another');
  await board.drag(AB);
  expect(await board.tip(word(board, "reads"))).toBe('Write "reads" on the arrow Gets data from what it points at. The arrow starts at whoever acts: Service reads Database');
  expect(await board.tip(word(board, "Own…"))).toContain("[Enter]");
});

test("The words in a narrow window: the row wraps and every word can be clicked", async ({ board, page }) => {
  const inspector = (await board.inspector().boundingBox())!;
  await page.setViewportSize({ width: 480 + Math.round(inspector.width), height: 800 });
  await board.press("a");
  for (const name of [...WORDS, "Own…"]) {
    const box = (await word(board, name).boundingBox())!;
    expect(box.x, name).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width, name).toBeLessThanOrEqual(480);
    expect(await word(board, name).evaluate((el) => {
      const r = el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
    }), name).toBe(true);
  }
});

test("Change the word of an arrow: Word in the quick bar replaces it and marks it", async ({ board, page }) => {
  await boxes(board);
  await board.drag(AB);
  await word(board, "reads").click();
  await board.press("v");
  await board.click(270, 340);
  await (await wordMenu(board)).getByRole("menuitemradio", { name: "writes" }).click();
  expect(await texts(board)).toEqual(["writes"]);
  await wordMenu(board);
  await expect(page.getByRole("menuitemradio", { checked: true })).toHaveAccessibleName("writes");
});

test("One word for several connectors: a loose arrow and a line get it in one change", async ({ board }) => {
  await board.press("a");
  await board.drag([[200, 300], [500, 300]]);
  await board.press("l");
  await board.drag([[200, 450], [500, 450]]);
  await board.press("v");
  await board.press("Control+a");
  const menu = await wordMenu(board);
  await expect(menu.getByRole("menuitemradio")).toHaveText(WORDS);
  await menu.getByRole("menuitemradio", { name: "depends on" }).click();
  expect(await texts(board)).toEqual(["depends on", "depends on"]);
  await board.press("Control+z");
  expect(await texts(board)).toEqual([null, null]);
});

test("Own word from the quick bar: Own… opens the text on the line", async ({ board, page }) => {
  await board.press("a");
  await board.drag([[200, 300], [500, 300]]);
  await board.press("v");
  await board.click(300, 300);
  await (await wordMenu(board)).getByRole("menuitemradio", { name: "Own…" }).click();
  await expect(field(board)).toBeFocused();
  await page.keyboard.type("asks");
  await board.press("Escape");
  expect(await texts(board)).toEqual(["asks"]);
});
