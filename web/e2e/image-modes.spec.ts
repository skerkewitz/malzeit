// images: how a picture sits in its box (Fill, Fit, Crop) and cropping (images spec).
// The screenshot is 800 × 600 pixels, pasted at (400, 350) at two screen pixels per page pixel:
// a box from (200, 200) to (600, 500), with a blue title bar 20 high along its top and a grey
// sidebar 80 wide down its left.
import { fixture } from "../tests/fixtures/old-versions";
import { Board, expect, test } from "./fixtures";
import { openFile } from "./files";
import { images, pastePicture, type ImageObject } from "./pictures";

const BLUE = "#1971c2";
const GREY = "#e9ecef";

interface Cropped extends ImageObject {
  fit?: string;
  crop?: { x: number; y: number; w: number; h: number };
}

async function screenshot(board: Board): Promise<void> {
  await pastePicture(board, "screenshot", 800, 600, 400, 350);
  await images(board);
  await expect.poll(() => board.colorAt(210, 205)).toBe(BLUE);
}

/** Pastes the screenshot and lets its box take other proportions (images spec, "New images keep
 * their proportions"). */
async function freeScreenshot(board: Board): Promise<void> {
  await screenshot(board);
  await (await board.keepProportions()).click();
}

async function image(board: Board): Promise<Cropped> {
  return (await images(board))[0];
}

function mode(board: Board, name: string) {
  return board.page.getByRole("complementary", { name: "Inspector" }).getByRole("group", { name: "Mode" }).getByRole("button", { name, exact: true });
}

/** Drags the bottom right handle of the selection by (dx, dy). */
async function resize(board: Board, dx: number, dy: number): Promise<void> {
  const box = (await board.selectionBox())!;
  const [x, y] = [box.x2 - 4, box.y2 - 4];
  await board.drag([[x, y], [x + dx, y + dy]]);
}

/** How opaque the most opaque pixel of `color` within a pixel of (x, y) is, from 0 to 255, on
 * any of the canvases. */
async function shows(board: Board, x: number, y: number, color: string): Promise<number> {
  return board.page.evaluate(
    ([x, y, color]) => {
      const want = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
      let best = 0;
      for (const c of document.querySelectorAll("canvas")) {
        const dpr = c.width / c.clientWidth;
        const d = c.getContext("2d")!.getImageData(Math.round((x - 1) * dpr), Math.round((y - 1) * dpr), Math.round(2 * dpr), Math.round(2 * dpr)).data;
        for (let i = 0; i < d.length; i += 4) if (want.every((v, k) => Math.abs(d[i + k] - v) < 12)) best = Math.max(best, d[i + 3]);
      }
      return best;
    },
    [x, y, color] as [number, number, string],
  );
}

test.describe("How a picture sits in its box", () => {
  test("A new image is in Fill: the inspector shows Fill, and the file holds no mode", async ({ board }) => {
    await screenshot(board);
    await expect(mode(board, "Fill")).toHaveAttribute("aria-pressed", "true");
    expect(await image(board)).not.toHaveProperty("fit");
  });

  test("Fill covers the box: a flat box shows the middle of the picture, cut off above and below", async ({ board }) => {
    await freeScreenshot(board);
    await resize(board, 0, -150);
    expect(await image(board)).toMatchObject({ x: 200, y: 200, w: 400, h: 150 });
    await board.press("Escape");
    // The picture is 400 by 300, from y 125: its title bar is above the box and cut off.
    await expect.poll(() => board.colorAt(210, 205)).toBe(GREY);
    expect(await shows(board, 210, 190, BLUE)).toBe(0);
  });

  test("Fit shows the whole picture: a flat box shows all of it in the middle, and empty sides", async ({ board }) => {
    await freeScreenshot(board);
    await mode(board, "Fit").click();
    expect(await image(board)).toMatchObject({ fit: "fit" });
    await resize(board, 0, -150);
    await board.press("Escape");
    // The picture is 200 by 150, from x 300: its title bar at the top, nothing at the left.
    await expect.poll(() => board.colorAt(310, 205)).toBe(BLUE);
    expect(await shows(board, 250, 275, GREY)).toBe(0);
  });

  test("Crop keeps the picture where it is: a smaller box cuts more off and shows the same part in the same place", async ({ board }) => {
    await screenshot(board);
    await mode(board, "Crop").click();
    await board.press("Enter");
    await resize(board, -200, -150);
    expect(await image(board)).toMatchObject({ x: 200, y: 200, w: 200, h: 150, fit: "crop", crop: { x: 0, y: 0, w: 400, h: 300 } });
    await board.press("Escape");
    await expect.poll(() => board.colorAt(210, 205)).toBe(BLUE);
    expect(await shows(board, 450, 400, "#ffffff")).toBe(0);
  });
});

test.describe("Cropping", () => {
  test("Move the picture: Crop in the quick bar shows the whole picture, and a drag moves it in the box", async ({ board }) => {
    await screenshot(board);
    await board.quickBar().getByRole("button", { name: "Crop", exact: true }).click();
    await board.drag([[400, 350], [350, 320]]);
    expect(await image(board)).toMatchObject({ x: 200, y: 200, w: 400, h: 300, fit: "crop", crop: { x: -50, y: -30, w: 400, h: 300 } });
    // Outside the box, the part of the picture moved there shows, dimmed.
    await expect.poll(() => shows(board, 170, 180, BLUE)).toBeGreaterThan(0);
    expect(await shows(board, 170, 180, BLUE)).toBeLessThan(200);
    await board.press("Enter");
    await expect.poll(() => shows(board, 170, 180, BLUE)).toBe(0);
  });

  test("Scale the picture: a double-click opens cropping, a corner of the picture scales it with its proportions", async ({ board }) => {
    await screenshot(board);
    await board.page.mouse.dblclick(400, 350);
    await board.drag([[400, 350], [350, 300]]);
    // The picture's bottom right corner is at (550, 450) now; three quarters of its size.
    await board.drag([[550, 450], [450, 370]]);
    expect(await image(board)).toMatchObject({ x: 200, y: 200, w: 400, h: 300, crop: { x: -50, y: -50, w: 300, h: 225 } });
    await board.press("Escape");
    expect(await board.selection()).toHaveLength(1);
  });

  test("End with Enter; Undo cropping: all of cropping is one change, and Ctrl+Z brings back Fill", async ({ board }) => {
    await screenshot(board);
    await board.quickBar().getByRole("button", { name: "Crop", exact: true }).click();
    await board.drag([[400, 350], [350, 320]]);
    await board.drag([[350, 320], [380, 330]]);
    await board.press("Enter");
    expect(await image(board)).toMatchObject({ crop: { x: -20, y: -20 } });
    await board.press("Control+z");
    const back = await image(board);
    expect(back).toMatchObject({ x: 200, y: 200, w: 400, h: 300 });
    expect(back).not.toHaveProperty("fit");
    expect(back).not.toHaveProperty("crop");
  });

  test("End with a click elsewhere: cropping ends, the crop stays, and nothing is selected", async ({ board }) => {
    await screenshot(board);
    await board.quickBar().getByRole("button", { name: "Crop", exact: true }).click();
    await board.drag([[400, 350], [350, 320]]);
    await board.click(800, 700);
    expect(await board.selection()).toEqual([]);
    expect(await image(board)).toMatchObject({ crop: { x: -50, y: -30 } });
    await board.press("Control+z");
    expect(await image(board)).not.toHaveProperty("crop");
  });

  test("Reset the crop: while cropping, Reset in the quick bar fits the whole picture into the box, in the same change", async ({ board }) => {
    await freeScreenshot(board);
    await resize(board, 0, -150);
    const bar = board.quickBar();
    await bar.getByRole("button", { name: "Crop", exact: true }).click();
    await expect(bar.getByRole("button", { name: "Crop", exact: true })).toHaveCount(0);
    await board.drag([[400, 275], [300, 250]]);
    await bar.getByRole("button", { name: "Reset", exact: true }).click();
    // The box is 400 by 150: the whole picture, 200 by 150, in its middle.
    expect(await image(board)).toMatchObject({ x: 200, y: 200, w: 400, h: 150, fit: "crop", crop: { x: 100, y: 0, w: 200, h: 150 } });
    await board.press("Enter");
    await expect(bar.getByRole("button", { name: "Crop", exact: true })).toBeVisible();
    await expect(bar.getByRole("button", { name: "Reset", exact: true })).toHaveCount(0);
    await board.press("Control+z");
    expect(await image(board)).not.toHaveProperty("fit");
  });

  test("Crop starts from what was shown: choosing Crop for a flat box in Fill moves nothing", async ({ board }) => {
    await freeScreenshot(board);
    await resize(board, 0, -150);
    await mode(board, "Crop").click();
    expect(await image(board)).toMatchObject({ fit: "crop", crop: { x: 0, y: -75, w: 400, h: 300 } });
    await board.press("Enter");
    await board.press("Escape");
    await expect.poll(() => board.colorAt(210, 205)).toBe(GREY);
  });
});

test("An old image: an image of a file of format 10 opens in Fill and shows its whole picture", async ({ board }) => {
  await openFile(board, "develop-80.malzeit", fixture("develop-80.malzeit"));
  const old = (await board.objects()).find((o) => o.type === "image") as Cropped;
  expect(old).not.toHaveProperty("fit");
  // The picture's three bars, blue at the top and green at the bottom, fill the box as before.
  const v = await board.view();
  const at = (fx: number, fy: number): [number, number] => [(old.x + fx * old.w - v.x) * v.zoom, (old.y + fy * old.h - v.y) * v.zoom];
  await expect.poll(() => board.colorAt(...at(0.5, 0.1), 0)).toBe(BLUE);
  expect(await board.colorAt(...at(0.5, 0.9), 0)).toBe("#2f9e44");
});
