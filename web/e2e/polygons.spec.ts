// Polygons: drawing one click by click and turning a shape into one (shape-tools), its corners
// (move-and-resize, selection, undo-history), its text (shape-text), and where it goes: to the end of an
// arrow (connect-from-dots), into Mermaid (shapes-to-mermaid), a file (board-files) and an SVG
// (board-export). tests/polygon.test.ts has the details.
import { readFile } from "node:fs/promises";
import { openFile, save } from "./files";
import { Board, expect, test, type BoardObject } from "./fixtures";

type Polygon = BoardObject & { x: number; y: number; w: number; h: number; corners: [number, number][] };
type Places = [number, number][];

const TRIANGLE: Places = [[300, 500], [400, 300], [500, 500]];

/** Sets a corner at each of `places` with the polygon chosen. */
async function clicks(board: Board, places: Places): Promise<void> {
  for (const [x, y] of places) await board.click(x, y);
}

/** Draws a polygon with its corners at `places`. */
async function polygon(board: Board, places: Places): Promise<void> {
  await board.chooseShape("Polygon");
  await clicks(board, places);
  await board.press("Enter");
}

/** Draws one and selects it by its first side. */
async function selected(board: Board, places: Places): Promise<void> {
  await polygon(board, places);
  await board.press("v");
  const [[ax, ay], [bx, by]] = places;
  await board.click(ax + (bx - ax) / 4, ay + (by - ay) / 4);
  expect(await board.selection()).toHaveLength(1);
}

/** Where the corners of the object `i` are. */
async function corners(board: Board, i = 0): Promise<Places> {
  const o = (await board.objects())[i] as Polygon;
  return o.corners.map(([fx, fy]) => [Math.round(o.x + fx * o.w), Math.round(o.y + fy * o.h)]);
}

test.describe("with a new browser's tool", () => {
  test.use({ keepTool: false });

  test("Set the corners by clicks: the first corner closes the triangle, which is selected", async ({ board }) => {
    await board.chooseShape("Polygon");
    await clicks(board, TRIANGLE);
    expect(await board.objects()).toHaveLength(0);
    await board.click(302, 498);
    expect((await board.objects())[0]).toMatchObject({ type: "shape", shape: "polygon", x: 300, y: 300, w: 200, h: 200 });
    expect(await corners(board)).toEqual(TRIANGLE);
    expect(await board.selection()).toHaveLength(1);
    expect(await board.tool()).toBe("Select");
    for (const [x, y] of [[350, 400], [450, 400], [400, 500]]) expect(await board.ink(x, y, 2)).toBeGreaterThan(50);
  });

  test("Close with a double-click: the third corner is there, and nothing is open or taken off", async ({ board, page }) => {
    await board.chooseShape("Polygon");
    await clicks(board, TRIANGLE.slice(0, 2));
    await page.mouse.dblclick(500, 500);
    await board.frame();
    expect(await corners(board)).toEqual(TRIANGLE);
    await expect(page.getByRole("textbox", { name: "Shape text" })).toHaveCount(0);
  });

  test("a double-click on the first corner closes a polygon of four and keeps them all", { tag: "@regression" }, async ({ board, page }) => {
    await board.chooseShape("Polygon");
    const four: Places = [...TRIANGLE, [400, 600]];
    await clicks(board, four);
    await page.mouse.dblclick(300, 500);
    await board.frame();
    expect(await corners(board)).toEqual(four);
  });
});

test("Close with Enter: a polygon with the four corners, also with the row's button focused", async ({ board }) => {
  const four: Places = [[300, 300], [500, 340], [480, 500], [320, 460]];
  await polygon(board, four);
  expect(await corners(board)).toEqual(four);
  expect(await board.objects()).toHaveLength(1);
});

test("The outline while drawing: it goes to the pointer and back, before anything is on the board", async ({ board, page }) => {
  await board.chooseShape("Polygon");
  await clicks(board, TRIANGLE.slice(0, 2));
  await page.mouse.move(500, 500);
  await board.frame();
  expect(await board.ink(450, 400, 2)).toBeGreaterThan(50);
  expect(await board.ink(400, 500, 2)).toBeGreaterThan(50);
  await page.mouse.move(600, 420);
  await board.frame();
  expect(await board.ink(500, 360, 2)).toBeGreaterThan(50);
  expect(await board.ink(400, 500, 2)).toBe(0);
  expect(await board.objects()).toHaveLength(0);
});

test("A side at 45°: with Shift 200 across and 12 down is horizontal", async ({ board, page }) => {
  await board.chooseShape("Polygon");
  await board.click(300, 400);
  await page.keyboard.down("Shift");
  await board.click(500, 412);
  await page.keyboard.up("Shift");
  await board.click(400, 550);
  await board.press("Enter");
  const [a, b] = await corners(board);
  expect(b[1]).toBe(a[1]);
  expect(b[0]).toBeGreaterThan(498);
});

test("Take back the last corner: Backspace and Ctrl+Z each take one, and leave the rectangle", async ({ board }) => {
  await board.press("r");
  await board.drag([[600, 300], [700, 400]]);
  await board.chooseShape("Polygon");
  await clicks(board, [[300, 300], [500, 300], [500, 400], [400, 450]]);
  await board.press("Backspace");
  await board.press("Control+z");
  await board.click(350, 500);
  await board.press("Enter");
  expect(await board.objects()).toHaveLength(2);
  expect(await corners(board, 1)).toEqual([[300, 300], [500, 300], [350, 500]]);
});

test("Give a polygon up: Escape leaves nothing, and the next clicks draw another", async ({ board }) => {
  await board.chooseShape("Polygon");
  await clicks(board, TRIANGLE);
  await board.press("Escape");
  await board.press("Enter");
  expect(await board.objects()).toHaveLength(0);
  const next: Places = [[600, 300], [700, 300], [650, 400]];
  await clicks(board, next);
  await board.press("Enter");
  expect(await corners(board)).toEqual(next);
});

test("Too few corners: Enter waits for a third one", async ({ board }) => {
  await board.chooseShape("Polygon");
  await clicks(board, TRIANGLE.slice(0, 2));
  await board.press("Enter");
  expect(await board.objects()).toHaveLength(0);
  await board.click(500, 500);
  await board.press("Enter");
  expect(await corners(board)).toEqual(TRIANGLE);
});

test("A diamond becomes a polygon: with its corners, which have handles", async ({ board }) => {
  await board.chooseShape("Diamond");
  await board.drag([[300, 300], [500, 500]]);
  await board.press("v");
  await board.click(350, 350);
  await board.inspector().getByRole("group", { name: "More shapes" }).getByRole("button", { name: "Polygon", exact: true }).click();
  await board.frame();
  const tips: Places = [[400, 300], [500, 400], [400, 500], [300, 400]];
  expect(await corners(board)).toEqual(tips);
  for (const [x, y] of tips) expect(await board.selectionPixels(x, y, 8), `${x}, ${y}`).toBeGreaterThan(8);
});

test("An ellipse becomes a polygon: a pentagon in its box, and then a rectangle", async ({ board }) => {
  await board.chooseShape("Ellipse");
  await board.drag([[300, 300], [500, 400]]);
  await board.press("v");
  await board.click(400, 300);
  const pick = (name: string) => board.inspector().getByRole("button", { name, exact: true }).click();
  await pick("Polygon");
  const [o] = (await board.objects()) as Polygon[];
  expect(o).toMatchObject({ shape: "polygon", x: 300, y: 300, w: 200, h: 100 });
  expect(o.corners).toHaveLength(5);
  await pick("Rectangle");
  const [rect] = await board.objects();
  expect(rect).toMatchObject({ shape: "rect", x: 300, y: 300, w: 200, h: 100 });
  expect(rect).not.toHaveProperty("corners");
});

test("Move a corner out of the box: the box fits, and the others stay", async ({ board }) => {
  await selected(board, TRIANGLE);
  await board.drag([[500, 500], [600, 560]]);
  expect((await board.objects())[0]).toMatchObject({ x: 300, y: 300, w: 300, h: 260 });
  expect(await corners(board)).toEqual([[300, 500], [400, 300], [600, 560]]);
});

test("Add a corner; Undo a corner: from the middle of the lower side, and two Ctrl+Z take all back", async ({ board }) => {
  await selected(board, TRIANGLE);
  await board.drag([[400, 500], [400, 580]]);
  expect(await corners(board)).toEqual([...TRIANGLE, [400, 580]]);
  await board.press("Control+z");
  expect(await corners(board)).toEqual(TRIANGLE);
  await board.press("Control+z");
  expect(await board.objects()).toHaveLength(0);
});

test("Remove a corner; Three corners stay: a double-click takes one of four and none of three", async ({ board, page }) => {
  await selected(board, [...TRIANGLE, [400, 600]]);
  await page.mouse.dblclick(400, 600);
  await board.frame();
  expect(await corners(board)).toEqual(TRIANGLE);
  await page.mouse.dblclick(400, 300);
  await board.frame();
  expect(await corners(board)).toEqual(TRIANGLE);
  await expect(page.getByRole("textbox", { name: "Shape text" })).toHaveCount(0);
});

test("Resize a polygon: the frame's handle makes it twice as wide", async ({ board }) => {
  await selected(board, TRIANGLE);
  await board.drag([[512, 512], [712, 512]]);
  expect(await corners(board)).toEqual([[300, 500], [500, 300], [700, 500]]);
});

test("An arrow at a corner that moves away: it still sticks, on the new outline", async ({ board }) => {
  await polygon(board, [[300, 300], [500, 300], [500, 500], [300, 500]]);
  await board.press("a");
  await board.drag([[700, 350], [600, 350], [500, 350]]);
  await board.press("v");
  await board.click(300, 350);
  await board.drag([[500, 300], [400, 300]]);
  const [shape, arrow] = (await board.objects()) as (Polygon & { x2: number; y2: number; end: { id: string } })[];
  expect(arrow.end.id).toBe(shape.id);
  // The side runs from (400, 300) to (500, 500) now.
  expect(arrow.x2).toBeLessThan(499);
  expect((arrow.y2 - 300) / 2 + 400).toBeCloseTo(arrow.x2, 1);
});

test("A polygon selected: handles on its corners and sides, clear of the frame's", async ({ board }) => {
  await selected(board, [[300, 300], [500, 300], [500, 500], [300, 500]]);
  for (const [x, y] of [[300, 300], [500, 300], [500, 500], [300, 500]]) expect(await board.selectionPixels(x, y, 7), `corner ${x}, ${y}`).toBeGreaterThan(8);
  for (const [x, y] of [[400, 300], [500, 400], [400, 500], [300, 400]]) expect(await board.selectionPixels(x, y, 6), `side ${x}, ${y}`).toBeGreaterThan(8);
  for (const [x, y] of [[288, 288], [512, 288], [512, 512], [288, 512]]) expect(await board.selectionPixels(x, y, 5), `frame ${x}, ${y}`).toBeGreaterThan(8);
});

test("Handles on a short side: the long sides have one in their middle, the short one none", async ({ board }) => {
  await selected(board, [[300, 300], [500, 300], [500, 320]]);
  expect(await board.selectionPixels(400, 300, 6)).toBeGreaterThan(8);
  expect(await board.selectionPixels(400, 310, 6)).toBeGreaterThan(8);
  expect(await board.selectionPixels(500, 310, 3)).toBe(0);
});

/** Writes `text` into the polygon with its corners at `places`. */
async function write(board: Board, places: Places, text: string): Promise<void> {
  await selected(board, places);
  await board.press("Enter");
  await board.page.keyboard.type(text);
  await board.press("Escape");
  await board.press("Escape");
}

test("Text in an L: it is in the foot and touches no side", async ({ board }) => {
  await write(board, [[300, 300], [350, 300], [350, 420], [600, 420], [600, 560], [300, 560]], "check the address and pack the order");
  expect(await board.darkPixels(450, 490, 50)).toBeGreaterThan(200);
  expect(await board.darkPixels(325, 350, 20)).toBe(0);
  for (const x of [308, 592]) for (const y of [440, 470, 500, 530]) expect(await board.ink(x, y, 3), `${x}, ${y}`).toBe(0);
});

test("A polygon without room: the text is in the middle of its box", async ({ board }) => {
  await write(board, [[300, 300], [312, 300], [600, 560], [588, 560]], "API");
  // Beside the strip, which goes through the middle.
  expect(await board.darkPixels(435, 430, 8)).toBeGreaterThan(10);
  expect(await board.darkPixels(465, 430, 6)).toBeGreaterThan(10);
});

test("Pick the polygon at the end: a pentagon as large as the rectangle, with the arrow at it", async ({ board, page }) => {
  await board.press("r");
  await board.drag([[200, 300], [300, 380]]);
  await board.press("v");
  await board.click(200, 320);
  await board.drag([[318, 340], [450, 340], [560, 340]]);
  await page.getByRole("menu", { name: "Add at the end" }).getByRole("menuitem", { name: "Polygon" }).click();
  await board.press("Escape");
  const objects = (await board.objects()) as Polygon[];
  const made = objects.find((o) => o.shape === "polygon")!;
  expect(made).toMatchObject({ w: 100, h: 80 });
  expect(made.corners).toHaveLength(5);
  expect(objects.find((o) => o.type === "connector")).toMatchObject({ end: { id: made.id } });
});

test("A polygon becomes a box: in Mermaid it is a rectangle with an arrow to the diamond", async ({ board }) => {
  const look = { type: "shape", y: 300, w: 140, h: 80, color: "#1e1e1e", width: 3 };
  const yard = { ...look, id: "a", shape: "polygon", x: 200, text: "Yard", corners: [[0, 0], [1, 0.3], [1, 1], [0, 0.8]] };
  const open = { ...look, id: "b", shape: "diamond", x: 460, text: "Open?" };
  const arrow = { id: "c", type: "connector", x1: 340, y1: 340, x2: 460, y2: 340, start: { id: "a", fx: 1, fy: 0.5 }, end: { id: "b", fx: 0, fy: 0.5 }, color: "#1e1e1e", width: 3, endHead: "arrow" };
  await openFile(board, "yard.malzeit", JSON.stringify({ malzeit: 19, objects: [yard, open, arrow] }));
  await board.press("Control+a");
  await board.quickBar().getByRole("button", { name: "More", exact: true }).click();
  await board.page.getByRole("menuitem", { name: "Convert to Mermaid" }).click();
  await expect.poll(async () => (await board.objects()).length).toBe(4);
  const { source } = (await board.objects())[3] as BoardObject & { source: string };
  expect(source).toMatch(/yard\["?Yard"?\]/);
  expect(source).toMatch(/\{"?Open\?"?\}/);
  expect(source).toContain("-->");
});

test("A polygon comes back: a file has its corners, fill and text", async ({ board, browser, baseURL }) => {
  await board.press("r");
  await board.style("Light blue").click();
  await write(board, [[300, 300], [520, 330], [480, 520], [320, 480]], "Yard");
  const objects = await board.objects();
  expect(objects[0]).toMatchObject({ shape: "polygon", fill: "#d0ebff", text: "Yard" });
  const { name, data } = await save(board);
  expect(data.objects).toEqual(objects);
  expect(data.malzeit).toBeGreaterThanOrEqual(19);
  const context = await browser.newContext({ baseURL: baseURL! });
  const other = new Board(await context.newPage());
  await other.page.goto("/?test");
  await openFile(other, name, JSON.stringify(data));
  expect(await other.objects()).toEqual(objects);
  await context.close();
});

test("A star that crosses itself: its points are filled and its middle is empty, also in the SVG", async ({ board, page, context }) => {
  await board.press("r");
  await board.style("Light blue").click();
  await polygon(board, [[400, 300], [462, 490], [300, 373], [500, 373], [338, 490]]);
  expect(await board.colorAt(400, 335)).toBe("#d0ebff");
  expect(await board.ink(400, 410, 5)).toBe(0);
  // The middle is not hit, a point is.
  await board.press("v");
  await board.click(400, 410);
  expect(await board.selection()).toHaveLength(0);
  await board.click(400, 335);
  expect(await board.selection()).toHaveLength(1);

  await board.press("Control+Shift+E");
  const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("dialog", { name: "Export" }).getByRole("button", { name: "Download SVG" }).click()]);
  const svg = await readFile((await file.path())!, "utf8");
  const empty = await context.newPage();
  // The colours in the picture, from its middle: 200 by 190 with 24 around it.
  const colours = await empty.evaluate(async (text) => {
    const image = new Image();
    image.src = URL.createObjectURL(new Blob([text], { type: "image/svg+xml" }));
    await image.decode();
    const canvas = document.createElement("canvas");
    [canvas.width, canvas.height] = [image.width, image.height];
    const c = canvas.getContext("2d")!;
    c.drawImage(image, 0, 0);
    return [[124, 59], [124, 134]].map(([x, y]) => [...c.getImageData(x, y, 1, 1).data].slice(0, 3));
  }, svg);
  await empty.close();
  expect(colours).toEqual([[0xd0, 0xeb, 0xff], [255, 255, 255]]);
});

test.describe("in frames in frames", () => {
  const frame = (id: string, x: number, y: number, w: number, h: number, more: object = {}) => ({ id, type: "frame", x, y, w, h, name: id, ...more });
  const SHOP = frame("Shop", 200, 200, 600, 400);
  const TILL = frame("Till", 300, 300, 200, 200, { frame: "Shop" });
  const open = async (board: Board, objects: object[]) => {
    await openFile(board, "frames.malzeit", JSON.stringify({ malzeit: 19, objects }));
    await expect.poll(async () => (await board.objects()).length).toBe(objects.length);
    // Where the board's units are on the page.
    const { x, y } = await board.view();
    return (places: Places): Places => places.map(([px, py]) => [px - x, py - y]);
  };
  const find = async (board: Board, id?: string) => (await board.objects()).find((o) => (id ? o.id === id : o.shape === "polygon")) as Polygon & { frame?: string };

  test("a polygon belongs to the inner frame it is drawn in, and a corner dragged far enough takes it to the outer one", { tag: "@regression" }, async ({ board }) => {
    const on = await open(board, [SHOP, TILL]);
    await polygon(board, on([[340, 460], [400, 340], [460, 460]]));
    const drawn = await find(board);
    expect(drawn.frame).toBe("Till");
    await board.press("v");
    await board.click(...on([[370, 400]])[0]);
    expect(await board.selection()).toEqual([drawn.id]);
    await board.drag(on([[460, 460], [600, 470], [740, 460]]));
    expect(await find(board)).toMatchObject({ w: 400, frame: "Shop" });
    // The corner and the frame are one step.
    await board.press("Control+z");
    expect(await find(board)).toEqual(drawn);
  });

  test("a polygon two frames deep moves with the outer frame", { tag: "@regression" }, async ({ board }) => {
    const deep = { id: "p", type: "shape", shape: "polygon", x: 340, y: 340, w: 120, h: 120, color: "#1e1e1e", width: 3, corners: [[0.5, 0], [1, 1], [0, 1]], frame: "Till" };
    const on = await open(board, [SHOP, TILL, deep]);
    await board.press("v");
    await board.drag(on([[200, 560], [230, 580], [260, 600]]));
    const [shop, p] = [await find(board, "Shop"), await find(board, "p")];
    expect(shop.x).not.toBe(200);
    expect([p.x - shop.x, p.y - shop.y, p.corners]).toEqual([140, 140, deep.corners]);
  });

  test("a frame brought to the front hides a polygon, also from clicks, and the notch of one lets them through", { tag: "@regression" }, async ({ board }) => {
    const L = { id: "p", type: "shape", shape: "polygon", x: 300, y: 300, w: 200, h: 200, color: "#1e1e1e", width: 3, fill: "#ffc9c9", corners: [[0, 0], [0.25, 0], [0.25, 0.5], [1, 0.5], [1, 1], [0, 1]] };
    const under = { id: "r", type: "shape", shape: "rect", x: 420, y: 320, w: 60, h: 60, color: "#1e1e1e", width: 3, fill: "#d0ebff" };
    const on = await open(board, [under, L, frame("Front", 280, 420, 100, 100, { layer: true })]);
    const [notch, foot, hidden] = on([[450, 350], [450, 450], [330, 450]]);
    expect(await board.colorAt(...notch)).toBe("#d0ebff");
    expect(await board.colorAt(...foot)).toBe("#ffc9c9");
    expect(await board.colorAt(...hidden)).toBe("#ffffff");
    await board.press("v");
    await board.click(...notch);
    expect(await board.selection()).toEqual(["r"]);
    await board.click(...foot);
    expect(await board.selection()).toEqual(["p"]);
    await board.press("Escape");
    await board.click(...hidden);
    expect(await board.selection()).not.toContain("p");
  });

  test("a polygon in a frame in a frame is a box in a subgraph in a subgraph", { tag: "@regression" }, async ({ board, page }) => {
    await open(board, [SHOP, TILL, { id: "p", type: "shape", shape: "polygon", x: 340, y: 340, w: 120, h: 120, color: "#1e1e1e", width: 3, text: "Yard", corners: [[0.5, 0], [1, 1], [0, 1]], frame: "Till" }]);
    await board.press("Control+a");
    await board.quickBar().getByRole("button", { name: "More", exact: true }).click();
    await page.getByRole("menuitem", { name: "Convert to Mermaid" }).click();
    await expect.poll(async () => (await board.objects()).length).toBe(4);
    const source = String((await board.objects()).find((o) => o.type === "mermaid")!.source);
    expect(source).toMatch(/subgraph[^\n]*Shop[^\n]*\n\s*subgraph[^\n]*Till[^\n]*\n\s*yard\["?Yard"?\]\n\s*end\n\s*end/);
  });
});
