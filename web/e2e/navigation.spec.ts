// canvas-navigation, ported from the first slice's browser check.
import { expect, test } from "./fixtures";

test("Open the app; Screen with device pixel ratio 2: a light grey canvas fills the window beside the inspector", async ({ board, page }) => {
  const layout = await page.evaluate(() => {
    const c = document.querySelector("canvas")!;
    return {
      size: [c.clientWidth, c.clientHeight, c.width, c.height],
      scrolls: document.documentElement.scrollWidth > innerWidth || document.documentElement.scrollHeight > innerHeight,
      background: getComputedStyle(document.body).backgroundColor,
    };
  });
  expect(layout).toEqual({ size: [960, 800, 1920, 1600], scrolls: false, background: "rgb(236, 236, 236)" });
  await expect(board.zoomDisplay()).toHaveText("100%");
});

test("Window resized: drawings keep their place relative to the top left corner", async ({ board, page }) => {
  await board.click(300, 600);
  await page.setViewportSize({ width: 900, height: 700 });
  await board.frame();
  // 900 less the open inspector's 240.
  expect(await page.evaluate(() => document.querySelector("canvas")!.clientWidth)).toBe(660);
  expect(await board.ink(300, 600)).toBeGreaterThan(100);
});

test("Middle-button drag: it pans and draws nothing", async ({ board }) => {
  await board.click(300, 600);
  await board.drag([[600, 600], [700, 550]], { button: "middle" });
  expect(await board.ink(400, 550)).toBeGreaterThan(100);
  expect(await board.ink(300, 600)).toBe(0);
  expect(await board.objects()).toHaveLength(1);
});

test("Space and drag: they pan and draw nothing", async ({ board, page }) => {
  await board.click(300, 600);
  await page.keyboard.down("Space");
  await board.drag([[700, 700], [600, 750]]);
  await page.keyboard.up("Space");
  expect(await board.ink(200, 650)).toBeGreaterThan(100);
  expect(await board.objects()).toHaveLength(1);
});

test("Zoom in; Zoom limits; Reset the zoom: the wheel zooms at the pointer, within 10% and 800%, and the display resets it", async ({ board, page }) => {
  await board.click(300, 600);
  await page.mouse.move(300, 600);
  await page.mouse.wheel(0, -100);
  await board.frame();
  expect(parseInt(await board.zoomDisplay().innerText())).toBeGreaterThan(100);
  expect(await board.ink(300, 600)).toBeGreaterThan(100);
  for (let i = 0; i < 40; i++) await page.mouse.wheel(0, -200);
  await expect(board.zoomDisplay()).toHaveText("800%");
  for (let i = 0; i < 60; i++) await page.mouse.wheel(0, 200);
  await expect(board.zoomDisplay()).toHaveText("10%");
  await board.zoomDisplay().click();
  await expect(board.zoomDisplay()).toHaveText("100%");
});

test("Ctrl and wheel: they stay on the canvas, and there is no context menu", async ({ board, page }) => {
  await board.frame();
  const prevented = await page.evaluate(() => {
    const c = document.querySelectorAll("canvas")[1];
    const wheel = new WheelEvent("wheel", { deltaY: -100, ctrlKey: true, bubbles: true, cancelable: true, clientX: 600, clientY: 400 });
    c.dispatchEvent(wheel);
    const menu = new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: 600, clientY: 400 });
    c.dispatchEvent(menu);
    return [wheel.defaultPrevented, menu.defaultPrevented];
  });
  expect(prevented).toEqual([true, true]);
});

test("a middle-button pan pastes no selected text onto the board, a middle click into a note still does", { tag: "@regression" }, async ({ board, page }) => {
  // On Linux, releasing the middle button pastes the text selected last (the primary selection).
  await board.press("n");
  await board.click(300, 300);
  await page.keyboard.type("selected");
  await page.mouse.dblclick(300, 300);
  await board.press("Escape");
  await board.drag([[600, 600], [700, 550]], { button: "middle" });
  // The note written next comes after the pan: had it pasted, the text would be on the board.
  await board.press("n");
  await board.click(600, 400);
  const field = page.locator("textarea");
  await expect(field).toBeFocused();
  await page.mouse.click(600, 400, { button: "middle" });
  await expect(field).toHaveValue("selected");
  await board.press("Escape");
  expect((await board.objects()).map((o) => [o.type, o.text])).toEqual([["note", "selected"], ["note", "selected"]]);
});

test("A frame on the grey board: the frame is white, the board grey, and the light grey fill shows", async ({ board, page }) => {
  await board.press("r");
  await (await board.style("Light grey")).click();
  await board.drag([[600, 300], [760, 420]]);
  await board.press("f");
  await board.drag([[150, 250], [450, 550]]);
  await board.press("Escape");
  await page.mouse.move(900, 780);
  // What the screen shows, the page's grey behind the canvas included.
  const png = (await page.screenshot({ clip: { x: 0, y: 0, width: 960, height: 800 } })).toString("base64");
  // Read in an empty page: the app's policy refuses data: URLs to fetch.
  const empty = await page.context().newPage();
  const seen = await empty.evaluate(async (png) => {
    const bitmap = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob());
    const c = new OffscreenCanvas(bitmap.width, bitmap.height);
    const ctx = c.getContext("2d")!;
    ctx.drawImage(bitmap, 0, 0);
    const k = bitmap.width / 960;
    const at = (x: number, y: number) => "#" + [...ctx.getImageData(Math.round(x * k), Math.round(y * k), 1, 1).data.slice(0, 3)].map((v) => v.toString(16).padStart(2, "0")).join("");
    return { frame: at(300, 400), board: at(520, 650), fill: at(680, 360) };
  }, png);
  await empty.close();
  expect(seen).toEqual({ frame: "#ffffff", board: "#ececec", fill: "#f1f3f5" });
});
