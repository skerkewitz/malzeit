// A look or a pasted style that waits for Mermaid (clipboard spec, "A style that is ready late" and "What
// a late style is applied to").
import { type Board, type BoardObject, expect, test } from "./fixtures";
import { openFile, save } from "./files";
import { holdScripts, waitForDragEnd } from "./late";
import { settled } from "./sources";

type Diagram = BoardObject & { x: number; y: number; w: number; h: number; look?: string };

const diagram = (id: string, x: number, y: number, look = "board") => ({ id, type: "mermaid", x, y, w: 400, h: 100, source: "flowchart LR\n  A[Start] --> B[End]", look });
const rect = (id: string, x: number, y: number, color = "#1e1e1e") => ({ id, type: "shape", shape: "rect", x, y, w: 100, h: 60, color, width: 3 });

const get = async (board: Board, id: string) => (await board.objects()).find((o) => o.id === id) as Diagram;
const lookOf = async (board: Board, id: string) => (await get(board, id)).look;
const look = (board: Board, name: string) => board.inspector().getByRole("group", { name: "Look", exact: true }).getByRole("button", { name, exact: true });

/** Opens a board of `objects` while Mermaid is held back; returns what lets it come. */
async function openHeld(board: Board, objects: object[]): Promise<() => void> {
  const come = await holdScripts(board.page);
  await openFile(board, "b.malzeit", JSON.stringify({ malzeit: 19, objects }));
  await expect.poll(async () => (await board.objects()).length).toBe(objects.length);
  await board.press("v");
  await board.frame();
  return come;
}

/** The page point (dx, dy) canvas units into the object `id`. */
async function point(board: Board, id: string, dx: number, dy: number): Promise<[number, number]> {
  const [o, v] = [await get(board, id), await board.view()];
  return [(o.x + dx - v.x) * v.zoom, (o.y + dy - v.y) * v.zoom];
}

test("Drag while a look is on its way: the diagram has the look where it is let go, in a step of its own", async ({ board, page }) => {
  const come = await openHeld(board, [diagram("d", 300, 300)]);
  const [x, y] = await point(board, "d", 200, 50);
  await board.click(x, y);
  await look(board, "Mermaid").click();
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 50, y + 30, { steps: 3 });
  come();
  await waitForDragEnd(board);
  expect(await lookOf(board, "d")).toBe("board");
  await page.mouse.move(x + 100, y + 60, { steps: 3 });
  await page.mouse.up();
  await expect.poll(() => lookOf(board, "d")).toBe("mermaid");
  const moved = await get(board, "d");
  expect(moved.x).toBeGreaterThan(350);
  expect(moved.y).toBeGreaterThan(330);
  expect(await board.selection()).toEqual(["d"]);

  await board.press("Control+z");
  expect(await get(board, "d")).toMatchObject({ look: "board", x: moved.x, y: moved.y });
  await board.press("Control+z");
  expect(await get(board, "d")).toMatchObject({ look: "board", x: 300, y: 300 });
});

test("Draw while a pasted style is on its way: all of it comes in one step after the stroke", async ({ board, page }) => {
  const objects = [diagram("from", 100, 100, "mermaid"), rect("red", 550, 100, "#e03131"), diagram("to", 100, 300), rect("black", 550, 300)];
  const come = await openHeld(board, objects);
  const both = async (a: string, b: string) => {
    await board.click(...(await point(board, a, 200, 50)));
    await page.keyboard.down("Shift");
    await board.click(...(await point(board, b, 0, 30)));
    await page.keyboard.up("Shift");
    expect((await board.selection()).sort()).toEqual([a, b].sort());
  };
  await both("from", "red");
  await board.press("Control+Shift+c");
  await both("to", "black");
  await board.press("Control+Shift+v");
  await board.press("p");
  await page.mouse.move(300, 650);
  await page.mouse.down();
  await page.mouse.move(400, 670, { steps: 3 });
  come();
  await waitForDragEnd(board);
  expect(await get(board, "black")).toMatchObject({ color: "#1e1e1e" });
  await page.mouse.up();
  await expect.poll(() => lookOf(board, "to")).toBe("mermaid");
  expect(await get(board, "black")).toMatchObject({ color: "#e03131" });
  expect(await board.tool()).toBe("Pen");
  expect((await board.objects()).filter((o) => o.type === "stroke")).toHaveLength(1);
  await board.press("Control+z");
  expect((await board.objects()).filter((o) => o.type !== "stroke")).toEqual(objects);
  expect((await board.objects()).filter((o) => o.type === "stroke")).toHaveLength(1);
});

test("a look is applied too when the drag is given up", { tag: "@regression" }, async ({ board, page }) => {
  const come = await openHeld(board, [diagram("d", 300, 300)]);
  const [x, y] = await point(board, "d", 200, 50);
  await board.click(x, y);
  await look(board, "Mermaid").click();
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 50, y + 30, { steps: 3 });
  come();
  await waitForDragEnd(board);
  await page.evaluate(() => [...document.querySelectorAll("canvas")].at(-1)!.dispatchEvent(new PointerEvent("pointercancel", { pointerId: 1, pointerType: "mouse", bubbles: true })));
  await expect.poll(() => lookOf(board, "d")).toBe("mermaid");
  expect(await get(board, "d")).toMatchObject({ x: 300, y: 300 });
  await page.mouse.up();
});

test("a note that is being written stays open when a look arrives", { tag: "@regression" }, async ({ board, page }) => {
  const come = await openHeld(board, [diagram("d", 300, 200)]);
  await board.click(...(await point(board, "d", 200, 50)));
  await look(board, "Mermaid").click();
  await board.press("n");
  await board.click(600, 600);
  await page.keyboard.type("abcd");
  come();
  await expect.poll(() => lookOf(board, "d")).toBe("mermaid");
  await expect(board.noteField()).toBeFocused();
  await page.keyboard.type("efgh");
  await board.press("Escape");
  expect((await board.objects()).find((o) => o.type === "note")).toMatchObject({ text: "abcdefgh" });
  expect(await board.tool()).toBe("Note");
});

test("Two looks on their way: the one asked for last wins, though it has nothing to wait for", async ({ board }) => {
  const come = await openHeld(board, [diagram("d", 300, 300)]);
  await board.click(...(await point(board, "d", 200, 50)));
  await board.press("Control+Shift+c");
  const before = await board.boardChanges();
  await look(board, "Mermaid").click();
  await board.press("Control+Shift+v");
  come();
  // Both are made, one after the other.
  await expect.poll(() => board.boardChanges()).toBe(before + 2);
  expect(await lookOf(board, "d")).toBe("board");
  await board.press("Control+z");
  expect(await lookOf(board, "d")).toBe("mermaid");
  await board.press("Control+z");
  expect(await get(board, "d")).toEqual(diagram("d", 300, 300));
});

test("Open a file while a look is on its way: the same diagram there keeps its look", async ({ board }) => {
  const come = await openHeld(board, [diagram("d", 300, 300)]);
  const file = JSON.stringify((await save(board)).data);
  await board.click(...(await point(board, "d", 200, 50)));
  await look(board, "Mermaid").click();
  await openFile(board, "same.malzeit", file);
  come();
  // The next look comes after the lost one, and is the only step.
  await expect.poll(() => settled(board.page, "d")).toBe(true);
  await board.click(...(await point(board, "d", 200, 50)));
  await look(board, "Plain").click();
  await expect.poll(() => lookOf(board, "d")).not.toBe("board");
  await board.press("Control+z");
  expect(await get(board, "d")).toEqual(diagram("d", 300, 300));
  await expect(board.page.getByRole("alert")).toHaveCount(0);
});
