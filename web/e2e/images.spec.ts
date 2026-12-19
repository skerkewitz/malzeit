// images: pasting and dropping pictures, how they are stored, and how images behave on the board.
// The browser runs at two screen pixels per page pixel (playwright.config.ts).
import { expect, test } from "./fixtures";
import { images, pastePicture, pictureInfo } from "./pictures";

test.describe("PNG or JPEG", () => {
  test("a screenshot stays PNG", async ({ board }) => {
    await pastePicture(board, "screenshot", 1600, 1000);
    const [image] = await images(board);
    const info = await pictureInfo(board.page, image.picture);
    expect(info).toMatchObject({ type: "image/png", width: 1600, height: 1000 });
    expect(info!.bytes).toBeLessThanOrEqual(1_048_576);
  });

  test("a photo becomes a JPEG", async ({ board }) => {
    await pastePicture(board, "photo", 1600, 1200);
    const [image] = await images(board);
    const info = await pictureInfo(board.page, image.picture);
    expect(info).toMatchObject({ type: "image/jpeg", width: 1600, height: 1200 });
  });

  test("a 4K screenshot is scaled down to the pixel budget", async ({ board }) => {
    await pastePicture(board, "screenshot", 3840, 2160);
    const [image] = await images(board);
    const info = (await pictureInfo(board.page, image.picture))!;
    expect(info.width * info.height).toBeLessThanOrEqual(4_000_000);
    expect(info.width).toBeGreaterThanOrEqual(2665);
    expect(info.height).toBeGreaterThanOrEqual(1499);
  });
});

test.describe("Paste a picture", () => {
  test("Paste a screenshot", async ({ board }) => {
    await pastePicture(board, "screenshot", 800, 600, 400, 350);
    const [image] = await images(board);
    // 800 × 600 pixels at two screen pixels per page pixel, at 100%.
    expect(image).toMatchObject({ x: 200, y: 200, w: 400, h: 300 });
    expect(await board.selection()).toEqual([image.id]);
    expect(await board.tool()).toBe("Select");
    // The picture is drawn: the blue title bar near its top left, not a grey box.
    await expect.poll(() => board.colorAt(210, 205)).toBe("#1971c2");
  });

  test("Zoomed in", async ({ board }) => {
    await board.page.mouse.move(400, 400);
    await board.page.keyboard.press("Control+=");
    await board.frame();
    const zoom = (await board.view()).zoom;
    await pastePicture(board, "screenshot", 800, 600, 400, 400);
    const [image] = await images(board);
    expect(image.w).toBeCloseTo(400 / zoom, 5);
    expect(image.h).toBeCloseTo(300 / zoom, 5);
  });

  test("Larger than the board", async ({ board }) => {
    // The board is 920 × 800 page pixels; 3000 × 1000 pixels are 1500 × 500 page pixels.
    await pastePicture(board, "screenshot", 3000, 1000, 460, 400);
    const [image] = await images(board);
    expect(image.w).toBeCloseTo(0.8 * 920, 5);
    expect(image.h).toBeCloseTo((0.8 * 920) / 3, 5);
  });

  test.describe(() => {
    test.use({ permissions: ["clipboard-read", "clipboard-write"] });

    test("text on the clipboard still becomes text", async ({ board }) => {
      await board.page.evaluate(() => navigator.clipboard.writeText("deadline"));
      await board.page.mouse.move(400, 400);
      await board.press("Control+v");
      await expect.poll(async () => (await board.objects()).map((o) => o.type)).toEqual(["text"]);
    });
  });
});

test("the tuning panel shows what encoding the last picture found", async ({ board, page }) => {
  await page.goto("/?tune&test");
  await board.frame();
  await pastePicture(board, "photo", 1600, 1200);
  await images(board);
  const last = page.getByLabel("Last picture");
  await expect(last).toContainText("1600 × 1200");
  await expect(last).toContainText("PNG");
  await expect(last).toContainText("JPEG");
});
