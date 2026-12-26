// The rows of the inspector and their popups (inspector spec): what they say, how a popup opens, closes and stands, and the
// popups of Stroke, Font and Layout. The colours are in inspector-colours.spec.ts.
import { expect, test } from "./fixtures";
import { ARROW, LIGHT_BLUE, open, pickAt, popups, RED, rows, shape, TEXT } from "./inspectorRows";

const names = async (board: Parameters<typeof rows>[0]) => (await rows(board)).map((row) => row.split(":")[0]);

test("Read a rectangle: every property says its value, and the panel has no swatches and no fields", async ({ board }) => {
  await open(board, shape("a", 100, { fill: LIGHT_BLUE, width: 6, outline: "dashed", text: "API", markdown: true }));
  expect(await rows(board)).toEqual([`Fill: ${LIGHT_BLUE}`, `Outline: ${RED}`, "Text: As the outline", "Shape: Rectangle", "Corners: 0", "Stroke: 6, dashed", "Shadow: None", "Font: Sans 24", "Layout: Centred, shrinks", "Format: Markdown"]);
  await expect(board.inspector().locator(".ui-swatch, input:not([aria-hidden])")).toHaveCount(0);
  // Every row has room for its value.
  expect(await board.inspector().locator("[data-popup-row]").evaluateAll((els) => els.filter((el) => el.scrollWidth > el.clientWidth).length)).toBe(0);
});

test("The rows of an arrow; The rows of a text: in one order", async ({ board }) => {
  await open(board, ARROW);
  expect(await names(board)).toEqual(["Line", "Stroke", "Route", "Start", "End", "Font", "Format"]);
  await open(board, TEXT);
  expect(await names(board)).toEqual(["Text", "Font", "Layout", "Format"]);
});

test("The rows of a note: Paper, Font and Format", async ({ board }) => {
  await open(board, { id: "n", type: "note", x: 100, y: 200, w: 200, h: 200, text: "", color: "#ffec99" });
  expect(await names(board)).toEqual(["Paper", "Font", "Format"]);
});

test("The rows of a tool: those of the shape tool after the page loads", async ({ board }) => {
  await board.press("r");
  expect(await board.inspector().locator("[data-popup-row]").evaluateAll((els) => els.map((el) => el.getAttribute("aria-label")!.split(":")[0]))).toEqual(["Fill", "Outline", "Shape", "Stroke", "Shadow", "Font", "Format"]);
});

test("A title: Font names the weight and the spacing once they are set", async ({ board }) => {
  await open(board, { ...TEXT, size: 26 });
  await expect(board.inspectorRow("Font")).toHaveAttribute("aria-label", "Font: Sans 26");
  await (await board.style("Semibold weight")).click();
  const spacing = await board.setting("spinbutton", "Letter spacing");
  await spacing.fill("8");
  await spacing.press("Enter");
  await expect(board.inspectorRow("Font")).toHaveAttribute("aria-label", "Font: Sans 26, Semibold, 8%");
});

test("Corners that differ: the row names all four", async ({ board }) => {
  await open(board, shape("a", 100, { radius: [14, 14, 0, 0] }));
  await expect(board.inspectorRow("Corners")).toHaveAttribute("aria-label", "Corners: 14, 14, 0, 0");
});

test("A turned and faded shape: the first row has the angle and the opacity as well", async ({ board }) => {
  await open(board, shape("a", 100, { angle: 30, opacity: 0.4 }));
  await expect(board.inspectorRow("Position and size")).toHaveAttribute("aria-label", /, 30°, 40%$/);
});

test("A click anywhere on a row; Switch to another row: one popup is open at a time, and its row looks active", async ({ board, page }) => {
  await open(board, shape("a", 100));
  await board.open("Fill");
  const box = (await board.inspectorRow("Stroke").boundingBox())!;
  await page.mouse.click(box.x + box.width - 40, box.y + box.height / 2);
  expect(await popups(board)).toEqual(["Stroke"]);
  await expect(board.inspectorRow("Stroke")).toHaveAttribute("aria-expanded", "true");
  await expect(board.inspectorRow("Fill")).toHaveAttribute("aria-expanded", "false");
  // A second click on the row closes it.
  await board.inspectorRow("Stroke").click();
  expect(await popups(board)).toEqual([]);
});

test("Escape closes only the popup: the next one selects nothing", async ({ board }) => {
  await open(board, shape("a", 100));
  await board.open("Shadow");
  await board.press("Escape");
  expect(await popups(board)).toEqual([]);
  expect(await board.selection()).toEqual(["a"]);
  await board.press("Escape");
  expect(await board.selection()).toEqual([]);
});

test("A press on another object: it is selected and the popup is closed", async ({ board }) => {
  await open(board, shape("a", 100), shape("b", 400));
  await board.deselect();
  await pickAt(board, 100);
  expect(await board.selection()).toEqual(["a"]);
  await board.open("Fill");
  await pickAt(board, 400);
  expect(await board.selection()).toEqual(["b"]);
  expect(await popups(board)).toEqual([]);
});

test("The popup of the last row: in a low window each is wholly in sight, beside the rows", async ({ board, page }) => {
  await page.setViewportSize({ width: 1200, height: 600 });
  await open(board, shape("a", 100, { text: "API" }));
  const side = (await board.inspector().boundingBox())!.x;
  for (const name of ["Format", "Fill", "Outline", "Font"]) {
    const box = (await (await board.open(name)).boundingBox())!;
    expect(box.y, name).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height, name).toBeLessThanOrEqual(600);
    expect(box.x + box.width, name).toBeLessThanOrEqual(side);
  }
});

test("Change a style without the mouse: Enter opens the popup, Tab goes through it, and Escape goes back to the row", async ({ board, page }) => {
  await open(board, shape("a", 100));
  await board.inspectorRow("Stroke").focus();
  await page.keyboard.press("Enter");
  const popup = board.popup("Stroke");
  await expect(popup.getByRole("slider", { name: "Width" })).toBeFocused();
  const dashed = popup.getByRole("button", { name: "Dashed" });
  for (let i = 0; i < 5 && !(await dashed.evaluate((el) => el === document.activeElement)); i++) await page.keyboard.press("Tab");
  await page.keyboard.press("Space");
  expect((await board.objects())[0]).toMatchObject({ outline: "dashed" });
  // Past the last choice comes the next row.
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(board.inspectorRow("Shadow")).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Escape");
  await expect(popup).toHaveCount(0);
  await expect(board.inspectorRow("Stroke")).toBeFocused();
  expect(await board.selection()).toEqual(["a"]);
});

test("A key for the board: Delete removes the rectangle after a pick with the mouse", async ({ board }) => {
  await open(board, shape("a", 100));
  await (await board.style("Light blue")).click();
  await board.press("Delete");
  expect(await board.objects()).toEqual([]);
  expect(await popups(board)).toEqual([]);
});

test("Type 0: the outline goes with its row, and comes back as wide as it was", async ({ board }) => {
  await open(board, shape("a", 100, { fill: LIGHT_BLUE }));
  const field = await board.widthField();
  await field.fill("0");
  await field.press("Enter");
  expect((await board.objects())[0]).toMatchObject({ outline: "none", width: 3 });
  await expect(board.inspectorRow("Outline")).toHaveAttribute("aria-label", "Outline: None");
  await expect(board.inspectorRow("Stroke")).toHaveCount(0);
  expect(await popups(board)).toEqual([]);
  await board.press("Control+z");
  expect((await board.objects())[0]).toEqual(shape("a", 100, { fill: LIGHT_BLUE }));
});

test("Type 0 for an arrow: it gets the smallest width", async ({ board }) => {
  await open(board, ARROW);
  await board.width(0);
  expect((await board.objects())[0]).toMatchObject({ width: 0.5 });
});

test("A size of one's own: typed, and one more with the button", async ({ board }) => {
  await open(board, TEXT);
  const popup = await board.open("Font");
  const size = popup.getByRole("spinbutton", { name: "Exact text size" });
  await size.fill("26");
  await size.press("Enter");
  expect((await board.objects())[0]).toMatchObject({ size: 26 });
  await popup.getByRole("button", { name: "One size larger" }).click();
  expect((await board.objects())[0]).toMatchObject({ size: 27 });
  await expect(popup.getByRole("group", { name: "Text size" }).locator('[aria-pressed="true"]')).toHaveCount(0);
});

test("What a fit does: Grow makes the shape as tall as its text, and the popup says so", async ({ board }) => {
  await open(board, shape("a", 100, { text: "A long sentence that needs a good many lines in a shape as narrow as this one is" }));
  await (await board.style("Grow")).click();
  expect((await board.objects())[0].h).toBeGreaterThan(150);
  await expect(board.inspectorRow("Layout")).toHaveAttribute("aria-label", "Layout: Centred, grows");
  await expect(board.popup("Layout")).toContainText(/taller/);
});

test("Several widths: the row names them, and the field says Mixed", async ({ board }) => {
  await open(board, shape("a", 100, { width: 2 }), shape("b", 400, { width: 6 }), ARROW);
  await expect(board.inspectorRow("Stroke")).toHaveAttribute("aria-label", "Stroke: 2, 3, 6, solid");
  await expect(await board.widthField()).toHaveValue("");
  await expect(await board.widthField()).toHaveAttribute("placeholder", "Mixed");
});

test("A note and a shape together; Plain for a note and a shape: a pick changes the objects that have the setting", async ({ board }) => {
  const note = { id: "n", type: "note", x: 100, y: 200, w: 200, h: 200, text: "", color: "#ffec99", font: "sans", markdown: true };
  await open(board, note, shape("a", 400, { text: "API", font: "serif" }));
  await expect(board.inspectorRow("Font")).toHaveAttribute("aria-label", /^Font: 2 fonts/);
  await expect(board.inspectorRow("Format")).toHaveAttribute("aria-label", "Format: Markdown, Plain");
  await expect((await board.setting("group", "Text format")).locator('[aria-pressed="true"]')).toHaveCount(0);
  await (await board.style("Mono font")).click();
  await (await board.style("Plain")).click();
  await (await board.style("Light blue")).click();
  const [paper, rect] = await board.objects();
  expect(paper).toMatchObject({ font: "mono", color: "#ffec99" });
  expect(rect).toMatchObject({ font: "mono", color: RED, fill: LIGHT_BLUE });
  for (const o of [paper, rect]) expect(o.markdown ?? false).toBe(false);
  // Plain is now for new notes and for new shapes.
  for (const key of ["n", "r"]) {
    await board.press(key);
    await expect(await board.style("Plain")).toHaveAttribute("aria-pressed", "true");
  }
});

test("Align without a popup: the buttons stand in the panel", async ({ board }) => {
  await open(board, shape("a", 100), shape("b", 400, { y: 350 }));
  await board.inspector().getByRole("button", { name: "Align left" }).click();
  expect((await board.objects()).map((o) => o.x)).toEqual([100, 100]);
  expect(await popups(board)).toEqual([]);
});

test("A frame alone: its position and size, the rows of its fill and its outline, its name and its grids", async ({ board }) => {
  await open(board, { id: "f", type: "frame", x: 100, y: 200, w: 300, h: 300, name: "Plan" });
  expect(await rows(board)).toEqual(["Fill: #ffffff", "Outline: Thin", "Stroke: Thin"]);
  await expect(board.inspectorRow("Position and size")).toBeVisible();
  await expect(board.inspector().getByRole("textbox", { name: "Name" })).toHaveValue("Plan");
  await expect(board.inspector().getByRole("button", { name: "Add grid" })).toBeVisible();
});
