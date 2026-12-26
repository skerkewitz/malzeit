// Shapes with a meaning (shape-meanings spec), and their meaning in a file (board-files spec).
import { fixture } from "../tests/fixtures/old-versions";
import { Board, expect, test } from "./fixtures";
import { openFile, save } from "./files";

const MEANINGS = [
  ["Start / end", { shape: "rect", radius: 9999, meaning: "start" }],
  ["Step", { shape: "rect", radius: 16, meaning: "step" }],
  ["Decision", { shape: "diamond", meaning: "decision" }],
  ["Person", { shape: "person" }],
  ["System", { shape: "rect", meaning: "system" }],
  ["Data store", { shape: "cylinder", meaning: "store" }],
  ["Document", { shape: "document" }],
] as const;

/** Draws `name` from (x, y), 200 by 120, and selects it. */
async function draw(board: Board, name: string, x = 300, y = 300): Promise<void> {
  await board.chooseShape(name);
  await board.drag([[x, y], [x + 200, y + 120]]);
  await board.press("v");
  // Where every form but the diamond's has its outline: the diamond's left corner, and their left side.
  await board.click(x, y + 60);
}

/** Expects the inspector to show `name`, and no other shape, as chosen. */
async function shown(board: Board, name: string, group: string): Promise<void> {
  const popup = await board.open("Shape");
  const chosen = popup.locator("[role=group]:is([aria-label='What happens'], [aria-label='What exists'], [aria-label='Plain shapes'], [aria-label='More shapes']) [aria-pressed=true]");
  await expect(chosen).toHaveCount(1);
  await expect(popup.getByRole("group", { name: group }).getByRole("button", { name, exact: true })).toHaveAttribute("aria-pressed", "true");
}

/** Picks `name` in the quick bar's menu of shapes. */
async function pick(board: Board, name: string): Promise<void> {
  await board.quickBar().getByRole("button", { name: "Shape", exact: true }).click();
  await board.page.getByRole("menu", { name: "Shape" }).getByRole("menuitemradio", { name, exact: true }).click();
  await board.frame();
}

test("Draw each meaning: its form fills the box in the chosen colour, and the inspector shows it", async ({ board }) => {
  await board.press("r");
  await (await board.style("Red")).click();
  for (const [i, [name, form]] of MEANINGS.entries()) {
    const [x, y] = [40 + (i % 4) * 230, 250 + Math.floor(i / 4) * 200];
    await draw(board, name, x, y);
    expect(await board.tip(board.button("Shape"))).toBe(`Shape [R] ${name}`);
    const drawn = (await board.objects()).at(-1)!;
    expect(drawn).toEqual({ id: drawn.id, type: "shape", x, y, w: 200, h: 120, color: "#e03131", width: 3, markdown: true, font: "sans", ...form });
    await shown(board, name, i < 3 ? "What happens" : "What exists");
  }
});

test("A plain rectangle stays plain: R draws one after the page loads", async ({ board }) => {
  await board.press("r");
  await board.drag([[300, 300], [500, 420]]);
  await board.press("v");
  await board.click(300, 360);
  expect((await board.objects())[0]).not.toHaveProperty("meaning");
  await shown(board, "Rectangle", "Plain shapes");
});

test("Text and an arrow: a person's text is below its head, and the arrow ends at both outlines", async ({ board, page }) => {
  await draw(board, "Person", 100, 300);
  await draw(board, "Document", 600, 300);
  await page.mouse.dblclick(200, 390);
  await page.keyboard.type("Customer");
  await board.press("Escape");
  await board.press("Escape");
  // The head is 48 high; the text is in the body.
  expect(await board.darkPixels(200, 385, 20)).toBeGreaterThan(50);
  expect(await board.darkPixels(200, 324, 10)).toBe(0);
  await board.press("a");
  await board.drag([[200, 390], [700, 360]]);
  const [person, document, arrow] = await board.objects();
  expect(person).toMatchObject({ text: "Customer" });
  expect(arrow).toMatchObject({ start: { id: person.id }, end: { id: document.id } });
  await board.press("Escape");
  // The line shows between the two and not inside the document.
  expect(await board.ink(450, 375, 4)).toBeGreaterThan(50);
  expect(await board.ink(650, 363, 4)).toBe(0);
});

test("The tool option bar of the shape tool: four groups with their headings, the rectangle pressed", async ({ board }) => {
  await board.press("r");
  const row = board.toolRow("Shapes");
  const groups = await row.getByRole("group").evaluateAll((els) => els.map((el) => [el.getAttribute("aria-label"), el.querySelectorAll("button").length]));
  expect(groups).toEqual([["What happens", 3], ["What exists", 4], ["Plain shapes", 8], ["More shapes", 10]]);
  for (const name of ["What happens", "What exists", "Plain shapes", "More shapes", "Start / end", "Data store"]) await expect(row.getByText(name, { exact: true })).toBeVisible();
  await expect(row.locator("[aria-pressed=true]")).toHaveCount(1);
  await expect(row.getByRole("group", { name: "Plain shapes" }).getByRole("button", { name: "Rectangle" })).toHaveAttribute("aria-pressed", "true");
});

test("A meaning at the end of an arrow: Decision is added to a step, open for writing", async ({ board, page }) => {
  await draw(board, "Step", 200, 300);
  await board.drag([[418, 360], [500, 360], [600, 360]]);
  await page.getByRole("menu", { name: "Add at the end" }).getByRole("group", { name: "What happens" }).getByRole("menuitem", { name: "Decision" }).click();
  await page.keyboard.type("ok?");
  await board.press("Escape");
  expect(await board.objects()).toContainEqual(expect.objectContaining({ shape: "diamond", meaning: "decision", text: "ok?" }));
  expect((await board.objects())[0]).toMatchObject({ meaning: "step" });
});

test("Rectangle to data store: box, colour and text stay, one step of undo", async ({ board, page }) => {
  await board.press("r");
  await (await board.style("Red")).click();
  await board.drag([[300, 300], [500, 420]]);
  await board.press("v");
  await page.mouse.dblclick(400, 360);
  await page.keyboard.type("orders");
  await board.press("Escape");
  await board.click(300, 360);
  const [before] = await board.objects();
  await pick(board, "Data store");
  expect(await board.objects()).toEqual([{ ...before, shape: "cylinder", meaning: "store" }]);
  expect(await board.tip(board.quickBar().getByRole("button", { name: "Shape", exact: true }))).toBe("Shape Data store");
  await board.press("Control+z");
  expect(await board.objects()).toEqual([before]);
});

test("Decision to ellipse and back: the diamond is plain", async ({ board }) => {
  await draw(board, "Decision");
  await pick(board, "Ellipse");
  await pick(board, "Diamond");
  expect((await board.objects())[0]).toMatchObject({ shape: "diamond" });
  expect((await board.objects())[0]).not.toHaveProperty("meaning");
  await shown(board, "Diamond", "Plain shapes");
});

test("Other corners: a step with a radius of 24 is a rounded box", async ({ board, page }) => {
  await draw(board, "Step");
  await (await board.setting("spinbutton", "Corner radius")).fill("24");
  await page.keyboard.press("Enter");
  await board.frame();
  expect((await board.objects())[0]).toMatchObject({ radius: 24 });
  expect((await board.objects())[0]).not.toHaveProperty("meaning");
  await shown(board, "Rounded box", "Plain shapes");
});

test("Resize a step: twice as wide and light blue it is still a step", async ({ board }) => {
  await draw(board, "Step", 200, 300);
  await (await board.style("Light blue")).click();
  await board.drag([[402, 422], [500, 422], [602, 422]]);
  const [step] = await board.objects();
  expect(step).toMatchObject({ meaning: "step", fill: "#d0ebff", radius: 16 });
  expect(step.w as number).toBeGreaterThan(380);
  await shown(board, "Step", "What happens");
});

test("Meanings come back: a step, a decision and a person from a file", async ({ board }) => {
  await draw(board, "Step", 100, 300);
  await draw(board, "Decision", 400, 300);
  await draw(board, "Person", 700, 300);
  const objects = await board.objects();
  const { name, data } = await save(board);
  await board.press("Control+a");
  await board.press("Delete");
  await openFile(board, name, JSON.stringify(data), { answer: "Replace" });
  expect(await board.objects()).toEqual(objects);
  await board.press("v");
  await board.click(...(await place(board, 100, 360)));
  await shown(board, "Step", "What happens");
  await board.click(...(await place(board, 400, 360)));
  await shown(board, "Decision", "What happens");
  await board.click(...(await place(board, 700, 360)));
  await shown(board, "Person", "What exists");
});

/** Where the board's point (x, y) is on the page. */
async function place(board: Board, x: number, y: number): Promise<[number, number]> {
  const view = await board.view();
  return [(x - view.x) * view.zoom, (y - view.y) * view.zoom];
}

test("An old diamond: from a file of malzeit 0.7.0 it is plain", async ({ board }) => {
  await openFile(board, "0.7.0.malzeit", fixture("0.7.0.malzeit"));
  const diamond = (await board.objects()).find((o) => o.shape === "diamond")! as unknown as Record<"x" | "y" | "h", number>;
  await board.press("v");
  await board.click(...(await place(board, diamond.x, diamond.y + diamond.h / 2)));
  await shown(board, "Diamond", "Plain shapes");
});

test("the row of shapes stays two lines high with a wide system font @regression", async ({ board, page }) => {
  await board.press("r");
  // As much wider as the widest system fonts are.
  await page.evaluate(() => document.documentElement.style.setProperty("--ui-font", "14px/1.35 system-ui, sans-serif"));
  const top = async (name: string) => (await board.toolRow("Shapes").getByRole("button", { name }).boundingBox())!.y;
  expect(await top("Document")).toBe(await top("Step"));
  expect((await board.toolRow("Shapes").boundingBox())!.height).toBeLessThan(120);
});

test("The corners of a step: the tooltips say that other corners take the meaning away, for a plain rectangle not", async ({ board, page }) => {
  await draw(board, "Step");
  const corners = board.quickBar().getByRole("button", { name: "Corners", exact: true });
  const radius = await board.setting("spinbutton", "Corner radius");
  expect(await board.tip(corners)).toBe("Corners 16. Other corners take the meaning away");
  expect(await board.tip(radius)).toBe("Corner radius Other corners take the meaning away");
  await corners.click();
  await page.getByRole("menuitemradio", { name: "None", exact: true }).click();
  expect((await board.objects())[0]!.meaning).toBeUndefined();
  expect(await board.tip(corners)).toBe("Corners None");
});
