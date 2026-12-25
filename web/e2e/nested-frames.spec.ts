// Frames in frames (frames spec), and what the specs of quick-bar, connectors, board-export and
// board-files say of them. The rules by themselves are in tests/nested-frames.test.ts.
import { readFile } from "node:fs/promises";
import { openFile, save } from "./files";
import { type Board, type BoardObject, expect, test } from "./fixtures";
import { titleDrawn } from "./frameTitles";

test.use({ keepTool: false });

type Boxed = BoardObject & { x: number; y: number; w: number; h: number; name: string };
type Way = [number, number][];

const RED = "#ffc9c9";
const YELLOW = "#ffec99";
const WHITE = "#ffffff";
/** The key of an object that was sent behind the frames. */
const UNDER = "A" + "0".repeat(25) + "1";

const frame = (id: string, x: number, y: number, w: number, h: number, more: object = {}) => ({ id, type: "frame", x, y, w, h, name: id, ...more });
const note = (id: string, x: number, y: number, more: object = {}) => ({ id, type: "note", x, y, w: 100, h: 100, text: "", color: YELLOW, ...more });
const box = (id: string, x: number, y: number, w: number, h: number, more: object = {}) => ({ id, type: "shape", shape: "rect", x, y, w, h, color: "#1e1e1e", width: 2, fill: RED, ...more });

/** "Shop" from (100, 200) to (600, 600) with "Till" from (200, 300) to (400, 500), which holds a note. */
const nested = () => [frame("Shop", 100, 200, 500, 400), frame("Till", 200, 300, 200, 200, { frame: "Shop" }), note("n", 250, 350, { frame: "Till" })];

/** Opens `objects` with board units on the page's pixels. */
async function open(board: Board, objects: object[], version = 19): Promise<void> {
  await openFile(board, "frames.malzeit", JSON.stringify({ malzeit: version, objects }));
  await expect.poll(async () => (await board.objects()).length).toBe(objects.length);
}

const get = async (board: Board, id: string) => (await board.objects()).find((o) => o.id === id) as Boxed;
const home = async (board: Board, id: string) => (await get(board, id)).frame;
const at = async (board: Board, id: string) => {
  const { x, y } = await get(board, id);
  return [Math.round(x), Math.round(y)];
};

/** The page's pixel of the board's (x, y), at 100%. */
async function onPage(board: Board, x: number, y: number): Promise<[number, number]> {
  const v = await board.view();
  return [x - v.x, y - v.y];
}

/** Drags along `way` on the board with Ctrl held, so that nothing snaps. */
async function drag(board: Board, way: Way): Promise<void> {
  const points = await Promise.all(way.map(([x, y]) => onPage(board, x, y)));
  await board.page.keyboard.down("Control");
  await board.drag(points);
  await board.page.keyboard.up("Control");
}

/** Moves a frame by its left edge, below its middle. */
async function move(board: Board, id: string, dx: number, dy: number): Promise<void> {
  const { x, y, h } = await get(board, id);
  await board.press("Escape");
  await board.press("v");
  await drag(board, [[x, y + h - 30], [x + dx, y + h - 30 + dy]]);
}

async function pick(board: Board, id: string): Promise<void> {
  const { x, y, h } = await get(board, id);
  await board.press("Escape");
  await board.press("v");
  await board.click(...(await onPage(board, x, y + h - 30)));
  expect(await board.selection()).toEqual([id]);
}

async function color(board: Board, x: number, y: number): Promise<string> {
  return board.colorAt(...(await onPage(board, x, y)), 0);
}

const title = async (board: Board, id: string) => {
  const { x, y } = await get(board, id);
  return titleDrawn(board, ...(await onPage(board, x, y)));
};

const menu = (board: Board) => board.page.getByRole("menu", { name: "More", exact: true });
async function openMore(board: Board): Promise<string[]> {
  await board.quickBar().getByRole("button", { name: "More", exact: true }).click();
  return menu(board).getByRole("menuitem").evaluateAll((els) => els.map((el) => el.getAttribute("aria-label")!));
}

async function svg(board: Board): Promise<string> {
  await board.press("Control+Shift+E");
  const dialog = board.page.getByRole("dialog", { name: "Export" });
  const [file] = await Promise.all([board.page.waitForEvent("download"), dialog.getByRole("button", { name: "Download SVG" }).click()]);
  return readFile((await file.path())!, "utf8");
}

// --- into a frame and out of it ----------------------------------------------------------------

test("Draw a frame around a frame: the new one takes it in and moves it along", async ({ board }) => {
  await open(board, [frame("Till", 300, 300, 200, 200), note("n", 350, 350, { frame: "Till" })]);
  await board.press("f");
  await drag(board, [[200, 220], [700, 600]]);
  const outer = (await board.objects()).find((o) => o.type === "frame" && o.id !== "Till")!;
  expect(await home(board, "Till")).toBe(outer.id);
  expect(await home(board, "n")).toBe("Till");
  await move(board, outer.id, 40, 30);
  expect([await at(board, "Till"), await at(board, "n")]).toEqual([[340, 330], [390, 380]]);
});

test("Drop a frame into a frame; The title of an inner frame: it is marked, moves along, and shows no title while it is in there", async ({ board }) => {
  await open(board, [frame("Shop", 100, 200, 500, 400), frame("Till", 700, 300, 200, 200), note("n", 750, 350, { frame: "Till" })]);
  expect(await title(board, "Till")).toBe(true);
  // At the outer frame's left edge, away from what is dragged.
  const [x, y] = await onPage(board, 100, 250);
  await board.press("v");
  await board.page.keyboard.down("Control");
  await board.page.mouse.move(...(await onPage(board, 700, 450)));
  await board.page.mouse.down();
  await board.page.mouse.move(...(await onPage(board, 200, 450)), { steps: 5 });
  await expect.poll(() => board.selectionPixels(x, y, 4, 80)).toBeGreaterThan(5);
  await board.page.mouse.up();
  await board.page.keyboard.up("Control");
  await board.frame();
  expect(await home(board, "Till")).toBe("Shop");
  expect(await title(board, "Till")).toBe(false);
  expect(await title(board, "Shop")).toBe(true);
  await move(board, "Shop", 30, 20);
  expect([await at(board, "Till"), await at(board, "n")]).toEqual([[230, 320], [280, 370]]);
  await move(board, "Till", 550, 0);
  expect(await home(board, "Till")).toBeUndefined();
  expect(await title(board, "Till")).toBe(true);
});

test("Frames that lie on each other; An old board with a frame on a frame: they stay apart, and all is drawn as before", async ({ board }) => {
  // The rectangle is in no frame and lies between the notes, which are.
  await open(board, [note("low", 220, 320, { frame: "Till" }), box("between", 280, 340, 100, 60), note("high", 340, 360, { frame: "Till" }), frame("Shop", 100, 200, 500, 400), frame("Till", 200, 300, 260, 200)], 18);
  expect(await board.ids()).toEqual(["Shop", "Till", "low", "between", "high"]);
  expect([await color(board, 300, 370), await color(board, 360, 380), await color(board, 210, 480)]).toEqual([RED, YELLOW, WHITE]);
  expect(await title(board, "Till")).toBe(true);
  await move(board, "Shop", 30, 20);
  expect([await at(board, "Till"), await at(board, "low")]).toEqual([[200, 300], [220, 320]]);
  expect(await home(board, "Till")).toBeUndefined();
});

test("Make an inner frame smaller: the note outside it is in the outer frame", async ({ board }) => {
  await open(board, nested());
  await pick(board, "Till");
  // The handle is 4 pixels outside the frame.
  await drag(board, [[404, 504], [284, 504]]);
  expect((await get(board, "Till")).w).toBeCloseTo(80, 0);
  expect(await home(board, "n")).toBe("Shop");
});

test("Where an inner frame's title would be: a click there does not pick it, one on its edge does", async ({ board }) => {
  await open(board, nested());
  await board.press("v");
  await board.click(...(await onPage(board, 210, 291)));
  expect(await board.selection()).toEqual([]);
  await pick(board, "Till");
});

test("a text with a width in an inner frame keeps it when the outer one moves, and leaves the inner one when it is made wide", { tag: "@regression" }, async ({ board }) => {
  const text = { id: "t", type: "text", x: 220, y: 320, text: "A caption that wraps", size: 24, color: "#1e1e1e", w: 100, frame: "Till" };
  await open(board, [frame("Shop", 100, 200, 500, 400), frame("Till", 200, 300, 200, 200, { frame: "Shop" }), text]);
  await move(board, "Shop", 30, 20);
  expect(await at(board, "t")).toEqual([250, 340]);
  expect(await get(board, "t")).toMatchObject({ w: 100, frame: "Till" });
  await board.press("Escape");
  await board.click(...(await onPage(board, 260, 355)));
  expect(await board.selection()).toEqual(["t"]);
  // The side of its frame, 4 pixels outside the text, beside its first line.
  await drag(board, [[354, 355], [704, 355]]);
  expect((await get(board, "t")).w).toBeCloseTo(450, 0);
  expect(await home(board, "t")).toBe("Shop");
  await move(board, "Till", 0, -40);
  expect(await at(board, "t")).toEqual([250, 340]);
});

// --- commands ----------------------------------------------------------------------------------

test("Rename an inner frame; The items of an inner frame: only the inspector offers it", async ({ board }) => {
  await open(board, nested());
  await pick(board, "Till");
  await board.press("Enter");
  await expect(board.page.getByRole("textbox", { name: "Frame name" })).toHaveCount(0);
  const items = await openMore(board);
  expect(items).toContain("Remove frame");
  expect(items).not.toContain("Rename");
  await board.press("Escape");
  const name = board.inspector().getByRole("textbox", { name: "Name" });
  await expect(name).toHaveValue("Till");
  await name.fill("Counter");
  await name.press("Enter");
  await expect.poll(async () => (await get(board, "Till")).name).toBe("Counter");
  expect(await title(board, "Till")).toBe(false);
});

test("Delete a frame with a frame in it: all three go, and come back with Ctrl+Z", async ({ board }) => {
  await open(board, nested());
  await pick(board, "Shop");
  await board.press("Delete");
  expect(await board.objects()).toEqual([]);
  await board.press("Control+z");
  expect(await board.ids()).toEqual(["Shop", "Till", "n"]);
  expect([await home(board, "Till"), await home(board, "n")]).toEqual(["Shop", "Till"]);
});

test("Remove an inner frame: the note is in the outer one and moves along", async ({ board }) => {
  await open(board, nested());
  await pick(board, "Till");
  await board.press("Control+Shift+g");
  expect(await board.ids()).toEqual(["Shop", "n"]);
  await move(board, "Shop", 30, 20);
  expect(await at(board, "n")).toEqual([280, 370]);
});

test("Duplicate a frame with a frame in it: the copies hold each other", async ({ board }) => {
  await open(board, nested());
  await pick(board, "Shop");
  await board.press("Control+d");
  const copies = (await board.objects()).filter((o) => !["Shop", "Till", "n"].includes(o.id)) as Boxed[];
  expect(copies).toHaveLength(3);
  const [shop, till, n] = ["Shop", "Till", undefined].map((name) => copies.find((o) => o.name === name)!);
  expect([shop.frame, till.frame, n.frame]).toEqual([undefined, shop.id, till.id]);
  const before = [await at(board, till.id), await at(board, n.id)];
  await drag(board, [[shop.x, shop.y + shop.h - 5], [shop.x + 20, shop.y + shop.h + 25]]);
  expect([await at(board, till.id), await at(board, n.id)]).toEqual(before.map(([x, y]) => [x + 20, y + 30]));
  expect([await at(board, "Shop"), await at(board, "Till"), await at(board, "n")]).toEqual([[100, 200], [200, 300], [250, 350]]);
});

test("Save and open a frame in a frame: the inner one still moves along", async ({ board }) => {
  await open(board, nested());
  const { data } = await save(board);
  expect(data.malzeit).toBeGreaterThanOrEqual(19);
  await board.menu("New board");
  await board.page.getByRole("dialog").getByRole("button", { name: "New board" }).click();
  await expect.poll(async () => (await board.objects()).length).toBe(0);
  await openFile(board, "again.malzeit", JSON.stringify(data));
  await move(board, "Shop", 30, 20);
  expect([await at(board, "Till"), await at(board, "n")]).toEqual([[230, 320], [280, 370]]);
});

test("Export an inner frame: with what is in it and without its title", async ({ board }) => {
  await open(board, [...nested(), box("b", 260, 460, 60, 30, { frame: "Till", text: "Coins" })]);
  await pick(board, "Till");
  const inner = await svg(board);
  expect(inner).toContain("Coins");
  expect(inner).not.toContain("Till");
  await board.press("Escape");
  await pick(board, "Shop");
  const outer = await svg(board);
  expect(outer).toContain("Shop");
  expect(outer).not.toContain("Till");
});

test("Arrow above an inner frame: its end does not stick there", async ({ board }) => {
  await open(board, nested());
  await board.press("a");
  // Without Ctrl, which keeps a name from catching an end.
  await board.drag([await onPage(board, 450, 250), await onPage(board, 212, 289)]);
  const arrow = (await board.objects()).find((o) => o.type === "connector")!;
  expect(arrow.end).toBeUndefined();
});

// --- the drawing order -------------------------------------------------------------------------

/** "Shop" with a note, and a red rectangle over both. */
const covered = () => [frame("Shop", 200, 250, 300, 300), note("n", 250, 300, { frame: "Shop" }), box("r", 300, 320, 400, 60)];

test("Bring a frame to the front: with the note in it, over the rectangle", async ({ board }) => {
  await open(board, covered());
  expect([await color(board, 320, 350), await color(board, 420, 350)]).toEqual([RED, RED]);
  await pick(board, "Shop");
  await board.press("PageUp");
  expect([await color(board, 320, 350), await color(board, 420, 350), await color(board, 600, 350)]).toEqual([YELLOW, WHITE, RED]);
  await board.press("Control+z");
  expect([await color(board, 320, 350), await color(board, 420, 350)]).toEqual([RED, RED]);
});

test("Send an object behind a frame: it is seen and picked only where it sticks out", async ({ board }) => {
  await open(board, covered());
  await board.press("v");
  await board.click(...(await onPage(board, 600, 350)));
  expect(await board.selection()).toEqual(["r"]);
  await board.press("PageDown");
  expect([await color(board, 420, 350), await color(board, 600, 350)]).toEqual([WHITE, RED]);
  await board.press("Escape");
  await board.click(...(await onPage(board, 420, 350)));
  expect(await board.selection()).toEqual([]);
  await board.click(...(await onPage(board, 600, 350)));
  expect(await board.selection()).toEqual(["r"]);
});

/** "Shop" from (200, 250) to (500, 550) before a note, a text and a rectangle that it hides and one that
 * sticks out on its right; a note in it is in front. */
const hiding = () => [
  box("hidden", 230, 280, 60, 60, { order: UNDER }),
  note("low", 230, 420, { order: UNDER, text: "low" }),
  { id: "words", type: "text", x: 400, y: 500, text: "words", size: 20, color: "#1e1e1e", order: UNDER },
  box("half", 450, 300, 100, 60, { order: UNDER }),
  frame("Shop", 200, 250, 300, 300),
  note("n", 340, 400, { frame: "Shop", w: 60, h: 60 }),
];

test("A box over what a frame hides: it picks what is in the frame and what sticks out, and Delete leaves the rest", async ({ board }) => {
  await open(board, hiding());
  await board.press("v");
  await drag(board, [[215, 265], [310, 350]]);
  expect(await board.selection()).toEqual([]);
  await drag(board, [[210, 260], [580, 540]]);
  expect(await board.selection()).toEqual(["half", "n"]);
  await board.press("Delete");
  expect((await board.ids()).sort()).toEqual(["Shop", "hidden", "low", "words"]);
});

test("A lasso over what a frame hides: it picks what is in the frame and what sticks out", async ({ board }) => {
  await open(board, hiding());
  await board.press("v");
  await board.page.keyboard.down("Alt");
  await drag(board, [[210, 260], [580, 260], [580, 540], [210, 540]]);
  await board.page.keyboard.up("Alt");
  expect(await board.selection()).toEqual(["half", "n"]);
});

test("Write over what a frame hides: the note and the text tool add a new one", async ({ board, page }) => {
  await open(board, hiding());
  await board.press("n");
  await board.click(...(await onPage(board, 260, 500)));
  await page.keyboard.type("new");
  await board.press("Escape");
  await board.press("t");
  await board.click(...(await onPage(board, 410, 512)));
  await page.keyboard.type("more");
  await board.press("Escape");
  const written = (await board.objects()).filter((o) => o.type === "note" || o.type === "text").map((o) => o.text);
  expect(written.sort()).toEqual(["", "low", "more", "new", "words"]);
});

test("Drag out of an ordered frame: the note lies in front of it, already while it is dragged", async ({ board }) => {
  await open(board, covered());
  await pick(board, "Shop");
  await board.press("PageUp");
  await board.press("Escape");
  await board.page.keyboard.down("Control");
  await board.page.mouse.move(...(await onPage(board, 300, 350)));
  await board.page.mouse.down();
  await board.page.mouse.move(...(await onPage(board, 520, 500)), { steps: 5 });
  await expect.poll(() => color(board, 485, 500)).toBe(YELLOW);
  await board.page.mouse.up();
  await board.page.keyboard.up("Control");
  await board.frame();
  expect(await home(board, "n")).toBeUndefined();
  expect(await color(board, 485, 500)).toBe(YELLOW);
});

test("Order an inner frame: it covers the rectangle beside it, and both stay before the outer one", async ({ board }) => {
  await open(board, [frame("Shop", 100, 200, 500, 400), frame("Till", 200, 300, 200, 200, { frame: "Shop" }), box("r", 300, 340, 200, 60, { frame: "Shop" })]);
  expect(await color(board, 350, 370)).toBe(RED);
  await pick(board, "Till");
  await board.press("PageUp");
  expect([await color(board, 350, 370), await color(board, 450, 370)]).toEqual([WHITE, RED]);
});
