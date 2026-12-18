// tool-selection and drawing-style.
import { expect, test } from "./fixtures";

const TOOLS = ["Select", "Lasso", "Pen", "Line", "Rectangle", "Ellipse", "Arrow", "Text", "Note", "Eraser"];

test("the toolbar shows the ten tools with their keys, the pen pressed", async ({ board }) => {
  for (const [name, key] of TOOLS.map((t, i) => [t, "VSPLROATNE"[i]])) {
    await expect(board.button(name)).toHaveAttribute("title", `${name} (${key})`);
  }
  expect(await board.tool()).toBe("Pen");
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
  for (const name of ["Rectangle", "Red", "Thick", "Pen"]) await board.button(name).click();
  expect(await board.objects()).toEqual([]);
});

test("six colours and three widths, black and medium selected on load", async ({ board }) => {
  for (const name of ["Black", "Red", "Blue", "Green", "Orange", "Grey", "Thin", "Medium", "Thick"]) {
    await expect(board.button(name)).toBeVisible();
  }
  await expect(board.button("Black")).toHaveAttribute("aria-pressed", "true");
  await expect(board.button("Medium")).toHaveAttribute("aria-pressed", "true");
  await board.button("Red").click();
  await expect(board.button("Red")).toHaveAttribute("aria-pressed", "true");
  await expect(board.button("Black")).toHaveAttribute("aria-pressed", "false");
});

test("a thick line is 6 units wide", async ({ board }) => {
  await board.button("Thick").click();
  await board.press("l");
  await board.drag([[200, 300], [500, 300]]);
  expect((await board.objects())[0]).toMatchObject({ type: "line", width: 6 });
});

test("a new colour does not change what is drawn", async ({ board }) => {
  await board.press("r");
  await board.drag([[200, 200], [400, 300]]);
  await board.button("Blue").click();
  await board.drag([[500, 200], [700, 300]]);
  expect((await board.objects()).map((o) => o.color)).toEqual(["#1e1e1e", "#1971c2"]);
  expect(await board.colorAt(200, 250)).toBe("#1e1e1e");
});

test("the style stays when switching tools", async ({ board }) => {
  await board.button("Green").click();
  await board.press("o");
  await expect(board.button("Green")).toHaveAttribute("aria-pressed", "true");
  await board.drag([[200, 200], [400, 300]]);
  expect((await board.objects())[0]).toMatchObject({ type: "ellipse", color: "#2f9e44" });
});

test("thick text is 36 units high", async ({ board, page }) => {
  await board.button("Thick").click();
  await board.press("t");
  await board.click(200, 300);
  await page.keyboard.type("Big");
  await board.press("Escape");
  expect((await board.objects())[0]).toMatchObject({ type: "text", text: "Big", size: 36 });
});
