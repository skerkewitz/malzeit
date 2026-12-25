// The further shapes of a flowchart: shape-tools ("More shapes"), their text (shape-text) and their
// place in a file (board-files).
import { Board, expect, test } from "./fixtures";
import { openFile, save } from "./files";

const SHAPES = [
  ["Hexagon", "hexagon"],
  ["Parallelogram right", "parallelogram-right"],
  ["Parallelogram left", "parallelogram-left"],
  ["Trapezoid", "trapezoid"],
  ["Trapezoid upside down", "trapezoid-down"],
  ["Double-sided box", "double-box"],
  ["Double circle", "double-circle"],
  ["Notched flag", "flag"],
] as const;

/** Draws all eight in two rows below the tool option bar, 160 by 120, the double circle 120 by 120. */
async function drawAll(board: Board): Promise<void> {
  for (const [i, [name, kind]] of SHAPES.entries()) {
    const [x, y] = [40 + (i % 4) * 210, 280 + Math.floor(i / 4) * 180];
    await board.chooseShape(name);
    await board.drag([[x, y], [x + (kind === "double-circle" ? 120 : 160), y + 120]]);
  }
}

test("Draw each further shape: it fills the box in the chosen colour, and the inspector shows it", async ({ board }) => {
  await board.press("r");
  await (await board.style("Red")).click();
  await drawAll(board);
  const drawn = await board.objects();
  expect(drawn).toHaveLength(8);
  await board.press("v");
  for (const [i, [name, kind]] of SHAPES.entries()) {
    const [x, y] = [40 + (i % 4) * 210, 280 + Math.floor(i / 4) * 180];
    const w = kind === "double-circle" ? 120 : 160;
    expect(drawn[i]).toMatchObject({ type: "shape", shape: kind, x, y, w, h: 120, color: "#e03131" });
    expect(drawn[i]).not.toHaveProperty("meaning");
    // The middle of the upper edge is on every outline.
    expect(await board.ink(x + w / 2, y)).toBeGreaterThan(100);
    // The popup lies over the last ones of a row.
    await board.closePopup();
    await board.click(x + w / 2, y);
    await expect(await board.setting("button", name)).toHaveAttribute("aria-pressed", "true");
  }
});

test("An arrow to a sloped side: it ends on the side of a parallelogram and not at its box", async ({ board }) => {
  await board.chooseShape("Parallelogram right");
  await board.drag([[200, 300], [440, 420]]);
  await board.press("a");
  // The right side leans from (440, 300) to (410, 420): its middle is at 425.
  await board.drag([[700, 360], [500, 360], [429, 360]]);
  const [shape, arrow] = await board.objects();
  expect(arrow).toMatchObject({ end: { id: shape.id }, x2: 425, y2: 360 });
});

test("A double circle has equal sides: 120 by 80 dragged gives 120 by 120", async ({ board }) => {
  await board.chooseShape("Double circle");
  await board.drag([[300, 300], [420, 380]]);
  expect((await board.objects())[0]).toMatchObject({ shape: "double-circle", w: 120, h: 120, keepRatio: true });
});

test("The tooltip of the hexagon: it is often a preparation", async ({ board }) => {
  await board.press("r");
  const hexagon = board.toolRow("Shapes").getByRole("button", { name: "Hexagon", exact: true });
  expect(await board.tip(hexagon)).toBe("Hexagon In a flowchart often a preparation");
});

test("Text beside the inner lines: it wraps between the lines of a double-sided box", async ({ board, page }) => {
  await board.chooseShape("Double-sided box");
  await board.drag([[300, 300], [500, 460]]);
  await board.press("v");
  await page.mouse.dblclick(400, 380);
  await page.keyboard.type("check the address and pack the order");
  await board.press("Escape");
  await board.press("Escape");
  // The inner lines are at 320 and 480; the text keeps 8 from them.
  expect(await board.darkPixels(400, 380, 60)).toBeGreaterThan(200);
  for (const x of [325, 475]) for (const y of [340, 360, 380, 400, 420]) expect(await board.ink(x, y, 2), `${x}, ${y}`).toBe(0);
});

test("Further shapes come back: a file with the eight opens with the same shapes", async ({ board, browser, baseURL }) => {
  await board.press("r");
  await (await board.style("Light blue")).click();
  await drawAll(board);
  const objects = await board.objects();
  const { name, data } = await save(board);
  expect(data.objects).toEqual(objects);
  const context = await browser.newContext({ baseURL: baseURL! });
  const other = new Board(await context.newPage());
  await other.page.goto("/?test");
  await openFile(other, name, JSON.stringify(data));
  expect(await other.objects()).toEqual(objects);
  await context.close();
});
