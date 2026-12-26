// Gradients as the fill of shapes: "Gradient as a fill" in drawing-style, "Gradients in the inspector", "Set a gradient by its
// handles" in move-and-resize, and what the other specs say of them. The rules without a browser are in tests/gradient.test.ts,
// and people in a room in gradients-room.spec.ts.
import { readFile } from "node:fs/promises";
import { openFile, save } from "./files";
import { type Board, type BoardObject, expect, test } from "./fixtures";
import { seen } from "./seen";

const [LIGHT, DARK] = ["#d0ebff", "#1971c2"];
const linear = { kind: "linear", from: [0.5, 0], to: [0.5, 1], stops: [[1, DARK]] };
const radial = { kind: "radial", from: [0.5, 0.5], to: [1, 0.5], stops: [[1, DARK]] };
/** A shape in the box from (300, 300) to (500, 500), with its middle at (400, 400). */
const shape = (more: object = {}) => ({ id: "s", type: "shape", shape: "rect", x: 300, y: 300, w: 200, h: 200, color: "#1e1e1e", width: 2, fill: LIGHT, ...more });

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
const drag = async (board: Board, ...points: [number, number][]) => board.drag(await Promise.all(points.map((p) => at(board, ...p))));
const pick = async (board: Board, name: string) => (await board.setting("button", name)).click();
const field = (board: Board, name: string) => board.setting("spinbutton", name);
async function type(board: Board, name: string, value: string): Promise<void> {
  await (await field(board, name)).fill(value);
  await board.page.keyboard.press("Enter");
}
/** How bright the board is at (x, y), from 0 to 765, with nothing selected in the way. */
async function light(board: Board, x: number, y: number): Promise<number> {
  await board.frame();
  const color = await board.colorAt(...(await at(board, x, y)), 0);
  return [1, 3, 5].reduce((sum, i) => sum + parseInt(color.slice(i, i + 2), 16), 0);
}
async function plain(board: Board): Promise<void> {
  await board.deselect();
  await board.page.mouse.move(...(await at(board, 700, 650)));
}

test("From plain to linear; Settings once there is a gradient: from top to bottom, to a darker tone, in one step", async ({ board }) => {
  await open(board, shape());
  await click(board, 400, 330);
  await expect(await board.setting("group", "Colours of the gradient")).toHaveCount(0);
  await expect(await field(board, "Gradient angle")).toHaveCount(0);
  await pick(board, "Linear fill");
  await expect(await field(board, "Gradient angle")).toHaveValue("180");
  await expect(await field(board, "Gradient reach")).toHaveCount(0);
  await plain(board);
  const [top, middle, bottom] = [await light(board, 330, 310), await light(board, 330, 400), await light(board, 330, 490)];
  expect(top).toBeGreaterThan(middle + 30);
  expect(middle).toBeGreaterThan(bottom + 30);
  expect(Math.abs((await light(board, 470, 400)) - middle)).toBeLessThan(4);
  await board.press("Control+z");
  expect(await get(board)).toEqual(shape());
});

test("From the middle to the edges; The centre and the reach: a radial one, set by its numbers", async ({ board }) => {
  await open(board, shape({ gradient: linear }));
  await click(board, 330, 330);
  await pick(board, "Radial fill");
  expect(await get(board)).toEqual(shape({ gradient: radial }));
  for (const [name, value] of [["Gradient centre X", "50"], ["Gradient centre Y", "50"], ["Gradient reach", "50"]]) await expect(await field(board, name)).toHaveValue(value);
  await expect(await field(board, "Gradient angle")).toHaveCount(0);
  await type(board, "Gradient centre X", "25");
  await type(board, "Gradient reach", "100");
  expect(await get(board)).toEqual(shape({ gradient: { ...radial, from: [0.25, 0.5], to: [1.25, 0.5] } }));
  await plain(board);
  expect(await light(board, 350, 400)).toBeGreaterThan((await light(board, 480, 400)) + 100);
});

test("The second colour and its swap; Type the direction: as one step each", async ({ board }) => {
  await open(board, shape({ gradient: linear }));
  await click(board, 330, 330);
  await expect(await board.style("Set the second colour")).toHaveAttribute("aria-pressed", "true");
  await pick(board, "Light green as the second colour");
  const green = { ...linear, stops: [[1, "#d3f9d8"]] };
  expect(await get(board)).toEqual(shape({ gradient: green }));
  await pick(board, "Swap the colours");
  expect(await get(board)).toEqual(shape({ fill: "#d3f9d8", gradient: { ...linear, stops: [[1, LIGHT]] } }));
  await type(board, "Gradient angle", "90");
  expect(await get(board)).toMatchObject({ gradient: { from: [0, 0.5], to: [1, 0.5] } });
  for (let i = 0; i < 3; i++) await board.press("Control+z");
  expect(await get(board)).toEqual(shape({ gradient: linear }));
});

test("Another first colour; No fill takes the gradient along: from the quick bar, which has no kinds", async ({ board }) => {
  await open(board, shape({ gradient: linear }));
  await click(board, 330, 330);
  const fill = board.quickBar().getByRole("button", { name: "Fill", exact: true });
  await fill.click();
  await expect(board.colours("Fill").getByRole("button", { name: "Linear fill" })).toHaveCount(0);
  await board.colours("Fill").getByRole("button", { name: "Light green" }).click();
  expect(await get(board)).toEqual(shape({ fill: "#d3f9d8", gradient: linear }));
  await fill.click();
  await board.colours("Fill").getByRole("button", { name: "No fill" }).click();
  const { fill: _, ...empty } = shape() as Record<string, unknown>;
  expect(await get(board)).toEqual(empty);
});

test("The next shape has the gradient: and with Plain the one after has none", async ({ board }) => {
  await open(board, shape({ gradient: linear }));
  await click(board, 330, 330);
  await pick(board, "Light orange as the second colour");
  await board.chooseShape("Ellipse");
  await drag(board, [600, 300], [700, 400]);
  const made = async () => (await board.objects()).at(-1);
  expect(await made()).toMatchObject({ shape: "ellipse", fill: LIGHT, gradient: { ...linear, stops: [[1, "#ffe8cc"]] } });
  await board.press("v");
  await click(board, 640, 370);
  await pick(board, "Plain fill");
  await board.chooseShape("Rectangle");
  await drag(board, [600, 450], [700, 550]);
  expect(await made()).toMatchObject({ fill: LIGHT });
  expect(await made()).not.toHaveProperty("gradient");
});

test("Drag the end of the line; Undo a drag of a gradient: one change, which snaps to the edge", async ({ board }) => {
  await open(board, shape({ gradient: linear }));
  await click(board, 330, 330);
  await drag(board, [400, 500], [450, 450], [480, 403]);
  // 403 is close to the middle, and 480 to nothing.
  expect(await get(board)).toEqual(shape({ gradient: { ...linear, to: [0.9, 0.5] } }));
  await board.press("Control+z");
  expect(await get(board)).toEqual(shape({ gradient: linear }));
});

test("Steps of 15 degrees for a gradient; Without snapping: Shift and Ctrl, which the hint bar names", async ({ board }) => {
  await open(board, shape({ gradient: linear }));
  await click(board, 330, 330);
  const { mouse, keyboard } = board.page;
  const move = async (x: number, y: number) => mouse.move(...(await at(board, x, y)), { steps: 3 });
  await move(400, 500);
  await mouse.down();
  await move(452, 500);
  await expect(board.page.getByText("steps of 15°")).toBeVisible();
  await expect(board.page.getByText("snap to nothing")).toBeVisible();
  await keyboard.down("Control");
  await move(453, 497);
  expect(await get(board)).toMatchObject({ gradient: { to: [0.765, 0.985] } });
  await keyboard.up("Control");
  await keyboard.down("Shift");
  await move(454, 500);
  await mouse.up();
  await keyboard.up("Shift");
  const { gradient } = (await get(board)) as unknown as { gradient: { to: [number, number] } };
  expect((Math.atan2(gradient.to[0] - 0.5, gradient.to[1]) * 180) / Math.PI).toBeCloseTo(15, 1);
});

test("Move the centre; Give the drag of a gradient up: Escape brings it back and keeps the selection", async ({ board }) => {
  await open(board, shape({ gradient: radial }));
  await click(board, 330, 330);
  await drag(board, [400, 400], [370, 380], [360, 360]);
  expect(await get(board)).toEqual(shape({ gradient: { ...radial, from: [0.3, 0.3], to: [0.8, 0.3] } }));
  await board.page.mouse.move(...(await at(board, 360, 360)));
  await board.page.mouse.down();
  await board.page.mouse.move(...(await at(board, 440, 440)), { steps: 4 });
  expect(await get(board)).toMatchObject({ gradient: { from: [0.7, 0.7] } });
  await board.press("Escape");
  await board.page.mouse.up();
  expect(await get(board)).toMatchObject({ gradient: { from: [0.3, 0.3] } });
  expect(await board.selection()).toEqual(["s"]);
});

test("A gradient follows its handles: its row before the release, and then the angle, the centre and the reach", async ({ board, page }) => {
  await open(board, shape({ gradient: linear }), shape({ id: "r", x: 600, gradient: radial }));
  const shows = async (values: Record<string, string>) => {
    for (const [name, value] of Object.entries(values)) await expect(await field(board, name)).toHaveValue(value);
  };
  const dot = () => board.inspectorRow("Fill").locator(".dot").getAttribute("style");
  /** Drags from one place to the other, looks at the row with the button still down, and asks for `values` afterwards. */
  const during = async (from: [number, number], to: [number, number], values: Record<string, string>) => {
    await page.mouse.move(...(await at(board, ...from)));
    await page.mouse.down();
    await page.mouse.move(...(await at(board, ...to)), { steps: 4 });
    await board.frame();
    const seen = await dot();
    await page.mouse.up();
    await shows(values);
    // Only the direction of a gradient is in the dot, not where its centre is.
    if ("Gradient angle" in values) expect(seen).toContain(`${values["Gradient angle"]}deg`);
  };
  await click(board, 330, 330);
  await shows({ "Gradient angle": "180" });
  // From the middle of the top to the middle of the right side.
  await during([400, 500], [500, 400], { "Gradient angle": "135" });
  await click(board, 630, 330);
  await shows({ "Gradient centre X": "50", "Gradient centre Y": "50", "Gradient reach": "50" });
  await during([700, 400], [660, 380], { "Gradient centre X": "30", "Gradient centre Y": "40", "Gradient reach": "50" });
  await during([760, 380], [800, 380], { "Gradient centre X": "30", "Gradient reach": "70" });
});

test("a double-click on the centre of a radial gradient opens the text, and a click changes nothing", { tag: "@regression" }, async ({ board, page }) => {
  await open(board, shape({ gradient: radial }));
  await click(board, 330, 330);
  await click(board, 401, 401);
  expect(await get(board)).toEqual(shape({ gradient: radial }));
  await page.mouse.dblclick(...(await at(board, 401, 401)));
  await expect(page.getByRole("textbox", { name: "Shape text" })).toBeVisible();
  expect(await get(board)).toEqual(shape({ gradient: radial }));
});

test("Room for the other handles: a corner of a polygon is still taken, and the gradient beside it", async ({ board }) => {
  const corners = [[0.5, 0], [1, 1], [0, 1]];
  await open(board, shape({ shape: "polygon", corners, gradient: linear }));
  await click(board, 400, 420);
  await drag(board, [400, 300], [420, 320], [440, 340]);
  expect(await get(board)).toMatchObject({ gradient: linear });
  expect(((await get(board)) as unknown as { corners: number[][] }).corners).not.toEqual(corners);
  await board.press("Control+z");
  // The handle is 15 px down the line.
  await drag(board, [400, 316], [350, 340], [340, 330]);
  expect(await get(board)).toMatchObject({ corners, gradient: { from: [0.2, 0.15], to: [0.5, 1] } });
});

test("a polygon with smooth corners is filled to its curve, by the box of its corners, and scaling it with Alt keeps that", { tag: "@regression" }, async ({ board }) => {
  const corners = [[0, 0], [1, 0], [1, 1], [0, 1]];
  await open(board, shape({ shape: "polygon", corners, smooth: [0, 1, 2, 3], outline: "none", gradient: linear }));
  const color = async (x: number, y: number) => board.colorAt(...(await at(board, x, y)), 0);
  // The curve runs 25 out of the box above and below; past an end there is the colour of that end.
  await plain(board);
  expect([await color(400, 285), await color(400, 515)]).toEqual([LIGHT, DARK]);
  const middle = await light(board, 400, 400);

  await click(board, 350, 400);
  const { page } = board;
  await page.keyboard.down("Alt");
  await page.mouse.move(...(await at(board, 512, 512)));
  await page.mouse.down();
  await page.keyboard.down("Control");
  await page.mouse.move(...(await at(board, 612, 612)), { steps: 3 });
  await page.mouse.up();
  await page.keyboard.up("Control");
  await page.keyboard.up("Alt");
  const after = (await get(board)) as BoardObject & Record<"w" | "h" | "width", number>;
  expect(after).toMatchObject({ x: 300, y: 300, gradient: linear, corners, smooth: [0, 1, 2, 3] });
  expect(after.w).toBeCloseTo(300, 0);
  expect(after.width).toBeCloseTo((2 * after.w) / 200, 6);
  await plain(board);
  expect([await color(450, 275), await color(450, 625)]).toEqual([LIGHT, DARK]);
  expect(Math.abs((await light(board, 450, 450)) - middle)).toBeLessThan(6);
});

test("A turned gradient; Drag on a turned shape: the light side turns along", async ({ board }) => {
  await open(board, shape({ gradient: linear, angle: 90 }));
  // What was the top is on the right.
  expect(await light(board, 490, 330)).toBeGreaterThan((await light(board, 310, 330)) + 200);
  await click(board, 330, 330);
  await drag(board, [300, 400], [330, 380], [340, 400]);
  expect(await get(board)).toEqual(shape({ angle: 90, gradient: { ...linear, to: [0.5, 0.8] } }));
});

test("a faded shape shows its whole gradient, half as strong, and in its own colours again at 100%", { tag: "@regression" }, async ({ board }) => {
  // Without an outline it fades through its colours, and with one as a picture.
  const on = (more: object) => shape({ gradient: linear, outline: "none", ...more });
  await open(board, on({}), on({ id: "half", x: 600, opacity: 0.5 }), on({ id: "grouped", x: 900, groups: ["g"], groupOpacity: { g: 0.5 } }), on({ id: "lined", x: 600, y: 550, outline: "solid", opacity: 0.5 }));
  // As it is seen, with the board behind it.
  const red = async (x: number, y: number) => parseInt((await seen(board.page, [await at(board, x, y)]))[0].slice(1, 3), 16);
  const ground = await red(400, 650);
  for (const y of [330, 470]) {
    const full = await red(400, y);
    for (const place of [[700, y], [1000, y], [700, y + 250]] as [number, number][]) expect(Math.abs((await red(...place)) - (full + ground) / 2), `${place}`).toBeLessThan(3);
  }
  await click(board, 630, 330);
  await pick(board, "Swap the colours");
  expect(await get(board, "half")).toMatchObject({ opacity: 0.5, fill: DARK });
});

test("The gradient follows the box: a resize keeps it from edge to edge", async ({ board }) => {
  await open(board, shape({ gradient: linear }));
  await click(board, 330, 330);
  await type(board, "Height", "100");
  expect(await get(board)).toEqual(shape({ h: 100, gradient: linear }));
  await plain(board);
  expect(await light(board, 330, 305)).toBeGreaterThan((await light(board, 330, 395)) + 200);
});

test("A gradient in a style: copied to another shape, and shown among what is pasted", async ({ board }) => {
  await open(board, shape({ gradient: linear }), shape({ id: "o", x: 600, fill: "#ffffff" }));
  await click(board, 330, 330);
  await board.press("Control+Shift+c");
  await click(board, 630, 330);
  await board.press("Control+Shift+v");
  expect(await get(board, "o")).toMatchObject({ fill: LIGHT, gradient: linear });
});

test("Save and open a gradient: both kinds come back", async ({ board }) => {
  const objects = [shape({ gradient: linear }), shape({ id: "r", shape: "ellipse", x: 600, gradient: radial })];
  await open(board, ...objects);
  const { data } = await save(board);
  expect(data.malzeit).toBeGreaterThanOrEqual(20);
  await openFile(board, "again.malzeit", JSON.stringify(data));
  expect(await board.objects()).toEqual(objects);
});

test("Gradients in an SVG: both colours, and the opacity of the second", async ({ board }) => {
  await open(board, shape({ gradient: { ...linear, stops: [[1, "#1971c280"]] } }));
  await board.press("Control+a");
  await board.press("Control+Shift+E");
  const button = board.page.getByRole("dialog", { name: "Export" }).getByRole("button", { name: "Download SVG" });
  const [file] = await Promise.all([board.page.waitForEvent("download"), button.click()]);
  const svg = (await readFile((await file.path())!)).toString();
  expect(svg).toMatch(/<linearGradient id="fill-gradient-1"[^>]*><stop offset="0" stop-color="#d0ebff"\/><stop offset="1" stop-color="#1971c2" stop-opacity="0.5"\/>/);
  // Drawn as an image of its own, it looks as on the board.
  const sums = await board.page.evaluate(async (text) => {
    const image = new Image();
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(text)}`;
    await image.decode();
    const canvas = document.createElement("canvas");
    [canvas.width, canvas.height] = [image.width, image.height];
    const c = canvas.getContext("2d")!;
    c.fillStyle = "#fff";
    c.fillRect(0, 0, canvas.width, canvas.height);
    c.drawImage(image, 0, 0);
    return [0.2, 0.8].map((f) => [...c.getImageData(Math.round(image.width / 2), Math.round(image.height * f), 1, 1).data.slice(0, 3)].reduce((a, b) => a + b));
  }, svg);
  expect(sums[0]).toBeGreaterThan(sums[1] + 60);
});

test("A gradient becomes its first colour: in a diagram made of it", async ({ board }) => {
  const ARROW = { id: "a", type: "connector", x1: 500, y1: 400, x2: 700, y2: 400, color: "#1e1e1e", width: 2, endHead: "arrow", start: { id: "s", fx: 1, fy: 0.5 }, end: { id: "d", fx: 0, fy: 0.5 } };
  await open(board, shape({ gradient: linear, text: "Knob" }), shape({ id: "d", x: 700, text: "Plain" }), ARROW);
  await board.press("Control+a");
  await board.quickBar().getByRole("button", { name: "More", exact: true }).click();
  await board.page.getByRole("menuitem", { name: "Convert to Mermaid", exact: true }).click();
  const source = async () => (await board.objects()).find((o) => o.type === "mermaid")?.source as string | undefined;
  await expect.poll(source).toContain(`fill:${LIGHT}`);
  expect(await source()).not.toContain(DARK);
});

test("A gradient on the map: light at the top and dark at the bottom", async ({ board }) => {
  await open(board, shape({ gradient: linear }));
  await board.press("w");
  const map = board.page.locator(".overview canvas");
  const sums = () =>
    map.evaluate((el) => {
      const canvas = el as HTMLCanvasElement;
      const { data, width } = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height);
      // The blue of the shape's fill, from the top of the map down.
      const blues: number[] = [];
      for (let i = 0; i < data.length; i += 4) if (data[i + 2] - data[i] > 40) blues.push(data[i]);
      return [blues.slice(0, width / 8), blues.slice(-width / 8)].map((part) => part.reduce((a, b) => a + b, 0) / (part.length || 1));
    });
  await expect.poll(async () => { const [top, bottom] = await sums(); return top - bottom; }).toBeGreaterThan(60);
});
