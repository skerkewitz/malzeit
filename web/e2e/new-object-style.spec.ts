// What new objects take over from the last pick (drawing-style spec).
import { type Board, expect, test } from "./fixtures";

const last = async (board: Board) => (await board.objects()).at(-1)!;
const size = (board: Board, value: number) => board.style(`Text size ${value}`);

async function draw(board: Board, key: "r" | "a", y: number): Promise<void> {
  await board.press(key);
  await board.drag([[200, y], [400, y + 80]]);
}

/** Selects the object drawn at `y` alone, at its left end. */
async function pick(board: Board, y: number): Promise<void> {
  await board.press("v");
  await board.press("Escape");
  await board.click(200, y + 40);
  expect(await board.selection()).toHaveLength(1);
}

test("Picks for the next shape: colour, outline, fill and font go to the next rectangle", async ({ board }) => {
  await draw(board, "r", 200);
  await pick(board, 200);
  for (const name of ["Red", "Dashed", "Light blue", "Serif font"]) await (await board.style(name)).click();
  await draw(board, "r", 400);
  expect(await last(board)).toMatchObject({ color: "#e03131", outline: "dashed", fill: "#d0ebff", font: "serif" });
});

test("Not for new objects: alignment, fit, corners and proportions stay with the rectangle", async ({ board }) => {
  await draw(board, "r", 200);
  await pick(board, 200);
  await (await board.style("Text left")).click();
  await (await board.style("Grow")).click();
  const corners = await board.setting("spinbutton", "Corner radius");
  await corners.fill("16");
  await corners.press("Enter");
  await (await board.keepProportions()).click();
  const own = { textAlign: "left", fit: "grow", radius: 16, keepRatio: true };
  expect(await last(board)).toMatchObject(own);
  await draw(board, "r", 400);
  expect(await board.ids()).toHaveLength(2);
  for (const property of Object.keys(own)) expect(await last(board)).not.toHaveProperty(property);
});

test("A size for the next shape: 36 goes to the next rectangle, and the text tool keeps 24", async ({ board }) => {
  await draw(board, "r", 200);
  await pick(board, 200);
  await (await size(board, 36)).click();
  await draw(board, "r", 400);
  expect(await last(board)).toMatchObject({ type: "shape", textSize: 36 });
  await expect(await size(board, 36)).toHaveAttribute("aria-pressed", "true");
  await board.press("t");
  await expect(await size(board, 24)).toHaveAttribute("aria-pressed", "true");
});

test("A size for the next connector: 24 for two arrows, and texts and shapes keep theirs", async ({ board, page }) => {
  await board.press("t");
  await (await size(board, 64)).click();
  await board.press("a");
  await (await size(board, 24)).click();
  await board.drag([[200, 200], [400, 200]]);
  await board.drag([[200, 300], [400, 300]]);
  await draw(board, "r", 400);
  await board.press("t");
  await board.click(600, 300);
  await page.keyboard.type("Plan");
  await board.press("Escape");
  const [one, two, box, text] = await board.objects();
  for (const arrow of [one, two]) expect(arrow).toMatchObject({ type: "connector", textSize: 24 });
  expect(box).not.toHaveProperty("textSize");
  expect(text).toMatchObject({ size: 64 });
});

test("A size for several kinds: 36 for a rectangle and an arrow is that of both tools", async ({ board }) => {
  await draw(board, "r", 200);
  await draw(board, "a", 400);
  await board.press("v");
  await board.press("Control+a");
  await (await size(board, 36)).click();
  for (const [key, value] of [["r", 36], ["a", 36], ["t", 24]] as const) {
    await board.press(key);
    await expect(await size(board, value)).toHaveAttribute("aria-pressed", "true");
  }
});

test("A size for a recognized box: 36 picked for the shape tool, drawn with the pen and with Tidy up", async ({ board }) => {
  await board.press("r");
  await (await size(board, 36)).click();
  await board.press("p");
  const rough: [number, number][] = [[200, 200], [400, 202], [399, 330], [201, 329], [200, 204]];
  await board.drag(rough, { steps: 6 });
  expect(await last(board)).toMatchObject({ type: "stroke" });
  await board.press("v");
  await board.press("Control+a");
  await board.inspector().getByRole("button", { name: "Tidy up" }).click();
  expect(await last(board)).toMatchObject({ type: "shape", shape: "rect", textSize: 36 });
  await board.press("p");
  await board.button("Recognise shapes").click();
  await board.drag(rough.map(([x, y]): [number, number] => [x + 300, y]), { steps: 6 });
  expect(await board.ids()).toHaveLength(2);
  expect(await last(board)).toMatchObject({ type: "shape", shape: "rect", textSize: 36 });
});

test("choosing Line or Arrow sets the heads back and keeps the text size of new connectors", { tag: "@regression" }, async ({ board }) => {
  await board.press("a");
  await (await size(board, 36)).click();
  await (await board.style("End: No head")).click();
  let y = 150;
  const draw = async () => {
    y += 80;
    await board.drag([[200, y], [500, y]]);
    const { startHead, endHead, textSize } = await last(board);
    return [startHead ?? "none", endHead ?? "none", textSize];
  };
  // The heads that were picked hold for one connector after the other.
  expect(await draw()).toEqual(["none", "none", 36]);
  expect(await draw()).toEqual(["none", "none", 36]);
  await board.press("a");
  expect(await draw()).toEqual(["none", "arrow", 36]);
  await (await board.style("Start: Circle")).click();
  expect(await draw()).toEqual(["circle", "arrow", 36]);
  await board.press("l");
  await expect(await size(board, 36)).toHaveAttribute("aria-pressed", "true");
  expect(await draw()).toEqual(["none", "none", 36]);
});
