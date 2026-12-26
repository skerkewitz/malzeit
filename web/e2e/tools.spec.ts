// tool-selection and drawing-style, and the toolbar's place from page-layout's "On load".
import { expect, test, toolbar, kindOf } from "./fixtures";

const TOOLS = ["Select", "Lasso", "Pen", "Highlighter", "Shape", "Connector", "Text", "Note", "Frame", "Eraser", "Laser pointer"];

test("Toolbar on load: the eleven tools with their keys, the shape button showing a rectangle, the connector button an arrow, the pen pressed", async ({ board }) => {
  for (const [name, key] of TOOLS.map((t, i) => [t, "VSPHRATNFEK"[i]])) {
    // The second line says what the tool draws next.
    const setting = { Pen: " Black, width 3", Highlighter: " Yellow, width 30", Shape: " Rectangle", Connector: " Arrow", Text: " Black, size 24", Note: " Yellow", "Laser pointer": " Its trail fades by itself and is never on the board" }[name] ?? "";
    expect(await board.tip(board.button(name))).toBe(`${name} [${key}]${setting}`);
  }
  expect(await board.tool()).toBe("Pen");
});

test("On load: the toolbar at the top centre", async ({ board, page }) => {
  // Wide enough that the board's name leaves it in the middle.
  await page.setViewportSize({ width: 1400, height: 800 });
  await board.frame();
  const box = (await toolbar(page).boundingBox())!;
  const canvas = (await page.locator("canvas").first().boundingBox())!;
  expect(box.y).toBeLessThan(30);
  expect(Math.abs(box.x + box.width / 2 - (canvas.x + canvas.width / 2))).toBeLessThan(2);
  expect(await board.tool()).toBe("Pen");
});

test("Keys on the buttons: each tool shows its key", async ({ board }) => {
  await expect(board.button("Shape")).toContainText("R");
  await expect(board.button("Note")).toContainText("N");
  await expect(board.button("Mermaid diagram")).toContainText("M");
});

test("Only tools in the toolbar: no colours, widths, file, room or undo buttons", async ({ board }) => {
  const names = await board.toolbar().getByRole("button").evaluateAll((els) => els.map((el) => el.getAttribute("aria-label")));
  expect(names).toEqual(["Tool selection lock", ...TOOLS.slice(0, 3), "Choose the pen", "Highlighter", "Choose the highlighter", "Shape", "Choose the shape", "Connector", "Choose the connector", ...TOOLS.slice(6), "Mermaid diagram", "Choose the diagram type", "Recognise shapes"]);
});

test("Pick a tool with the mouse: a click on a tool button picks it", async ({ board }) => {
  await board.button("Shape").click();
  expect(await board.tool()).toBe("Shape");
});

test("Switch with a key; Note tool by key; Frame tool by key; Select and lasso by key; Highlighter by key: each key picks its tool", async ({ board }) => {
  for (const [key, name] of [["r", "Shape"], ["l", "Connector"], ["o", "Shape"], ["a", "Connector"], ["t", "Text"], ["n", "Note"], ["f", "Frame"], ["e", "Eraser"], ["v", "Select"], ["s", "Lasso"], ["h", "Highlighter"], ["p", "Pen"]]) {
    await board.press(key);
    expect(await board.tool()).toBe(name);
  }
});

test("Ellipse by key: O picks the shape tool with the ellipse, and R keeps it", async ({ board }) => {
  await board.press("o");
  expect(await board.tool()).toBe("Shape");
  expect(await board.tip(board.button("Shape"))).toBe("Shape [R] Ellipse");
  await board.press("p");
  await board.press("r");
  await board.drag([[200, 200], [400, 300]]);
  expect((await board.objects()).map(kindOf)).toEqual(["ellipse"]);
});

test("R keeps the chosen shape: the cylinder from the shape row", async ({ board }) => {
  await board.chooseShape("Cylinder");
  expect(await board.tool()).toBe("Shape");
  await board.press("p");
  await board.press("r");
  expect(await board.tip(board.button("Shape"))).toBe("Shape [R] Cylinder");
  await board.drag([[200, 200], [400, 300]]);
  expect((await board.objects()).map(kindOf)).toEqual(["cylinder"]);
});

test("tool keys do nothing with Ctrl, Alt or Meta, or during a drag", { tag: "@regression" }, async ({ board, page }) => {
  for (const key of ["Control+r", "Alt+r", "Meta+r"]) {
    await board.press(key);
    expect(await board.tool()).toBe("Pen");
  }
  await page.mouse.move(200, 400);
  await page.mouse.down();
  await page.mouse.move(300, 400, { steps: 3 });
  await board.press("r");
  await page.mouse.up();
  expect(await board.tool()).toBe("Pen");
});

test("Several rectangles in a row: with the tool selection lock on, the tool stays active after drawing", async ({ board }) => {
  await board.press("r");
  await board.drag([[200, 200], [300, 300]]);
  await board.drag([[400, 200], [500, 300]]);
  expect(await board.tool()).toBe("Shape");
  expect((await board.objects()).map(kindOf)).toEqual(["rect", "rect"]);
});

test("Click a toolbar button: nothing is drawn", async ({ board }) => {
  for (const name of ["Shape", "Connector", "Pen"]) await board.button(name).click();
  await (await board.style("Red")).click();
  await board.width(6);
  expect(await board.objects()).toEqual([]);
});

test("six colours and the width in the inspector, black and 3 on load", { tag: "@regression" }, async ({ board }) => {
  for (const name of ["Black", "Red", "Blue", "Green", "Orange", "Grey"]) {
    await expect(await board.style(name)).toBeVisible();
  }
  await expect(await board.style("Black")).toHaveAttribute("aria-pressed", "true");
  await expect(await board.widthField()).toHaveValue("3");
  await (await board.style("Red")).click();
  await expect(await board.style("Red")).toHaveAttribute("aria-pressed", "true");
  await expect(await board.style("Black")).toHaveAttribute("aria-pressed", "false");
});

test("Pick a width: a line drawn at 6 is 6 units wide", async ({ board }) => {
  await board.width(6);
  await board.press("l");
  await board.drag([[200, 300], [500, 300]]);
  expect((await board.objects())[0]).toMatchObject({ type: "connector", width: 6 });
});

test("Change colour after drawing: what is drawn keeps its colour", async ({ board }) => {
  await board.press("r");
  await board.drag([[200, 200], [400, 300]]);
  await (await board.style("Blue")).click();
  await board.drag([[500, 200], [700, 300]]);
  expect((await board.objects()).map((o) => o.color)).toEqual(["#1e1e1e", "#1971c2"]);
  expect(await board.colorAt(200, 250)).toBe("#1e1e1e");
});

test("Switch tools: the style stays", async ({ board }) => {
  await (await board.style("Green")).click();
  await board.press("o");
  await expect(await board.style("Green")).toHaveAttribute("aria-pressed", "true");
  await board.drag([[200, 200], [400, 300]]);
  expect((await board.objects())[0]).toMatchObject({ type: "shape", shape: "ellipse", color: "#2f9e44" });
});

test("Large text: it is 36 units high, whatever the width", async ({ board, page }) => {
  await board.width(1.5);
  await board.press("t");
  await (await board.style("Text size 36")).click();
  await board.click(200, 300);
  await page.keyboard.type("Big");
  await board.press("Escape");
  expect((await board.objects())[0]).toMatchObject({ type: "text", text: "Big", size: 36 });
});

test("Line and arrow by key: L picks the connector tool with Line, A with Arrow, and its button shows which", async ({ board }) => {
  await board.press("l");
  expect(await board.tool()).toBe("Connector");
  expect(await board.tip(board.button("Connector"))).toBe("Connector [L] Line");
  await board.press("a");
  expect(await board.tool()).toBe("Connector");
  expect(await board.tip(board.button("Connector"))).toBe("Connector [A] Arrow");
});
