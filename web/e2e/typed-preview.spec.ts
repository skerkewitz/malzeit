// The board shows a number while it is typed (inspector spec, "The board shows a number while it is typed" and the
// requirements after it; quick-bar spec, "Escape with a half-typed number in the quick bar"). People in a room are in
// typed-preview-room.spec.ts.
import type { Locator } from "@playwright/test";
import { type Board, type BoardObject, expect, test } from "./fixtures";
import { openFile } from "./files";

const BLACK = "#1e1e1e";
const shape = (more: object) => ({ id: "s", type: "shape", shape: "rect", x: 300, y: 300, w: 200, h: 100, color: BLACK, width: 3, ...more });
const arc = (more: object = {}) => shape({ shape: "arc", h: 200, arcEnd: 90, fill: "#a5d8ff", ...more });
const text = (more: object = {}) => ({ id: "s", type: "text", x: 300, y: 300, text: "one two three four", size: 24, color: BLACK, ...more });
const columns = { kind: "columns", count: 12, align: "stretch", gutter: 20, margin: 20, size: 60, offset: 0, color: "#e03131", opacity: 0.1 };
const frame = (grid: object = {}) => ({ id: "s", type: "frame", x: 300, y: 250, w: 400, h: 300, name: "Frame 1", grids: [{ ...columns, ...grid }] });

/** Opens a board with `objects` and selects them. */
async function open(board: Board, objects: object[]): Promise<void> {
  await openFile(board, "numbers.malzeit", JSON.stringify({ malzeit: 20, objects }));
  await expect.poll(async () => (await board.objects()).length).toBe(objects.length);
  await board.press("v");
  await board.press("Control+a");
}

const number = (where: Locator, name: string) => where.getByRole("spinbutton", { name, exact: true });

/** Types `text` over what the field holds, key by key. */
async function type(board: Board, field: Locator, text: string): Promise<void> {
  await field.selectText();
  await board.page.keyboard.type(text);
}

const only = async (list: Promise<BoardObject[]>) => (await list)[0] as BoardObject & Record<string, unknown>;
const places = async (board: Board, ...controls: Locator[]) => {
  // One frame draws the board, and the bar follows what was drawn.
  await board.frame();
  await board.frame();
  return Promise.all(controls.map((c) => c.boundingBox()));
};

test("A number shows while it is typed: the end of an arc after each digit, in one step", async ({ board, page }) => {
  await open(board, [arc()]);
  const end = number(board.inspector(), "Arc end");
  await end.selectText();
  for (const [key, at] of [["1", 1], ["2", 12], ["0", 120]] as const) {
    await page.keyboard.type(key);
    expect(await only(board.drawn())).toMatchObject({ arcEnd: at });
    expect(await only(board.objects())).toMatchObject({ arcEnd: 90 });
  }
  // As it is painted, too: right of the middle and below it, in the part from 90° to 120°.
  const v = await board.view();
  await expect.poll(() => board.colorAt((470 - v.x) * v.zoom, (415 - v.y) * v.zoom)).toBe("#a5d8ff");
  await page.keyboard.press("Enter");
  expect(await only(board.objects())).toMatchObject({ arcEnd: 120 });
  await board.press("Control+z");
  expect(await only(board.objects())).toMatchObject({ arcEnd: 90 });
  expect(await only(board.drawn())).toMatchObject({ arcEnd: 90 });
});

test("No number in the field: the board shows the old width", async ({ board, page }) => {
  await open(board, [shape({})]);
  const width = board.placeField("Width");
  await type(board, width, "300");
  expect(await only(board.drawn())).toMatchObject({ x: 300, w: 300 });
  await width.selectText();
  await page.keyboard.press("Delete");
  expect(await only(board.drawn())).toMatchObject({ w: 200 });
  await page.keyboard.type("4");
  expect(await only(board.drawn())).toMatchObject({ w: 4 });
  await type(board, width, "-");
  expect(await only(board.drawn())).toMatchObject({ w: 200 });
  await page.keyboard.press("Enter");
  await expect(width).toHaveValue("200");
  await expect(board.history("Undo")).toBeDisabled();
});

test("A number outside the limits: the board shows what leaving the field makes of it", async ({ board, page }) => {
  await open(board, [shape({})]);
  await type(board, board.widthField(), "80");
  expect(await only(board.drawn())).toMatchObject({ width: 50 });
  await expect(board.widthField()).toHaveValue("80");
  await page.keyboard.press("Enter");
  expect(await only(board.objects())).toMatchObject({ width: 50 });
});

test("Three digits, one change: a press on the board makes it", async ({ board }) => {
  await open(board, [shape({})]);
  await type(board, board.placeField("Y"), "120");
  expect(await only(board.drawn())).toMatchObject({ y: 120 });
  await board.click(900, 650);
  expect(await only(board.objects())).toMatchObject({ y: 120 });
  expect(await board.selection()).toEqual([]);
  await board.press("Control+z");
  expect(await only(board.objects())).toMatchObject({ y: 300 });
  await expect(board.history("Undo")).toBeDisabled();
});

const linear = { kind: "linear", stops: [[1, "#1971c2"]], from: [0.5, 0], to: [0.5, 1] };
const radial = { kind: "radial", stops: [[1, "#1971c2"]], from: [0.5, 0.5], to: [1, 0.5] };
const custom = { x: 4, y: 4, blur: 8, color: "#00000040" };
const growing = { text: "one two three four five six", fit: "grow", textSize: 24 };

/** Every field for a number in the inspector, with an object that has it and what is typed. */
const FIELDS: [name: string, object: object, typed: string][] = [
  ["X", shape({}), "410"],
  ["Y", shape({}), "410"],
  ["Width", shape({}), "410"],
  ["Height", shape({}), "410"],
  ["Angle", shape({}), "30"],
  ["Opacity in percent", shape({}), "40"],
  ["Exact width", shape({}), "12"],
  ["Exact text size", shape(growing), "60"],
  ["Letter spacing", shape(growing), "20"],
  ["Text width", text(), "90"],
  ["Corner radius", shape({}), "25"],
  ["Top left radius", shape({}), "25"],
  ["Arc start", arc(), "45"],
  ["Arc end", arc(), "200"],
  ["Hole", arc(), "50"],
  ["Gradient angle", shape({ fill: "#a5d8ff", gradient: linear }), "45"],
  ["Gradient centre X", shape({ fill: "#a5d8ff", gradient: radial }), "20"],
  ["Gradient centre Y", shape({ fill: "#a5d8ff", gradient: radial }), "20"],
  ["Gradient reach", shape({ fill: "#a5d8ff", gradient: radial }), "80"],
  ["Shadow to the right", shape({ fill: "#a5d8ff", shadow: custom }), "20"],
  ["Shadow down", shape({ fill: "#a5d8ff", shadow: custom }), "20"],
  ["Shadow blur", shape({ fill: "#a5d8ff", shadow: custom }), "20"],
  ["Count", frame(), "5"],
  ["Gutter", frame(), "5"],
  ["Margin", frame(), "5"],
  ["Width of the columns", frame({ align: "start" }), "35"],
  ["Offset", frame({ align: "start" }), "35"],
  ["Opacity", frame(), "35"],
];

for (const [name, object, typed] of FIELDS) {
  test(`${name}: the board shows what leaving the field makes, and Escape takes it back`, { tag: "@regression" }, async ({ board, page }) => {
    await open(board, [object]);
    if (name === "Top left radius") await board.style("Each corner").click();
    const field = name === "Width of the columns" ? number(board.inspector().getByRole("group", { name: "Grid 1" }), "Width") : name === "Width" ? board.placeField("Width") : number(board.inspector(), name);
    const before = await board.objects();
    await type(board, field, typed);
    const shown = await board.drawn();
    expect(shown).not.toEqual(before);
    expect(await board.objects()).toEqual(before);
    await expect(field).toHaveValue(typed);
    await page.keyboard.press("Escape");
    expect(await board.drawn()).toEqual(before);
    await expect(board.history("Undo")).toBeDisabled();

    await type(board, field, typed);
    await page.keyboard.press("Enter");
    expect(await board.objects()).toEqual(shown);
    await board.press("Control+z");
    expect(await board.objects()).toEqual(before);
    await expect(board.history("Undo")).toBeDisabled();
  });
}

test("Type a grid's number in the popover: 6 columns show, and Escape takes them back", async ({ board, page }) => {
  await open(board, [frame()]);
  await board.quickBar().getByRole("button", { name: "Grids", exact: true }).click();
  const popover = page.getByRole("dialog", { name: "Frame grids" });
  await type(board, number(popover, "Count"), "6");
  expect(await only(board.drawn())).toMatchObject({ grids: [{ count: 6 }] });
  expect(await only(board.objects())).toMatchObject({ grids: [{ count: 12 }] });
  await page.keyboard.press("Escape");
  expect(await only(board.drawn())).toMatchObject({ grids: [{ count: 12 }] });
  await expect(popover).toBeVisible();
  await expect(board.history("Undo")).toBeDisabled();
});

test("Nothing moves while a number is typed: the field, its cursor and the quick bar", async ({ board, page }) => {
  // An elbow that sticks to it is selected with it, and goes round it in a wider way while it shows larger. It has no letter
  // spacing of its own, so that it changes only through the text.
  const arrow = { id: "l", type: "connector", x1: 480, y1: 200, x2: 400, y2: 330, color: BLACK, width: 3, route: "elbow", end: { id: "s", fx: 0.5, fy: 1 } };
  await open(board, [text(), arrow]);
  for (const name of ["Letter spacing", "Exact text size", "Exact width", "Opacity in percent"]) {
    const field = number(board.inspector(), name);
    const start = await places(board, board.quickBar(), field);
    await field.selectText();
    for (const [i, key] of [..."120"].entries()) {
      await page.keyboard.type(key);
      expect(await places(board, board.quickBar(), field)).toEqual(start);
      await expect(field).toHaveValue("120".slice(0, i + 1));
    }
    // The cursor is where it was put.
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.type("5");
    await expect(field).toHaveValue("1250");
    await page.keyboard.press("Escape");
    expect(await places(board, board.quickBar(), field)).toEqual(start);
  }
});

test("Nothing moves while a number is typed: the quick bar's button and its control", async ({ board, page }) => {
  await open(board, [text()]);
  const opener = board.quickBar().getByRole("button", { name: "Text size", exact: true });
  await opener.click();
  const field = number(page.getByRole("dialog", { name: "Size of the text" }), "Exact text size");
  const start = await places(board, board.quickBar(), opener, field);
  await field.selectText();
  for (const key of "120") {
    await page.keyboard.type(key);
    expect(await places(board, board.quickBar(), opener, field)).toEqual(start);
  }
  expect(await only(board.drawn())).toMatchObject({ size: 120 });
  await page.keyboard.press("Enter");
  await expect(opener).toHaveText("120");
});

test("Escape in the text size control: the control closes and the text is as before", async ({ board, page }) => {
  await open(board, [text()]);
  await board.quickBar().getByRole("button", { name: "Text size", exact: true }).click();
  const panel = page.getByRole("dialog", { name: "Size of the text" });
  await type(board, number(panel, "Exact text size"), "48");
  expect(await only(board.drawn())).toMatchObject({ size: 48 });
  await page.keyboard.press("Escape");
  await expect(panel).toHaveCount(0);
  expect(await only(board.drawn())).toMatchObject({ size: 24 });
  expect(await only(board.objects())).toMatchObject({ size: 24 });
  expect(await board.selection()).toEqual(["s"]);
  await expect(board.history("Undo")).toBeDisabled();
});

test("a typed width shows on the track, and ends with Escape in the quick bar's control too", { tag: "@regression" }, async ({ board, page }) => {
  await open(board, [shape({})]);
  await board.quickBar().getByRole("button", { name: "Width", exact: true }).click();
  const panel = page.getByRole("dialog", { name: "Line width" });
  await type(board, number(panel, "Exact width"), "12");
  await expect(panel.getByRole("slider")).toHaveAttribute("aria-valuenow", "12");
  expect(await only(board.drawn())).toMatchObject({ width: 12 });
  await page.keyboard.press("Escape");
  await expect(panel).toHaveCount(0);
  expect(await only(board.objects())).toMatchObject({ width: 3 });
  expect(await only(board.drawn())).toMatchObject({ width: 3 });
  await expect(board.history("Undo")).toBeDisabled();
});
