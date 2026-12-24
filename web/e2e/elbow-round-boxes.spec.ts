// An elbow goes round the two objects it connects (connectors spec, "An elbow goes round its objects" and "Where an
// elbow keeps its plain way").
import { readFileSync } from "node:fs";
import { Board, expect, test, type BoardObject } from "./fixtures";

type Connector = BoardObject & { x1: number; y1: number; x2: number; y2: number; bend?: number; legs?: { axis: "x" | "y" }[] };

async function rect(board: Board, x1: number, y1: number, x2: number, y2: number): Promise<void> {
  await board.press("r");
  await board.drag([[x1, y1], [x2, y2]]);
}

async function connector(board: Board): Promise<Connector> {
  return (await board.objects()).find((o) => o.type === "connector") as Connector;
}

/** An elbow from the right side of the rectangle at (300, 200) to the left side of one further right and lower,
 * as issue #360 begins. */
async function elbow(board: Board): Promise<void> {
  await rect(board, 300, 200, 400, 280);
  await rect(board, 650, 450, 750, 530);
  await board.press("a");
  await board.toolRow("Connector choices").getByRole("button", { name: "Elbow", exact: true }).click();
  await board.drag([[396, 240], [654, 490]]);
  expect(await connector(board)).toMatchObject({ x1: 400, y1: 240, x2: 650, y2: 490 });
}

/** Moves the second rectangle by its lower edge, so that its top left corner goes to (x, y). */
async function moveSecond(board: Board, x: number, y: number): Promise<void> {
  await board.press("Escape");
  await board.press("v");
  await board.click(700, 530);
  await board.drag([[700, 530], [x + 50, y + 80]]);
  expect(await connector(board)).toMatchObject({ x2: x, y2: y + 40 });
  await board.press("Escape");
  await board.frame();
}

/** Expects ink at each of `on` and none around each of `off`. */
async function drawn(board: Board, on: [number, number][], off: [number, number][]): Promise<void> {
  for (const [x, y] of on) expect(await board.ink(x, y, 2), `${x}, ${y}`).toBeGreaterThan(100);
  for (const [x, y] of off) expect(await board.ink(x, y, 4), `${x}, ${y}`).toBe(0);
}

/** The corners and middles of the way round with the second rectangle at (330, 330): out, down, back between the two, down
 * and in; and places in both rectangles where it ran before. */
const ROUND: [number, number][] = [[412, 240], [424, 280], [424, 305], [360, 305], [306, 305], [306, 340], [312, 370]];
const THROUGH: [number, number][] = [[365, 240], [365, 370], [365, 260], [365, 350]];

test("The second box below the first: the elbow goes round both and crosses neither", async ({ board }) => {
  await elbow(board);
  await drawn(board, [[460, 240], [525, 365], [590, 490]], []);
  await moveSecond(board, 330, 330);
  await drawn(board, ROUND, THROUGH);
  const c = await connector(board);
  expect(c).not.toHaveProperty("legs");
  expect(c).not.toHaveProperty("bend");
});

test("Move a segment of the way round: the one between the rectangles goes 8 pixels down, and the ends still stick", async ({ board }) => {
  await elbow(board);
  await moveSecond(board, 330, 330);
  await board.click(424, 270);
  await board.drag([[365, 305], [365, 313]]);
  const c = await connector(board);
  expect(c).toMatchObject({ x1: 400, y1: 240, x2: 330, y2: 370, start: expect.anything(), end: expect.anything() });
  // The segments beside it follow from the ends.
  expect(c.legs?.map((l) => l.axis)).toEqual(["y"]);
  await board.press("Escape");
  await board.frame();
  await drawn(board, [[412, 240], [424, 290], [365, 313], [306, 345], [312, 370]], [[365, 303], ...THROUGH]);
});

test("Close boxes: the elbow runs up halfway between two that are 30 pixels apart", async ({ board }) => {
  await rect(board, 300, 300, 400, 380);
  await rect(board, 430, 300, 530, 380);
  await board.press("a");
  await board.toolRow("Connector choices").getByRole("button", { name: "Elbow", exact: true }).click();
  await board.drag([[350, 376], [480, 304]]);
  expect(await connector(board)).toMatchObject({ x1: 350, y1: 380, x2: 480, y2: 300 });
  // The connector tool would show where ends can go in the rectangle under the pointer.
  await board.press("v");
  await board.press("Escape");
  await board.frame();
  await drawn(board, [[350, 392], [380, 404], [415, 404], [415, 340], [415, 276], [450, 276]], [[350, 340], [480, 340]]);
});

test("Boxes that overlap: the elbow has its three segments again", async ({ board }) => {
  await elbow(board);
  await moveSecond(board, 330, 330);
  await drawn(board, ROUND, THROUGH);
  await board.click(380, 410);
  await board.drag([[380, 410], [410, 330]]);
  await board.press("Escape");
  await board.frame();
  expect(await connector(board)).toMatchObject({ x2: 360, y2: 290 });
  // Straight down halfway between where it leaves the two: at x = 380.
  await drawn(board, [[380, 260]], [[424, 260], [336, 310]]);
});

test("A shaped elbow stays: moved by its middle segment, it is not taken round the box", async ({ board }) => {
  await elbow(board);
  await board.press("v");
  await board.click(460, 240);
  await board.drag([[525, 365], [505, 365]]);
  expect(await connector(board)).toMatchObject({ bend: -20 });
  await moveSecond(board, 330, 330);
  expect(await connector(board)).toMatchObject({ bend: -20 });
  // Its middle is at 365 between the two stubs, and 20 to the left of that.
  await drawn(board, [[345, 260], [345, 305], [345, 350]], [[424, 270], [306, 340]]);
});

test("The way round in an export: the SVG and the PNG show it as the board does", async ({ board, page }) => {
  await elbow(board);
  await moveSecond(board, 330, 330);
  const dialog = page.getByRole("dialog", { name: "Export" });
  const download = async (kind: "PNG" | "SVG") => {
    await page.keyboard.press("Control+Shift+E");
    const [file] = await Promise.all([page.waitForEvent("download"), dialog.getByRole("button", { name: `Download ${kind}` }).click()]);
    return readFileSync((await file.path())!);
  };
  const [svg, png] = [await download("SVG"), await download("PNG")];
  const empty = await page.context().newPage();
  /** How many separate dark lines an exported picture has down its middle column: the four sides of the rectangles, and the line
   * between them. */
  const lines = (type: string, bytes: Buffer) =>
    empty.evaluate(
      async ([type, data]) => {
        const image = new Image();
        image.src = `data:${type};base64,${data}`;
        await image.decode();
        const canvas = document.createElement("canvas");
        [canvas.width, canvas.height] = [image.naturalWidth, image.naturalHeight];
        const c = canvas.getContext("2d")!;
        c.drawImage(image, 0, 0);
        const d = c.getImageData(Math.round(canvas.width / 2), 0, 1, canvas.height).data;
        let count = 0;
        let dark = false;
        for (let i = 0; i < d.length; i += 4) {
          const now = d[i + 3] > 200 && d[i] < 100;
          if (now && !dark) count++;
          dark = now;
        }
        return count;
      },
      [type, bytes.toString("base64")] as const,
    );
  expect(await lines("image/svg+xml", svg)).toBe(5);
  expect(await lines("image/png", png)).toBe(5);
  await empty.close();
});
