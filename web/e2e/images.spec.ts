// images: pasting and dropping pictures, how they are stored, and how images behave on the board.
// The browser runs at two screen pixels per page pixel (playwright.config.ts).
import { Board, expect, test, toolbar, kindOf } from "./fixtures";
import { openFile, save } from "./files";
import { dropPictures, images, pastePicture, pictureInfo, stored, withStore, type ImageObject, type WithStore } from "./pictures";
import { FORMAT_VERSION } from "../src/engine/format";

test.describe("PNG or JPEG", () => {
  test("A screenshot of code: a screenshot stays PNG", async ({ board }) => {
    await pastePicture(board, "screenshot", 1600, 1000);
    const [image] = await images(board);
    const info = await pictureInfo(board.page, image.picture);
    expect(info).toMatchObject({ type: "image/png", width: 1600, height: 1000 });
    expect(info!.bytes).toBeLessThanOrEqual(1_048_576);
  });

  test("A photo: it becomes a JPEG", async ({ board }) => {
    await pastePicture(board, "photo", 1600, 1200);
    const [image] = await images(board);
    const info = await pictureInfo(board.page, image.picture);
    expect(info).toMatchObject({ type: "image/jpeg", width: 1600, height: 1200 });
  });

  test("A 4K screenshot: it is scaled down to the pixel budget", async ({ board }) => {
    await pastePicture(board, "screenshot", 3840, 2160);
    const [image] = await images(board);
    const info = (await pictureInfo(board.page, image.picture))!;
    expect(info.width * info.height).toBeLessThanOrEqual(4_000_000);
    expect(info.width).toBeGreaterThanOrEqual(2665);
    expect(info.height).toBeGreaterThanOrEqual(1499);
  });
});

test.describe("Paste a picture", () => {
  // Ctrl+V and an entry picked from the Windows clipboard history (Windows+V) both reach the
  // page as nothing but a paste event, the one thing the engine listens for. Linux has no
  // Windows+V, so the test sends that event itself (pastePicture), with no key pressed.
  test("Paste a screenshot; Windows clipboard history: the paste event adds the picture under the pointer, selected", async ({ board }) => {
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
    expect(image.w).toBeCloseTo(0.8 * 960, 5);
    expect(image.h).toBeCloseTo((0.8 * 960) / 3, 5);
  });

  test.describe(() => {
    test.use({ permissions: ["clipboard-read", "clipboard-write"] });

    test("Paste a word: text on the clipboard still becomes text", async ({ board }) => {
      await board.page.evaluate(() => navigator.clipboard.writeText("deadline"));
      await board.page.mouse.move(400, 400);
      await board.press("Control+v");
      await expect.poll(async () => (await board.objects()).map((o) => o.type)).toEqual(["text"]);
    });
  });
});

test("the tuning panel shows what encoding the last picture found", { tag: "@internal" }, async ({ board, page }) => {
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

  test("Drop a picture: next to a drawing", async ({ board }) => {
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

test("A picture that declares 30,000 by 30,000 pixels is dropped: a message says so, and nothing is decoded", async ({ board, page }) => {
  await board.drag([[100, 600], [300, 600]]);
  const before = await board.objects();
  // The signature and an IHDR chunk are enough: the size is read before anything decodes it.
  const header = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52];
  const side = [0, 0, 0x75, 0x30]; // 30,000
  const bytes = [...header, ...side, ...side, 8, 6, 0, 0, 0, 0, 0, 0, 0];
  await dropPictures(board, [{ name: "huge.png", type: "image/png", bytes }], 400, 300);
  await expect(page.getByRole("alert")).toContainText("The picture has more than 100 million pixels, so it was not added.");
  expect(await board.objects()).toEqual(before);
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

  test("Click inside an image: the eraser removes it", async ({ board }) => {
    await screenshot(board);
    await board.press("e");
    await board.click(400, 350);
    expect(await board.objects()).toEqual([]);
  });

  test("Image takes any proportions; Image keeps its proportions: without Shift the box follows the pointer, with Shift it keeps the picture's proportions", async ({ board }) => {
    await screenshot(board);
    await (await board.keepProportions()).click();
    const box = (await board.selectionBox())!;
    const [x, y] = [box.x2 - 4, box.y2 - 4];
    await board.drag([[x, y], [x - 200, y - 200]]);
    expect((await images(board))[0]).toMatchObject({ x: 200, y: 200, w: 200, h: 100 });
    await board.press("Control+z");
    // Half as wide and a little less than half as high: with Shift the proportions stay.
    await board.page.keyboard.down("Shift");
    await board.drag([[x, y], [x - 200, y - 160]]);
    await board.page.keyboard.up("Shift");
    const [image] = await images(board);
    expect(image.w / image.h).toBeCloseTo(4 / 3, 5);
    expect(image).toMatchObject({ x: 200, y: 200 });
    expect(image.w).toBeCloseTo(200, 0);
    // Shift keeps the proportions once and does not switch the setting on.
    expect(image).not.toHaveProperty("keepRatio");
    await expect(await board.keepProportions()).toHaveAttribute("aria-pressed", "false");
  });

  test("Arrow to a part of a screenshot", async ({ board }) => {
    await screenshot(board);
    await board.press("n");
    await board.click(800, 600);
    await board.press("Escape");
    await board.press("a");
    await board.drag([[800, 600], [300, 300]]);
    const arrow = (await board.objects()).find((o) => kindOf(o) === "arrow")!;
    const image = (await images(board))[0];
    expect(arrow.end).toMatchObject({ id: image.id });
    // Twice as large from its top left corner: the end keeps its place in the picture.
    await board.press("v");
    await board.click(400, 350);
    const box = (await board.selectionBox())!;
    await board.drag([[box.x2 - 4, box.y2 - 4], [box.x2 - 4 + 400, box.y2 - 4 + 300]]);
    const moved = (await board.objects()).find((o) => kindOf(o) === "arrow")!;
    expect(moved.x2).toBeCloseTo(200 + 2 * 100, 0);
    expect(moved.y2).toBeCloseTo(200 + 2 * 100, 0);
  });

  // (drawing-style spec, "Style applies to the selection")
  test("Recolour a mixed selection", async ({ board }) => {
    const image = await screenshot(board);
    await board.press("r");
    await board.drag([[700, 600], [800, 700]]);
    await board.press("Control+a");
    await (await board.style("Red")).click();
    const [after, rect] = await board.objects();
    expect(after).toEqual(image);
    expect(rect).toMatchObject({ type: "shape", shape: "rect", color: "#e03131" });
  });

  // (undo-history spec, "Image changes in the history")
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
    await expect(panel.getByRole("group", { name: "Mode" }).getByRole("button", { name: "Fill", exact: true })).toHaveAttribute("aria-pressed", "true");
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

  test("Name an image: the file holds the name, and the opened file shows it again", async ({ board }) => {
    await screenshot(board);
    await inspector(board).getByRole("textbox", { name: "Name" }).fill("Login error");
    await board.click(600, 700);
    const { name, data } = await save(board);
    expect(data.objects).toEqual([expect.objectContaining({ type: "image", name: "Login error" })]);
    await board.press("Control+a");
    await board.press("Delete");
    expect(await board.objects()).toEqual([]);
    await openFile(board, name, JSON.stringify(data), { answer: "Replace" });
    expect((await images(board))[0]).toMatchObject({ name: "Login error" });
    await board.press("Control+a");
    await expect(inspector(board).getByRole("textbox", { name: "Name" })).toHaveValue("Login error");
  });

  // (undo-history spec, "Image changes in the history")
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

test.describe("images in files and on the clipboard", () => {
  test.use({ permissions: ["clipboard-read", "clipboard-write"] });

  /** Pastes a screenshot and a copy of it, made with Ctrl+C and Ctrl+V. */
  async function screenshotAndCopy(board: Board): Promise<ImageObject[]> {
    await pastePicture(board, "screenshot", 400, 300, 300, 300);
    await images(board);
    await board.press("Control+c");
    await board.page.mouse.move(700, 500);
    await board.press("Control+v");
    return images(board, 2);
  }

  test("Images come back", async ({ board, browser, baseURL }) => {
    const [shot, copy] = await screenshotAndCopy(board);
    expect(copy.picture).toBe(shot.picture);
    const before = await pictureInfo(board.page, shot.picture);
    const objects = await board.objects();
    const { name, data } = await save(board);
    expect(data.malzeit).toBe(FORMAT_VERSION);
    expect(Object.keys(data.images!)).toEqual([shot.picture]);
    // Another browser, which has never seen the picture.
    const context = await browser.newContext({ baseURL: baseURL! });
    const other = new Board(await context.newPage());
    await other.page.goto("/?test");
    await expect(toolbar(other.page)).toBeVisible();
    await openFile(other, name, JSON.stringify(data));
    expect(await other.objects()).toEqual(objects);
    expect(await pictureInfo(other.page, shot.picture)).toEqual(before);
    await context.close();
  });

  test("No images: the file has no table of pictures", { tag: "@regression" }, async ({ board }) => {
    await board.press("n");
    await board.click(200, 200);
    await board.press("Escape");
    await board.press("n");
    await board.click(600, 200);
    await board.press("Escape");
    await board.press("a");
    await board.drag([[300, 300], [600, 300]]);
    const { data } = await save(board);
    expect(data.malzeit).toBe(FORMAT_VERSION);
    expect(data).not.toHaveProperty("images");
    expect(data.objects.map((o) => o.type)).toEqual(["note", "note", "connector"]);
  });

  test("a file whose picture does not match its name is refused", { tag: "@regression" }, async ({ board, page }) => {
    await pastePicture(board, "screenshot", 400, 300);
    await images(board);
    const { data } = await save(board);
    const [name] = Object.keys(data.images!);
    data.images![name].data = data.images![name].data.slice(0, -8) + "AAAAAAA=";
    await board.press("Delete");
    await openFile(board, "changed.malzeit", JSON.stringify(data));
    await expect(page.getByRole("alert")).toContainText(/cannot draw/);
  });

  // (clipboard spec, "Copied images keep their pictures")
  test("Between tabs: a copied image pastes into another tab with its picture", async ({ board, context }) => {
    await pastePicture(board, "screenshot", 400, 300);
    const [image] = await images(board);
    const before = await pictureInfo(board.page, image.picture);
    await board.press("Control+c");
    // The picture travels in the clipboard's HTML, so it does not depend on this browser.
    const html = await board.page.evaluate(async () => {
      const [item] = await navigator.clipboard.read();
      return (await item.getType("text/html")).text();
    });
    expect(decodeURIComponent(/data-malzeit="([^"]*)"/.exec(html)![1])).toContain(`"images":{"${image.picture}"`);
    const other = new Board(await context.newPage());
    await other.page.goto("/?test");
    await expect(toolbar(other.page)).toBeVisible();
    await other.page.mouse.move(500, 400);
    await other.press("Control+v");
    const [pasted] = await other.selection();
    const copy = (await other.objects()).find((o) => o.id === pasted) as ImageObject;
    expect(copy.picture).toBe(image.picture);
    expect(await pictureInfo(other.page, image.picture)).toEqual(before);
  });
});

test.describe("pictures kept in the browser", () => {
  /** Makes every kept picture look as if it was written long ago. */
  async function age(board: Board): Promise<void> {
    await withStore(board);
    await board.page.evaluate(async () => {
      await (globalThis as unknown as { malzeitWithStore: WithStore }).malzeitWithStore("readwrite", (s) => {
        const cursor = s.openCursor();
        cursor.onsuccess = () => {
          const c = cursor.result;
          if (!c) return;
          c.update({ ...c.value, added: 0 });
          c.continue();
        };
        return {};
      });
    });
  }

  async function reload(board: Board): Promise<void> {
    await board.page.reload();
    await expect(toolbar(board.page)).toBeVisible();
    await board.frame();
  }

  test("Reload with a screenshot", async ({ board }) => {
    await pastePicture(board, "screenshot", 800, 600, 400, 350);
    const [image] = await images(board);
    await expect.poll(() => stored(board)).toEqual([image.picture]);
    await expect.poll(() => board.page.evaluate(() => localStorage.getItem("malzeit.board") ?? "")).toContain(image.picture);
    await reload(board);
    // The picture is drawn again: the blue title bar near its top left, not a grey box.
    await expect.poll(() => board.colorAt(210, 205)).toBe("#1971c2");
    expect(await pictureInfo(board.page, image.picture)).toMatchObject({ type: "image/png", width: 800, height: 600 });
  });

  test("a picture no kept board shows is gone after a reload", { tag: "@regression" }, async ({ board }) => {
    await pastePicture(board, "screenshot", 400, 300);
    const [image] = await images(board);
    await expect.poll(() => stored(board)).toEqual([image.picture]);
    await board.press("Delete");
    await expect.poll(() => board.page.evaluate(() => localStorage.getItem("malzeit.board") ?? "")).not.toContain(image.picture);
    // A picture written a moment ago stays, as another tab may be about to keep its board.
    await reload(board);
    expect(await stored(board)).toEqual([image.picture]);
    await age(board);
    await reload(board);
    await expect.poll(() => stored(board)).toEqual([]);
  });

  test("a picture a kept room board shows stays", { tag: "@regression" }, async ({ board }) => {
    await pastePicture(board, "screenshot", 400, 300);
    const [image] = await images(board);
    await expect.poll(() => stored(board)).toEqual([image.picture]);
    // The copy of a room's board, as a room keeps it, and the own board emptied.
    await board.page.evaluate((image) => {
      const room = "6f1c2a7e-0000-4000-8000-000000000001";
      localStorage.setItem("malzeit.rooms", JSON.stringify([room]));
      localStorage.setItem(`malzeit.room.${room}`, JSON.stringify({ malzeit: 2, objects: [image], name: null, unsaved: false, view: { x: 0, y: 0, zoom: 1 } }));
    }, image);
    await board.press("Delete");
    await expect.poll(() => board.page.evaluate(() => localStorage.getItem("malzeit.board") ?? "")).not.toContain(image.picture);
    // A picture no board shows, written long ago: once it is gone, the browser has checked
    // what it keeps.
    await withStore(board);
    await board.page.evaluate(() =>
      (globalThis as unknown as { malzeitWithStore: WithStore }).malzeitWithStore("readwrite", (s) => s.put({ added: 0 }, "unshown")),
    );
    await age(board);
    await reload(board);
    await expect.poll(() => stored(board)).toEqual([image.picture]);
  });

  test("Storage full: when the browser refuses a picture, malzeit says it does not keep the board", async ({ board, page }) => {
    await page.addInitScript(() => {
      IDBObjectStore.prototype.put = () => {
        throw new DOMException("The quota has been exceeded.", "QuotaExceededError");
      };
    });
    await reload(board);
    await pastePicture(board, "screenshot", 400, 300);
    await images(board);
    await expect(page.getByRole("alert")).toContainText("This browser does not keep the board. Save it to a file to keep it.");
  });
});
