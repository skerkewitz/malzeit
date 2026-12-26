// Ticking the boxes of a checklist in shapes and texts (shape-text spec, "Ticking a box in a shape";
// formatted-text spec, "Ticking a box"; ADR-6HXAY505), alone and with two people in a room.
import { Board, expect as expectAlone, test as alone } from "./fixtures";
import { expect, test, type Person } from "./room";
import { boxPoint, held, LIST, tick } from "./ticks";

const FIRST = "- [x] slides\n- [ ] room";
const BOTH = "- [x] slides\n- [x] room";

const shapeField = (board: Board) => board.page.getByRole("textbox", { name: "Shape text" });

async function write(board: Board, text: string): Promise<void> {
  for (const [i, line] of text.split("\n").entries()) {
    if (i) await board.page.keyboard.press("Shift+Enter");
    await board.page.keyboard.type(line);
  }
  await board.press("Escape");
}

const newest = async (board: Board) => (await board.ids()).at(-1)!;

/** Draws a rectangle without fill from (300, 300) to (500, 420) with `text` in it, and leaves Select
 * active with nothing selected; returns its id. */
async function rect(board: Board, text = LIST): Promise<string> {
  await board.press("r");
  await board.drag([[300, 300], [500, 420]]);
  const id = await newest(board);
  await board.press("v");
  await board.page.mouse.dblclick(400, 360);
  await expectAlone(shapeField(board)).toBeFocused();
  await write(board, text);
  await board.press("Escape");
  expectAlone(await board.selection()).toEqual([]);
  return id;
}

/** Writes `text` at (700, 300) with the text tool, and leaves Select active with nothing selected;
 * returns its id. */
async function words(board: Board, text = LIST): Promise<string> {
  await board.press("t");
  await board.click(700, 300);
  await write(board, text);
  const id = await newest(board);
  await board.press("v");
  await board.press("Escape");
  expectAlone(await board.selection()).toEqual([]);
  return id;
}

const textOf = async (board: Board, id: string) => (await board.objects()).find((o) => o.id === id)?.text;

/** Rests the pointer on the box on line `line` and checks the hand that Ctrl brings and what the tooltip says. */
async function hovered(board: Board, id: string, line: number, name: string): Promise<void> {
  const tip = board.page.getByRole("tooltip");
  await board.page.mouse.move(...(await boxPoint(board, id, line)));
  await board.page.keyboard.down("Control");
  await expectAlone.poll(() => board.page.evaluate(() => getComputedStyle(document.querySelectorAll("canvas")[1]!).cursor)).toBe("pointer");
  await board.page.keyboard.up("Control");
  await expectAlone(tip.locator(".ui-tooltip-name")).toHaveText(name);
  await expectAlone(tip.locator(".ui-tooltip-key")).toHaveText(/Ctrl\+click|⌘click/);
}

alone("Tick a box in a shape: Ctrl+click turns it round without opening or selecting the shape", async ({ board }) => {
  const id = await rect(board);
  expectAlone((await board.objects())[0]).not.toHaveProperty("fill");
  await tick(board, id, 0);
  expectAlone(await textOf(board, id)).toBe(FIRST);
  // A second click at once is a double-click for the browser.
  await tick(board, id, 0);
  expectAlone(await textOf(board, id)).toBe(LIST);
  await expectAlone(shapeField(board)).toHaveCount(0);
  expectAlone(await board.selection()).toEqual([]);
});

alone("Tick a box in text aligned left: the box has moved to the left and is ticked there", async ({ board }) => {
  const id = await rect(board);
  const [centred] = await boxPoint(board, id, 1);
  await board.click(300, 360);
  await (await board.style("Text left")).click();
  await board.press("Escape");
  const [left] = await boxPoint(board, id, 1);
  expectAlone(left).toBeLessThan(centred - 10);
  await tick(board, id, 1);
  expectAlone(await textOf(board, id)).toBe("- [ ] slides\n- [x] room");
});

alone("A box in a locked shape: Ctrl+click leaves it empty", async ({ board }) => {
  const id = await rect(board);
  await board.click(300, 360);
  await board.press("Control+Shift+l");
  await tick(board, id, 0);
  expectAlone(await textOf(board, id)).toBe(LIST);
  // Unlocked, the same click ticks it.
  await board.click(300, 360);
  await board.press("Control+Shift+l");
  await tick(board, id, 0);
  expectAlone(await textOf(board, id)).toBe(FIRST);
});

alone("A box in a grouped shape: it is ticked, as is one in a text of the group, and nothing is selected", async ({ board }) => {
  const shape = await rect(board);
  const text = await words(board);
  await board.press("Control+a");
  await board.press("Control+g");
  await board.press("Escape");
  await tick(board, shape, 0);
  await tick(board, text, 0);
  expectAlone([await textOf(board, shape), await textOf(board, text)]).toEqual([FIRST, FIRST]);
  expectAlone(await board.selection()).toEqual([]);
  // They are a group: a click on one selects both.
  await board.click(300, 360);
  expectAlone((await board.selection()).sort()).toEqual([shape, text].sort());
});

alone("The tooltip of a box in a shape: what the click does, and a hand with Ctrl", async ({ board }) => {
  const id = await rect(board, FIRST);
  await hovered(board, id, 0, "Untick");
  await hovered(board, id, 1, "Tick");
  // Beside the box, inside the shape without fill, there is nothing.
  await board.page.mouse.move(320, 400);
  await expectAlone(board.page.getByRole("tooltip")).toBeHidden();
});

alone("Tick a box in a text: the tooltip, a hand with Ctrl, and Ctrl+click ticks it", async ({ board }) => {
  const id = await words(board);
  await hovered(board, id, 0, "Tick");
  await tick(board, id, 0);
  expectAlone(await textOf(board, id)).toBe(FIRST);
  expectAlone(await board.selection()).toEqual([]);
  await expectAlone(board.textField()).toHaveCount(0);
});

alone("A box in a locked text: Ctrl+click leaves it empty", async ({ board }) => {
  const id = await words(board);
  const beside = async (): Promise<[number, number]> => {
    const [x, y] = await boxPoint(board, id, 0);
    return [x + 40, y];
  };
  await board.click(...(await beside()));
  await board.press("Control+Shift+l");
  await tick(board, id, 0);
  expectAlone(await textOf(board, id)).toBe(LIST);
  await board.click(...(await beside()));
  await board.press("Control+Shift+l");
  await tick(board, id, 0);
  expectAlone(await textOf(board, id)).toBe(FIRST);
});

alone("Undo a tick in a shape or a text: each Ctrl+Z empties one box, and Ctrl+Y ticks it again", async ({ board }) => {
  const shape = await rect(board);
  const text = await words(board);
  await tick(board, shape, 0);
  await tick(board, text, 0);
  const seen = async () => [await textOf(board, shape), await textOf(board, text)];
  for (const [key, want] of [["z", [FIRST, LIST]], ["z", [LIST, LIST]], ["y", [FIRST, LIST]], ["y", [FIRST, FIRST]]] as const) {
    await board.press(`Control+${key}`);
    expectAlone(await seen()).toEqual(want);
  }
});

for (const [kind, make] of [["shape", rect], ["text", words]] as const) {
  test(`Two people tick in a shape or a text: both ticks in a ${kind} stay when they cross`, async ({ people }) => {
    const stefan = await people.open("Stefan");
    const id = await make(stefan);
    const anna = await people.join("Anna", await stefan.share());
    await anna.press("v");
    const release = await held(anna);
    await tick(anna, id, 0);
    await tick(stefan, id, 1);
    await expect.poll(() => textOf(anna, id)).toBe(BOTH);
    release();
    await expect.poll(() => textOf(stefan, id)).toBe(BOTH);
    await anna.synced();
    expect(await textOf(anna, id)).toBe(BOTH);
  });
}

test("The shape's text is gone: a tick on its way does not bring it back", async ({ people }) => {
  const stefan = await people.open("Stefan");
  const id = await rect(stefan);
  const anna = await people.join("Anna", await stefan.share());
  await anna.press("v");
  const release = await held(anna);
  await tick(anna, id, 0);
  await stefan.page.mouse.dblclick(400, 360);
  await shapeField(stefan).fill("");
  await stefan.press("Escape");
  const none = (person: Person) => expect.poll(async () => (await person.objects()).map((o) => [o.id, o.text])).toEqual([[id, undefined]]);
  await none(anna);
  release();
  await anna.synced();
  await none(anna);
  await stefan.synced();
  await none(stefan);
});
