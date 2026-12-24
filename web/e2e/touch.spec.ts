// Fingers move the view and never change the board, and a phone gets the viewing page
// (canvas-navigation and page-layout specs; ADR-6J0Z7ER7).
import { fingersOn, type Place } from "./fingers";
import { type Board, expect, test as single, toolbar } from "./fixtures";
import { MindmapPage, TRIP } from "./mindmaps";
import { test as several, type Person } from "./room";

/** Where the place (x, y) of the screen is on the board. */
async function under(board: Board, [x, y]: Place): Promise<Place> {
  const view = await board.view();
  return [x / view.zoom + view.x, y / view.zoom + view.y];
}

function near(a: Place, b: Place): void {
  expect(a[0]).toBeCloseTo(b[0], 0);
  expect(a[1]).toBeCloseTo(b[1], 0);
}

single("One finger: the board moves with it, and the pen draws nothing", async ({ board, page }) => {
  const fingers = await fingersOn(page);
  const before = await board.view();
  await fingers.press(1, [300, 400]);
  await fingers.move({ 1: [420, 350] });
  await fingers.lift(1);
  await board.frame();
  expect(await board.view()).toEqual({ zoom: 1, x: before.x - 120, y: before.y + 50 });
  expect(await board.objects()).toEqual([]);
});

single("Two fingers: the zoom doubles, and what was under each finger still is", async ({ board, page }) => {
  const fingers = await fingersOn(page);
  const [left, right] = [await under(board, [300, 400]), await under(board, [400, 400])];
  await fingers.press(1, [300, 400]);
  await fingers.press(2, [400, 400]);
  // A third one does nothing.
  await fingers.press(3, [600, 600]);
  await fingers.move({ 1: [280, 300], 2: [480, 300], 3: [700, 500] });
  await board.frame();
  expect((await board.view()).zoom).toBeCloseTo(2);
  near(await under(board, [280, 300]), left);
  near(await under(board, [480, 300]), right);
  expect(await board.objects()).toEqual([]);
});

single("One of two fingers is lifted: the board does not jump and follows the other", async ({ board, page }) => {
  const fingers = await fingersOn(page);
  await fingers.press(1, [300, 400]);
  await fingers.press(2, [400, 400]);
  await fingers.move({ 2: [500, 400] });
  await board.frame();
  const zoomed = await board.view();
  await fingers.lift(1);
  await board.frame();
  expect(await board.view()).toEqual(zoomed);
  const held = await under(board, [500, 400]);
  await fingers.move({ 2: [450, 480] });
  await fingers.lift(2);
  await board.frame();
  expect((await board.view()).zoom).toBe(zoomed.zoom);
  near(await under(board, [450, 480]), held);
});

single("Tap an object: a tap and a double tap neither select a note nor open it", async ({ board, page }) => {
  await page.keyboard.press("n");
  await board.click(400, 400);
  await page.keyboard.type("Plan");
  await page.keyboard.press("Escape");
  await page.keyboard.press("v");
  await board.click(700, 650);
  const [note] = await board.objects();
  expect(note).toMatchObject({ type: "note", text: "Plan" });
  expect(await board.selection()).toEqual([]);
  const changes = await board.boardChanges();
  const middle: Place = [Number(note.x) + 60, Number(note.y) + 60];
  const fingers = await fingersOn(page);
  for (let tap = 0; tap < 3; tap++) {
    await fingers.press(1, middle);
    await fingers.lift(1);
  }
  await board.frame();
  expect(await board.selection()).toEqual([]);
  await expect(page.locator("textarea:focus")).toHaveCount(0);
  expect(await board.boardChanges()).toBe(changes);
  // The mouse still does both.
  await board.click(...middle);
  expect(await board.selection()).toEqual([note.id]);
  await page.mouse.dblclick(...middle);
  await expect(page.locator("textarea:focus")).toHaveCount(1);
});

single("A finger beside the mouse: the board has moved, and the mouse draws on it", async ({ board, page }) => {
  const fingers = await fingersOn(page);
  await fingers.press(1, [300, 400]);
  await fingers.move({ 1: [400, 400] });
  await fingers.lift(1);
  await page.keyboard.press("p");
  await board.drag([[300, 600], [400, 650]]);
  expect((await board.view()).x).toBe(-100);
  expect((await board.objects()).map((o) => o.type)).toEqual(["stroke"]);
});

single("A notebook with a touchscreen: the whole page shows", async ({ board, page }) => {
  await expect(toolbar(page)).toBeVisible();
  await expect(board.inspector()).toBeVisible();
  await expect(page.getByText("View only")).toHaveCount(0);
});

single("A notebook with a touchscreen: the page changes over when the main input does, and keeps board and view", async ({ board, page }) => {
  await page.keyboard.press("r");
  await board.drag([[300, 300], [500, 400]]);
  await board.drag([[600, 600], [650, 620]], { button: "middle" });
  const [objects, view] = [await board.objects(), await board.view()];
  expect(await board.selection()).toEqual([]);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setTouchEmulationEnabled", { enabled: true });
  await expect(page.getByText("View only")).toBeVisible();
  await expect(toolbar(page)).toHaveCount(0);
  expect(await board.objects()).toEqual(objects);
  expect(await board.view()).toEqual(view);
  await cdp.send("Emulation.setTouchEmulationEnabled", { enabled: false });
  await expect(toolbar(page)).toBeVisible();
  await page.keyboard.press("p");
  await board.drag([[300, 600], [400, 650]]);
  expect(await board.objects()).toHaveLength(2);
  expect(await board.view()).toEqual(view);
});

single("a finger on a node of an open mind map moves the view and not the node", { tag: "@regression" }, async ({ board, page }) => {
  const map = new MindmapPage(board);
  await map.open();
  const fingers = await fingersOn(page);
  const [from, to] = [await map.box("Lunch"), await map.box("Travel")];
  const before = await board.view();
  await fingers.press(1, [from.cx, from.cy]);
  await fingers.move({ 1: [to.cx, to.cy] });
  await fingers.lift(1);
  for (let tap = 0; tap < 2; tap++) {
    await fingers.press(1, [to.cx, to.cy]);
    await fingers.lift(1);
  }
  await board.frame();
  expect((await board.view()).x).toBeCloseTo(before.x - (to.cx - from.cx), 0);
  await expect(map.field()).not.toBeFocused();
  await map.expectSource(TRIP);
});

single("a finger that pans between two corners of a polygon sets none, and the drawing goes on", { tag: "@regression" }, async ({ board, page }) => {
  await board.chooseShape("Polygon");
  await board.click(300, 500);
  await board.click(400, 300);
  const fingers = await fingersOn(page);
  await fingers.press(1, [600, 600]);
  await fingers.move({ 1: [650, 600] });
  await fingers.lift(1);
  await board.frame();
  expect((await board.view()).x).toBe(-50);
  expect(await board.objects()).toEqual([]);
  // The first corner is now 50 pixels to the right on the screen.
  await board.click(550, 500);
  await board.press("Enter");
  expect((await board.objects())[0]).toMatchObject({ shape: "polygon", x: 300, y: 300, w: 200, h: 200, corners: { length: 3 } });
});

const PHONE = { width: 360, height: 640 };

/** Stefan's notebook with a rectangle in a room, and Anna's phone in it. */
async function room(people: { open(name: string): Promise<Person>; join(...args: [string, string, typeof PHONE, undefined, boolean]): Promise<Person> }) {
  const stefan = await people.open("Stefan");
  await stefan.page.keyboard.press("r");
  await stefan.drag([[200, 300], [900, 700]]);
  const link = await stefan.share();
  const anna = await people.join("Anna", link, PHONE, undefined, true);
  return { stefan, anna, link };
}

several("Open a room on a phone: all of the board shows, with its name and the zoom", async ({ people }) => {
  const { anna } = await room(people);
  const { page } = anna;
  expect(await page.evaluate(() => [document.querySelector("canvas")!.clientWidth, document.querySelector("canvas")!.clientHeight])).toEqual([360, 640]);
  const [rect] = await anna.objects();
  const area = await anna.area();
  expect(Number(rect.x)).toBeGreaterThan(area.x);
  expect(Number(rect.x) + Number(rect.w)).toBeLessThan(area.x + area.w);
  await expect(toolbar(page)).toHaveCount(0);
  await expect(anna.inspector()).toHaveCount(0);
  await expect(page.getByRole("textbox")).toHaveCount(0);
  const { zoom } = await anna.view();
  const larger = page.getByRole("button", { name: "Zoom in" });
  const size = (await larger.boundingBox())!;
  expect(Math.min(size.width, size.height)).toBeGreaterThanOrEqual(44);
  await larger.tap();
  await expect.poll(async () => (await anna.view()).zoom).toBeGreaterThan(zoom);
});

several("A colleague draws: the phone shows it, and its finger moves only its own view", async ({ people }) => {
  const { stefan, anna } = await room(people);
  const fingers = await fingersOn(anna.page);
  const before = await anna.view();
  await fingers.press(1, [180, 300]);
  await fingers.move({ 1: [100, 300] });
  await fingers.lift(1);
  await stefan.page.keyboard.press("r");
  await stefan.drag([[60, 200], [160, 280]]);
  await expect.poll(async () => (await anna.objects()).length).toBe(2);
  expect((await anna.view()).x).toBeGreaterThan(before.x);
  expect(await anna.objects()).toEqual(await stefan.objects());
});

several("A keyboard at the tablet: keys, pasting and a mouse change nothing", async ({ people }) => {
  const { stefan, anna } = await room(people);
  const { page } = anna;
  const objects = await stefan.objects();
  const before = await anna.view();
  for (const key of ["Control+a", "Delete", "r", "m", "g", "Control+z"]) await page.keyboard.press(key);
  await page.evaluate(() => {
    const clipboardData = new DataTransfer();
    clipboardData.setData("text/plain", "Pasted");
    document.dispatchEvent(new ClipboardEvent("paste", { clipboardData, bubbles: true, cancelable: true }));
    const dataTransfer = new DataTransfer();
    dataTransfer.items.add(new File(["x"], "a.png", { type: "image/png" }));
    window.dispatchEvent(new DragEvent("drop", { dataTransfer, bubbles: true, cancelable: true }));
  });
  await anna.drag([[180, 320], [120, 320]]);
  expect(await anna.selection()).toEqual([]);
  expect((await anna.view()).x).toBeGreaterThan(before.x);
  // What Stefan does next comes behind anything Anna's page would have sent.
  await stefan.page.keyboard.press("r");
  await stefan.drag([[60, 200], [160, 280]]);
  await expect.poll(async () => (await anna.objects()).length).toBe(2);
  expect((await stefan.objects()).slice(0, 1)).toEqual(objects);
  expect(await stefan.objects()).toHaveLength(2);
});

several("Open a room on a phone: the dialog for the name and a notice fit on its screen", async ({ people }) => {
  const { stefan, link } = await room(people);
  const { page } = await people.open(null, `${new URL(link).pathname}?test`, PHONE, undefined, true);
  const inside = async (box: { x: number; y: number; width: number; height: number } | null) => {
    expect(box!.x).toBeGreaterThanOrEqual(8);
    expect(box!.x + box!.width).toBeLessThanOrEqual(PHONE.width - 8);
    expect(box!.y).toBeGreaterThanOrEqual(0);
    expect(box!.y + box!.height).toBeLessThanOrEqual(PHONE.height);
  };
  await inside(await page.getByRole("dialog").boundingBox());
  await inside(await page.getByRole("button", { name: "Join" }).boundingBox());
  await page.getByLabel("Your name").fill("Ben");
  await page.getByRole("button", { name: "Join" }).tap();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  // A browser that keeps nothing says so with a long notice, once the board of the room changes.
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException("full", "QuotaExceededError");
    };
  });
  await stefan.page.keyboard.press("r");
  await stefan.drag([[60, 200], [160, 280]]);
  const notice = page.getByRole("alert");
  await expect(notice).toContainText("does not keep the board");
  const box = (await notice.boundingBox())!;
  await inside(box);
  expect(box.width).toBeGreaterThan(280);
  const zoom = (await page.getByRole("group", { name: "Zoom" }).boundingBox())!;
  expect(box.y + box.height).toBeLessThanOrEqual(zoom.y);
});
