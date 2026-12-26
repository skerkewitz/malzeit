// Escape is always safe (giving-up spec, "Escape is always safe" and "The order in which things end"): from
// every state it leads back to the plain board. A new tool, panel or mode adds its line to STATES. In a room:
// escape-room.spec.ts.
import type { Locator, Page } from "@playwright/test";
import { FORMAT_VERSION } from "../src/engine/format";
import { type Board, expect, test } from "./fixtures";
import { find, panel } from "./find";
import { backOnBoard, pressUntilBack } from "./escapes";
import { pastePicture } from "./pictures";
import { drawn, sourceEditor, sourceText } from "./sources";
import { leaveZen, zen } from "./zen";

const shape = (id: string, x: number, more = {}) => ({ id, type: "shape", shape: "rect", x, y: 300, w: 80, h: 80, color: "#1e1e1e", width: 2, fill: "#a5d8ff", ...more });

/** What is on the board at the start of each test, at 100%: `ON` has a point on each. */
const OBJECTS = [
  { id: "frame", type: "frame", x: 640, y: 560, w: 200, h: 140, name: "Lanes" },
  shape("box", 100, { text: "Box" }),
  shape("one", 240, { groups: ["g"] }),
  shape("two", 340, { groups: ["g"] }),
  { id: "note", type: "note", x: 480, y: 280, w: 140, h: 140, text: "Lunch", color: "#ffec99" },
  { id: "text", type: "text", x: 680, y: 320, text: "Title", size: 24, color: "#1e1e1e" },
  { id: "arrow", type: "connector", x1: 100, y1: 450, x2: 400, y2: 450, color: "#1e1e1e", width: 2, endHead: "arrow" },
  { id: "flow", type: "mermaid", x: 100, y: 520, w: 200, h: 100, source: "flowchart LR\n  A --> B" },
  { id: "map", type: "mermaid", x: 360, y: 500, w: 240, h: 160, source: "mindmap\n  root((Trip))\n    Food\n    Travel" },
];
type Point = [number, number];
const ON: Record<"box" | "one" | "note" | "text" | "arrow" | "flow" | "map" | "frame", Point> = { box: [140, 365], one: [280, 340], note: [550, 390], text: [700, 335], arrow: [250, 450], flow: [200, 570], map: [480, 580], frame: [740, 560] };

/** Starts the page again with OBJECTS as the board the browser kept. */
async function withObjects(board: Board): Promise<void> {
  const { page } = board;
  await page.addInitScript((kept) => localStorage.setItem("malzeit.board", kept), JSON.stringify({ malzeit: FORMAT_VERSION, objects: OBJECTS }));
  await page.reload();
  await expect.poll(() => board.ids()).toHaveLength(OBJECTS.length);
  for (const id of ["flow", "map"]) await expect.poll(() => drawn(page, id)).toBe("drawn");
}

const select = async (board: Board, what: keyof typeof ON): Promise<void> => {
  await board.press("v");
  await board.click(...ON[what]);
  expect(await board.selection()).not.toEqual([]);
};
const open = async (board: Board, what: keyof typeof ON): Promise<void> => {
  await select(board, what);
  await board.press("Enter");
};
const inBar = async (board: Board, what: keyof typeof ON, name: string): Promise<void> => {
  await select(board, what);
  await board.quickBar().getByRole("button", { name, exact: true }).click();
};
const drag = async (board: Board, ...points: Point[]): Promise<void> => {
  await board.page.mouse.move(...points[0]);
  await board.page.mouse.down();
  for (const p of points.slice(1)) await board.page.mouse.move(...p, { steps: 3 });
  await board.frame();
};
const image = async (board: Board): Promise<void> => {
  await pastePicture(board, "screenshot", 200, 160, 800, 200);
  await expect.poll(async () => (await board.objects()).length).toBe(OBJECTS.length + 1);
  await board.frame();
};

const expectAngle = async (board: Board, angle: number): Promise<void> => expect((await board.objects()).at(-1)).toMatchObject({ type: "image", angle });

const quickBar = (page: Page) => page.getByRole("toolbar", { name: "Quick bar", exact: true });
const tool = (name: string) => (page: Page) => page.getByRole("toolbar", { name: "Drawing tools" }).locator(`button[aria-label="${name}"][aria-pressed="true"]`);
const dialog = (name: string) => (page: Page) => page.getByRole("dialog", { name, exact: true });
const menu = (name: string) => (page: Page) => page.getByRole("menu", { name, exact: true });
const field = (name: string) => (page: Page) => page.getByRole("textbox", { name, exact: true });
const hint = (does: string) => (page: Page) => page.getByLabel("Keys", { exact: true }).getByText(does);

/** Each state: its name, how one gets into it, what shows that one is in it, and what has to be on the board for
 * it besides OBJECTS. */
const STATES: [name: string, begin: (board: Board) => Promise<unknown>, shows: (page: Page) => Locator, before?: (board: Board) => Promise<void>][] = [
  // Tools
  ["Lasso", (b) => b.press("s"), tool("Lasso")],
  ["Pen", (b) => b.press("p"), tool("Pen")],
  ["Highlighter", (b) => b.press("h"), tool("Highlighter")],
  ["Shape", (b) => b.press("r"), tool("Shape")],
  ["Line", (b) => b.press("l"), tool("Connector")],
  ["Arrow", (b) => b.press("a"), tool("Connector")],
  ["Text", (b) => b.press("t"), tool("Text")],
  ["Note", (b) => b.press("n"), tool("Note")],
  ["Frame", (b) => b.press("f"), tool("Frame")],
  ["Eraser", (b) => b.press("e"), tool("Eraser")],
  ["Laser pointer", (b) => b.press("k"), tool("Laser pointer")],
  // Unfinished
  ["a stroke being drawn", (b) => b.press("p").then(() => drag(b, [200, 200], [300, 220])), hint("give up")],
  ["a mark being drawn", (b) => b.press("h").then(() => drag(b, [200, 200], [300, 220])), hint("give up")],
  ["a trail of the laser pointer", (b) => b.press("k").then(() => drag(b, [200, 200], [300, 220])), hint("give up")],
  ["a drag of an object", (b) => select(b, "box").then(() => drag(b, [140, 365], [200, 420])), hint("give up")],
  ["a turn by the rotate handle", (b) => drag(b, [800, 136], [860, 200]), hint("steps of 15°"), image],
  ["a drag on the overview map", (b) => b.press("w").then(async () => { const at = (await b.overviewMap().boundingBox())!; await drag(b, [at.x + 30, at.y + 30], [at.x + 60, at.y + 50]); }), hint("give up")],
  ["a polygon without its last corner", (b) => b.chooseShape("Polygon").then(async () => { for (const at of [[650, 160], [750, 160], [750, 240]] as Point[]) await b.click(...at); }), hint("take back a corner")],
  // Menus and popovers
  ["the main menu", (b) => b.page.getByRole("button", { name: "Main menu" }).click(), menu("Main menu")],
  ["the More menu", (b) => inBar(b, "box", "More"), menu("More")],
  ["a palette", (b) => inBar(b, "box", "Line colour"), dialog("Line colour")],
  ["a colour picker", (b) => select(b, "box").then(() => b.open("Fill")), dialog("Fill")],
  ["the loupe", (b) => select(b, "box").then(async () => (await b.open("Fill")).getByRole("button", { name: "Take a colour from the board" }).click()), (p) => p.locator("[data-loupe]")],
  ["the line width", (b) => inBar(b, "box", "Width"), dialog("Line width")],
  ["the diagram types", (b) => b.button("Mermaid diagram").click(), (p) => p.getByRole("toolbar", { name: "Diagram types" })],
  ["the main menu over the diagram types", (b) => b.button("Mermaid diagram").click().then(() => b.page.getByRole("button", { name: "Main menu" }).click()), menu("Main menu")],
  ["the menu at the end of a new arrow", (b) => select(b, "box").then(() => b.drag([[198, 340], [205, 230]])), menu("Add at the end")],
  ["the parts of a style", (b) => select(b, "box").then(async () => { await b.press("Control+Shift+c"); await select(b, "arrow"); await b.press("Control+Shift+Alt+v"); }), dialog("Paste parts of style")],
  ["the details of an image", (b) => b.quickBar().getByRole("button", { name: "Details", exact: true }).click(), dialog("Image details"), image],
  ["the grids of a frame", (b) => inBar(b, "frame", "Grids"), dialog("Frame grids")],
  // Dialogs
  ["Export", (b) => b.menu("Export"), dialog("Export")],
  ["What shapes mean", (b) => b.menu("What shapes mean"), dialog("What shapes and arrows mean")],
  ["Keyboard shortcuts", (b) => b.press("?"), dialog("Keyboard shortcuts")],
  ["the shortcuts over an open palette", (b) => inBar(b, "box", "Line colour").then(() => b.press("?")), dialog("Keyboard shortcuts")],
  ["the question before a new board", (b) => b.menu("New board"), dialog("Start a new board?")],
  ["the question for a name", (b) => b.inspector().getByRole("button", { name: "Share", exact: true }).click(), dialog("Share the board")],
  // Writing and editors
  ["writing in a shape", (b) => open(b, "box"), field("Shape text")],
  ["writing in a note", (b) => open(b, "note"), field("Note")],
  ["writing in a text", (b) => open(b, "text"), field("Text")],
  ["writing on an arrow", (b) => open(b, "arrow"), (p) => p.locator(".board textarea")],
  ["the name of a frame", (b) => open(b, "frame"), field("Frame name")],
  ["the name of the board", (b) => b.page.locator(".main-bar").getByRole("textbox").click(), (p) => p.locator(".main-bar input:focus")],
  ["a number in the inspector", (b) => select(b, "box").then(async () => (await b.placeField("Width")).fill("7")), (p) => p.locator("input:focus")],
  ["the source editor", (b) => open(b, "flow"), sourceEditor],
  ["the suggestions of the source editor", (b) => open(b, "flow").then(async () => { await expect(sourceText(b.page)).toBeFocused(); await b.press("Control+Space"); }), (p) => p.getByRole("listbox")],
  ["the mind map editor", (b) => open(b, "map"), (p) => p.getByRole("application", { name: "Mind map editor" })],
  ["the name of a node", (b) => open(b, "map").then(async () => { await expect(b.page.getByRole("application")).toBeFocused(); await b.press("F2"); }), field("Node name")],
  ["cropping", (b) => b.press("Enter"), hint("finish cropping"), image],
  // Selections and modes; what a key changed on the image is finished, and stays
  ["an image rotated right", (b) => expectAngle(b, 90), quickBar, (b) => image(b).then(() => b.press("Shift+R"))],
  ["an image rotated left", (b) => expectAngle(b, 270), quickBar, (b) => image(b).then(() => b.press("Shift+L"))],
  ["one object of a group", (b) => select(b, "one").then(() => b.page.mouse.dblclick(...ON.one)), quickBar],
  ["the search with a hit", (b) => find(b, "Lunch"), panel],
  ["the search without a hit, with the pen", (b) => b.press("p").then(() => find(b, "nowhere")), panel],
  ["the overview map, with the pen", (b) => b.press("w").then(() => b.press("p")), (p) => p.getByRole("img", { name: "Overview map" })],
  ["Zen Mode", (b) => b.press("p").then(() => zen(b)), leaveZen],
  ["panning with the left button in Zen Mode", (b) => b.press("p").then(() => zen(b)).then(() => b.press("k")), leaveZen],
];

for (const keepTool of [true, false]) {
  test.describe(`with the tool selection lock ${keepTool ? "on" : "off"}`, () => {
    test.use({ keepTool });

    for (const [name, begin, shows, before] of STATES) {
      test(`Lost in the page: ${name}, lock ${keepTool ? "on" : "off"}`, async ({ board, page }) => {
        await withObjects(board);
        await before?.(board);
        const objects = await board.objects();
        await begin(board);
        await expect(shows(page).first()).toBeVisible();
        await pressUntilBack(board);
        await backOnBoard(board);
        // An arrow drawn from a dot is finished: Escape in its menu keeps it.
        const now = await board.objects();
        expect(now.slice(0, objects.length)).toEqual(objects);
        expect(now).toHaveLength(objects.length + (name === "the menu at the end of a new arrow" ? 1 : 0));
        await expect(board.button("Tool selection lock")).toHaveAttribute("aria-pressed", String(keepTool));
        // The button of a drag may still be down.
        await page.mouse.up();
        await backOnBoard(board);
        expect((await board.objects()).slice(0, objects.length)).toEqual(objects);
      });
    }
  });
}

test("One thing with each press: the menu before the tool, a popover before the selection, and a dialog before the palette under it", async ({ board, page }) => {
  await withObjects(board);
  await board.press("r");
  await page.getByRole("button", { name: "Main menu" }).click();
  await board.press("Escape");
  await expect(menu("Main menu")(page)).toHaveCount(0);
  expect(await board.tool()).toBe("Shape");
  await board.press("Escape");
  expect(await board.tool()).toBe("Select");

  await inBar(board, "frame", "Grids");
  await expect(dialog("Frame grids")(page)).toBeVisible();
  await board.press("Escape");
  await expect(dialog("Frame grids")(page)).toHaveCount(0);
  expect(await board.selection()).toEqual(["frame"]);
  await board.press("Escape");
  expect(await board.selection()).toEqual([]);

  await inBar(board, "box", "Line colour");
  await board.press("?");
  await expect(dialog("Keyboard shortcuts")(page)).toBeVisible();
  await board.press("Escape");
  await expect(dialog("Keyboard shortcuts")(page)).toHaveCount(0);
  await expect(dialog("Line colour")(page)).toBeVisible();
  await board.press("Escape");
  await expect(dialog("Line colour")(page)).toHaveCount(0);
  expect(await board.selection()).toEqual(["box"]);
});

test("a menu closes before what is open beside it: the diagram types and the menu at the end of an arrow", { tag: "@regression" }, async ({ board, page }) => {
  await withObjects(board);
  await board.button("Mermaid diagram").click();
  await page.getByRole("button", { name: "Main menu" }).click();
  await board.press("Escape");
  await expect(menu("Main menu")(page)).toHaveCount(0);
  await expect(board.toolRow("Diagram types")).toBeVisible();
  await board.press("Escape");
  await expect(board.toolRow("Diagram types")).toHaveCount(0);

  await select(board, "box");
  await board.drag([[198, 340], [205, 230]]);
  await page.getByRole("button", { name: "Main menu" }).click();
  await board.press("Escape");
  await expect(menu("Main menu")(page)).toHaveCount(0);
  await expect(menu("Add at the end")(page)).toBeVisible();
  await board.press("Escape");
  await expect(menu("Add at the end")(page)).toHaveCount(0);
});

test("Zen Mode before the tool: the pen is still active after leaving it, and then Select", async ({ board, page }) => {
  await board.press("p");
  await zen(board);
  await board.press("Escape");
  await expect(leaveZen(page)).toHaveCount(0);
  expect(await board.tool()).toBe("Pen");
  await board.press("Escape");
  expect(await board.tool()).toBe("Select");
});

test("Escape held down: it closes the menu and does nothing more until it is pressed again", async ({ board, page }) => {
  await board.press("r");
  await page.getByRole("button", { name: "Main menu" }).click();
  for (let i = 0; i < 4; i++) await page.keyboard.down("Escape");
  await board.frame();
  await expect(menu("Main menu")(page)).toHaveCount(0);
  expect(await board.tool()).toBe("Shape");
  await page.keyboard.up("Escape");
  await board.press("Escape");
  expect(await board.tool()).toBe("Select");
});

test("Put the tool down: Escape picks Select, and with the lock on it stays on", async ({ board }) => {
  for (const lock of ["true", "false"]) {
    await expect(board.button("Tool selection lock")).toHaveAttribute("aria-pressed", lock);
    await board.press("r");
    await board.press("Escape");
    expect(await board.tool()).toBe("Select");
    await expect(board.button("Tool selection lock")).toHaveAttribute("aria-pressed", lock);
    await board.press("q");
  }
});
