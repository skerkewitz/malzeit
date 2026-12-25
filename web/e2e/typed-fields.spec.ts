// How typing in the fields of the inspector ends (inspector spec, "Typing in the inspector's fields" and
// "Leave a field of the inspector").
import type { Locator } from "@playwright/test";
import { type Board, type BoardObject, expect, test } from "./fixtures";
import { pastePicture } from "./pictures";

// Each object is drawn after its key and stays selected.
test.use({ keepTool: false });

type Fields = BoardObject & { width?: number; name?: string; description?: string; radius?: unknown; grids?: { count?: number; opacity: number }[] };

const get = async (board: Board, id: string) => (await board.objects()).find((o) => o.id === id) as Fields;
const number = (where: Locator, name: string) => where.getByRole("spinbutton", { name, exact: true });
const text = (where: Locator, name: string) => where.getByRole("textbox", { name, exact: true });

/** Draws with the tool of `key` from corner to corner, with Ctrl held so that nothing snaps; the new object's id. */
async function draw(board: Board, key: string, x1: number, y1: number, x2: number, y2: number): Promise<string> {
  const before = await board.ids();
  await board.press(key);
  await board.page.keyboard.down("Control");
  await board.drag([[x1, y1], [x2, y2]]);
  await board.page.keyboard.up("Control");
  return (await board.ids()).find((id) => !before.includes(id))!;
}

/** Two rectangles, the first selected with Select; their ids. */
async function rectangles(board: Board): Promise<[string, string]> {
  const first = await draw(board, "r", 100, 500, 250, 650);
  const second = await draw(board, "r", 500, 500, 650, 650);
  await board.press("v");
  await board.click(100, 550);
  expect(await board.selection()).toEqual([first]);
  return [first, second];
}

/** A selected frame with a grid of columns; its id. */
async function frameWithColumns(board: Board): Promise<string> {
  const frame = await draw(board, "f", 200, 250, 600, 550);
  await board.inspector().getByRole("button", { name: "Add grid" }).click();
  await expect(number(board.inspector(), "Count")).toHaveValue("12");
  return frame;
}

test("A width and a press on another object: the width goes to the rectangle it was typed for", async ({ board }) => {
  const [first, second] = await rectangles(board);
  await board.widthField().fill("12");
  await board.click(500, 550);
  expect(await board.selection()).toEqual([second]);
  expect((await get(board, first)).width).toBe(12);
  expect((await get(board, second)).width).toBe(3);
  await expect(board.widthField()).toHaveValue("3");
});

test("A frame's name and a press on the board: the frame has the name", async ({ board }) => {
  const frame = await draw(board, "f", 200, 250, 600, 550);
  await text(board.inspector(), "Name").fill("Plan");
  await board.click(800, 650);
  expect((await get(board, frame)).name).toBe("Plan");
  expect(await board.selection()).toEqual([]);
});

test("a frame's name goes to its frame when the next press is on another frame", { tag: "@regression" }, async ({ board }) => {
  const first = await draw(board, "f", 100, 250, 400, 450);
  const second = await draw(board, "f", 500, 250, 800, 450);
  await text(board.inspector(), "Name").fill("Plan");
  await board.click(100, 350);
  expect(await board.selection()).toEqual([first]);
  expect([(await get(board, first)).name, (await get(board, second)).name]).toEqual(["Frame 1", "Plan"]);
  await expect(text(board.inspector(), "Name")).toHaveValue("Frame 1");
});

test("A number and a press on a tool: the frame has the columns", async ({ board }) => {
  const frame = await frameWithColumns(board);
  await number(board.inspector(), "Count").fill("6");
  await board.button("Pen").click();
  expect(await board.tool()).toBe("Pen");
  expect((await get(board, frame)).grids![0].count).toBe(6);
});

test("corners, opacity and an emptied number are settled by a press on the board", { tag: "@regression" }, async ({ board }) => {
  const [first] = await rectangles(board);
  await number(board.inspector(), "Corner radius").fill("20");
  await board.click(800, 700);
  expect((await get(board, first)).radius).toBe(20);
  await board.click(100, 550);
  await board.style("Each corner").click();
  await number(board.inspector(), "Top left radius").fill("0");
  await board.click(800, 700);
  expect((await get(board, first)).radius).toEqual([0, 20, 20, 20]);
  await board.click(100, 550);
  await board.widthField().fill("");
  await board.click(500, 550);
  expect((await get(board, first)).width).toBe(3);

  const frame = await frameWithColumns(board);
  await number(board.inspector(), "Opacity").fill("40");
  await board.click(800, 700);
  expect((await get(board, frame)).grids![0].opacity).toBe(0.4);
});

test("a width typed after a drag of the track is taken, also the one from before the drag", { tag: "@regression" }, async ({ board }) => {
  const [first] = await rectangles(board);
  const track = (await board.inspector().getByRole("slider", { name: "Width" }).boundingBox())!;
  await board.page.mouse.move(track.x + track.width / 2, track.y + 10);
  await board.page.mouse.down();
  await board.page.mouse.move(track.x + track.width - 2, track.y + 10);
  await board.page.mouse.up();
  await expect.poll(async () => (await get(board, first)).width).toBe(24);
  await board.widthField().fill("3");
  await board.widthField().press("Enter");
  expect((await get(board, first)).width).toBe(3);
});

test("a width typed in the quick bar is taken when its control closes, by a press on the board or by Escape", { tag: "@regression" }, async ({ board, page }) => {
  const [first, second] = await rectangles(board);
  const popup = page.getByRole("dialog", { name: "Line width" });
  const type = async (value: string) => {
    await board.quickBar().getByRole("button", { name: "Width", exact: true }).click();
    await number(popup, "Exact width").fill(value);
  };
  await type("12");
  await board.click(500, 550);
  await expect(popup).toHaveCount(0);
  expect((await get(board, first)).width).toBe(12);
  expect((await get(board, second)).width).toBe(3);
  await type("7");
  await page.keyboard.press("Escape");
  await expect(popup).toHaveCount(0);
  expect((await get(board, second)).width).toBe(7);
  expect(await board.selection()).toEqual([second]);
});

test("Enter, then Delete: the frame has its name, and Delete removes it", async ({ board }) => {
  const frame = await draw(board, "f", 200, 250, 600, 550);
  const name = text(board.inspector(), "Name");
  await name.fill("Plan");
  await name.press("Enter");
  await expect(name).not.toBeFocused();
  expect((await get(board, frame)).name).toBe("Plan");
  await board.press("Delete");
  expect(await board.objects()).toEqual([]);
});

test("Enter gives the keys back from a grid's number and an image's name, and writes a line in its description", { tag: "@regression" }, async ({ board, page }) => {
  await frameWithColumns(board);
  await number(board.inspector(), "Count").fill("6");
  await page.keyboard.press("Enter");
  await expect(number(board.inspector(), "Count")).not.toBeFocused();
  await board.press("Delete");
  expect(await board.objects()).toEqual([]);

  await pastePicture(board, "screenshot", 400, 300, 300, 300);
  await expect.poll(async () => (await board.objects()).length).toBe(1);
  await text(board.inspector(), "Description").fill("one");
  await page.keyboard.press("Enter");
  await page.keyboard.type("two");
  expect(((await board.objects())[0] as Fields).description).toBe("one\ntwo");
  await text(board.inspector(), "Name").fill("Login");
  await page.keyboard.press("Enter");
  expect(((await board.objects())[0] as Fields).name).toBe("Login");
  await board.press("Delete");
  expect(await board.objects()).toEqual([]);
});

test("Escape keeps a text: the image has its description and stays selected until the next Escape", async ({ board, page }) => {
  await pastePicture(board, "screenshot", 400, 300, 300, 300);
  await expect.poll(async () => (await board.objects()).length).toBe(1);
  const [{ id }] = await board.objects();
  const description = text(board.inspector(), "Description");
  await description.fill("The login page");
  await page.keyboard.press("Escape");
  await expect(description).not.toBeFocused();
  await expect(description).toHaveValue("The login page");
  expect((await get(board, id)).description).toBe("The login page");
  expect(await board.selection()).toEqual([id]);
  await page.keyboard.press("Escape");
  expect(await board.selection()).toEqual([]);
});

test("Escape keeps a frame's name and the source of a diagram", { tag: "@regression" }, async ({ board, page }) => {
  const frame = await draw(board, "f", 100, 250, 350, 400);
  await text(board.inspector(), "Name").fill("Plan");
  await page.keyboard.press("Escape");
  expect((await get(board, frame)).name).toBe("Plan");
  expect(await board.selection()).toEqual([frame]);

  await page.mouse.move(700, 600);
  await board.press("m");
  const editor = page.getByRole("dialog", { name: "Mermaid source" });
  await expect(editor).toBeVisible();
  await board.press("Escape");
  await expect(editor).toBeHidden();
  const source = text(board.inspector(), "Mermaid source");
  await source.fill("flowchart LR\n  A --> C");
  await page.keyboard.press("Escape");
  await expect(source).not.toBeFocused();
  expect((await board.objects()).find((o) => o.type === "mermaid")).toMatchObject({ source: "flowchart LR\n  A --> C" });
});

test("Escape drops a number: the old width shows again and nothing changed", async ({ board, page }) => {
  const [first, second] = await rectangles(board);
  await board.widthField().fill("12");
  await page.keyboard.press("Escape");
  await expect(board.widthField()).not.toBeFocused();
  await expect(board.widthField()).toHaveValue("3");
  expect((await get(board, first)).width).toBe(3);
  expect(await board.selection()).toEqual([first]);
  // The last change is still the second rectangle.
  await board.press("Control+z");
  expect(await board.ids()).toEqual([first]);
  expect(second).not.toBe(first);
});

test("Escape drops the other numbers too", { tag: "@regression" }, async ({ board, page }) => {
  const [first] = await rectangles(board);
  for (const [name, old] of [["Corner radius", "0"], ["Exact text size", "24"]]) {
    const field = number(board.inspector(), name);
    await field.fill("33");
    await page.keyboard.press("Escape");
    await expect(field).not.toBeFocused();
    await expect(field).toHaveValue(old);
  }
  const before = await get(board, first);
  expect(before).not.toHaveProperty("radius");
  const frame = await frameWithColumns(board);
  for (const [name, old] of [["Count", "12"], ["Opacity", "10"]]) {
    const field = number(board.inspector(), name);
    await field.fill("33");
    await page.keyboard.press("Escape");
    await expect(field).toHaveValue(old);
  }
  expect((await get(board, frame)).grids![0]).toMatchObject({ count: 12, opacity: 0.1 });
  expect(await board.selection()).toEqual([frame]);
});

test("a number typed over a selected one replaces it, also when the change before shows only then", { tag: "@regression" }, async ({ board, page }) => {
  const frame = await frameWithColumns(board);
  const count = number(board.inspector(), "Count");
  // Columns become rows, 8 instead of 12, and the count is selected before the page has drawn that.
  const before = await board.inspector().evaluate((inspector) => {
    const kind = inspector.querySelector<HTMLSelectElement>('select[aria-label="Kind"]')!;
    const field = [...inspector.querySelectorAll("label")].find((l) => l.textContent === "Count")!.control as HTMLInputElement;
    kind.value = "rows";
    kind.dispatchEvent(new Event("change", { bubbles: true }));
    field.focus();
    field.select();
    return field.value;
  });
  expect(before).toBe("12");
  await expect(count).toHaveValue("8");
  await page.keyboard.type("3");
  await expect(count).toHaveValue("3");
  await page.keyboard.press("Enter");
  expect((await get(board, frame)).grids![0]).toMatchObject({ kind: "rows", count: 3 });
});

test("what is no number goes from a field without a value of its own", { tag: "@regression" }, async ({ board, page }) => {
  await rectangles(board);
  await board.widthField().fill("12");
  await page.keyboard.press("Enter");
  await board.press("Control+a");
  const width = board.widthField();
  await expect(width).toHaveValue("");
  await width.focus();
  await page.keyboard.type("-");
  // The browser gives such a field an empty value, and only says that it cannot read what is there.
  const unread = () => width.evaluate((field: HTMLInputElement) => field.validity.badInput);
  expect(await unread()).toBe(true);
  await page.keyboard.press("Enter");
  expect(await unread()).toBe(false);
});

test("Larger steps in a field: Shift with an arrow key goes ten steps, each a change, within the limits", async ({ board, page }) => {
  const [first] = await rectangles(board);
  const x = (await get(board, first)).x as number;
  // Without a step of its own, with whole steps, and with tenths.
  for (const [name, up, down] of [["X", x + 10, x], ["Corner radius", 10, 0], ["Exact width", 4, 3]] as const) {
    const field = number(board.inspector(), name);
    await field.focus();
    await page.keyboard.press("Shift+ArrowUp");
    await expect(field).toHaveValue(String(up));
    await page.keyboard.press("Shift+ArrowDown");
    await expect(field).toHaveValue(String(down));
    await expect(field).toBeFocused();
  }
  const width = number(board.inspector(), "Exact width");
  await page.keyboard.press("Shift+ArrowUp");
  expect((await get(board, first)).width).toBe(4);
  for (let i = 0; i < 5; i++) await page.keyboard.press("Shift+ArrowDown");
  await expect(width).toHaveValue("0.5");
  await width.press("Escape");
  expect((await get(board, first)).width).toBe(0.5);
  await board.press("Control+z");
  expect((await get(board, first)).width).toBe(1);
});

test("Shift with an arrow key turns an image by ten degrees in its angle, also past a whole turn", { tag: "@regression" }, async ({ board, page }) => {
  await pastePicture(board, "photo", 200, 100);
  await expect.poll(async () => (await board.objects()).length).toBe(1);
  await board.press("v");
  await board.press("Control+a");
  const angle = number(board.inspector(), "Angle");
  await angle.focus();
  await page.keyboard.press("Shift+ArrowUp");
  await expect(angle).toHaveValue("10");
  await page.keyboard.press("Shift+ArrowDown");
  await expect(angle).toHaveValue("0");
  await page.keyboard.press("Shift+ArrowDown");
  await expect(angle).toHaveValue("350");
});
