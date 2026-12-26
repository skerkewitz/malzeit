// Shapes without an outline: drawing-style, "No outline", "When None is offered", "No shape vanishes" and "No outline
// for new shapes", and what the other specs say of such shapes. The rules without a browser are in
// tests/no-outline.test.ts, and two people in a room in no-outline-room.spec.ts.
import { FORMAT_VERSION } from "../src/engine/format";
import { readFile } from "node:fs/promises";
import { type Board, type BoardObject, expect, test } from "./fixtures";
import { openFile, save } from "./files";

const [BLUE, GREEN, RED, BLACK] = ["#d0ebff", "#d3f9d8", "#e03131", "#1e1e1e"];
/** A shape from (300, 300) to (600, 500), with a wide outline, so that a missing one is plain to see. */
const shape = (more: object = {}) => ({ id: "s", type: "shape", shape: "rect", x: 300, y: 300, w: 300, h: 200, color: RED, width: 12, ...more });
const filled = (more: object = {}) => shape({ fill: BLUE, outline: "none", ...more });
const arrow = (more: object = {}) => ({ id: "a", type: "connector", x1: 150, y1: 400, x2: 450, y2: 400, color: BLACK, width: 2, endHead: "arrow", ...more });

/** Opens a board with `objects`, shown at 100% with the board's (0, 0) at the page's. */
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
const styles = (board: Board) => board.setting("group", "Outline style");
const none = (board: Board) => board.style("No outline");
/** Brings the outline back in the colour it had. */
const back = async (board: Board) => (await board.style("Plain outline")).click();

/** Whether the board shows red just outside the left edge of the shape, where half of a wide outline lies; the
 * selection border is blue. */
async function lined(board: Board): Promise<boolean> {
  await board.frame();
  return (await board.colorAt(...(await at(board, 296.5, 350)), 0)) === RED;
}

/** Puts the selection and the pointer away. */
async function away(board: Board): Promise<void> {
  await board.deselect();
  await board.page.mouse.move(950, 700);
  await board.frame();
}

test("A coloured area without an outline; The outline comes back: the text keeps its red, and so does the line", async ({ board }) => {
  await open(board, shape({ fill: BLUE, text: "Rack", textSize: 96, width: 6 }));
  await click(board, 320, 320);
  await (await none(board)).click();
  expect(await get(board)).toEqual(shape({ fill: BLUE, text: "Rack", textSize: 96, width: 6, outline: "none" }));
  await away(board);
  expect(await board.colorAt(...(await at(board, 301, 320)), 0)).toBe(BLUE);
  expect(await board.ink(...(await at(board, 297, 320)), 0)).toBe(0);
  // The stem of the "k" and its neighbours are red somewhere along the middle of the text.
  const middle = await at(board, 450, 400);
  const colours = new Set<string>();
  for (let dx = -110; dx <= 110; dx += 2) colours.add(await board.colorAt(middle[0] + dx, middle[1], 0));
  expect(colours).toContain(RED);

  await click(board, 320, 320);
  await back(board);
  expect(await get(board)).toEqual(shape({ fill: BLUE, text: "Rack", textSize: 96, width: 6 }));
  await expect(await board.widthField()).toHaveValue("6");
  await away(board);
  expect(await board.colorAt(...(await at(board, 300, 320)), 0)).toBe(RED);
});

test("Nothing else to be seen; The fill goes: None is offered with a fill, and without it the outline is back until the next one", async ({ board }) => {
  await open(board, shape());
  await click(board, 300, 350);
  await expect((await styles(board)).getByRole("button")).toHaveCount(3);
  await expect(await none(board)).toHaveAttribute("aria-disabled", "true");
  expect(await board.tip(await none(board))).toContain("Nothing of the shape would be left to see");
  await (await none(board)).click({ force: true });
  expect(await lined(board)).toBe(true);
  await (await board.style("Light blue")).click();
  await (await none(board)).click();
  expect(await lined(board)).toBe(false);
  await (await board.style("No fill")).click();
  expect(await lined(board)).toBe(true);
  await expect(await none(board)).toHaveAttribute("aria-disabled", "true");
  await expect(await board.style("Solid")).toHaveAttribute("aria-pressed", "true");
  await expect(await board.widthField()).toHaveValue("12");
  await (await board.style("Light green")).click();
  expect(await lined(board)).toBe(false);
  await expect(await none(board)).toHaveAttribute("aria-pressed", "true");
});

test("Several shapes with None; One of several has an outline: the empty one keeps its line, whose colour and width show", async ({ board }) => {
  await open(board, shape({ fill: BLUE, width: 3, color: BLACK }), shape({ id: "empty", x: 700, w: 100, width: 6 }));
  await board.press("Control+a");
  await (await none(board)).click();
  expect(await get(board)).toMatchObject({ outline: "none" });
  expect(await get(board, "empty")).not.toHaveProperty("outline");
  await expect(await board.widthField()).toHaveValue("6");
  await expect(await board.style("Solid")).toHaveAttribute("aria-pressed", "true");
  await expect(board.inspectorRow("Outline")).toHaveAttribute("aria-label", `Outline: None, ${RED}`);
  await expect((await board.setting("group", "Outline or none")).locator("[aria-pressed=true]")).toHaveCount(0);
});

test("The rows go and come back; A shape without an outline: no colour and width in the inspector and the quick bar", async ({ board }) => {
  await open(board, shape({ fill: BLUE }));
  await click(board, 450, 400);
  const bar = board.quickBar();
  await expect(bar.getByRole("button", { name: "Line colour", exact: true })).toBeVisible();
  await expect(bar.getByRole("button", { name: "Width", exact: true })).toBeVisible();
  await (await none(board)).click();
  await expect(board.inspectorRow("Outline")).toHaveAttribute("aria-label", "Outline: None");
  await expect(board.inspectorRow("Stroke")).toHaveCount(0);
  for (const name of ["Shape", "Fill", "Corners"]) await expect(bar.getByRole("button", { name, exact: true })).toBeVisible();
  for (const name of ["Line colour", "Width"]) await expect(bar.getByRole("button", { name, exact: true })).toHaveCount(0);
  await (await board.style("Red")).click();
  await expect(board.inspectorRow("Stroke")).toHaveAttribute("aria-label", "Stroke: 12, solid");
  await expect(await board.widthField()).toHaveValue("12");
  await expect(bar.getByRole("button", { name: "Width", exact: true })).toBeVisible();
});

test("The next bar of a meter; A new shape without a fill: None goes to the next filled shape, and an empty one has a line", async ({ board }) => {
  await board.press("r");
  await (await board.style("Light green")).click();
  await board.drag([[300, 300], [400, 500]]);
  await board.press("v");
  await board.click(350, 400);
  await (await none(board)).click();
  await board.press("r");
  await expect(await none(board)).toHaveAttribute("aria-pressed", "true");
  await board.drag([[500, 300], [600, 500]]);
  expect((await board.objects()).at(-1)).toMatchObject({ fill: GREEN, outline: "none" });

  await board.press("Escape");
  await board.press("r");
  await (await board.style("No fill")).click();
  await expect(await board.style("Solid")).toHaveAttribute("aria-pressed", "true");
  await board.drag([[700, 300], [800, 500]]);
  await board.press("Escape");
  await board.press("v");
  await board.page.mouse.dblclick(750, 400);
  await board.page.keyboard.type("API");
  await board.press("Escape");
  const last = (await board.objects()).at(-1)!;
  expect(last).toMatchObject({ text: "API" });
  expect(last).not.toHaveProperty("fill");
  expect(last).not.toHaveProperty("outline");
});

test("A shape without fill and outline; Write in a shape without fill and outline: hit at its text, opened anywhere inside", async ({ board }) => {
  await open(board, shape({ text: "Rack", outline: "none" }));
  await click(board, 300, 400);
  expect(await board.selection()).toEqual([]);
  await click(board, 450, 400);
  expect(await board.selection()).toEqual(["s"]);
  await board.press("Escape");
  await board.page.mouse.dblclick(...(await at(board, 330, 330)));
  await expect(board.textField()).toBeFocused();
});

test("A filled shape without an outline: a click inside selects it", async ({ board }) => {
  await open(board, filled({ text: "Rack" }));
  await click(board, 330, 330);
  expect(await board.selection()).toEqual(["s"]);
});

test("A shape that is only a text: the eraser removes it at its text and not beside it", async ({ board }) => {
  await open(board, shape({ text: "Rack", outline: "none" }));
  await board.press("e");
  await click(board, 330, 330);
  expect(await board.objects()).toHaveLength(1);
  await click(board, 450, 400);
  expect(await board.objects()).toHaveLength(0);
});

test("An arrow to a filled area: its tip goes up to the edge of the fill", async ({ board }) => {
  await open(board, shape({ fill: BLUE }), arrow({ end: { id: "s", fx: 0.5, fy: 0.5 } }));
  await click(board, 450, 450);
  await (await none(board)).click();
  await away(board);
  // The tip is painted up to the edge at 300, on the row of the line.
  expect(await board.colorAt(...(await at(board, 298, 400)), 0)).toBe(BLACK);
  expect(await board.colorAt(...(await at(board, 302, 400)), 0)).toBe(BLUE);
});

test("An arrow to a shape that is only a text: it sticks to the form and ends at its edge", async ({ board }) => {
  await open(board, shape({ text: "Rack", outline: "none" }));
  await board.press("a");
  await board.drag([await at(board, 150, 350), await at(board, 350, 350)]);
  const line = (await board.objects()).at(-1)!;
  expect(line).toMatchObject({ type: "connector", end: { id: "s" } });
  await board.press("v");
  await away(board);
  expect(await board.ink(...(await at(board, 298, 350)), 0)).toBeGreaterThan(200);
  expect(await board.ink(...(await at(board, 306, 350)), 2)).toBe(0);
});

test("None goes along with the fill; None pasted onto an arrow: the arrow stays dashed", async ({ board }) => {
  await open(board, filled(), shape({ id: "empty", x: 700, w: 100, color: BLACK, width: 3 }), arrow({ x1: 300, y1: 600, x2: 600, y2: 600, dash: "dashed" }));
  await click(board, 450, 400);
  await board.press("Control+Shift+c");
  await click(board, 700, 350);
  await board.press("Control+Shift+v");
  expect(await get(board, "empty")).toMatchObject({ fill: BLUE, outline: "none", color: RED, width: 12 });
  await click(board, 320, 600);
  expect(await board.selection()).toEqual(["a"]);
  await board.press("Control+Shift+v");
  expect(await get(board, "a")).toMatchObject({ color: RED, dash: "dashed" });
});

test("A shape without an outline in a file: it comes back, with the colour and width it had", async ({ board }) => {
  await open(board, shape({ fill: BLUE }));
  await click(board, 450, 400);
  await (await none(board)).click();
  const { data } = await save(board);
  expect(data).toMatchObject({ malzeit: FORMAT_VERSION, objects: [filled()] });
  await openFile(board, "again.malzeit", JSON.stringify(data));
  expect(await get(board)).toEqual(filled());
  await board.press("v");
  await click(board, 450, 400);
  await back(board);
  expect(await get(board)).toEqual(shape({ fill: BLUE }));
});

/** What is selected, as a file. */
async function exported(board: Board, kind: "PNG" | "SVG"): Promise<Buffer> {
  await board.press("Control+Shift+E");
  const button = board.page.getByRole("dialog", { name: "Export" }).getByRole("button", { name: `Download ${kind}` });
  const [file] = await Promise.all([board.page.waitForEvent("download"), button.click()]);
  return readFile((await file.path())!);
}

test("An area without an outline in an SVG: an ellipse with a fill, no stroke and its text", async ({ board }) => {
  await open(board, filled({ shape: "ellipse", fill: "#ffe3e3", text: "ok?" }));
  await board.press("Control+a");
  const svg = (await exported(board, "SVG")).toString();
  expect(svg).toMatch(/<ellipse cx="450" cy="400" rx="150" ry="100" fill="#ffe3e3"\/>/);
  expect(svg).not.toContain("stroke");
  expect(svg).toMatch(/>ok\?<\/text>/);
});

test("An area without an outline in a PNG: blue and white, and nowhere the red of its outline", async ({ board }) => {
  await open(board, filled());
  await board.press("Control+a");
  const png = (await exported(board, "PNG")).toString("base64");
  const seen = await board.page.evaluate(async (png) => {
    const bitmap = await createImageBitmap(new Blob([Uint8Array.from(atob(png), (c) => c.charCodeAt(0))], { type: "image/png" }));
    const ctx = new OffscreenCanvas(bitmap.width, bitmap.height).getContext("2d")!;
    ctx.drawImage(bitmap, 0, 0);
    const { data } = ctx.getImageData(0, 0, bitmap.width, bitmap.height);
    const colours = new Set<string>();
    for (let i = 0; i < data.length; i += 4) colours.add("#" + [data[i], data[i + 1], data[i + 2]].map((v) => v.toString(16).padStart(2, "0")).join(""));
    return [...colours];
  }, png);
  expect(seen).toContain(BLUE);
  expect(seen).toContain("#ffffff");
  expect(seen).not.toContain(RED);
});

/** Chooses `item` in the More menu for everything on the board and gives what it added. */
async function converted(board: Board, item: string): Promise<BoardObject[]> {
  const before = new Set(await board.ids());
  await board.press("Control+a");
  await board.quickBar().getByRole("button", { name: "More", exact: true }).click();
  await board.page.getByRole("menuitem", { name: item, exact: true }).click();
  await expect.poll(async () => (await board.objects()).length).toBeGreaterThan(before.size);
  return (await board.objects()).filter((o) => !before.has(o.id));
}

const settled = (board: Board, id: string) => expect.poll(() => board.page.evaluate((id) => (window as unknown as { malzeit: { diagramState(id: string): string } }).malzeit.diagramState(id), id)).toBe("drawn");

test("A box without an outline is converted: Mermaid draws the first without a line, and the second as a text", async ({ board }) => {
  await open(board, filled({ text: "Rack", w: 140, h: 80 }), shape({ id: "t", x: 500, w: 140, h: 80, text: "Slot", outline: "none" }));
  const [diagram] = await converted(board, "Convert to Mermaid");
  expect(diagram.source).toContain(`style rack fill:${BLUE},stroke:none`);
  expect(diagram.source).toContain("style slot fill:none,stroke:none");
  await settled(board, diagram.id);
  const svg = (await exported(board, "SVG")).toString();
  for (const fill of [BLUE, "none"]) expect(svg).toMatch(new RegExp(`<rect [^>]*fill="${fill}" stroke="none"`));
});

test("A stroke of none: a flowchart's box becomes a shape without an outline, without a message", async ({ board }) => {
  await open(board, { id: "d", type: "mermaid", x: 100, y: 150, w: 400, h: 300, source: "flowchart LR\n  A[a] --> B[b]\n  style A fill:#ffd8a8,stroke:none" });
  await settled(board, "d");
  const made = await converted(board, "Convert to shapes");
  expect(made.find((o) => o.text === "a")).toMatchObject({ fill: "#ffd8a8", outline: "none" });
  expect(made.find((o) => o.text === "b")).not.toHaveProperty("outline");
  await expect(board.page.getByRole("alert")).toHaveCount(0);
});

test("A line around the shape tool's draft: a shape without a fill shows while it is drawn @regression", async ({ board }) => {
  await open(board, filled());
  await click(board, 450, 400);
  await (await none(board)).click();
  await board.press("Escape");
  await board.press("r");
  await (await board.style("No fill")).click();
  const [from, to] = [await at(board, 700, 300), await at(board, 850, 500)];
  await board.page.mouse.move(...from);
  await board.page.mouse.down();
  await board.page.mouse.move(...to, { steps: 5 });
  await board.frame();
  expect(await board.ink(from[0], from[1] + 60, 3)).toBeGreaterThan(200);
  await board.page.mouse.up();
});
