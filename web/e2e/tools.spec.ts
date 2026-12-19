// tool-selection and drawing-style.
import { expect, test, toolbar } from "./fixtures";

const TOOLS = ["Select", "Lasso", "Pen", "Line", "Rectangle", "Ellipse", "Arrow", "Text", "Note", "Eraser"];

test("the toolbar shows the ten tools with their keys, the pen pressed", async ({ board }) => {
  for (const [name, key] of TOOLS.map((t, i) => [t, "VSPLROATNE"[i]])) {
    await expect(board.button(name)).toHaveAttribute("title", `${name} (${key})`);
  }
  expect(await board.tool()).toBe("Pen");
});

test("Toolbar on load: at the top centre", async ({ board, page }) => {
  const box = (await toolbar(page).boundingBox())!;
  const canvas = (await page.locator("canvas").first().boundingBox())!;
  expect(box.y).toBeLessThan(30);
  expect(Math.abs(box.x + box.width / 2 - (canvas.x + canvas.width / 2))).toBeLessThan(2);
  expect(await board.tool()).toBe("Pen");
});

test("Keys on the buttons: each tool shows its key", async ({ board }) => {
  await expect(board.button("Rectangle")).toContainText("R");
  await expect(board.button("Note")).toContainText("N");
  await expect(board.button("Mermaid diagram")).toContainText("M");
});

test("Only tools in the toolbar: no colours, widths, file, room or undo buttons", async ({ board }) => {
  const names = await board.toolbar().getByRole("button").evaluateAll((els) => els.map((el) => el.getAttribute("aria-label")));
  expect(names).toEqual([...TOOLS, "Mermaid diagram", "Recognise shapes"]);
});

test("a click on a tool button picks it", async ({ board }) => {
  await board.button("Rectangle").click();
  expect(await board.tool()).toBe("Rectangle");
});

test("each key picks its tool", async ({ board }) => {
  for (const [key, name] of [["r", "Rectangle"], ["l", "Line"], ["o", "Ellipse"], ["a", "Arrow"], ["t", "Text"], ["n", "Note"], ["e", "Eraser"], ["v", "Select"], ["s", "Lasso"], ["p", "Pen"]]) {
    await board.press(key);
    expect(await board.tool()).toBe(name);
  }
});

test("tool keys do nothing with Ctrl, Alt or Meta, or during a drag", async ({ board, page }) => {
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

test("the tool stays active after drawing", async ({ board }) => {
  await board.press("r");
  await board.drag([[200, 200], [300, 300]]);
  await board.drag([[400, 200], [500, 300]]);
  expect(await board.tool()).toBe("Rectangle");
  expect((await board.objects()).map((o) => o.type)).toEqual(["rect", "rect"]);
});

test("clicks on the toolbar draw nothing", async ({ board }) => {
  for (const name of ["Rectangle", "Ellipse", "Pen"]) await board.button(name).click();
  await board.style("Red").click();
  await board.style("Thick").click();
  expect(await board.objects()).toEqual([]);
});

test("six colours and three widths in the inspector, black and medium selected on load", async ({ board }) => {
  for (const name of ["Black", "Red", "Blue", "Green", "Orange", "Grey", "Thin", "Medium", "Thick"]) {
    await expect(board.style(name)).toBeVisible();
  }
  await expect(board.style("Black")).toHaveAttribute("aria-pressed", "true");
  await expect(board.style("Medium")).toHaveAttribute("aria-pressed", "true");
  await board.style("Red").click();
  await expect(board.style("Red")).toHaveAttribute("aria-pressed", "true");
  await expect(board.style("Black")).toHaveAttribute("aria-pressed", "false");
});

test("a thick line is 6 units wide", async ({ board }) => {
  await board.style("Thick").click();
  await board.press("l");
  await board.drag([[200, 300], [500, 300]]);
  expect((await board.objects())[0]).toMatchObject({ type: "line", width: 6 });
});

test("a new colour does not change what is drawn", async ({ board }) => {
  await board.press("r");
  await board.drag([[200, 200], [400, 300]]);
  await board.style("Blue").click();
  await board.drag([[500, 200], [700, 300]]);
  expect((await board.objects()).map((o) => o.color)).toEqual(["#1e1e1e", "#1971c2"]);
  expect(await board.colorAt(200, 250)).toBe("#1e1e1e");
});

test("the style stays when switching tools", async ({ board }) => {
  await board.style("Green").click();
  await board.press("o");
  await expect(board.style("Green")).toHaveAttribute("aria-pressed", "true");
  await board.drag([[200, 200], [400, 300]]);
  expect((await board.objects())[0]).toMatchObject({ type: "ellipse", color: "#2f9e44" });
});

test("thick text is 36 units high", async ({ board, page }) => {
  await board.style("Thick").click();
  await board.press("t");
  await board.click(200, 300);
  await page.keyboard.type("Big");
  await board.press("Escape");
  expect((await board.objects())[0]).toMatchObject({ type: "text", text: "Big", size: 36 });
});
