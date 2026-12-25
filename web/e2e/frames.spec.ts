// frames: named areas that hold objects, and what the other specs say of them.
import { readFile } from "node:fs/promises";
import { type Board, type BoardObject, expect, test } from "./fixtures";
import { openFile } from "./files";

// The frame tool goes back to Select, and each object is drawn after its key.
test.use({ keepTool: false });

type Boxed = BoardObject & { x: number; y: number; w: number; h: number; name: string; frame?: string };

/** Drags with Ctrl held, so that nothing snaps. */
async function freely(board: Board, points: [number, number][]): Promise<void> {
  await board.page.keyboard.down("Control");
  await board.drag(points);
  await board.page.keyboard.up("Control");
}

/** Draws with the tool of `key` from (x1, y1) to (x2, y2), exactly there; the new object's id. */
async function draw(board: Board, key: string, x1: number, y1: number, x2: number, y2: number): Promise<string> {
  const before = await board.ids();
  await board.press(key);
  await freely(board, [[x1, y1], [x2, y2]]);
  return (await board.ids()).find((id) => !before.includes(id))!;
}

/** A note of 200 x 200 around (x, y); its id. */
async function note(board: Board, x: number, y: number): Promise<string> {
  await board.press("n");
  await board.page.keyboard.down("Control");
  await board.click(x, y);
  await board.page.keyboard.up("Control");
  await board.press("Escape");
  await board.press("Escape");
  return (await board.ids()).at(-1)!;
}

async function get(board: Board, id: string): Promise<Boxed> {
  return (await board.objects()).find((o) => o.id === id) as Boxed;
}

async function at(board: Board, id: string): Promise<[number, number]> {
  const { x, y } = await get(board, id);
  return [Math.round(x), Math.round(y)];
}

/** Moves the frame `id` by its title, by (dx, dy) board units, at 100%. */
async function moveFrame(board: Board, id: string, dx: number, dy: number): Promise<void> {
  const { x, y } = await get(board, id);
  const v = await board.view();
  await board.press("Escape");
  await board.press("v");
  await freely(board, [[x - v.x + 10, y - v.y - 9], [x - v.x + 10 + dx, y - v.y - 9 + dy]]);
}

const nameField = (board: Board) => board.page.getByRole("textbox", { name: "Frame name" });
const grid = (board: Board) => board.page.getByRole("button", { name: "Grid", exact: true });

const gridsPopover = (board: Board) => board.page.getByRole("dialog", { name: "Frame grids" });

/** Gives the selected frame one grid of squares of `step`, through its Grids popover, or none. */
async function chooseGrid(board: Board, step: 10 | 20 | 40 | null): Promise<void> {
  await board.quickBar().getByRole("button", { name: "Grids", exact: true }).click();
  const popover = gridsPopover(board);
  const grids = popover.getByRole("group", { name: /^Grid \d+$/ });
  while ((await grids.count()) > 0) await grids.first().getByRole("button", { name: "Remove grid" }).click();
  if (step !== null) {
    await popover.getByRole("button", { name: "Add grid" }).click();
    await grids.first().getByRole("combobox", { name: "Kind" }).selectOption("squares");
    await grids.first().getByRole("combobox", { name: "Size" }).selectOption(String(step));
  }
  await popover.getByRole("button", { name: "Close the grids" }).click();
  await board.frame();
}

async function more(board: Board, item: string): Promise<void> {
  await board.quickBar().getByRole("button", { name: "More", exact: true }).click();
  await board.page.getByRole("menu", { name: "More", exact: true }).getByRole("menuitem", { name: item }).click();
  await board.frame();
}

// --- drawing and looks -----------------------------------------------------------------------

test("A frame around two rectangles; The next name: the frame takes in what it is drawn around, and the next is Frame 2", async ({ board }) => {
  const a = await draw(board, "r", 200, 250, 300, 320);
  const b = await draw(board, "r", 340, 250, 440, 320);
  const far = await draw(board, "r", 700, 600, 800, 660);
  const f = await draw(board, "f", 160, 210, 480, 400);
  expect(await get(board, f)).toMatchObject({ type: "frame", name: "Frame 1", x: 160, y: 210, w: 320, h: 190 });
  expect(await board.selection()).toEqual([f]);
  expect(await board.tool()).toBe("Select");
  expect((await get(board, a)).frame).toBe(f);
  expect((await get(board, b)).frame).toBe(f);
  expect((await get(board, far)).frame).toBeUndefined();
  const second = await draw(board, "f", 560, 250, 700, 400);
  expect((await get(board, second)).name).toBe("Frame 2");
});

test("a click with the frame tool adds nothing", { tag: "@regression" }, async ({ board }) => {
  await board.press("f");
  await board.click(400, 400);
  expect(await board.objects()).toEqual([]);
});

test("Below what is drawn: a rectangle keeps its colour in a frame drawn over it later", async ({ board }) => {
  await board.press("r");
  await (await board.style("Light red")).click();
  const r = await draw(board, "r", 250, 300, 350, 400);
  const fill = String((await get(board, r)).fill);
  await draw(board, "f", 200, 250, 500, 500);
  expect(await board.colorAt(300, 350, 0)).toBe(fill);
  expect(await board.colorAt(450, 450, 0)).toBe("#ffffff");
});

test("The title when zoomed out: it is as high at 25% as at 100%", async ({ board }) => {
  await draw(board, "f", 60, 150, 860, 700);
  await board.press("Escape");
  /** The rows of pixels with ink above the frame's top left corner, in page pixels. */
  const rows = async () => {
    const f = (await board.objects())[0] as Boxed;
    const v = await board.view();
    const [x, y] = [(f.x - v.x) * v.zoom, (f.y - v.y) * v.zoom];
    return board.page.evaluate(
      ([x, y]) => {
        const c = document.querySelector("canvas")!;
        const dpr = c.width / c.clientWidth;
        const w = Math.round(50 * dpr);
        const h = Math.round(24 * dpr);
        const d = c.getContext("2d")!.getImageData(Math.round(x * dpr), Math.round(y * dpr) - h - 3, w, h).data;
        let n = 0;
        for (let r = 0; r < h; r++) if (d.slice(r * w * 4, (r + 1) * w * 4).some((v, i) => i % 4 === 3 && v > 100)) n++;
        return n / dpr;
      },
      [x, y],
    );
  };
  const full = await rows();
  expect(full).toBeGreaterThan(6);
  while ((await board.view()).zoom > 0.26) {
    await board.page.getByRole("button", { name: "Zoom out" }).click();
    await board.frame();
  }
  await expect(board.zoomDisplay()).toHaveText("25%");
  expect(Math.abs((await rows()) - full)).toBeLessThanOrEqual(1);
});

// --- what a frame holds ----------------------------------------------------------------------

test("Drop into a frame: the frame is marked, and the note moves along with it", async ({ board, page }) => {
  const f = await draw(board, "f", 100, 200, 420, 520);
  const n = await note(board, 700, 360);
  await board.press("v");
  await page.mouse.move(700, 360);
  await page.mouse.down();
  await page.mouse.move(600, 360, { steps: 4 });
  await board.frame();
  expect(await board.selectionPixels(100, 460, 4, 80)).toBe(0);
  await page.mouse.move(260, 360, { steps: 4 });
  await board.frame();
  expect(await board.selectionPixels(100, 460, 4, 80)).toBeGreaterThan(5);
  await page.mouse.up();
  await board.frame();
  expect((await get(board, n)).frame).toBe(f);
  const [x, y] = await at(board, n);
  await moveFrame(board, f, 60, 40);
  expect(await at(board, n)).toEqual([x + 60, y + 40]);
});

test("Drag out of a frame: the rectangle stays when the frame moves", async ({ board }) => {
  const r = await draw(board, "r", 200, 300, 300, 380);
  const f = await draw(board, "f", 150, 250, 400, 500);
  await board.press("Escape");
  await freely(board, [[200, 340], [600, 340]]);
  expect(await at(board, r)).toEqual([600, 300]);
  await moveFrame(board, f, 50, 50);
  expect(await at(board, f)).toEqual([200, 300]);
  expect(await at(board, r)).toEqual([600, 300]);
});

test("Draw in a frame: a pen stroke moves along", async ({ board }) => {
  const f = await draw(board, "f", 150, 250, 500, 550);
  await board.press("p");
  await board.drag([[200, 300], [240, 360], [280, 300], [320, 360]]);
  const stroke = (await board.objects()).at(-1)!;
  const [x] = stroke.points as number[];
  await moveFrame(board, f, 80, 0);
  const after = (await board.objects()).find((o) => o.id === stroke.id)!;
  expect((after.points as number[])[0]).toBeCloseTo(x + 80, 0);
});

test("Sticking out: a note with its middle just inside belongs to the frame and is seen whole", async ({ board }) => {
  const f = await draw(board, "f", 100, 250, 500, 600);
  const n = await note(board, 490, 420);
  expect((await get(board, n)).frame).toBe(f);
  const color = String((await get(board, n)).color);
  expect(await board.colorAt(420, 480, 0)).toBe(color);
  expect(await board.colorAt(570, 480, 0)).toBe(color);
});

test("a group goes into a frame as a whole", { tag: "@regression" }, async ({ board }) => {
  const a = await draw(board, "r", 600, 300, 650, 350);
  const b = await draw(board, "r", 700, 300, 750, 350);
  await board.press("Control+a");
  await board.press("Control+g");
  const f = await draw(board, "f", 100, 250, 400, 500);
  await board.press("Escape");
  // The middle of the group comes to (380, 325), its right rectangle outside the frame.
  await freely(board, [[600, 325], [305, 325]]);
  expect((await get(board, a)).frame).toBe(f);
  expect((await get(board, b)).frame).toBe(f);
  expect((await get(board, b)).x).toBeGreaterThan(400);
});

const said = (board: Board) => board.page.getByRole("alert").filter({ hasText: "cannot be grouped" });

test("Group with a frame: the notes become a group without the frame, and a notice says so", async ({ board }) => {
  const f = await draw(board, "f", 100, 150, 300, 300);
  const a = await note(board, 500, 300);
  const b = await note(board, 800, 300);
  await board.press("v");
  await board.press("Control+a");
  await board.press("Control+g");
  await expect(said(board)).toContainText("Frames cannot be grouped, so the frame was left out.");
  expect((await get(board, a)).groups).toHaveLength(1);
  expect((await get(board, b)).groups).toEqual((await get(board, a)).groups);
  expect((await get(board, f)).groups).toBeUndefined();
  expect((await board.selection()).sort()).toEqual([f, a, b].sort());
});

test("Group from the menu with a frame: the same group and the same notice", async ({ board }) => {
  await draw(board, "f", 100, 150, 300, 300);
  const a = await note(board, 500, 300);
  await note(board, 800, 300);
  await board.press("v");
  await board.press("Control+a");
  await board.quickBar().getByRole("button", { name: "More", exact: true }).click();
  await board.page.getByRole("menuitem", { name: "Group", exact: true }).click();
  await expect(said(board)).toContainText("Frames cannot be grouped, so the frame was left out.");
  expect((await get(board, a)).groups).toHaveLength(1);
});

test("Nothing to group but frames: a frame and a note, or two frames, stay as they are, and a notice says why", async ({ board }) => {
  const f = await draw(board, "f", 100, 150, 300, 300);
  const n = await note(board, 600, 300);
  await board.press("v");
  await board.press("Control+a");
  await board.press("Control+g");
  await expect(said(board)).toContainText("Frames cannot be grouped, so nothing was grouped.");
  expect((await get(board, n)).groups).toBeUndefined();
  await said(board).getByRole("button", { name: "Dismiss" }).click();
  await expect(said(board)).toHaveCount(0);

  await board.press("Escape");
  await board.click(600, 300);
  await board.press("Delete");
  await draw(board, "f", 500, 150, 700, 300);
  await board.press("Control+a");
  expect(await board.selection()).toHaveLength(2);
  await board.press("Control+g");
  await expect(said(board)).toContainText("Frames cannot be grouped, so nothing was grouped.");
  expect((await get(board, f)).groups).toBeUndefined();
});

// --- picking, moving, resizing ---------------------------------------------------------------

test("A box in a frame: a drag from an empty place inside selects what it surrounds", async ({ board }) => {
  await draw(board, "f", 60, 200, 700, 700);
  const a = await note(board, 220, 400);
  const b = await note(board, 450, 400);
  await board.press("v");
  await board.press("Escape");
  await board.drag([[100, 260], [600, 560]]);
  expect(await board.selection()).toEqual([a, b]);
  // A click inside picks nothing, one on the edge the frame.
  await board.click(300, 650);
  expect(await board.selection()).toEqual([]);
  await board.click(60, 600);
  expect(await board.selection()).toEqual([(await board.ids())[0]]);
});

test("Move over an object: the frame takes nothing in on its way", async ({ board }) => {
  const r = await draw(board, "r", 600, 300, 680, 360);
  const f = await draw(board, "f", 100, 250, 300, 450);
  await moveFrame(board, f, 450, 0);
  expect((await get(board, r)).frame).toBeUndefined();
  await moveFrame(board, f, 0, 150);
  expect(await at(board, f)).toEqual([550, 400]);
  expect(await at(board, r)).toEqual([600, 300]);
});

test("An arrow out of a frame: it sticks to both rectangles after the frame moved", async ({ board }) => {
  const a = await draw(board, "r", 200, 300, 300, 360);
  const b = await draw(board, "r", 600, 300, 700, 360);
  await board.press("a");
  await board.drag([[250, 330], [650, 330]]);
  const f = await draw(board, "f", 150, 250, 400, 450);
  await moveFrame(board, f, 0, 150);
  expect(await at(board, a)).toEqual([200, 450]);
  expect(await at(board, b)).toEqual([600, 300]);
  const arrow = (await board.objects()).find((o) => o.type === "connector") as BoardObject & Record<string, number>;
  expect(arrow.start).toMatchObject({ id: a });
  expect(arrow.end).toMatchObject({ id: b });
  expect(arrow.y1).toBeGreaterThan(arrow.y2 + 50);
});

test("A locked picture in a frame: a locked rectangle moves along and stays locked", async ({ board }) => {
  const r = await draw(board, "r", 200, 300, 300, 360);
  await board.press("v");
  await board.click(200, 330);
  await board.press("Control+Shift+l");
  const f = await draw(board, "f", 150, 250, 400, 450);
  await moveFrame(board, f, 100, 0);
  expect(await at(board, r)).toEqual([300, 300]);
  expect((await get(board, r)).locked).toBe(true);
});

test("Make a frame smaller: only what is still inside moves along, and nothing was scaled", async ({ board }) => {
  const a = await draw(board, "r", 200, 300, 300, 360);
  const b = await draw(board, "r", 400, 300, 500, 360);
  const f = await draw(board, "f", 150, 250, 550, 450);
  await freely(board, [[550, 450], [350, 450]]);
  expect((await get(board, f)).w).toBeCloseTo(200, 0);
  expect(await get(board, a)).toMatchObject({ x: 200, w: 100, frame: f });
  expect(await get(board, b)).toMatchObject({ x: 400, w: 100 });
  await moveFrame(board, f, 0, 100);
  expect(await at(board, a)).toEqual([200, 400]);
  expect(await at(board, b)).toEqual([400, 300]);
});

/** Whether the rectangle whose left side is at `x` is highlighted, at y = 330. */
const highlighted = async (board: Board, x: number) => (await board.selectionPixels(x, 330, 4, 60)) > 5;

test("Draw a frame around one of two: what it will hold is highlighted before the release", async ({ board, page }) => {
  await draw(board, "r", 200, 300, 300, 360);
  await draw(board, "r", 400, 300, 500, 360);
  await board.press("f");
  await page.keyboard.down("Control");
  await page.mouse.move(150, 250);
  await page.mouse.down();
  await page.mouse.move(420, 450, { steps: 4 });
  await expect.poll(() => highlighted(board, 200)).toBe(true);
  expect(await highlighted(board, 400)).toBe(false);
  await page.mouse.up();
  await page.keyboard.up("Control");
  await expect.poll(() => highlighted(board, 200)).toBe(false);
});

test("Make a frame smaller and see what leaves: only what will still be in it stays highlighted", async ({ board, page }) => {
  await draw(board, "r", 200, 300, 300, 360);
  await draw(board, "r", 400, 300, 500, 360);
  await draw(board, "f", 150, 250, 550, 450);
  await page.keyboard.down("Control");
  // The handle is 4 pixels outside the frame.
  await page.mouse.move(554, 454);
  await page.mouse.down();
  await page.mouse.move(549, 449, { steps: 2 });
  await expect.poll(() => highlighted(board, 200)).toBe(true);
  expect(await highlighted(board, 400)).toBe(true);
  await page.mouse.move(354, 454, { steps: 4 });
  await expect.poll(() => highlighted(board, 400)).toBe(false);
  expect(await highlighted(board, 200)).toBe(true);
  await page.mouse.up();
  await page.keyboard.up("Control");
  await expect.poll(() => highlighted(board, 200)).toBe(false);
});

// --- names -----------------------------------------------------------------------------------

test("Rename by double-click; An empty name: the title is written where it stands, and an empty one is not taken", async ({ board, page }) => {
  const f = await draw(board, "f", 150, 250, 550, 450);
  await board.press("Escape");
  await page.mouse.dblclick(165, 241);
  await expect(nameField(board)).toBeFocused();
  await page.keyboard.press("Control+a");
  await page.keyboard.type("Login");
  await board.press("Enter");
  await expect(nameField(board)).toHaveCount(0);
  expect((await get(board, f)).name).toBe("Login");
  await board.press("Enter");
  await expect(nameField(board)).toBeFocused();
  await page.keyboard.press("Control+a");
  await page.keyboard.press("Backspace");
  await board.press("Enter");
  expect((await get(board, f)).name).toBe("Login");
  await board.press("Control+z");
  expect((await get(board, f)).name).toBe("Frame 1");
});

test("Rename at the edge: a double-click on the right edge opens the name", async ({ board, page }) => {
  const f = await draw(board, "f", 150, 250, 550, 450);
  await board.press("Escape");
  await page.mouse.dblclick(550, 350);
  await expect(nameField(board)).toBeFocused();
  await page.keyboard.press("Control+a");
  await page.keyboard.type("Login");
  await board.press("Enter");
  expect((await get(board, f)).name).toBe("Login");
});

test("Rename in the inspector: Name changes the title", async ({ board, page }) => {
  const f = await draw(board, "f", 150, 250, 550, 450);
  await board.inspector().getByRole("textbox", { name: "Name" }).fill("Checkout");
  await page.keyboard.press("Enter");
  await expect.poll(async () => (await get(board, f)).name).toBe("Checkout");
});

test("The items of a frame: More has Rename and Remove frame", async ({ board }) => {
  await draw(board, "f", 150, 250, 550, 450);
  await board.quickBar().getByRole("button", { name: "More", exact: true }).click();
  const menu = board.page.getByRole("menu", { name: "More", exact: true });
  await expect(menu.getByRole("menuitem", { name: "Rename" })).toContainText("Enter");
  await expect(menu.getByRole("menuitem", { name: "Remove frame" })).toContainText("Ctrl+Shift+G");
  await expect(menu.getByRole("menuitem", { name: "Edit text" })).toHaveCount(0);
  await expect(menu.getByRole("menuitem", { name: "Group" })).toHaveCount(0);
  await menu.getByRole("menuitem", { name: "Rename" }).click();
  await expect(nameField(board)).toBeFocused();
});

// --- deleting, removing, copying -------------------------------------------------------------

test("Delete a frame: its notes go with it, and Ctrl+Z brings all back", async ({ board }) => {
  await note(board, 250, 400);
  await note(board, 480, 400);
  await draw(board, "f", 100, 250, 640, 550);
  const before = await board.objects();
  await board.press("Delete");
  expect(await board.objects()).toEqual([]);
  await board.press("Control+z");
  expect(await board.objects()).toEqual(before);
});

test("Remove only the frame: More and Ctrl+Shift+G leave the notes", async ({ board }) => {
  const a = await note(board, 250, 400);
  const b = await note(board, 480, 400);
  await draw(board, "f", 100, 250, 640, 550);
  await more(board, "Remove frame");
  expect(await board.ids()).toEqual([a, b]);
  expect(await at(board, a)).toEqual([150, 300]);
  expect(await at(board, b)).toEqual([380, 300]);
  await board.press("Control+z");
  expect(await board.objects()).toHaveLength(3);
  await board.click(100, 500);
  await board.press("Control+Shift+g");
  expect(await board.ids()).toEqual([a, b]);
});

test("A locked note in a deleted frame: it is the only one left", async ({ board }) => {
  const a = await note(board, 250, 400);
  await note(board, 480, 400);
  await board.press("v");
  await board.click(250, 400);
  await board.press("Control+Shift+l");
  await draw(board, "f", 100, 250, 640, 550);
  await board.press("Delete");
  expect(await board.ids()).toEqual([a]);
});

test("Duplicate a frame: the copy holds the copy of the note", async ({ board }) => {
  const n = await note(board, 250, 400);
  const f = await draw(board, "f", 100, 250, 400, 550);
  await board.press("Control+d");
  const copies = ((await board.objects()) as Boxed[]).filter((o) => o.id !== n && o.id !== f);
  const frame = copies.find((o) => o.type === "frame")!;
  const copy = copies.find((o) => o.type === "note")!;
  expect(copy.frame).toBe(frame.id);
  await moveFrame(board, frame.id, 300, 0);
  expect((await get(board, copy.id)).x).toBeCloseTo(copy.x + 300, 0);
  expect(await at(board, f)).toEqual([100, 250]);
  expect(await at(board, n)).toEqual([150, 300]);
});

test("Wipe over a frame's edge: the eraser takes the stroke and leaves the frame", async ({ board }) => {
  const f = await draw(board, "f", 200, 250, 600, 550);
  await board.press("p");
  await board.drag([[350, 300], [350, 500]]);
  await board.press("e");
  await board.drag([[120, 400], [450, 400]]);
  expect(await board.ids()).toEqual([f]);
});

// --- the grid --------------------------------------------------------------------------------

/** Whether a grid line crosses (x, y) at 100%, as a pixel that is not white, in any colour. */
async function lineAt(board: Board, x: number, y: number): Promise<boolean> {
  return board.page.evaluate(
    ([x, y]) => {
      const c = document.querySelector("canvas")!;
      const dpr = c.width / c.clientWidth;
      const d = c.getContext("2d")!.getImageData(Math.round((x - 2) * dpr), Math.round(y * dpr), 4 * dpr, 1).data;
      for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 0 && Math.min(d[i], d[i + 1], d[i + 2]) < 250) return true;
      return false;
    },
    [x, y],
  );
}

test("Two frames, two grids: each shows its own, and a rectangle lies on the grid counted from the frame's corner", async ({ board }) => {
  await draw(board, "f", 107, 213, 407, 513);
  await chooseGrid(board, 40);
  await draw(board, "f", 507, 213, 807, 513);
  await board.press("Escape");
  expect(await lineAt(board, 107 + 80, 213 + 100)).toBe(true);
  expect(await lineAt(board, 507 + 80, 213 + 100)).toBe(false);
  expect(await lineAt(board, 107 + 80, 600)).toBe(false);
  await expect(grid(board)).toHaveAttribute("aria-pressed", "false");
  await board.press("r");
  await board.drag([[160, 260], [262, 329]]);
  const r = (await board.objects()).at(-1) as Boxed;
  expect([r.x - 107, r.y - 213, r.w, r.h]).toEqual([40, 40, 120, 80]);
  await board.press("Control+z");
  await board.press("v");
  await board.click(107, 450);
  await chooseGrid(board, null);
  await board.press("Escape");
  expect(await lineAt(board, 107 + 80, 213 + 100)).toBe(false);
  await board.press("Control+z");
  expect(await lineAt(board, 107 + 80, 213 + 100)).toBe(true);
});

test("No grid in a frame: without its only grid, the board's grid ends at the frame, and a note goes as far as the pointer", async ({ board, page }) => {
  await board.press("g");
  const f = await draw(board, "f", 100, 200, 700, 700);
  await chooseGrid(board, null);
  expect(await get(board, f)).not.toHaveProperty("grids");
  const n = await note(board, 300, 400);
  await page.getByRole("button", { name: "Snap to objects" }).click();
  await board.press("v");
  await board.press("Escape");
  expect(await lineAt(board, 500, 610)).toBe(false);
  expect(await lineAt(board, 800, 610)).toBe(true);
  const [x, y] = await at(board, n);
  await board.drag([[300, 400], [373, 433]]);
  expect(await at(board, n)).toEqual([x + 73, y + 33]);
});

test("A new frame takes the board's grid: large squares on the board, large squares in the frame", async ({ board, page }) => {
  await page.getByRole("button", { name: "Grid size" }).click();
  await page.getByRole("menuitemradio", { name: "Large", exact: true }).click();
  await board.press("f");
  await board.drag([[203, 243], [521, 561]]);
  const f = (await board.objects())[0] as Boxed;
  expect(f).toMatchObject({ x: 200, y: 240, w: 320, h: 320, grids: [{ kind: "squares", step: 40 }] });
  expect((f as unknown as { grids: unknown[] }).grids).toHaveLength(1);
  await expect(board.inspector().getByRole("combobox", { name: "Size" })).toHaveValue("40");
});

// --- files and export ------------------------------------------------------------------------

test("Save and open a frame: the note still moves along", async ({ board, page }) => {
  const n = await note(board, 250, 400);
  const f = await draw(board, "f", 100, 250, 400, 550);
  await chooseGrid(board, 10);
  const [download] = await Promise.all([page.waitForEvent("download"), page.keyboard.press("Control+s")]);
  const text = await readFile((await download.path())!, "utf8");
  await board.menu("New board");
  await page.getByRole("dialog").getByRole("button", { name: "New board" }).click();
  await expect.poll(() => board.objects()).toEqual([]);
  await openFile(board, "frames.malzeit", text);
  expect(await get(board, f)).toMatchObject({ name: "Frame 1", grids: [{ kind: "squares", step: 10 }] });
  const [x, y] = await at(board, n);
  await moveFrame(board, f, 50, 0);
  expect(await at(board, n)).toEqual([x + 50, y]);
});

test("Export one frame: the image holds the frame, its name and its note", async ({ board, page }) => {
  await board.press("n");
  await board.click(250, 400);
  await page.keyboard.type("Inside");
  await board.press("Escape");
  await board.press("t");
  await board.click(700, 400);
  await page.keyboard.type("Outside");
  await board.press("Escape");
  await draw(board, "f", 100, 250, 400, 550);
  await page.keyboard.press("Control+Shift+E");
  const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("dialog", { name: "Export" }).getByRole("button", { name: "Download SVG" }).click()]);
  const svg = await readFile((await file.path())!, "utf8");
  expect(svg).toContain("Frame 1");
  expect(svg).toContain("Inside");
  expect(svg).not.toContain("Outside");
});
