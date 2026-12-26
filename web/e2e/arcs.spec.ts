// Arcs, rings and pie pieces: "Draw an arc", "Fill an arc" and "Turn a shape into an arc" in shape-tools, and what the
// other specs say of them. The rules without a browser are in tests/arc.test.ts, and people in a room in arcs-room.spec.ts.
import { readFile } from "node:fs/promises";
import { openFile, save } from "./files";
import { type Board, type BoardObject, expect, test } from "./fixtures";

const [BLUE, RED, BLACK] = ["#d0ebff", "#e03131", "#1e1e1e"];
/** An arc in the box from (300, 300) to (500, 500), with its middle at (400, 400). */
const arc = (more: object = {}) => ({ id: "s", type: "shape", shape: "arc", x: 300, y: 300, w: 200, h: 200, color: RED, width: 12, ...more });
const quarter = (more: object = {}) => arc({ arcStart: 0, arcEnd: 90, ...more });

async function open(board: Board, ...objects: object[]): Promise<void> {
  await openFile(board, "b.malzeit", JSON.stringify({ malzeit: 20, objects }));
  await expect.poll(async () => (await board.objects()).length).toBe(objects.length);
  await board.press("v");
}

/** Where the board's (x, y) is on the page. */
async function at(board: Board, x: number, y: number): Promise<[number, number]> {
  const view = await board.view();
  return [(x - view.x) * view.zoom, (y - view.y) * view.zoom];
}
const click = async (board: Board, x: number, y: number) => board.click(...(await at(board, x, y)));
const get = async (board: Board, id = "s") => (await board.objects()).find((o) => o.id === id) as BoardObject | undefined;
const field = (board: Board, name: string) => board.setting("spinbutton", name);
async function type(board: Board, name: string, value: string): Promise<void> {
  await (await field(board, name)).fill(value);
  await board.page.keyboard.press("Enter");
}
/** The place at `degrees` on the arc's circle, `radius` from its middle. */
const on = (degrees: number, radius = 100): [number, number] => [400 + radius * Math.sin((degrees * Math.PI) / 180), 400 - radius * Math.cos((degrees * Math.PI) / 180)];
const drag = async (board: Board, from: [number, number], ...to: [number, number][]) => board.drag(await Promise.all([from, ...to].map((p) => at(board, ...p))));
const color = async (board: Board, x: number, y: number) => {
  await board.frame();
  return board.colorAt(...(await at(board, x, y)), 0);
};
/** With nothing selected, so that no handle is in the way. */
async function plain(board: Board): Promise<void> {
  await board.press("Escape");
  await board.page.mouse.move(...(await at(board, 700, 650)));
}

test("The range of a knob: an open line in the box that was dragged", async ({ board }) => {
  await board.chooseShape("Arc");
  await board.width(12);
  await board.drag([[300, 300], [500, 500]]);
  const [made] = await board.objects();
  expect(made).toMatchObject({ shape: "arc", w: 200, h: 200 });
  for (const name of ["arcStart", "arcEnd", "hole", "fill", "ends"]) expect(made).not.toHaveProperty(name);
  await plain(board);
  for (const d of [230, 270, 0, 90, 130]) expect(await board.ink(...on(d), 1), `${d}`).toBeGreaterThan(200);
  expect(await board.ink(...on(180), 4)).toBe(0);
});

test("A full ring: the end at the angle of the start", async ({ board }) => {
  await open(board, arc());
  await click(board, ...on(0));
  await type(board, "Arc end", "225");
  expect(await get(board)).toMatchObject({ arcEnd: 225 });
  await plain(board);
  for (const d of [0, 90, 180, 225, 270]) expect(await color(board, ...on(d)), `${d}`).toBe(RED);
});

test("A pie piece; A ring segment; The hole comes with the fill; No ends for a pie piece: fill and hole of a quarter", async ({ board }) => {
  await open(board, quarter());
  await click(board, ...on(45));
  await expect(await field(board, "Hole")).toHaveCount(0);
  const ends = await board.setting("group", "Line ends");
  await expect(ends).toBeVisible();
  await (await board.style("Light blue")).click();
  await expect(await field(board, "Hole")).toHaveValue("0");
  await expect(await board.setting("group", "Line ends")).toHaveCount(0);
  await plain(board);
  expect([await color(board, ...on(45, 30)), await color(board, ...on(45, 70)), await color(board, ...on(0, 50))]).toEqual([BLUE, BLUE, RED]);
  expect(await board.ink(...(await at(board, ...on(225, 50))), 2)).toBe(0);

  await click(board, ...on(45, 70));
  await type(board, "Hole", "50");
  expect(await get(board)).toMatchObject({ hole: 0.5 });
  await plain(board);
  expect(await color(board, ...on(45, 75))).toBe(BLUE);
  expect(await color(board, ...on(45, 50))).toBe(RED);
  expect(await board.ink(...(await at(board, ...on(45, 25))), 2)).toBe(0);
});

test("An ellipse becomes an arc: with the angles of a new one, each time", async ({ board }) => {
  await open(board, arc({ shape: "ellipse" }));
  await click(board, ...on(0));
  const pick = async (name: string) => (await board.setting("button", name)).click();
  await pick("Arc");
  await type(board, "Arc end", "10");
  expect(await get(board)).toEqual(arc({ arcEnd: 10 }));
  await pick("Ellipse");
  expect(await get(board)).toEqual(arc({ shape: "ellipse" }));
  await pick("Arc");
  expect(await get(board)).toEqual(arc());
});

test("Turn a gauge up; Undo an arc's end: the handle at the end follows the pointer, as one change", async ({ board }) => {
  await open(board, arc({ arcEnd: 0 }));
  await click(board, ...on(300));
  await drag(board, on(0), on(40, 150), on(70, 60), [560, 400]);
  expect(await get(board)).toEqual(arc({ arcEnd: 90 }));
  await board.press("Control+z");
  expect(await get(board)).toEqual(arc({ arcEnd: 0 }));
});

test("The angles follow the end of an arc: and its start, before the release, and Escape brings the old one back", async ({ board, page }) => {
  await open(board, quarter());
  await click(board, ...on(45));
  await page.mouse.move(...(await at(board, ...on(90))));
  await page.mouse.down();
  const row = board.inspectorRow("Arc");
  for (const to of [200, 120]) {
    await page.mouse.move(...(await at(board, ...on(to))), { steps: 4 });
    await expect(row).toHaveAttribute("aria-label", `Arc: 0° to ${to}°`);
  }
  await board.press("Escape");
  await expect(row).toHaveAttribute("aria-label", "Arc: 0° to 90°");
  await page.mouse.up();
  await expect(await field(board, "Arc end")).toHaveValue("90");

  await page.mouse.move(...(await at(board, ...on(0))));
  await page.mouse.down();
  await page.mouse.move(...(await at(board, ...on(40))), { steps: 4 });
  await expect(row).toHaveAttribute("aria-label", "Arc: 40° to 90°");
  await page.mouse.up();
  await expect(await field(board, "Arc start")).toHaveValue("40");
  expect(await get(board)).toMatchObject({ arcStart: 40, arcEnd: 90 });
});

test("Steps of 15 degrees: Shift, which the hint bar names", async ({ board }) => {
  await open(board, arc({ arcEnd: 0 }));
  await click(board, ...on(300));
  const { mouse, keyboard } = board.page;
  await mouse.move(...(await at(board, ...on(0))));
  await mouse.down();
  await mouse.move(...(await at(board, ...on(50))), { steps: 4 });
  expect(await get(board)).toMatchObject({ arcEnd: 50 });
  await expect(board.page.getByText("steps of 15°")).toBeVisible();
  await keyboard.down("Shift");
  await mouse.move(...(await at(board, ...on(51))));
  await mouse.up();
  await keyboard.up("Shift");
  expect(await get(board)).toMatchObject({ arcEnd: 45 });
});

test("Open a full ring: a drag takes the end", async ({ board }) => {
  await open(board, arc({ arcStart: 90, arcEnd: 90 }));
  await click(board, ...on(0));
  await drag(board, on(90), on(60), on(0));
  expect(await get(board)).toMatchObject({ arcStart: 90, arcEnd: 0 });
});

test("Give the drag of an arc's end up: Escape brings it back", async ({ board }) => {
  await open(board, arc());
  await click(board, ...on(0));
  await board.page.mouse.move(...(await at(board, ...on(225))));
  await board.page.mouse.down();
  await board.page.mouse.move(...(await at(board, ...on(300))), { steps: 4 });
  expect(await get(board)).toMatchObject({ arcStart: 300 });
  await board.press("Escape");
  await board.page.mouse.up();
  expect(await get(board)).toEqual(arc());
  expect(await board.selection()).toEqual(["s"]);
});

test("An arc selected: handles at its ends, and none with a second object", async ({ board }) => {
  await open(board, arc(), arc({ id: "o", shape: "rect", x: 600 }));
  await click(board, ...on(0));
  await board.frame();
  const shown = async () => Promise.all([225, 135].map(async (d) => board.selectionPixels(...(await at(board, ...on(d))), 8)));
  for (const pixels of await shown()) expect(pixels).toBeGreaterThan(5);
  await board.press("Control+a");
  await board.frame();
  expect(await shown()).toEqual([0, 0]);
});

test("Click beside the pie piece: only the piece itself is hit, by the eraser too", async ({ board }) => {
  await open(board, quarter({ fill: BLUE }));
  await click(board, ...on(225, 50));
  expect(await board.selection()).toEqual([]);
  await click(board, ...on(45, 50));
  expect(await board.selection()).toEqual(["s"]);
  await board.press("e");
  await click(board, ...on(225, 50));
  expect(await board.objects()).toHaveLength(1);
  await click(board, ...on(45, 50));
  expect(await board.objects()).toHaveLength(0);
});

test("Click into a ring: the rectangle under its hole is selected", async ({ board }) => {
  await open(board, arc({ id: "r", shape: "rect", x: 350, y: 350, w: 100, h: 100, fill: BLUE }), arc({ arcStart: 0, arcEnd: 0, hole: 0.7, fill: BLUE }));
  await click(board, 400, 400);
  expect(await board.selection()).toEqual(["r"]);
});

test("An arrow to a gauge: the end follows the arc and comes back", async ({ board }) => {
  await open(board, arc({ width: 4 }));
  await board.press("a");
  await drag(board, [700, 400], [500, 400]);
  await board.press("v");
  const end = async () => {
    const line = (await board.objects()).find((o) => o.type === "connector")!;
    expect(line).toMatchObject({ end: { id: "s" } });
    return [Math.round(line.x2 as number), Math.round(line.y2 as number)];
  };
  expect(await end()).toEqual([500, 400]);
  await click(board, ...on(300));
  await type(board, "Arc end", "0");
  expect(await end()).toEqual([400, 300]);
  await type(board, "Arc end", "135");
  expect(await end()).toEqual([500, 400]);
});

test("An arrow from the open side: it starts at an end of the arc", async ({ board }) => {
  await open(board, arc({ width: 4 }));
  await click(board, ...on(0));
  await board.page.mouse.move(...(await at(board, 400, 500)));
  const box = (await board.selectionBox())!;
  const { mouse } = board.page;
  await mouse.move((box.x1 + box.x2) / 2, box.y2 + 6);
  await mouse.down();
  await mouse.move(...(await at(board, 400, 700)), { steps: 6 });
  await mouse.up();
  await board.press("Escape");
  const line = (await board.objects()).find((o) => o.type === "connector")!;
  expect(line).toMatchObject({ start: { id: "s" } });
  const [x, y] = [Math.round(line.x1 as number), Math.round(line.y1 as number)];
  expect([on(135).map(Math.round), on(225).map(Math.round)]).toContainEqual([x, y]);
});

test("A gauge with its value: None only with a fill", async ({ board }) => {
  await open(board, arc({ text: "42 %" }));
  await click(board, ...on(0));
  await expect(await board.style("Dashed")).toBeVisible();
  await expect(await board.style("No outline")).toHaveAttribute("aria-disabled", "true");
  await (await board.style("Light blue")).click();
  await (await board.style("No outline")).click();
  expect(await get(board)).toMatchObject({ outline: "none" });
  await (await board.style("No fill")).click();
  await plain(board);
  expect(await color(board, ...on(0))).toBe(RED);
});

test("The value of a gauge: a double-click in the middle writes it, and it stays there", async ({ board }) => {
  await open(board, arc());
  await click(board, ...on(0));
  await board.page.mouse.dblclick(...(await at(board, 400, 400)));
  await expect(board.textField()).toBeFocused();
  await board.page.keyboard.type("78 %");
  await board.press("Escape");
  expect(await get(board)).toMatchObject({ text: "78 %" });
  await type(board, "Arc end", "20");
  await plain(board);
  const [x, y] = await at(board, 400, 400);
  expect(await board.ink(x, y, 12)).toBeGreaterThan(50);
});

test("Type an angle: -90 is 270", async ({ board }) => {
  await open(board, arc());
  await click(board, ...on(0));
  await type(board, "Arc start", "-90");
  await expect(await field(board, "Arc start")).toHaveValue("270");
  expect(await get(board)).toEqual(arc({ arcStart: 270 }));
});

test("Arcs that differ: Mixed, and one end for both", async ({ board }) => {
  await open(board, arc(), arc({ id: "o", x: 600, arcEnd: 20 }));
  await board.press("Control+a");
  await expect(await field(board, "Arc end")).toHaveAttribute("placeholder", "Mixed");
  await expect(await field(board, "Arc end")).toHaveValue("");
  await type(board, "Arc end", "45.5");
  expect((await board.objects()).map((o) => o.arcEnd)).toEqual([45.5, 45.5]);
});

test("A ring segment comes back: from a file, with a flat line beside it", async ({ board }) => {
  const objects = [quarter({ fill: BLUE, hole: 0.5 }), { id: "l", type: "connector", x1: 600, y1: 300, x2: 700, y2: 300, color: BLACK, width: 12, ends: "flat" }];
  await open(board, ...objects);
  const { data } = await save(board);
  expect(data.malzeit).toBeGreaterThanOrEqual(20);
  await openFile(board, "again.malzeit", JSON.stringify(data));
  expect(await board.objects()).toEqual(objects);
});

test("A gauge in an SVG: an open line with flat ends", async ({ board }) => {
  await open(board, arc({ ends: "flat" }));
  await board.press("Control+a");
  await board.press("Control+Shift+E");
  const button = board.page.getByRole("dialog", { name: "Export" }).getByRole("button", { name: "Download SVG" });
  const [file] = await Promise.all([board.page.waitForEvent("download"), button.click()]);
  const path = (await readFile((await file.path())!)).toString().match(/<path [^>]*>/)![0];
  expect(path).toContain('fill="none"');
  expect(path).toContain('stroke-linecap="butt"');
  expect(path).not.toMatch(/ d="[^"]*Z/);
});

test("An arc becomes a box: in a diagram made of it", async ({ board }) => {
  await open(
    board,
    arc({ text: "Load" }),
    arc({ id: "d", shape: "diamond", x: 700, text: "Full?" }),
    { id: "a", type: "connector", x1: 500, y1: 400, x2: 700, y2: 400, color: BLACK, width: 2, endHead: "arrow", start: { id: "s", fx: 1, fy: 0.5 }, end: { id: "d", fx: 0, fy: 0.5 } },
  );
  await board.press("Control+a");
  await board.quickBar().getByRole("button", { name: "More", exact: true }).click();
  await board.page.getByRole("menuitem", { name: "Convert to Mermaid", exact: true }).click();
  await expect.poll(async () => (await board.objects()).find((o) => o.type === "mermaid")?.source).toMatch(/load\["Load"\]\n\s*full\{"Full\?"\}\n\s*load --> full/);
});
