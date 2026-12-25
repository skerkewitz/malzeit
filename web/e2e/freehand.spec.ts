// freehand-drawing, ported from the first slice's browser check, with the stroke style.
import { expect, test } from "./fixtures";

test("Draw right away; Stroke grows with the pointer: the pen draws at once, and the stroke grows with the pointer", async ({ board, page }) => {
  const path: [number, number][] = [];
  for (let i = 1; i <= 60; i++) path.push([100 + i * 8, 400 + (i % 2 ? 4 : -4) + 60 * Math.sin(i / 10)]);
  await page.mouse.move(100, 400);
  await page.mouse.down();
  for (const p of path) await page.mouse.move(...p);
  await board.frame();
  expect(await board.ink(...path[30], 8)).toBeGreaterThan(100);
  expect(await board.ink(...path[59])).toBeGreaterThan(100);
  await page.mouse.up();
  await board.frame();
  expect(await board.ink(...path[30], 8)).toBeGreaterThan(100);
  const objects = await board.objects();
  expect(objects).toHaveLength(1);
  expect(objects[0]).toMatchObject({ type: "stroke", color: "#1e1e1e", width: 3 });
});

test("Click: a click draws a dot", async ({ board }) => {
  await board.click(300, 600);
  expect(await board.ink(300, 600)).toBeGreaterThan(100);
  expect((await board.objects())[0]).toMatchObject({ type: "stroke", points: [300, 600] });
});

test("Pointer leaves the window: the stroke continues when the pointer comes back", async ({ board, page }) => {
  // Out over the inspector and past the window's edge, then back onto the canvas.
  await page.mouse.move(600, 200);
  await page.mouse.down();
  await page.mouse.move(1000, 100, { steps: 5 });
  await page.mouse.move(1300, -50, { steps: 5 });
  await page.mouse.move(700, 300, { steps: 5 });
  await page.mouse.up();
  await board.frame();
  expect(await board.objects()).toHaveLength(1);
  expect(await board.ink(700, 300)).toBeGreaterThan(100);
});

test("Zoomed in: a stroke gets twice as wide on screen at 200%", async ({ board, page }) => {
  await board.drag([[200, 400], [600, 400]]);
  await page.mouse.move(400, 400);
  // Zoom in until the display passes 200%, then measure: 3 units are 6 screen pixels.
  while (parseInt(await board.zoomDisplay().innerText()) < 200) await page.mouse.wheel(0, -20);
  await board.frame();
  const { zoom } = await board.view();
  const thickness = await page.evaluate(() => {
    const c = document.querySelector("canvas")!;
    const dpr = c.width / c.clientWidth;
    const d = c.getContext("2d")!.getImageData(Math.round(400 * dpr), 0, 1, c.height).data;
    let covered = 0;
    for (let i = 3; i < d.length; i += 4) covered += d[i] / 255;
    return covered / dpr;
  });
  expect(thickness).toBeCloseTo(3 * zoom, 0);
});

test("Pan after drawing: the stroke moves with the canvas", async ({ board }) => {
  await board.drag([[200, 400], [400, 400]]);
  await board.drag([[600, 600], [600, 700]], { button: "middle" });
  expect(await board.ink(300, 500)).toBeGreaterThan(100);
  expect(await board.ink(300, 400)).toBe(0);
});

test("Coloured stroke; Pick a colour: the stroke takes the selected colour and width", async ({ board }) => {
  await (await board.style("Blue")).click();
  await expect(await board.style("Blue")).toHaveAttribute("aria-pressed", "true");
  await board.width(1.5);
  await board.drag([[200, 400], [500, 400]]);
  expect((await board.objects())[0]).toMatchObject({ type: "stroke", color: "#1971c2", width: 1.5 });
  expect(await board.colorAt(350, 400)).toBe("#1971c2");
});

test("Reload: a stroke comes back, with nothing to undo", async ({ board, page }) => {
  await board.drag([[200, 400], [500, 400]]);
  await page.reload();
  await expect(board.history("Undo")).toBeDisabled();
  await board.frame();
  expect(await board.ink(350, 400)).toBeGreaterThan(0);
  expect((await board.objects()).map((o) => o.type)).toEqual(["stroke"]);
});

test("the tuning panel shows with ?tune and has no width any more", { tag: "@internal" }, async ({ board, page }) => {
  await page.goto("/?tune&test");
  await board.frame();
  const panel = page.locator("aside", { hasText: "Pen tuning" });
  await expect(panel).toBeVisible();
  // Two for the pen, the thirteen tolerances of shape recognition, and four for pictures.
  await expect(panel.locator("input[type=range]")).toHaveCount(2 + 13 + 4);
  await expect(panel).toContainText("Shape recognition");
  await expect(panel).toContainText("Pictures");
  await expect(panel).not.toContainText("Width");
});
