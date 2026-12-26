// The connect dots around a selected shape or note: a connected copy with a click, a connector with a drag,
// and what comes at its end (connect-from-dots, quick-bar and undo-history specs).
import { type Board, type BoardObject, expect, test } from "./fixtures";

type Box = BoardObject & { x: number; y: number; w: number; h: number; text?: string };
type Line = BoardObject & { x1: number; y1: number; x2: number; y2: number; start?: { id: string; fx: number; fy: number }; end?: { id: string; fx: number; fy: number } };
const DOT = "#4c6ef5";

async function rect(board: Board, x1: number, y1: number, x2: number, y2: number): Promise<void> {
  await board.press("r");
  await board.drag([[x1, y1], [x2, y2]]);
  await board.press("v");
}

const boxes = async (board: Board) => (await board.objects()).filter((o) => o.type !== "connector") as Box[];
const lines = async (board: Board) => (await board.objects()).filter((o) => o.type === "connector") as Line[];

/** Whether a dot shows at each side of the box: right, bottom, left, top. */
async function dots(board: Board, { x, y, w, h }: { x: number; y: number; w: number; h: number }): Promise<boolean[]> {
  const out: boolean[] = [];
  for (const [dx, dy] of [[x + w + 18, y + h / 2], [x + w / 2, y + h + 18], [x - 18, y + h / 2], [x + w / 2, y - 18]]) out.push((await board.seenAt(dx, dy, 1)) === DOT);
  return out;
}
const ALL = [true, true, true, true];
const NONE = [false, false, false, false];

const menu = (board: Board) => board.page.getByRole("menu", { name: "Add at the end" });
const pick = (board: Board, name: string) => menu(board).getByRole("menuitem", { name }).click();

/** A rectangle at (200, 300), 100 by 80, selected. */
const FIRST = { x: 200, y: 300, w: 100, h: 80 };
const RIGHT: [number, number] = [318, 340];
const BELOW: [number, number] = [250, 398];
async function first(board: Board): Promise<void> {
  await rect(board, 200, 300, 300, 380);
  await board.click(200, 320);
}

test.describe("the dots", () => {
  test("Select a rectangle for its connect dots; Clear of the connect dots: one outside each side, and the quick bar covers none", async ({ board }) => {
    await first(board);
    expect(await dots(board, FIRST)).toEqual(ALL);
    const bar = (await board.quickBar().boundingBox())!;
    expect(bar.y + bar.height).toBeLessThanOrEqual(300 - 18 - 4);
  });

  test("No connect dots: on two rectangles, a locked one and a text", async ({ board, page }) => {
    await rect(board, 500, 300, 600, 380);
    await first(board);
    await page.keyboard.down("Shift");
    await board.click(500, 320);
    await page.keyboard.up("Shift");
    expect(await board.selection()).toHaveLength(2);
    expect(await dots(board, FIRST)).toEqual(NONE);
    await board.press("Escape");
    await board.click(200, 320);
    await board.press("Control+Shift+L");
    await board.frame();
    expect(await board.selection()).toHaveLength(1);
    expect(await dots(board, FIRST)).toEqual(NONE);
    await board.press("t");
    await board.click(300, 600);
    await page.keyboard.type("words");
    await board.press("Escape");
    await board.press("v");
    await board.click(320, 612);
    expect(await board.selection()).toHaveLength(1);
    const box = (await board.selectionBox())!;
    expect(await dots(board, { x: box.x1 + 4, y: box.y1 + 4, w: box.x2 - box.x1 - 8, h: box.y2 - box.y1 - 8 })).toEqual(NONE);
  });

  test("Too small for connect dots: none on a rectangle of 10 pixels at 10%", async ({ board, page }) => {
    await rect(board, 200, 300, 300, 400);
    await board.click(200, 320);
    while ((await board.view()).zoom > 0.11) await page.getByRole("button", { name: "Zoom out" }).click();
    await board.frame();
    const { x, y, zoom } = await board.view();
    expect(await board.selection()).toHaveLength(1);
    expect(await dots(board, { x: (200 - x) * zoom, y: (300 - y) * zoom, w: 100 * zoom, h: 100 * zoom })).toEqual(NONE);
  });

  test("Rest on a connect dot: a faint arrow and rectangle show and go away, and the board is unchanged", async ({ board, page }) => {
    await first(board);
    const changes = await board.boardChanges();
    await page.mouse.move(...RIGHT);
    await board.frame();
    for (const [x, y] of [[360, 340], [400, 310], [450, 300]]) {
      const ink = await board.ink(x, y, 2);
      expect(ink).toBeGreaterThan(60);
      expect(ink).toBeLessThan(160);
    }
    await page.mouse.move(600, 600);
    await board.frame();
    expect(await board.ink(360, 340, 2)).toBe(0);
    expect(await board.boardChanges()).toBe(changes);
  });
});

test.describe("a click on a dot", () => {
  test("Add the next step: an equal red rectangle 100 units to the right, connected and selected with its dots", async ({ board, page }) => {
    await first(board);
    await board.lineColour("Red");
    await board.press("Enter");
    await page.keyboard.type("One");
    await board.press("Escape");
    await board.click(200, 320);
    await board.click(...RIGHT);
    await page.keyboard.type("Two");
    await board.press("Escape");
    await board.frame();
    const [one, two] = await boxes(board);
    expect(one).toMatchObject({ ...FIRST, text: "One", color: "#e03131" });
    expect(two).toMatchObject({ x: 400, y: 300, w: 100, h: 80, text: "Two", color: "#e03131", shape: "rect" });
    expect(await lines(board)).toMatchObject([{ x1: 300, y1: 340, x2: 400, y2: 340, start: { id: one.id, fx: 1, fy: 0.5 }, end: { id: two.id, fx: 0, fy: 0.5 } }]);
    expect(await board.selection()).toEqual([two.id]);
    // The dot at the left lies on the arrow.
    expect(await dots(board, two)).toEqual(ALL);
  });

  test("A copy of a note: empty, in the same colour, below it and open for writing", async ({ board, page }) => {
    await board.press("n");
    await board.click(400, 200);
    await page.keyboard.type("Hello");
    await board.press("Escape");
    await board.press("v");
    await board.click(400, 150);
    const [note] = await boxes(board);
    await board.click(note.x + 100, note.y + 218);
    await expect(page.getByRole("textbox", { name: "Note" })).toBeFocused();
    await board.press("Escape");
    expect((await boxes(board))[1]).toMatchObject({ type: "note", x: note.x, y: note.y + 300, w: 200, h: 200, text: "", color: note.color });
    expect(await lines(board)).toHaveLength(1);
  });

  test("Three branches: level, below and above, from the same point", async ({ board }) => {
    await first(board);
    for (let i = 0; i < 3; i++) {
      await board.click(200, 320);
      await board.click(...RIGHT);
      await board.press("Escape");
    }
    expect((await boxes(board)).slice(1).map((b) => [b.x, b.y])).toEqual([[400, 300], [400, 420], [400, 180]]);
    expect((await lines(board)).map((l) => [l.x1, l.y1])).toEqual(Array(3).fill([300, 340]));
  });

  test("Inside a large shape: the copy is level with the small rectangle", async ({ board }) => {
    await rect(board, 100, 200, 800, 600);
    await first(board);
    await board.click(...RIGHT);
    await board.press("Escape");
    expect((await boxes(board))[2]).toMatchObject({ x: 400, y: 300 });
  });

  test("Undo a connected copy: the text first, then the copy with its connector", async ({ board, page }) => {
    await first(board);
    await board.click(...RIGHT);
    await page.keyboard.type("Two");
    await board.press("Escape");
    await board.press("Control+z");
    expect((await boxes(board)).map((b) => b.text)).toEqual([undefined, undefined]);
    expect(await lines(board)).toHaveLength(1);
    await board.press("Control+z");
    expect(await board.objects()).toHaveLength(1);
  });

  test("a double-click on a dot adds one copy and opens nothing else", { tag: "@regression" }, async ({ board, page }) => {
    await first(board);
    await page.mouse.dblclick(...RIGHT);
    await board.frame();
    expect(await board.objects()).toHaveLength(3);
    await expect(page.getByRole("textbox", { name: "Connector text" })).toHaveCount(0);
  });
});

test.describe("while writing", () => {
  test("On to the next shape while writing: three in a row, without Escape", async ({ board, page }) => {
    await first(board);
    await board.click(...RIGHT);
    await page.keyboard.type("Two");
    expect(await dots(board, { x: 400, y: 300, w: 100, h: 80 })).toEqual(ALL);
    await board.click(518, 340);
    await page.keyboard.type("Three");
    await board.press("Escape");
    expect((await boxes(board)).map((b) => [b.x, b.text])).toEqual([[200, undefined], [400, "Two"], [600, "Three"]]);
    expect(await lines(board)).toHaveLength(2);
  });

  test("Drag while writing: what was typed is kept, and the connector sticks to both", async ({ board, page }) => {
    await rect(board, 500, 500, 600, 580);
    await first(board);
    await page.mouse.dblclick(250, 340);
    await page.keyboard.type("One");
    await board.drag([BELOW, [300, 500], [500, 540]]);
    const [other, one] = await boxes(board);
    expect(one.text).toBe("One");
    expect(await board.selection()).toEqual([one.id]);
    expect(await lines(board)).toMatchObject([{ start: { id: one.id, fx: 0.5, fy: 1 }, end: { id: other.id, fx: 0, fy: 0.5 } }]);
  });

  test("Connect dots follow a growing shape: the lower dot stays 18 pixels below the box", async ({ board, page }) => {
    await first(board);
    await (await board.style("Grow")).click();
    await page.mouse.dblclick(250, 340);
    await page.keyboard.type("a\nb\nc\nd\ne");
    await board.frame();
    const [box] = await boxes(board);
    expect(box.h).toBeGreaterThan(100);
    expect(await dots(board, box)).toEqual(ALL);
  });

  test("a note being written in has its dots, and Enter and a press elsewhere work as before", { tag: "@regression" }, async ({ board, page }) => {
    await board.press("n");
    await board.click(300, 300);
    await board.press("Escape");
    await board.press("v");
    await page.mouse.dblclick(300, 300);
    await page.keyboard.type("a");
    await page.keyboard.press("Enter");
    await page.keyboard.type("b");
    await board.click(800, 700);
    const [note] = await boxes(board);
    expect(note.text).toBe("a\nb");
    expect(await board.objects()).toHaveLength(1);
    await page.mouse.dblclick(300, 300);
    await page.keyboard.type("c");
    await board.click(note.x + 218, note.y + 100);
    await board.press("Escape");
    expect((await boxes(board)).map((b) => b.text)).toEqual(["a\nbc", ""]);
  });
});

test.describe("a drag from a dot", () => {
  test("Connect two shapes: the connector sticks to both and the first stays selected", async ({ board }) => {
    await board.press("o");
    await board.drag([[500, 500], [600, 580]]);
    await first(board);
    await board.drag([RIGHT, [450, 500], [505, 535]]);
    const [ellipse, one] = await boxes(board);
    const [line] = await lines(board);
    expect(line).toMatchObject({ start: { id: one.id, fx: 1, fy: 0.5 }, end: { id: ellipse.id } });
    expect(line.end!.fx).toBeCloseTo(0, 5);
    expect(line.end!.fy).toBeCloseTo(0.5, 5);
    expect(await board.selection()).toEqual([one.id]);
  });

  test("Change of mind: released inside the same rectangle, nothing is added", async ({ board }) => {
    await first(board);
    await board.drag([RIGHT, [400, 340], [250, 340]]);
    expect(await board.objects()).toHaveLength(1);
    await expect(menu(board)).toHaveCount(0);
  });

  test("Change of mind on a larger shape; To a shape on the shape: only what lies on the first object takes the end", async ({ board }) => {
    await rect(board, 100, 200, 700, 600);
    await first(board);
    await board.drag([RIGHT, [400, 340], [250, 330]]);
    expect(await lines(board)).toEqual([]);
    await expect(menu(board)).toHaveCount(0);
    await board.press("Escape");
    await board.click(100, 250);
    const [large, small] = await boxes(board);
    expect(await board.selection()).toEqual([large.id]);
    await board.drag([[718, 400], [500, 400], [270, 330]]);
    expect(await lines(board)).toMatchObject([{ start: { id: large.id }, end: { id: small.id } }]);
  });

  test("Pick a cloud: of the rectangle's size, the connector at the top of its outline", async ({ board, page }) => {
    await first(board);
    await board.drag([BELOW, [250, 450], [250, 500]]);
    await pick(board, "Cloud");
    await page.keyboard.type("Sky");
    await board.press("Escape");
    const [, cloud] = await boxes(board);
    expect(cloud).toMatchObject({ shape: "cloud", w: 100, h: 80, text: "Sky" });
    expect((await lines(board))[0]).toMatchObject({ x2: 250, y2: 500, end: { id: cloud.id, fx: 0.5 } });
  });

  test("Pick a circle: as wide and as high as the rectangle's shorter side, at the connector's end", async ({ board }) => {
    await rect(board, 200, 300, 400, 380);
    await board.click(200, 320);
    await board.drag([[418, 340], [500, 340], [600, 340]]);
    await menu(board).getByRole("menuitem", { name: "Circle", exact: true }).click();
    await board.press("Escape");
    const [, circle] = await boxes(board);
    expect(circle).toMatchObject({ shape: "ellipse", x: 600, y: 300, w: 80, h: 80 });
    expect((await lines(board))[0]).toMatchObject({ x2: 600, y2: 340, end: { id: circle.id } });
  });

  test("Same again: Enter adds an empty note like the first", async ({ board }) => {
    await board.press("n");
    await board.click(300, 300);
    await board.press("Escape");
    await board.press("v");
    await board.click(300, 220);
    await board.quickBar().getByRole("button", { name: "Green" }).click();
    const [note] = await boxes(board);
    await board.drag([[note.x + 218, note.y + 100], [500, 320], [600, 400]]);
    await expect(menu(board)).toBeVisible();
    await board.press("Enter");
    await expect(board.page.getByRole("textbox", { name: "Note" })).toBeFocused();
    await board.press("Escape");
    expect((await boxes(board))[1]).toMatchObject({ type: "note", text: "", color: note.color, x: 600, y: 300, w: 200 });
  });

  test("A text at the end: the connector sticks to it", async ({ board, page }) => {
    await first(board);
    await board.drag([RIGHT, [450, 400], [550, 420]]);
    await pick(board, "Text");
    await page.keyboard.type("later");
    await board.press("Escape");
    const [, text] = await boxes(board);
    expect(text).toMatchObject({ type: "text", text: "later" });
    expect((await lines(board))[0].end).toMatchObject({ id: text.id });
  });
});

test.describe("the end left loose", () => {
  async function waiting(board: Board): Promise<void> {
    await first(board);
    await board.drag([RIGHT, [450, 400], [550, 420]]);
    await expect(menu(board)).toBeVisible();
    await expect(board.quickBar()).toHaveCount(0);
    expect(await board.objects()).toHaveLength(1);
  }

  test("Escape in the menu: the arrow is selected and sticks at its start only", async ({ board }) => {
    await waiting(board);
    await board.press("Escape");
    await expect(menu(board)).toHaveCount(0);
    const [line] = await lines(board);
    expect(line).toMatchObject({ start: { fx: 1, fy: 0.5 } });
    expect(line.end).toBeUndefined();
    expect(await board.selection()).toEqual([line.id]);
  });

  test("Another tool closes the menu: the pen is active and the arrow is on the board", async ({ board }) => {
    await waiting(board);
    await board.press("p");
    await expect(menu(board)).toHaveCount(0);
    expect(await board.tool()).toBe("Pen");
    expect(await lines(board)).toHaveLength(1);
  });

  test("A text left empty: no text on the board, and the arrow's end sticks to nothing", async ({ board }) => {
    await waiting(board);
    await pick(board, "Text");
    await board.press("Escape");
    expect(await boxes(board)).toHaveLength(1);
    const [line] = await lines(board);
    expect(line.end).toBeUndefined();
  });

  test("a press beside the menu keeps the arrow and does nothing else, and Delete leaves the first shape", { tag: "@regression" }, async ({ board }) => {
    await waiting(board);
    await board.press("Delete");
    expect(await boxes(board)).toHaveLength(1);
    await board.click(200, 320);
    const [line] = await lines(board);
    expect(await board.selection()).toEqual([line.id]);
    await expect(menu(board)).toHaveCount(0);
  });

  test("Ctrl+Z while the menu is open takes the arrow back", { tag: "@regression" }, async ({ board }) => {
    await waiting(board);
    await board.press("Control+z");
    await expect(menu(board)).toHaveCount(0);
    expect((await board.objects()).map((o) => o.type)).toEqual(["shape"]);
  });

  test("Menu near the edge: all of it is inside the board's area", async ({ board, page }) => {
    await first(board);
    const edge = (await page.locator(".stage").boundingBox())!;
    const right = edge.x + edge.width;
    await board.drag([RIGHT, [600, 700], [right - 10, edge.y + edge.height - 70]]);
    const box = (await menu(board).boundingBox())!;
    expect(box.x + box.width).toBeLessThanOrEqual(right);
    expect(box.y + box.height).toBeLessThanOrEqual(edge.y + edge.height);
  });
});

test.describe("the connector's look", () => {
  test("The first connector: a straight, solid arrow", async ({ board }) => {
    await first(board);
    await board.click(...RIGHT);
    await board.press("Escape");
    const [line] = await lines(board);
    expect(line).toMatchObject({ endHead: "arrow", color: "#1e1e1e", width: 3 });
    for (const property of ["dash", "route", "startHead"]) expect(line).not.toHaveProperty(property);
  });

  test("Continue in the same style: a red dashed elbow, the copy black, also after the arrow is gone", async ({ board }) => {
    await rect(board, 200, 300, 300, 380);
    await board.press("a");
    await board.drag([[200, 600], [400, 650]]);
    await board.press("v");
    await board.click(300, 625);
    for (const name of ["Red", "Dashed", "Elbow"]) await (await board.style(name)).click();
    const look = { color: "#e03131", dash: "dashed", route: "elbow", endHead: "arrow" };
    expect(await lines(board)).toMatchObject([look]);
    await board.press("Delete");
    await board.click(200, 320);
    await board.click(...RIGHT);
    await board.press("Escape");
    expect(await lines(board)).toMatchObject([look]);
    expect((await boxes(board))[1].color).toBe("#1e1e1e");
  });

  test("a pasted connector does not count as the last one drawn", { tag: "@regression" }, async ({ board }) => {
    await rect(board, 200, 300, 300, 380);
    await board.press("a");
    await board.drag([[200, 600], [400, 650]]);
    await board.press("v");
    await board.click(300, 625);
    await (await board.style("Red")).click();
    await board.press("Control+c");
    await board.press("a");
    await board.drag([[500, 600], [700, 650]]);
    await board.press("v");
    await board.click(600, 625);
    await (await board.style("Green")).click();
    const green = (await lines(board))[1].color;
    await board.press("Control+v");
    await expect.poll(async () => (await lines(board)).map((l) => l.color)).toEqual(["#e03131", green, "#e03131"]);
    await board.press("Escape");
    await board.click(200, 320);
    await board.click(...RIGHT);
    await board.press("Escape");
    expect((await lines(board)).at(-1)!.color).toBe(green);
  });
});

test("An arrow from a connect dot after a pick: it looks like the last arrow, and one drawn with the tool takes the pick", async ({ board }) => {
  await board.press("a");
  await board.drag([[200, 550], [400, 550]]);
  await first(board);
  await board.lineColour("Red");
  await board.drag([RIGHT, [450, 340], [500, 340]]);
  await board.press("Escape");
  expect((await lines(board)).map((l) => l.color)).toEqual(["#1e1e1e", "#1e1e1e"]);
  await board.press("a");
  await board.drag([[200, 620], [400, 620]]);
  expect((await lines(board)).map((l) => l.color)).toEqual(["#1e1e1e", "#1e1e1e", "#e03131"]);
});
