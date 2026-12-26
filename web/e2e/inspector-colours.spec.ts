// The colours in the inspector: what their rows say, and the colour popup (inspector and drawing-style specs).
import { type Board, expect, test } from "./fixtures";
import { ARROW, BLUE, LIGHT_BLUE, LIGHT_GREEN, open, RED, rows, shape, TEXT } from "./inspectorRows";
import type { Locator } from "@playwright/test";

const first = async (board: Board) => (await board.objects())[0]!;
const pressed = (where: Locator) => where.locator('[aria-pressed="true"]').evaluateAll((els) => els.map((el) => el.getAttribute("aria-label")));
const wheel = (popup: Locator) => popup.getByRole("slider", { name: "Hue and saturation" });

/** Drags over the wheel of `popup` to its share `to` of the width, and gives what the board showed on the way. */
async function overWheel(board: Board, popup: Locator, to: number): Promise<string> {
  const b = (await wheel(popup).boundingBox())!;
  const { mouse } = board.page;
  await mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await mouse.down();
  await mouse.move(b.x + b.width * to, b.y + b.height / 2, { steps: 3 });
  await board.frame();
  const shown = String((await board.drawn())[0]!.color);
  await mouse.up();
  await board.frame();
  return shown;
}

test("Colours in words and digits: the hex value, the opacity only when there is one, the kind of a gradient, and None", async ({ board }) => {
  const linear = { kind: "linear", from: [0.5, 0], to: [0.5, 1], stops: [[1, BLUE]] };
  for (const [more, says] of [[{ fill: LIGHT_BLUE }, LIGHT_BLUE], [{ fill: `${LIGHT_BLUE}80` }, `${LIGHT_BLUE}80`], [{ fill: LIGHT_BLUE, gradient: linear }, "Linear"], [{}, "None"]] as const) {
    await open(board, shape("a", 100, more));
    await expect(board.inspectorRow("Fill")).toHaveAttribute("aria-label", `Fill: ${says}`);
  }
});

test("Two colours: a dot for each, and their number", async ({ board }) => {
  await open(board, shape("a", 100), shape("b", 400, { color: BLUE }));
  await expect(board.inspectorRow("Outline")).toContainText("2 colours");
  await expect(board.inspectorRow("Outline").locator(".dot")).toHaveCount(2);
  await expect(board.inspectorRow("Fill")).toContainText("None");
});

test("Try several fills: the popup stays, also with undo, and follows", async ({ board }) => {
  await open(board, shape("a", 100));
  const popup = await board.open("Fill");
  for (const name of ["Light blue", "Light green"]) await popup.getByRole("button", { name, exact: true }).click();
  expect((await first(board)).fill).toBe(LIGHT_GREEN);
  await board.press("Control+z");
  expect((await first(board)).fill).toBe(LIGHT_BLUE);
  await expect(popup).toBeVisible();
  await expect(popup.getByRole("button", { name: "Light blue", exact: true })).toHaveAttribute("aria-pressed", "true");
});

test("A selected blue: the edge lies inside the circle, which is as large as the others, and a white line parts it from blue", async ({ board }) => {
  await open(board, ARROW);
  const popup = await board.open("Line");
  const circle = (name: string) => popup.getByRole("button", { name, exact: true }).locator(".ui-color");
  const look = async (name: string) => ({ edge: await circle(name).evaluate((el) => getComputedStyle(el).boxShadow), size: (await circle(name).boundingBox())!.width });
  const other = (await circle("Black").boundingBox())!.width;
  await popup.getByRole("button", { name: "Blue", exact: true }).click();
  const blue = await look("Blue");
  await popup.getByRole("button", { name: "Red", exact: true }).click();
  const red = await look("Red");
  for (const { edge, size } of [blue, red]) {
    expect(edge).toContain("inset");
    expect(size).toBe(other);
  }
  expect(blue.edge).toContain("rgb(255, 255, 255)");
  expect(red.edge).not.toContain("rgb(255, 255, 255)");
});

test("The popup of an outline: None and Plain, the six colours, the wheel, brightness, opacity and hex", async ({ board }) => {
  await open(board, shape("a", 100, { fill: LIGHT_BLUE }));
  const popup = await board.open("Outline");
  expect(await pressed(popup)).toEqual(["Plain outline", "Red"]);
  await expect(popup.getByRole("group", { name: "Outline colour" }).getByRole("button")).toHaveCount(6);
  await expect(wheel(popup)).toBeVisible();
  for (const name of ["Brightness", "Opacity"]) await expect(popup.getByRole("slider", { name, exact: true })).toBeVisible();
  await expect(popup.getByRole("textbox", { name: "Hex" })).toHaveValue(RED);
});

test("A colour from the wheel: the board shows each, and letting go is one change", async ({ board }) => {
  await open(board, shape("a", 100));
  const popup = await board.open("Outline");
  const shown = await overWheel(board, popup, 0.9);
  expect(shown).not.toBe(RED);
  expect((await first(board)).color).toBe(shown);
  await board.press("Control+z");
  expect((await first(board)).color).toBe(RED);
  await expect(popup).toBeVisible();
});

test("Several colours tried in the inspector: only the last is under Recently used", async ({ board }) => {
  await open(board, shape("a", 100, { fill: LIGHT_BLUE }));
  const popup = await board.open("Outline");
  let last = "";
  for (const to of [0.9, 0.2, 0.7]) last = await overWheel(board, popup, to);
  await board.closePopup();
  const recent = (await board.open("Fill")).getByRole("group", { name: "Recently used" }).getByRole("button");
  await expect(recent).toHaveCount(1);
  await expect(recent).toHaveAttribute("aria-label", last);
});

test("Unfold the palette: any colour in one click, and it stays unfolded for the next popup", async ({ board }) => {
  await open(board, shape("a", 100));
  const popup = await board.open("Outline");
  await popup.getByRole("button", { name: "All colours" }).click();
  await popup.getByRole("button", { name: "Note purple" }).click();
  expect((await first(board)).color).toBe("#d0bfff");
  await expect(popup).toBeVisible();
  const fill = await board.open("Fill");
  await expect(fill.getByRole("button", { name: "Note purple" })).toBeVisible();
  // Edit palette… stays in the same popup, with a way back.
  await fill.getByRole("button", { name: "Edit palette…" }).click();
  await expect(fill.getByRole("textbox", { name: "Name of Red", exact: true })).toBeVisible();
  await fill.getByRole("button", { name: "Back to the colours" }).click();
  await expect(fill.getByRole("button", { name: "Note purple" })).toBeVisible();
});

test("From None to a colour: Plain comes with it, and the wheel", async ({ board }) => {
  await open(board, shape("a", 100));
  const popup = await board.open("Fill");
  expect(await pressed(popup)).toEqual(["No fill"]);
  await expect(wheel(popup)).toHaveCount(0);
  await popup.getByRole("button", { name: "Light green", exact: true }).click();
  expect(await pressed(popup)).toEqual(["Plain fill", "Light green"]);
  await expect(wheel(popup)).toBeVisible();
});

test("No kinds for an arrow: the popup starts with the colours", async ({ board }) => {
  await open(board, ARROW);
  expect(await (await board.open("Line")).getByRole("group").evaluateAll((els) => els.map((el) => el.getAttribute("aria-label")))).toEqual(["Line colour"]);
});

test("Choose the end to colour: first the second one, then the left", async ({ board }) => {
  await open(board, shape("a", 100, { fill: "#ffffff", gradient: { kind: "linear", from: [0.5, 0], to: [0.5, 1], stops: [[1, BLUE]] } }));
  const popup = await board.open("Fill");
  await popup.getByRole("button", { name: /^Light green/ }).click();
  await popup.getByRole("button", { name: "Set the first colour" }).click();
  await popup.getByRole("button", { name: /^Light red/ }).click();
  expect(await first(board)).toMatchObject({ fill: "#ffe3e3", gradient: { stops: [[1, LIGHT_GREEN]] } });
});

test("Away and back: None takes the outline away, and Plain brings it back solid, as red and as wide", async ({ board }) => {
  await open(board, shape("a", 100, { fill: LIGHT_BLUE, width: 6, outline: "dashed" }));
  await (await board.style("No outline")).click();
  expect((await first(board)).outline).toBe("none");
  await (await board.style("Plain outline")).click();
  expect(await first(board)).toEqual(shape("a", 100, { fill: LIGHT_BLUE, width: 6 }));
});

test("A pick brings all outlines back: blue for the shape with one and for the one without", async ({ board }) => {
  await open(board, shape("a", 100, { fill: LIGHT_BLUE, outline: "none" }), shape("b", 400));
  await (await board.style("Blue")).click();
  for (const o of await board.objects()) {
    expect(o.color).toBe(BLUE);
    expect(o).not.toHaveProperty("outline");
  }
  await board.press("Control+z");
  expect(await first(board)).toMatchObject({ color: RED, outline: "none" });
});

test("None cannot be picked: it is greyed out and says why", async ({ board }) => {
  await open(board, shape("a", 100));
  const none = await board.style("No outline");
  await expect(none).toHaveAttribute("aria-disabled", "true");
  expect(await board.tip(none)).toContain("Nothing of the shape would be left to see");
  await none.click({ force: true });
  expect(await first(board)).toEqual(shape("a", 100));
  await expect(board.history("Undo")).toBeDisabled();
});

test("A loose text beside a shape with a text: Text is for the shape's, and Outline says that others have its colour", async ({ board }) => {
  await open(board, shape("a", 100, { text: "API", color: BLUE }), { ...TEXT, color: BLUE });
  await (await board.style("White text")).click();
  await (await board.style("Red")).click();
  expect(await board.objects()).toMatchObject([{ textColor: "#ffffff", color: RED }, { color: RED }]);
  await expect(board.popup("Outline")).toContainText("Other texts have this colour too.");
  expect(await rows(board)).toContain("Text: #ffffff");
});
