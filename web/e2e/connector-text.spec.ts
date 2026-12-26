// The texts of a connector (connector-text spec), and how they meet selection, handles, the
// inspector, undo, the eraser, files and exports.
import { readFile } from "node:fs/promises";
import { Board, expect, test, toolbar, type BoardObject, type ConnectorLabel } from "./fixtures";
import { openFile, save } from "./files";
import { test as inRoom } from "./room";
import { boxPoint, held, tick } from "./ticks";

type Place = ConnectorLabel["place"];

/** Draws an arrow and returns its id; the Select tool is active and nothing selected afterwards. */
async function arrow(board: Board, x1 = 300, y1 = 400, x2 = 600, y2 = 400): Promise<string> {
  await board.press("a");
  await board.drag([[x1, y1], [x2, y2]]);
  await board.press("v");
  await board.press("Escape");
  return (await board.ids()).at(-1)!;
}

async function rect(board: Board, x: number, y: number, w = 100, h = 80): Promise<void> {
  await board.press("r");
  await board.drag([[x, y], [x + w, y + h]]);
}

/** Double-clicks (x, y), types `text` and presses Escape. */
async function write(board: Board, x: number, y: number, text: string): Promise<void> {
  await board.page.mouse.dblclick(x, y);
  await expect(board.page.getByRole("textbox", { name: /^(Connector text|Text at (start|end))$/ })).toBeFocused();
  await board.page.keyboard.type(text);
  await board.press("Escape");
}

async function object(board: Board, id: string): Promise<BoardObject> {
  return (await board.objects()).find((o) => o.id === id)!;
}

async function label(board: Board, id: string, place: Place = "text"): Promise<ConnectorLabel> {
  return (await board.connectorLabels(id)).find((l) => l.place === place)!;
}

async function middle(board: Board, id: string, place: Place = "text"): Promise<{ x: number; y: number }> {
  const { x, y, w, h } = (await label(board, id, place)).box;
  return { x: x + w / 2, y: y + h / 2 };
}

const words = (l: ConnectorLabel) => (l.formatted ? l.formatted.layout.lines.map((line) => line.runs.map((r) => r.text).join("")) : l.lines).join("\n");

test("Label an arrow; A gap in the line: the text lies in the middle, with nothing of the line beside it", async ({ board }) => {
  const id = await arrow(board);
  await write(board, 450, 400, "reads");
  expect(await object(board, id)).toMatchObject({ text: "reads", x1: 300, x2: 600 });
  expect(await board.tool()).toBe("Select");
  const { box, inLine } = await label(board, id);
  expect(inLine).toBe(true);
  expect(box.x + box.w / 2).toBeCloseTo(450, 0);
  expect(box.y + box.h / 2).toBeCloseTo(400, 0);
  expect(await board.ink(450, 400, 8)).toBeGreaterThan(100);
  expect(await board.ink(box.x - 2, 400, 0.5)).toBe(0);
  expect(await board.ink(box.x + box.w + 2, 400, 0.5)).toBe(0);
  expect(await board.ink(box.x - 15, 400)).toBeGreaterThan(200);
  expect(await board.ink(box.x + box.w + 15, 400)).toBeGreaterThan(200);
});

test("Texts at both ends: a double-click near each end writes there, and the middle stays free", async ({ board }) => {
  const id = await arrow(board);
  await write(board, 320, 400, "1");
  await write(board, 580, 400, "n");
  const o = await object(board, id);
  expect(o).toMatchObject({ startText: "1", endText: "n" });
  expect(o).not.toHaveProperty("text");
  expect((await middle(board, id, "startText")).x).toBeLessThan(330);
  expect((await middle(board, id, "endText")).x).toBeGreaterThan(560);
  expect(await board.ink(450, 400)).toBeGreaterThan(200);
});

test("The middle of a short arrow; An arrow too short for a gap: the text is the line's and stands beside the whole arrow", async ({ board }) => {
  const id = await arrow(board, 300, 400, 360, 400);
  await write(board, 330, 400, "no");
  expect(await object(board, id)).toMatchObject({ text: "no" });
  await write(board, 330, 400, " more words");
  const { box, inLine } = await label(board, id);
  expect(inLine).toBe(false);
  expect(box.y + box.h).toBeLessThan(400);
  for (const x of [305, 330, 355]) expect(await board.ink(x, 400), `line at ${x}`).toBeGreaterThan(200);
});

test("Clear a connector's text: spaces are no text, and the line is whole again", async ({ board, page }) => {
  const id = await arrow(board);
  await write(board, 450, 400, "reads");
  await page.mouse.dblclick(450, 400);
  await page.keyboard.press("Control+a");
  await page.keyboard.type("  ");
  await board.press("Escape");
  expect(await object(board, id)).not.toHaveProperty("text");
  expect(await board.connectorLabels(id)).toEqual([]);
  expect(await board.ink(450, 400)).toBeGreaterThan(200);
});

test("Change a text at an end: a double-click on it opens it with the caret at its end", async ({ board }) => {
  const id = await arrow(board);
  await write(board, 320, 400, "1");
  const { x, y } = await middle(board, id, "startText");
  await write(board, x, y, "0");
  expect(await object(board, id)).toMatchObject({ startText: "10" });
});

test("Enter starts a new line, and a click elsewhere ends writing", { tag: "@regression" }, async ({ board, page }) => {
  const id = await arrow(board);
  await page.mouse.dblclick(450, 400);
  await page.keyboard.type("a");
  await page.keyboard.press("Enter");
  await page.keyboard.type("b");
  await board.click(450, 600);
  expect(await object(board, id)).toMatchObject({ text: "a\nb" });
  expect((await label(board, id)).lines).toEqual(["a", "b"]);
});

test("An arrow inside an outlined shape: the arrow gets the text", async ({ board }) => {
  await rect(board, 200, 200, 500, 400);
  const id = await arrow(board, 320, 400, 580, 400);
  await write(board, 450, 400, "calls");
  expect(await object(board, id)).toMatchObject({ text: "calls" });
  expect((await board.objects())[0]).not.toHaveProperty("text");
});

test("An arrow over a note: the note opens", async ({ board, page }) => {
  await board.press("n");
  await board.click(450, 400);
  await board.press("Escape");
  const id = await arrow(board, 200, 420, 750, 420);
  await page.mouse.dblclick(450, 420);
  await expect(board.noteField()).toBeFocused();
  await board.press("Escape");
  expect(await object(board, id)).not.toHaveProperty("text");
});

test("A text on an elbow and on a curve: it lies in a gap each time", async ({ board }) => {
  const id = await arrow(board, 300, 300, 600, 500);
  await write(board, 450, 400, "yes");
  await board.click(360, 340);
  for (const route of ["Elbow", "Curved"]) {
    await (await board.style(route)).click();
    await board.frame();
    const { box, inLine } = await label(board, id);
    expect(inLine, route).toBe(true);
    // The corners of the text's box are clear of the line.
    for (const [x, y] of [[box.x - 1, box.y - 1], [box.x + box.w + 1, box.y + box.h + 1]]) expect(await board.ink(x!, y!, 0.5), route).toBe(0);
  }
});

test("Clear of the box and the head: the texts at the ends stand above the line, outside the rectangles", async ({ board }) => {
  await rect(board, 200, 360);
  await rect(board, 600, 360);
  const id = await arrow(board, 250, 400, 650, 400);
  await write(board, 320, 400, "1");
  await write(board, 580, 400, "n");
  const start = (await label(board, id, "startText")).box;
  const end = (await label(board, id, "endText")).box;
  for (const b of [start, end]) {
    expect(b.y + b.h).toBeLessThan(400);
    expect(b.x).toBeGreaterThan(300);
    expect(b.x + b.w).toBeLessThan(600);
  }
  // The head is 17 units long and 10 to each side.
  expect(end.x + end.w <= 583 || end.y + end.h <= 390).toBe(true);
});

test("Move a box with a labelled arrow; Stick a labelled end elsewhere: the texts go along", async ({ board }) => {
  await rect(board, 200, 200);
  await rect(board, 600, 200);
  await rect(board, 600, 600);
  const id = await arrow(board, 250, 240, 650, 240);
  await write(board, 450, 240, "reads");
  await write(board, 580, 240, "n");
  await board.drag([[600, 220], [600, 420]]);
  let o = (await object(board, id)) as BoardObject & Record<string, number>;
  expect(o.y2).toBeCloseTo(440, 0);
  const text = await middle(board, id);
  // Between the rectangles' sides the middle is the middle of both ends.
  expect(text.x).toBeCloseTo(450, -1);
  expect(text.y).toBeCloseTo(340, -1);
  const before = await middle(board, id, "endText");
  await board.click(350, 290);
  expect(await board.selection()).toEqual([id]);
  // By its head, at the left side of the rectangle: the end sticks further in.
  await board.drag([[598, 415], [650, 640]]);
  o = (await object(board, id)) as BoardObject & Record<string, number>;
  expect(o).toMatchObject({ endText: "n", end: { id: (await board.ids())[2] } });
  const after = await middle(board, id, "endText");
  expect(after.y).toBeGreaterThan(before.y + 80);
  expect(after.y).toBeLessThan(620);
});

test("Slide the text; Slide the text back to the middle: it stays on the line, and the arrow where it was", async ({ board }) => {
  const id = await arrow(board);
  await write(board, 450, 400, "reads");
  await board.drag([[450, 400], [530, 430]]);
  expect(await object(board, id)).toMatchObject({ x1: 300, y1: 400, x2: 600, y2: 400 });
  const slid = await middle(board, id);
  expect(slid.x).toBeCloseTo(530, 0);
  expect(slid.y).toBeCloseTo(400, 0);
  await board.drag([[530, 400], [453, 400]]);
  expect((await middle(board, id)).x).toBeCloseTo(450, 0);
  expect(await object(board, id)).not.toHaveProperty("textAt");
});

test("Colour and size of a connector's text; The text of an arrow in the inspector: small and Markdown at first", async ({ board }) => {
  const id = await arrow(board);
  await write(board, 450, 400, "reads");
  await board.click(330, 400);
  await expect(await board.style("Text size 16")).toHaveAttribute("aria-pressed", "true");
  await expect(await board.style("Markdown")).toHaveAttribute("aria-pressed", "true");
  const small = (await label(board, id)).box.w;
  await (await board.style("Blue")).click();
  await (await board.style("Text size 36")).click();
  await board.press("Escape");
  expect(await object(board, id)).toMatchObject({ color: "#1971c2", textSize: 36 });
  const { box } = await label(board, id);
  expect(box.w / small).toBeCloseTo(36 / 16, 1);
  expect(await board.colorAt(450, 400, 12)).toBe("#1971c2");
});

test("A long text on a line: it wraps at 200 units", async ({ board }) => {
  const id = await arrow(board, 200, 400, 800, 400);
  await write(board, 500, 400, "one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty");
  const { box, lines } = await label(board, id);
  expect(lines.length).toBeGreaterThan(3);
  expect(box.w).toBeLessThanOrEqual(200.1);
});

test("A bold word on an arrow; Turn Markdown off for an arrow: Plain shows the stars, and Ctrl+Z the bold word", async ({ board }) => {
  const id = await arrow(board);
  await write(board, 450, 400, "**reads**");
  let text = await label(board, id);
  expect(words(text)).toBe("reads");
  expect(text.formatted!.layout.lines[0].runs[0].font.bold).toBe(true);
  await board.click(330, 400);
  await (await board.style("Plain")).click();
  expect(await label(board, id)).toMatchObject({ formatted: null, lines: ["**reads**"] });
  await board.press("Control+z");
  text = await label(board, id);
  expect(words(text)).toBe("reads");
});

test("A star at an end: it shows as typed", async ({ board }) => {
  const id = await arrow(board);
  await write(board, 580, 400, "*");
  expect(await label(board, id, "endText")).toMatchObject({ formatted: null, lines: ["*"] });
});

async function ctrlClick(board: Board, x: number, y: number): Promise<void> {
  await board.page.keyboard.down("Control");
  await board.click(x, y);
  await board.page.keyboard.up("Control");
}

test("A link on an arrow: Ctrl+click opens it in a new tab", async ({ board, context }) => {
  // No test reaches another host: the tab is answered here.
  await context.route("https://example.com/**", (route) => route.fulfill({ contentType: "text/html", body: "<p>plan</p>" }));
  await arrow(board);
  await write(board, 450, 400, "[plan](https://example.com/plan)");
  const opened = context.waitForEvent("page");
  await ctrlClick(board, 450, 400);
  const tab = await opened;
  await tab.waitForLoadState();
  expect(tab.url()).toBe("https://example.com/plan");
  await tab.close();
});

test("A box on an arrow; Undo a tick on an arrow: Ctrl+click ticks a box in each of the three texts, and Ctrl+Z empties one at a time", async ({ board }) => {
  const id = await arrow(board, 200, 400, 800, 400);
  for (const [x, place] of [[230, "startText"], [500, "text"], [770, "endText"]] as const) {
    await write(board, x, 400, "- [ ] slides");
    expect(await object(board, id)).toHaveProperty(place);
  }
  await board.press("Escape");
  const texts = async () => {
    const { startText, text, endText } = await object(board, id);
    return [startText, text, endText].map((t) => t === "- [x] slides");
  };
  const tip = board.page.getByRole("tooltip");
  await board.page.mouse.move(...(await boxPoint(board, id, 0, "endText")));
  await expect(tip.locator(".ui-tooltip-name")).toHaveText("Tick");
  await tick(board, id, 0, "startText");
  expect(await texts()).toEqual([true, false, false]);
  await tick(board, id, 0, "text");
  await tick(board, id, 0, "endText");
  expect(await texts()).toEqual([true, true, true]);
  expect(await board.selection()).toEqual([]);
  for (const want of [[true, true, false], [true, false, false], [false, false, false]]) {
    await board.press("Control+z");
    expect(await texts()).toEqual(want);
  }
  await board.press("Control+y");
  expect(await texts()).toEqual([true, false, false]);
  await tick(board, id, 0, "startText");
  expect(await texts()).toEqual([false, false, false]);
});

test("A box on a locked arrow: Ctrl+click leaves it empty", async ({ board }) => {
  const id = await arrow(board);
  await write(board, 450, 400, "- [ ] slides");
  await board.click(330, 400);
  await board.press("Control+Shift+l");
  await tick(board, id, 0, "text");
  expect(await object(board, id)).toMatchObject({ text: "- [ ] slides" });
  await board.click(330, 400);
  await board.press("Control+Shift+l");
  await tick(board, id, 0, "text");
  expect(await object(board, id)).toMatchObject({ text: "- [x] slides" });
});

inRoom("Two people tick on an arrow: both ticks in the text at its end stay when they cross", async ({ people }) => {
  const stefan = await people.open("Stefan");
  const id = await arrow(stefan);
  await stefan.page.mouse.dblclick(580, 400);
  await stefan.page.keyboard.type("- [ ] slides");
  await stefan.page.keyboard.press("Enter");
  // Without the marker that Enter puts in a list.
  await stefan.page.keyboard.press("Shift+Home");
  await stefan.page.keyboard.type("- [ ] room");
  await stefan.press("Escape");
  const textOf = async (board: Board) => (await object(board, id))?.endText;
  expect(await textOf(stefan)).toBe("- [ ] slides\n- [ ] room");
  const anna = await people.join("Anna", await stefan.share());
  await anna.press("v");
  const release = await held(anna);
  await tick(anna, id, 0, "endText");
  await tick(stefan, id, 1, "endText");
  await expect.poll(() => textOf(anna)).toBe("- [x] slides\n- [x] room");
  release();
  await expect.poll(() => textOf(stefan)).toBe("- [x] slides\n- [x] room");
  await anna.synced();
  expect(await textOf(anna)).toBe("- [x] slides\n- [x] room");
});

test("Drag a text at an end: the connected arrow stays as it was, and the pointer shows no drag", async ({ board }) => {
  await rect(board, 200, 360);
  await rect(board, 600, 360);
  const id = await arrow(board, 300, 400, 600, 400);
  await write(board, 325, 400, "one");
  await board.click(450, 400);
  const before = await object(board, id);
  expect(before).toMatchObject({ startText: "one", start: {}, end: {} });
  const { x, y } = await middle(board, id, "startText");
  const cursor = () => board.page.evaluate(() => getComputedStyle(document.querySelectorAll("canvas")[1]!).cursor);
  await board.page.mouse.move(450, 400);
  await expect.poll(cursor).not.toBe("default");
  await board.page.mouse.move(x, y);
  await expect.poll(cursor).toBe("default");
  await board.drag([[x, y], [x + 20, y - 80]]);
  expect(await object(board, id)).toEqual(before);
  expect(await board.selection()).toEqual([id]);
});

test("While a text at the end of a connected arrow is open, a press and drag beside its caret or on another arrow's text bends neither", { tag: "@regression" }, async ({ board, page }) => {
  for (const y of [260, 500]) {
    await rect(board, 200, y);
    await rect(board, 600, y);
  }
  const first = await arrow(board, 300, 300, 600, 300);
  const second = await arrow(board, 300, 540, 600, 540);
  await write(board, 325, 300, "one");
  await write(board, 325, 540, "two");
  await board.press("Escape");
  const field = page.getByRole("textbox", { name: "Text at start" });
  const own = await middle(board, first, "startText");
  const other = await middle(board, second, "startText");
  const before = [await object(board, first), await object(board, second)];
  const seen = async () => [await object(board, first), await object(board, second)];

  // On the open text itself the drag belongs to the field.
  await page.mouse.dblclick(own.x, own.y);
  await expect(field).toBeFocused();
  await board.drag([[own.x, own.y], [own.x + 10, own.y - 80]]);
  expect(await seen()).toEqual(before);
  await expect(field).toBeFocused();

  // On the text of the other arrow it ends writing and selects that arrow.
  await page.keyboard.press("End");
  await page.keyboard.type("s");
  await board.drag([[other.x, other.y], [other.x + 10, other.y - 80]]);
  await expect(field).toHaveCount(0);
  expect(await board.selection()).toEqual([second]);
  expect(await seen()).toEqual([{ ...before[0], startText: "ones" }, before[1]]);
  // Now that it is selected, the same drag still changes nothing.
  await board.drag([[other.x, other.y], [other.x + 10, other.y - 80]]);
  expect(await seen()).toEqual([{ ...before[0], startText: "ones" }, before[1]]);
});

test("Ctrl+click on a box of an arrow ends writing in a note, and in another text of the same arrow, and ticks the box", { tag: "@regression" }, async ({ board, page }) => {
  const id = await arrow(board, 200, 400, 800, 400);
  await write(board, 770, 400, "- [ ] slides");
  await board.press("n");
  await board.click(400, 650);
  await page.keyboard.type("hello");
  await board.press("Escape");
  await board.press("v");
  const noteId = (await board.ids()).at(-1)!;

  await page.mouse.dblclick(400, 650);
  await expect(board.noteField()).toBeFocused();
  await page.keyboard.type("!");
  await tick(board, id, 0, "endText");
  await expect(board.noteField()).toHaveCount(0);
  expect((await object(board, noteId)).text).toContain("!");
  expect(await object(board, id)).toMatchObject({ endText: "- [x] slides" });
  // The words and the tick are two steps.
  await board.press("Control+z");
  expect(await object(board, id)).toMatchObject({ endText: "- [ ] slides" });
  expect((await object(board, noteId)).text).toContain("!");

  await page.mouse.dblclick(500, 400);
  await expect(page.getByRole("textbox", { name: "Connector text" })).toBeFocused();
  await page.keyboard.type("reads");
  await tick(board, id, 0, "endText");
  expect(await object(board, id)).toMatchObject({ text: "reads", endText: "- [x] slides" });
  await board.press("Control+z");
  expect(await object(board, id)).toMatchObject({ text: "reads", endText: "- [ ] slides" });
});

test("Drag a text at an end of a free arrow: the arrow moves as a whole", async ({ board }) => {
  const id = await arrow(board);
  await write(board, 320, 400, "one");
  const { x, y } = await middle(board, id, "startText");
  await board.drag([[x, y], [x + 40, y + 90]]);
  const o = await object(board, id);
  expect(o).not.toHaveProperty("via");
  expect([(o.x2 as number) - (o.x1 as number), o.y1, o.y2]).toEqual([300, o.y2, o.y1]);
  expect(o.y1).toBeGreaterThan(450);
});

test("Enter on an arrow: it opens the text on the line", async ({ board, page }) => {
  const id = await arrow(board);
  await board.click(400, 400);
  expect(await board.selection()).toEqual([id]);
  await page.keyboard.press("Enter");
  await page.keyboard.type("reads");
  await board.press("Escape");
  expect(await object(board, id)).toMatchObject({ text: "reads" });
  expect(await board.tool()).toBe("Select");
});

test("A handle under the text: it shows below the text and bends the arrow there", async ({ board }) => {
  const id = await arrow(board);
  await write(board, 450, 400, "reads");
  await board.click(330, 400);
  const { box } = await label(board, id);
  const y = box.y + box.h + 8;
  expect(await board.selectionPixels(450, y, 6)).toBeGreaterThan(5);
  await board.drag([[450, y], [450, y + 60]]);
  const o = await object(board, id);
  expect(o).toMatchObject({ text: "reads", via: [{ t: expect.closeTo(0.5, 2), dy: expect.closeTo(60, 0) }] });
  expect((await label(board, id)).inLine).toBe(true);
});

test("Undo a connector's text: sliding and writing are one step each, and the other text stays", async ({ board }) => {
  const id = await arrow(board);
  await write(board, 320, 400, "1");
  await write(board, 450, 400, "reads");
  await board.drag([[450, 400], [500, 400]]);
  expect(await object(board, id)).toMatchObject({ textAt: expect.closeTo(2 / 3, 2) });
  await board.press("Control+z");
  expect(await object(board, id)).toMatchObject({ text: "reads" });
  expect(await object(board, id)).not.toHaveProperty("textAt");
  await board.press("Control+z");
  expect(await object(board, id)).toMatchObject({ startText: "1" });
  expect(await object(board, id)).not.toHaveProperty("text");
});

test("Click on a connector's text: the eraser removes the arrow", async ({ board }) => {
  const id = await arrow(board);
  await write(board, 580, 400, "many");
  const { x, y } = await middle(board, id, "endText");
  await board.press("e");
  await board.click(x, y - 2);
  expect(await board.objects()).toEqual([]);
});

test("Connector texts come back: a saved arrow opens with its texts where they were", async ({ board, browser, baseURL }) => {
  const id = await arrow(board, 250, 400, 750, 400);
  await write(board, 270, 400, "1");
  await write(board, 500, 400, "**reads**");
  await write(board, 730, 400, "n");
  await board.click(400, 400);
  await (await board.style("Text size 36")).click();
  await board.drag([[500, 400], [560, 400]]);
  const labels = await board.connectorLabels(id);
  expect(labels).toHaveLength(3);
  const { name, data } = await save(board);
  const context = await browser.newContext({ baseURL: baseURL! });
  const other = new Board(await context.newPage());
  await other.page.goto("/?test");
  await expect(toolbar(other.page)).toBeVisible();
  await openFile(other, name, JSON.stringify(data));
  expect(await other.objects()).toEqual(await board.objects());
  expect(await other.connectorLabels(id)).toEqual(labels);
  await context.close();
});

test("A labelled arrow in an SVG: its texts are text, and the line is in two parts", async ({ board, page }) => {
  await arrow(board);
  await write(board, 450, 400, "**reads**");
  await write(board, 580, 400, "n");
  await page.keyboard.press("Control+Shift+E");
  const dialog = page.getByRole("dialog", { name: "Export" });
  await dialog.getByRole("radio", { name: "Transparent" }).check();
  const [file] = await Promise.all([page.waitForEvent("download"), dialog.getByRole("button", { name: "Download SVG" }).click()]);
  const svg = await readFile((await file.path())!, "utf8");
  expect(svg).toMatch(/font-weight[^>]*>reads</);
  expect(svg).toContain(">n</text>");
  expect(svg).not.toContain("**");
  // The line starts twice, once on each side of the text, and nothing is painted behind the text.
  expect(svg).not.toContain("<rect");
  const starts = [...svg.matchAll(/M ?(-?[\d.]+)[ ,](-?[\d.]+)/g)].map((m) => Number(m[1]));
  expect(starts.some((x) => Math.abs(x - 300) < 1), `starts at ${starts}`).toBe(true);
  expect(starts.some((x) => x > 460 && x < 500), `starts at ${starts}`).toBe(true);
});
