// connectors: ends that are drawn at their place inside an object ("Ends at their place"), and the
// inspector's choice for them.
import { readFile } from "node:fs/promises";
import { type Board, expect, test } from "./fixtures";
import { openFile, save } from "./files";
import { images, pastePicture } from "./pictures";

interface Line {
  x2: number;
  y2: number;
  start?: { exact?: true };
  end?: { id: string; fx: number; fy: number; exact?: true };
}
const last = async (board: Board) => (await board.objects()).at(-1) as unknown as Line;

/** Runs `act` with Ctrl held. */
async function withCtrl(board: Board, act: () => Promise<void>): Promise<void> {
  await board.page.keyboard.down("Control");
  await act();
  await board.page.keyboard.up("Control");
}

/** Draws an empty rectangle, or another shape, from (400, 300) to (600, 500). */
async function target(board: Board, key = "r"): Promise<void> {
  await board.press(key);
  await withCtrl(board, () => board.drag([[400, 300], [600, 500]]));
}

const drawn = async (board: Board, x: number, y: number) => (await board.ink(x, y, 3)) > 200;

/** Puts the selection and the pointer away, so that only the board's objects are drawn. */
async function away(board: Board): Promise<void> {
  await board.press("Escape");
  await board.press("v");
  await board.page.mouse.move(850, 650);
  await board.frame();
}

test("Point at a button in a screenshot; The picture is moved and scaled: the head stays at the same part of it", async ({ board }) => {
  await pastePicture(board, "screenshot", 400, 300, 600, 400);
  const [image] = await images(board);
  const view = await board.view();
  const screen = (x: number, y: number): [number, number] => [(x - view.x) * view.zoom, (y - view.y) * view.zoom];
  const share = (o: Line, i: typeof image) => [(o.x2 - i.x) / i.w, (o.y2 - i.y) / i.h];
  await board.press("a");
  await withCtrl(board, () => board.drag([[200, 650], screen(image.x + 0.3 * image.w, image.y + 0.6 * image.h)]));
  const arrow = await last(board);
  expect(arrow.end).toMatchObject({ id: image.id, exact: true });
  const before = share(arrow, image);
  await away(board);
  expect(await board.darkPixels(...screen(arrow.x2, arrow.y2), 10)).toBeGreaterThan(5);

  const middle = screen(image.x + 0.7 * image.w, image.y + 0.3 * image.h);
  await board.drag([middle, [middle[0] + 60, middle[1] - 40]]);
  const [moved] = await images(board);
  expect(moved.x).toBeGreaterThan(image.x + 20);
  const corner = screen(moved.x + moved.w, moved.y + moved.h);
  await board.drag([corner, [corner[0] + 80, corner[1] + 60]]);
  const [scaled] = await images(board);
  expect(scaled.w).toBeGreaterThan(moved.w + 20);
  const after = share(await last(board), scaled);
  expect(after[0]).toBeCloseTo(before[0], 2);
  expect(after[1]).toBeCloseTo(before[1], 2);
});

test("Without the key: an arrow into a picture is drawn up to its edge", async ({ board }) => {
  await pastePicture(board, "screenshot", 400, 300, 600, 400);
  const [image] = await images(board);
  await board.press("a");
  await board.drag([[200, 650], [600, 450]]);
  const { end } = await last(board);
  expect(end).toMatchObject({ id: image.id });
  expect(end).not.toHaveProperty("exact");
  await away(board);
  expect(await board.darkPixels(600, 450, 8)).toBe(0);
});

test("Move an end with Ctrl: to a place inside, and without it back to the outline", async ({ board }) => {
  await target(board);
  await board.press("a");
  await board.drag([[200, 400], [440, 400]]);
  await away(board);
  expect(await drawn(board, 425, 400)).toBe(false);
  await board.click(300, 400);
  await withCtrl(board, () => board.drag([[396, 400], [460, 420], [540, 400]]));
  expect((await last(board)).end).toMatchObject({ fx: expect.closeTo(0.7, 1), exact: true });
  await away(board);
  expect(await drawn(board, 480, 400)).toBe(true);
  await board.click(300, 400);
  await board.drag([[540, 400], [520, 420], [450, 430]]);
  expect((await last(board)).end).not.toHaveProperty("exact");
  await away(board);
  expect(await drawn(board, 435, 428)).toBe(false);
});

test("Start inside an object: Ctrl at the press is enough", async ({ board, page }) => {
  await target(board);
  await board.press("l");
  await page.mouse.move(460, 440);
  await page.keyboard.down("Control");
  await page.mouse.down();
  await page.keyboard.up("Control");
  await page.mouse.move(250, 440, { steps: 4 });
  await page.mouse.up();
  expect((await last(board)).start).toHaveProperty("exact", true);
  await away(board);
  expect(await drawn(board, 450, 440)).toBe(true);
});

test("From a connect dot to a place inside: with Ctrl the head is in the ellipse", async ({ board }) => {
  await target(board, "o");
  await board.press("r");
  await board.drag([[200, 300], [300, 380]]);
  await board.press("v");
  await board.click(200, 320);
  await withCtrl(board, () => board.drag([[318, 340], [400, 420], [470, 430]]));
  expect(await last(board)).toMatchObject({ type: "connector", x2: 470, y2: 430, end: { exact: true } });
  await away(board);
  expect(await drawn(board, 469, 430)).toBe(true);
});

test("Ctrl while an end is dragged: the arrow reaches the place with a ring while the key is down, without a move", async ({ board, page }) => {
  await target(board);
  await board.press("a");
  await page.mouse.move(200, 380);
  await page.mouse.down();
  await page.mouse.move(470, 430, { steps: 4 });
  await board.frame();
  const mark = () => board.selectionPixels(470, 430, 13);
  expect(await drawn(board, 440, 424)).toBe(false);
  const dot = await mark();
  expect(dot).toBeGreaterThan(3);
  await page.keyboard.down("Control");
  await board.frame();
  expect(await drawn(board, 440, 424)).toBe(true);
  expect(await mark()).toBeGreaterThan(dot + 20);
  await page.keyboard.up("Control");
  await board.frame();
  expect(await drawn(board, 440, 424)).toBe(false);
  await page.mouse.up();
  expect((await last(board)).end).not.toHaveProperty("exact");
});

test("Ctrl at a frame: the end is on the edge", async ({ board }) => {
  await board.press("f");
  await board.drag([[400, 250], [700, 550]]);
  await board.press("Escape");
  await board.press("a");
  await withCtrl(board, () => board.drag([[200, 400], [404, 400]]));
  const { x2, end } = await last(board);
  expect(x2).toBeCloseTo(400, 5);
  expect(end).not.toHaveProperty("exact");
});

test("An elbow into a picture: through the left side, and level to the place", async ({ board }) => {
  await target(board);
  await board.press("a");
  await (await board.style("Elbow")).click();
  await withCtrl(board, () => board.drag([[150, 200], [430, 420]]));
  await away(board);
  expect(await drawn(board, 412, 420)).toBe(true);
  expect(await drawn(board, 390, 420)).toBe(true);
});

test("An elbow within a picture: it does not leave the object", async ({ board }) => {
  await target(board);
  await board.press("a");
  await (await board.style("Elbow")).click();
  await withCtrl(board, () => board.drag([[430, 330], [570, 460]]));
  await away(board);
  for (const [x, y] of [[385, 330], [500, 285], [615, 460], [500, 515]] as const) expect(await board.ink(x, y, 8), `${x}, ${y}`).toBe(0);
  expect(await drawn(board, 500, 395)).toBe(true);
});

test("Exported at its place; An arrow into a picture comes back: from an SVG, a PNG and a file", async ({ board, page }) => {
  await target(board);
  await board.press("a");
  await withCtrl(board, () => board.drag([[200, 400], [540, 400]]));
  await away(board);
  const dialog = page.getByRole("dialog", { name: "Export" });
  const download = async (kind: "PNG" | "SVG") => {
    await page.keyboard.press("Control+Shift+E");
    const [file] = await Promise.all([page.waitForEvent("download"), dialog.getByRole("button", { name: `Download ${kind}` }).click()]);
    return readFile((await file.path())!);
  };
  const [svg, png] = [await download("SVG"), await download("PNG")];
  /** How many dark pixels an exported picture has at 70% of its width, right of the rectangle's left
   * side, in the middle of its height. */
  const empty = await page.context().newPage();
  const dark = (type: string, bytes: Buffer) =>
    empty.evaluate(
      async ([type, data]) => {
        const image = new Image();
        image.src = `data:${type};base64,${data}`;
        await image.decode();
        const canvas = document.createElement("canvas");
        [canvas.width, canvas.height] = [image.naturalWidth, image.naturalHeight];
        const c = canvas.getContext("2d")!;
        c.drawImage(image, 0, 0);
        const d = c.getImageData(Math.round(canvas.width * 0.7), Math.round(canvas.height * 0.3), 1, Math.round(canvas.height * 0.4)).data;
        let count = 0;
        for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200 && d[i] < 100) count++;
        return count;
      },
      [type, bytes.toString("base64")] as const,
    );
  expect(await dark("image/svg+xml", svg)).toBeGreaterThan(0);
  expect(await dark("image/png", png)).toBeGreaterThan(0);
  await empty.close();

  const { data } = await save(board);
  expect(data.malzeit).toBeGreaterThanOrEqual(19);
  await openFile(board, "arrow.malzeit", JSON.stringify(data));
  expect((await last(board)).end).toHaveProperty("exact", true);
});

test("Let an arrow go on into the picture: the inspector switches the end, and undo takes it back", async ({ board }) => {
  await pastePicture(board, "screenshot", 400, 300, 600, 400);
  await images(board);
  await board.press("a");
  await board.drag([[200, 650], [600, 450]]);
  await board.press("v");
  await board.click(300, 600);
  await expect(await board.style("End at the edge")).toHaveAttribute("aria-pressed", "true");
  await expect(await board.style("Start at the edge")).toHaveCount(0);
  await (await board.style("End at its place")).click();
  expect((await last(board)).end).toHaveProperty("exact", true);
  await expect(await board.style("End at its place")).toHaveAttribute("aria-pressed", "true");
  await board.press("Control+z");
  expect((await last(board)).end).not.toHaveProperty("exact");
});

test("Arrows that differ: neither choice is selected, and one pick sets both", async ({ board, page }) => {
  await target(board);
  await board.press("a");
  await board.drag([[200, 350], [450, 350]]);
  await board.press("a");
  await withCtrl(board, () => board.drag([[200, 450], [450, 450]]));
  await board.press("v");
  await board.click(300, 350);
  await page.keyboard.down("Shift");
  await board.click(300, 450);
  await page.keyboard.up("Shift");
  for (const name of ["End at the edge", "End at its place"]) await expect(await board.style(name)).toHaveAttribute("aria-pressed", "false");
  await (await board.style("End at the edge")).click();
  for (const o of (await board.objects()).slice(1)) expect(o.end).not.toHaveProperty("exact");
});

test("Beside an end inside an object: the text stands near the head", async ({ board }) => {
  const line = { id: "c", type: "connector", x1: 100, y1: 400, x2: 650, y2: 400, color: "#1e1e1e", width: 3, endHead: "arrow", endText: "here", end: { id: "r", fx: 0.75, fy: 0.5, exact: true } };
  const rect = { id: "r", type: "shape", shape: "rect", x: 350, y: 200, w: 400, h: 400, color: "#1e1e1e", width: 3 };
  await openFile(board, "text.malzeit", JSON.stringify({ malzeit: 19, objects: [rect, line] }));
  const [label] = await board.connectorLabels("c");
  expect(label.box.x).toBeGreaterThan(550);
  expect(label.box.x).toBeLessThan(660);
});
