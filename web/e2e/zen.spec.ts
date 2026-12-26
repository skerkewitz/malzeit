// Zen Mode: only the board, to look at (page-layout spec, "Zen Mode" to "What is open when Zen Mode begins";
// formatted-text spec, "Opening a link in Zen Mode"; ADR-6J3F3EKB). In a room: zen-room.spec.ts.
import { FORMAT_VERSION } from "../src/engine/format";
import { type Board, expect, test, toolbar } from "./fixtures";
import { MindmapPage, TRIP } from "./mindmaps";
import { cursorOf, hold, inkAt, stopClock } from "./laser";
import { dropPictures, images, pastePicture } from "./pictures";
import { leaveZen, zen } from "./zen";

const PLAN = "https://example.com/plan";

async function rectangle(board: Board): Promise<void> {
  await board.press("r");
  await board.drag([[300, 300], [500, 420]]);
}

/** A note centred on (400, 400) with `text`, closed. */
async function note(board: Board, text: string): Promise<string> {
  await board.press("n");
  await board.click(400, 400);
  await board.page.keyboard.type(text);
  await board.press("Escape");
  return (await board.objects()).at(-1)!.id;
}

/** The middle of the first run or box in the note `id`, on the page; the view is at its start. */
async function inNote(board: Board, id: string, what: "run" | "marker"): Promise<[number, number]> {
  const layout = await board.page.evaluate((id) => (window as unknown as { malzeit: { noteLayout(id: string): { height: number; lines: { top: number; height: number; runs: { x: number; width: number }[]; marker?: { x: number } }[] } } }).malzeit.noteLayout(id), id);
  const [line] = layout.lines;
  const y = 300 + (200 - layout.height) / 2 + line.top + line.height / 2;
  return [316 + (what === "run" ? line.runs[0].x + line.runs[0].width / 2 : line.marker!.x + 6), y];
}

async function ctrlClick(board: Board, x: number, y: number): Promise<void> {
  await board.page.keyboard.down("Control");
  await board.click(x, y);
  await board.page.keyboard.up("Control");
}

test("Only the board is left: no control but the small button, over the whole window, and nothing selected", async ({ board, page }) => {
  await rectangle(board);
  await board.press("v");
  await board.click(300, 350);
  await expect(board.quickBar()).toBeVisible();
  const [objects, view] = [await board.objects(), await board.view()];
  await board.press("z");
  await expect(leaveZen(page)).toBeVisible();
  await expect(page.locator("#app button:visible")).toHaveCount(1);
  await expect(page.locator("#app").getByRole("textbox")).toHaveCount(0);
  await expect(board.inspector()).toHaveCount(0);
  expect(await page.evaluate(() => [document.querySelector("canvas")!.clientWidth, document.querySelector("canvas")!.clientHeight])).toEqual([page.viewportSize()!.width, page.viewportSize()!.height]);
  expect(await board.selection()).toEqual([]);
  expect(await board.selectionBox()).toBeNull();
  expect(await board.objects()).toEqual(objects);
  expect(await board.view()).toEqual(view);
});

test("Switch it on with the button; Leave with the button: it is beside the zoom, and in the same place says how to leave", async ({ board, page }) => {
  const on = page.getByRole("button", { name: "Zen Mode", exact: true });
  expect(await board.tip(on)).toBe("Zen Mode [Z] Only the board, to look at");
  const place = (await on.boundingBox())!;
  const zoom = (await page.getByRole("group", { name: "Zoom" }).boundingBox())!;
  expect(zoom.x - place.x - place.width).toBeGreaterThan(0);
  expect(zoom.x - place.x - place.width).toBeLessThan(20);
  await on.click();
  await expect(toolbar(page)).toHaveCount(0);
  // Faint and without words while the pointer is elsewhere.
  await page.mouse.move(600, 300);
  const faint = page.locator(".zen");
  await expect.poll(() => faint.evaluate((e) => Number(getComputedStyle(e).opacity))).toBeLessThan(0.6);
  await expect(page.getByText("Leave Zen Mode")).toBeHidden();
  expect((await leaveZen(page).boundingBox())!).toEqual(place);
  await page.mouse.move(place.x + 10, place.y + 10);
  await expect(page.getByText("Leave Zen Mode")).toBeVisible();
  await expect(page.getByText("Esc", { exact: true })).toBeVisible();
  await expect.poll(() => faint.evaluate((e) => Number(getComputedStyle(e).opacity))).toBe(1);
  await expect(page.getByRole("tooltip")).toBeHidden();
  // The laser pointer is on, and the click is the button's all the same.
  await page.mouse.click(place.x + 10, place.y + 10);
  await expect(toolbar(page)).toBeVisible();
});

test("the keyboard finds the button that leaves, with its words", { tag: "@regression" }, async ({ board, page }) => {
  await board.press("z");
  await page.keyboard.press("Tab");
  await expect(leaveZen(page)).toBeFocused();
  await expect(page.getByText("Leave Zen Mode")).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(toolbar(page)).toBeVisible();
  // The focus is still on it, where it now switches Zen Mode on.
  await expect(page.getByRole("button", { name: "Zen Mode", exact: true })).toBeFocused();
});

test("Off after a reload: the page shows with its controls", async ({ board, page }) => {
  await zen(board);
  await page.reload();
  await expect(toolbar(page)).toBeVisible();
  await expect(leaveZen(page)).toHaveCount(0);
});

test("Z in a text: a note, the name and a mind map's node take the letter", async ({ board, page }) => {
  await note(board, "zz");
  expect((await board.objects())[0].text).toBe("zz");
  const name = page.locator(".main-bar").getByRole("textbox");
  await name.click();
  await page.keyboard.type("z");
  await expect(name).toHaveValue("z");
  await page.keyboard.press("Enter");
  const map = new MindmapPage(board);
  await map.open(TRIP, 700, 500);
  await page.keyboard.type("z");
  await page.keyboard.press("Enter");
  await map.expectSource(TRIP.replace("Trip", "z"));
  await expect(toolbar(page)).toBeVisible();
});

test("The grids go and come back; A grid that is off stays off: neither the board's nor a frame's shows in Zen Mode", async ({ board, page }) => {
  const columns = { kind: "columns", count: 2, align: "stretch", gutter: 20, margin: 20, size: 60, offset: 0, color: "#e03131", opacity: 0.5 };
  await page.addInitScript(
    (kept) => localStorage.setItem("malzeit.board", kept),
    JSON.stringify({ malzeit: FORMAT_VERSION, objects: [{ id: "grid", type: "grid", on: true, step: 20 }, { id: "f", type: "frame", x: 300, y: 300, w: 200, h: 200, name: "Lanes", grids: [columns] }] }),
  );
  await page.reload();
  await expect.poll(() => board.ids()).toContain("f");
  // On a line of the board's grid, and in the first column.
  const [line, column] = [() => board.ink(600, 610), () => board.colorAt(350, 400)];
  const inColumn = await column();
  expect(await line()).toBeGreaterThan(0);
  const [objects, changes] = [await board.objects(), await board.boardChanges()];
  await zen(board);
  await board.frame();
  expect(await line()).toBe(0);
  expect(await column()).not.toBe(inColumn);
  // Also when the board is drawn again.
  await board.drag([[700, 600], [720, 600]], { button: "middle" });
  await board.drag([[720, 600], [700, 600]], { button: "middle" });
  expect(await line()).toBe(0);
  await board.press("Escape");
  await board.frame();
  expect(await line()).toBeGreaterThan(0);
  expect(await column()).toBe(inColumn);
  expect(await board.objects()).toEqual(objects);
  expect(await board.boardChanges()).toBe(changes);
  await board.press("g");
  expect(await line()).toBe(0);
  await zen(board);
  expect(await line()).toBe(0);
  await board.press("Escape");
  await board.frame();
  expect(await line()).toBe(0);
});

test("Leave with a key: Escape and Z bring back the controls, the tool and the inspector, and the view stays", async ({ board, page }) => {
  await board.press("e");
  await page.getByRole("button", { name: "Collapse inspector" }).click();
  for (const key of ["Escape", "z"]) {
    await zen(board);
    const before = await board.view();
    await board.drag([[600, 400], [650, 430]], { button: "middle" });
    const view = await board.view();
    expect(view.x).toBe(before.x - 50);
    await board.press(key);
    await expect(toolbar(page)).toBeVisible();
    expect(await board.view()).toEqual(view);
    expect(await board.tool()).toBe("Eraser");
    await expect(page.getByRole("button", { name: "Collapse inspector" })).toHaveCount(0);
  }
});

test("Pinned panels come back: the pinned bar is away in Zen Mode, and then where it was", async ({ board, page }) => {
  await rectangle(board);
  await board.press("v");
  await board.click(300, 350);
  await board.quickBar().getByRole("button", { name: "Pin the quick bar" }).click();
  const pinned = page.getByRole("toolbar", { name: "Pinned quick bar" });
  const place = await pinned.boundingBox();
  await zen(board);
  await expect(pinned).toHaveCount(0);
  await board.press("Escape");
  await expect(pinned).toBeVisible();
  await board.frame();
  expect(await pinned.boundingBox()).toEqual(place);
});

test("Drag and zoom: the middle button pans, the left one after K too, the wheel zooms, and the pen draws nothing", async ({ board, page }) => {
  await board.press("p");
  await zen(board);
  await board.drag([[600, 400], [700, 450]]);
  expect(await board.view()).toEqual({ x: 0, y: 0, zoom: 1 });
  await board.drag([[600, 400], [700, 450]], { button: "middle" });
  await board.press("k");
  await board.drag([[600, 400], [700, 450]]);
  expect(await board.view()).toEqual({ x: -200, y: -100, zoom: 1 });
  await page.mouse.wheel(0, -200);
  await board.frame();
  expect((await board.view()).zoom).toBeGreaterThan(1);
  expect(await board.objects()).toEqual([]);
});

test("Keys, pasting and files: nothing changes the board, also undo", async ({ board, page }) => {
  await note(board, "Plan");
  await zen(board);
  const [objects, changes] = [await board.objects(), await board.boardChanges()];
  for (const key of ["Control+z", "Control+y", "Control+a", "Delete", "r", "m", "g", "q", "Enter", "Control+d"]) await board.press(key);
  await page.evaluate(() => {
    const clipboardData = new DataTransfer();
    clipboardData.setData("text/plain", "Pasted");
    document.dispatchEvent(new ClipboardEvent("paste", { clipboardData, bubbles: true, cancelable: true }));
  });
  await dropPictures(board, [{ name: "a.png", type: "image/png", kind: "photo", width: 40, height: 30 }], 700, 300);
  await expect(page.locator(".hint[role=status]")).toHaveCount(0);
  await page.mouse.dblclick(400, 400);
  await board.frame();
  await board.writesDone();
  await expect(leaveZen(page)).toBeVisible();
  await expect(page.locator("textarea")).toHaveCount(0);
  expect(await board.selection()).toEqual([]);
  expect(await board.objects()).toEqual(objects);
  expect(await board.boardChanges()).toBe(changes);
  // Once the controls are back, so is undo.
  await board.press("Escape");
  await board.press("Control+z");
  expect(await board.boardChanges()).toBeGreaterThan(changes);
});

test("A note open for writing: it is finished with its text, and Zen Mode is on", async ({ board, page }) => {
  await board.press("n");
  await board.click(400, 400);
  await page.keyboard.type("Plan");
  await page.getByRole("button", { name: "Zen Mode", exact: true }).click();
  await expect(leaveZen(page)).toBeVisible();
  await expect(page.locator("textarea")).toHaveCount(0);
  expect((await board.objects())[0]).toMatchObject({ type: "note", text: "Plan" });
});

test("Editors and menus: the source editor keeps the text that was not on the board yet", async ({ board, page }) => {
  await page.mouse.move(500, 400);
  await board.press("m");
  const editor = page.getByRole("dialog", { name: "Mermaid source" });
  await editor.getByRole("textbox", { name: "Mermaid source" }).fill("graph TD\n  Zen --> Mode");
  await page.getByRole("button", { name: "Zen Mode", exact: true }).click();
  await expect(leaveZen(page)).toBeVisible();
  await expect(editor).toHaveCount(0);
  expect((await board.objects())[0].source).toBe("graph TD\n  Zen --> Mode");
  await board.press("Escape");
  await expect(toolbar(page)).toBeVisible();
  await expect(editor).toHaveCount(0);
});

test("Editors and menus: the mind map editor takes the name being typed", async ({ board, page }) => {
  const map = new MindmapPage(board);
  await map.open();
  await page.keyboard.type("Zoo");
  await page.getByRole("button", { name: "Zen Mode", exact: true }).click();
  await expect(leaveZen(page)).toBeVisible();
  await expect(map.editor()).toHaveCount(0);
  await map.expectSource(TRIP.replace("Trip", "Zoo"));
  await board.press("Escape");
  await expect(toolbar(page)).toBeVisible();
  await expect(map.editor()).toHaveCount(0);
  // The name is one step of undo.
  await board.press("Control+z");
  await map.expectSource(TRIP);
});

test("Editors and menus: cropping ends and keeps the crop", async ({ board, page }) => {
  await pastePicture(board, "screenshot", 800, 600, 400, 350);
  await images(board);
  await board.press("Enter");
  await expect(page.getByRole("note", { name: "Keys" })).toBeVisible();
  await board.drag([[400, 350], [380, 330]]);
  await board.press("z");
  await expect(leaveZen(page)).toBeVisible();
  await expect(page.getByRole("note", { name: "Keys" })).toHaveCount(0);
  expect((await images(board))[0]).toHaveProperty("crop");
});

test("Editors and menus: the picker's colour is taken, and an open menu and the diagram types are closed afterwards", async ({ board, page }) => {
  await rectangle(board);
  await board.press("v");
  await board.click(300, 350);
  const picker = await board.mainColours();
  await picker.getByRole("textbox", { name: "Hex" }).fill("#123456");
  await page.getByRole("button", { name: "Zen Mode", exact: true }).click();
  await expect(leaveZen(page)).toBeVisible();
  expect((await board.objects())[0].color).toBe("#123456");
  await board.press("Escape");
  await page.getByRole("button", { name: "Main menu" }).click();
  await expect(page.getByRole("menu")).toBeVisible();
  await board.press("z");
  await expect(leaveZen(page)).toBeVisible();
  await expect(page.getByRole("menu")).toHaveCount(0);
  await board.press("z");
  await expect(toolbar(page)).toBeVisible();
  await expect(page.getByRole("menu")).toHaveCount(0);
  await board.button("Mermaid diagram").click();
  await expect(board.toolRow("Diagram types")).toBeVisible();
  await board.press("z");
  await board.press("z");
  await expect(toolbar(page)).toBeVisible();
  await expect(board.toolRow("Diagram types")).toHaveCount(0);
});

test("a dialog that waits for an answer keeps Z to itself", { tag: "@regression" }, async ({ board, page }) => {
  await rectangle(board);
  await board.press("Control+Shift+E");
  const dialog = page.getByRole("dialog", { name: "Export" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("heading").click();
  await board.press("z");
  await expect(dialog).toBeVisible();
  await expect(leaveZen(page)).toHaveCount(0);
});

test("Open a link in Zen Mode; Open a link with the laser pointer: a hand, no tooltip and no dot, while a drag with Ctrl on it pans", async ({ board, page, context }) => {
  await context.route("https://example.com/**", (route) => route.fulfill({ contentType: "text/html", body: "<p>plan</p>" }));
  const id = await note(board, `[plan](${PLAN})`);
  const at = await inNote(board, id, "run");
  await board.press("p");
  await stopClock(board);
  await zen(board);
  const canvas = page.locator("canvas").last();
  await page.mouse.move(...at);
  await page.keyboard.down("Control");
  await board.frame();
  await expect(canvas).toHaveCSS("cursor", "pointer");
  await expect(page.getByRole("tooltip")).toBeHidden();
  await page.keyboard.up("Control");
  expect(await cursorOf(board)).toContain("svg");
  const tabs: string[] = [];
  context.on("page", (p) => tabs.push(p.url()));
  await page.keyboard.down("Control");
  await board.drag([at, [at[0] + 60, at[1]]]);
  await board.drag([[at[0] + 60, at[1]], at]);
  await page.keyboard.up("Control");
  expect(await board.view()).toEqual({ x: 0, y: 0, zoom: 1 });
  expect(tabs).toEqual([]);
  // A click of a hand that is not quite still, which the laser pointer would show.
  const click = async () => {
    await hold(board, [at, [at[0] + 2, at[1]]], 1);
    await page.mouse.up();
    await board.frame();
  };
  const opened = context.waitForEvent("page");
  await page.keyboard.down("Control");
  await click();
  await page.keyboard.up("Control");
  const tab = await opened;
  await tab.waitForLoadState();
  expect(tab.url()).toBe(PLAN);
  await tab.close();
  await expect(leaveZen(page)).toBeVisible();
  await board.frame();
  expect(await inkAt(board, ...at)).toBe(0);
  // Without Ctrl it is the laser pointer's.
  await click();
  expect(await inkAt(board, ...at)).toBeGreaterThan(200);
  expect(tabs).toHaveLength(1);
  expect(await board.objects()).toHaveLength(1);
});

test("A box in Zen Mode: a Ctrl+click ticks nothing", async ({ board }) => {
  const id = await note(board, "- [ ] slides");
  const at = await inNote(board, id, "marker");
  const text = (await board.objects())[0].text;
  await zen(board);
  await ctrlClick(board, ...at);
  expect((await board.objects())[0].text).toBe(text);
  // The same click ticks it with Select, so it was on the box.
  await board.press("Escape");
  await board.press("v");
  await ctrlClick(board, ...at);
  expect((await board.objects())[0].text).not.toBe(text);
});

test("the viewing page has no Zen Mode, and ends one that is on", { tag: "@regression" }, async ({ board, page }) => {
  await zen(board);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setTouchEmulationEnabled", { enabled: true });
  await expect(page.getByText("View only")).toBeVisible();
  await expect(leaveZen(page)).toHaveCount(0);
  await board.press("z");
  await expect(page.getByText("View only")).toBeVisible();
  await expect(page.locator(".zen")).toHaveCount(0);
  await cdp.send("Emulation.setTouchEmulationEnabled", { enabled: false });
  await expect(toolbar(page)).toBeVisible();
});
