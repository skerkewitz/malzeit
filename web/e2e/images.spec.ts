// images: pasting and dropping pictures, how they are stored, and how images behave on the board.
// The browser runs at two screen pixels per page pixel (playwright.config.ts).
import { expect, test, type Board } from "./fixtures";
import { dropPictures, images, pastePicture, pictureInfo, type ImageObject } from "./pictures";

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

test("Copy image in a browser: the picture is taken, its address is not loaded", async ({ board }) => {
  // The fixture fails the test on any request to another host.
  await pastePicture(board, "screenshot", 600, 400, 400, 400, '<img src="http://192.0.2.1/picture.png">');
  const [image] = await images(board);
  expect(image).toMatchObject({ w: 300, h: 200 });
});

test.describe("Drop a picture", () => {
  test("Drop a screenshot file", async ({ board }) => {
    await dropPictures(board, [{ name: "shot.png", type: "image/png", kind: "screenshot", width: 400, height: 200 }], 300, 300);
    const [image] = await images(board);
    expect(image).toMatchObject({ x: 200, y: 250, w: 200, h: 100 });
    expect(await board.selection()).toEqual([image.id]);
  });

  test("Drop two pictures", async ({ board }) => {
    await dropPictures(
      board,
      [
        { name: "a.jpg", type: "image/jpeg", kind: "photo", width: 400, height: 200 },
        { name: "b.jpg", type: "image/jpeg", kind: "photo", width: 200, height: 400 },
      ],
      200,
      400,
    );
    const [a, b] = await images(board, 2);
    expect(a).toMatchObject({ x: 200, y: 350, w: 200, h: 100 });
    expect(b).toMatchObject({ x: 424, y: 300, w: 100, h: 200 });
    expect(await board.selection()).toEqual([a.id, b.id]);
    expect((await board.objects()).length).toBe(2);
  });

  test("Drop a picture next to a drawing", async ({ board }) => {
    await board.drag([[100, 600], [300, 600]]);
    await dropPictures(board, [{ name: "shot.png", type: "image/png", kind: "screenshot", width: 400, height: 200 }], 500, 300);
    await images(board);
    expect((await board.objects()).map((o) => o.type)).toEqual(["stroke", "image"]);
  });

  test("A broken file", async ({ board, page }) => {
    await board.drag([[100, 600], [300, 600]]);
    const before = await board.objects();
    await dropPictures(board, [{ name: "photo.jpg", type: "image/jpeg", content: "not a picture" }], 400, 300);
    await expect(page.getByRole("alert")).toContainText("cannot be read");
    expect(await board.objects()).toEqual(before);
  });
});

/** Pastes a 800 × 600 screenshot at (400, 350): an image at (200, 200), 400 × 300, selected. */
async function screenshot(board: Board): Promise<ImageObject> {
  await pastePicture(board, "screenshot", 800, 600, 400, 350);
  const [image] = await images(board);
  await expect.poll(() => board.colorAt(210, 205)).toBe("#1971c2");
  return image;
}

test.describe("an image on the board", () => {
  test("Select an image", async ({ board }) => {
    const image = await screenshot(board);
    await board.press("Escape");
    expect(await board.selection()).toEqual([]);
    await board.click(400, 350);
    expect(await board.selection()).toEqual([image.id]);
  });

  test("Click inside an image with the eraser", async ({ board }) => {
    await screenshot(board);
    await board.press("e");
    await board.click(400, 350);
    expect(await board.objects()).toEqual([]);
  });

  test("Image keeps its proportions", async ({ board }) => {
    await screenshot(board);
    const box = (await board.selectionBox())!;
    const [x, y] = [box.x2 - 4, box.y2 - 4];
    // Half as wide and a little less than half as high: the proportions stay.
    await board.drag([[x, y], [x - 200, y - 160]]);
    const [image] = await images(board);
    expect(image.w / image.h).toBeCloseTo(4 / 3, 5);
    expect(image).toMatchObject({ x: 200, y: 200 });
    expect(image.w).toBeCloseTo(200, 0);
  });

  test("Arrow to a part of a screenshot", async ({ board }) => {
    await screenshot(board);
    await board.press("n");
    await board.click(800, 600);
    await board.press("Escape");
    await board.press("a");
    await board.drag([[800, 600], [300, 300]]);
    const arrow = (await board.objects()).find((o) => o.type === "arrow")!;
    const image = (await images(board))[0];
    expect(arrow.end).toMatchObject({ id: image.id });
    // Twice as large from its top left corner: the end keeps its place in the picture.
    await board.press("v");
    await board.click(400, 350);
    const box = (await board.selectionBox())!;
    await board.drag([[box.x2 - 4, box.y2 - 4], [box.x2 - 4 + 400, box.y2 - 4 + 300]]);
    const moved = (await board.objects()).find((o) => o.type === "arrow")!;
    expect(moved.x2).toBeCloseTo(200 + 2 * 100, 0);
    expect(moved.y2).toBeCloseTo(200 + 2 * 100, 0);
  });

  test("Recolour a mixed selection", async ({ board }) => {
    const image = await screenshot(board);
    await board.press("r");
    await board.drag([[700, 600], [800, 700]]);
    await board.press("Control+a");
    await board.button("Red").click();
    const [after, rect] = await board.objects();
    expect(after).toEqual(image);
    expect(rect).toMatchObject({ type: "rect", color: "#e03131" });
  });

  test("Undo a paste", async ({ board }) => {
    await screenshot(board);
    await board.press("Control+z");
    expect(await board.objects()).toEqual([]);
  });
});

test.describe("the image in the inspector", () => {
  const inspector = (board: Board) => board.page.getByRole("complementary", { name: "Inspector" });

  test("An image selected", async ({ board }) => {
    const image = await screenshot(board);
    const panel = inspector(board);
    await expect(panel).toContainText(image.id);
    await expect(panel).toContainText("800 × 600");
    await expect(panel).toContainText("PNG");
    await expect(panel).toContainText(/\d+ KB/);
    await expect(panel.getByRole("textbox", { name: "Name" })).toHaveValue("");
    await expect(panel.getByRole("textbox", { name: "Description" })).toHaveValue("");
  });

  test("Typing a name", async ({ board }) => {
    const image = await screenshot(board);
    const name = inspector(board).getByRole("textbox", { name: "Name" });
    await name.click();
    await board.page.keyboard.type("Delete me");
    await board.page.keyboard.press("Backspace");
    await board.page.keyboard.type("e");
    expect((await images(board))[0]).toMatchObject({ id: image.id, name: "Delete me" });
  });

  test("Undo a name", async ({ board }) => {
    await screenshot(board);
    const panel = inspector(board);
    await panel.getByRole("textbox", { name: "Name" }).fill("Login error");
    await panel.getByRole("textbox", { name: "Description" }).fill("The error after the second try");
    await board.click(600, 700);
    expect((await images(board))[0]).toMatchObject({ name: "Login error", description: "The error after the second try" });
    // Undo brings back the image as it was, without the fields it never had.
    await board.press("Control+z");
    let [image] = await images(board);
    expect([image.name, image.description ?? ""]).toEqual(["Login error", ""]);
    await board.press("Control+z");
    [image] = await images(board);
    expect([image.name ?? "", image.description ?? ""]).toEqual(["", ""]);
  });
});
