// Taking a colour from the board (drawing-style spec, "The loupe").
import type { Locator } from "@playwright/test";
import { type Board, type BoardObject, expect, test } from "./fixtures";

const glass = (board: Board) => board.page.getByLabel("Colour under the loupe");
const hex = (panel: Locator) => panel.getByRole("textbox", { name: "Hex" });

/** A rectangle from (150, 500) to (250, 600), selected, with the picker of its fill open. */
async function pickerOfFill(board: Board): Promise<{ id: string; panel: Locator }> {
  await board.press("r");
  await board.drag([[150, 500], [250, 600]]);
  await board.press("v");
  await board.click(150, 550);
  return { id: (await board.objects()).at(-1)!.id, panel: await board.picker(board.quickBar().getByRole("button", { name: "Fill", exact: true })) };
}

const loupe = (panel: Locator) => panel.getByRole("button", { name: "Take a colour from the board" }).click();
const fillOf = async (board: Board, id: string) => ((await board.objects()).find((o) => o.id === id) as BoardObject & { fill?: string }).fill;

/** Pastes a picture in one colour with its middle at (x, y). */
async function pastePlain(board: Board, color: string, x: number, y: number): Promise<void> {
  await board.page.mouse.move(x, y);
  await board.page.evaluate(async (fill) => {
    const canvas = Object.assign(document.createElement("canvas"), { width: 200, height: 120 });
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = fill;
    ctx.fillRect(0, 0, 200, 120);
    const blob = await new Promise<Blob>((done) => canvas.toBlob((b) => done(b!), "image/png"));
    const data = new DataTransfer();
    data.items.add(new File([blob], "plain.png", { type: "image/png" }));
    document.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }));
  }, color);
  await expect.poll(async () => (await board.objects()).length).toBe(1);
  await expect.poll(() => board.colorAt(x, y)).toBe(color);
}

async function note(board: Board, x: number, y: number): Promise<void> {
  await board.press("n");
  await board.click(x, y);
  await board.page.keyboard.type("A");
  await board.press("Escape");
}

test("A colour from a picture: the click takes it into the picker, and closing that makes it the fill", async ({ board, page }) => {
  await pastePlain(board, "#336699", 450, 300);
  const { id, panel } = await pickerOfFill(board);
  await loupe(panel);
  await board.click(450, 300);
  await expect(hex(panel)).toHaveValue("#336699");
  await expect(glass(board)).toHaveCount(0);
  expect(await fillOf(board, id)).toBeUndefined();
  await page.keyboard.press("Escape");
  await expect(panel).toHaveCount(0);
  expect(await fillOf(board, id)).toBe("#336699");
});

test("The glass shows the value; Leave the loupe: Escape ends only the loupe", async ({ board, page }) => {
  await note(board, 450, 300);
  const { panel } = await pickerOfFill(board);
  const before = await hex(panel).inputValue();
  await loupe(panel);
  await page.mouse.move(400, 250);
  await expect(glass(board)).toHaveText("#ffec99");
  // The picker lies over the board: there is nothing to take, and a click ends the loupe.
  const box = (await panel.boundingBox())!;
  await page.mouse.move(box.x + 20, box.y + 10);
  await expect(glass(board)).toHaveText("");
  await page.keyboard.press("Escape");
  await expect(glass(board)).toHaveCount(0);
  await expect(hex(panel)).toHaveValue(before);
});

test("The opacity stays: a colour from the board is as see-through as the colour before", async ({ board }) => {
  await note(board, 450, 300);
  const { id, panel } = await pickerOfFill(board);
  const percent = panel.getByRole("textbox", { name: "Opacity in percent" });
  await percent.fill("50");
  await percent.press("Enter");
  await loupe(panel);
  await board.click(400, 250);
  await expect(hex(panel)).toHaveValue("#ffec99");
  await expect(percent).toHaveValue("50");
  await board.press("Escape");
  expect(await fillOf(board, id)).toBe("#ffec9980");
});

test("the wheel zooms the board under the loupe, and the glass follows", { tag: "@regression" }, async ({ board, page }) => {
  await note(board, 450, 300);
  const { panel } = await pickerOfFill(board);
  await loupe(panel);
  await page.mouse.move(400, 250);
  const { zoom } = await board.view();
  await page.keyboard.down("Control");
  await page.mouse.wheel(0, -300);
  await page.keyboard.up("Control");
  await expect.poll(async () => (await board.view()).zoom).toBeGreaterThan(zoom);
  await expect(glass(board)).toHaveText("#ffec99");
});
