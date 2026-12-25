// The search on the board (board-search spec, and its parts of page-layout and giving-up; issue #83). In a room:
// search-room.spec.ts.
import { serializeBoard } from "../src/engine/format";
import type { Box } from "../src/engine/box";
import type { BoardObject } from "../src/engine/types";
import { openFile, save } from "./files";
import { field, find, found, hits, panel, present } from "./find";
import { type Board, expect, test } from "./fixtures";
import { drawn, sourceEditor, sourceText } from "./sources";
import { leaveZen, zen } from "./zen";

const note = (id: string, x: number, y: number, text: string, more = {}): BoardObject => ({ id, type: "note", x, y, w: 160, h: 160, text, color: "#ffec99", ...more });
const text = (id: string, x: number, y: number, text: string, more = {}): BoardObject => ({ id, type: "text", x, y, text, size: 24, color: "#1e1e1e", ...more });

async function open(board: Board, objects: BoardObject[]): Promise<void> {
  await openFile(board, "search.malzeit", serializeBoard(objects));
  await expect.poll(async () => (await board.ids()).sort()).toEqual(objects.map((o) => o.id).sort());
  await board.press("v");
  // At 100%, whatever the board's size.
  await board.zoomDisplay().click();
  await board.frame();
}

/** Three notes with "api" in a row in sight at 100%, once the view has its place, and one without. */
const ROW = [note("a", 0, 0, "The API"), note("b", 200, 0, "api 2"), note("c", 400, 0, "Api 3"), note("other", 200, 200, "Lunch")];

/** Where the canvas point (x, y) is on the page. */
async function onPage(board: Board, x: number, y: number): Promise<[number, number]> {
  const view = await board.view();
  return [(x - view.x) * view.zoom, (y - view.y) * view.zoom];
}

const count = (board: Board) => panel(board.page).locator(".count");

test.describe("Open and close", () => {
  test("Open it with the key; Again with the key: the panel is there with the cursor in it, and its text is selected", async ({ board, page }) => {
    await open(board, ROW);
    await find(board, "api");
    await expect(count(board)).toHaveText("1 of 3");
    await board.click(600, 650);
    await expect(field(page)).not.toBeFocused();
    await expect(panel(page)).toBeVisible();
    await board.press("Control+f");
    await expect(field(page)).toBeFocused();
    await page.keyboard.type("lunch");
    await expect(field(page)).toHaveValue("lunch");
    await expect(count(board)).toHaveText("1 of 1");
    // Also while a note is open for writing with the search open.
    await page.mouse.dblclick(...(await onPage(board, 80, 80)));
    await expect(page.locator(".board textarea")).toBeFocused();
    await board.press("Control+f");
    await expect(page.locator(".board textarea")).toHaveCount(0);
    await expect(field(page)).toBeFocused();
  });

  test("Open it from the menu: Find on the board shows its key", async ({ board }) => {
    const { page } = board;
    await page.getByRole("button", { name: "Main menu" }).click();
    const item = page.getByRole("menuitem", { name: "Find on the board" });
    await expect(item).toContainText("Ctrl+F");
    await item.click();
    await expect(field(page)).toBeFocused();
  });

  test("Open it while writing: the note has what was typed, and the search is open", async ({ board, page }) => {
    await board.press("n");
    await board.click(500, 300);
    await page.keyboard.type("Plan f");
    await board.press("Control+f");
    await expect(field(page)).toBeFocused();
    await expect(page.locator(".board textarea")).toHaveCount(0);
    expect((await board.objects())[0].text).toBe("Plan f");
  });

  test("Open it from an editor of a diagram: the source editor and the mind map editor close, and keep what was typed", async ({ board, page }) => {
    await open(board, [
      { id: "flow", type: "mermaid", x: 0, y: 0, w: 200, h: 100, source: "flowchart LR\n  A --> B" },
      { id: "map", type: "mermaid", x: 300, y: 0, w: 200, h: 160, source: "mindmap\n  root((Trip))\n    Food" },
    ]);
    for (const id of ["flow", "map"]) await expect.poll(() => drawn(page, id)).toBe("drawn");
    await page.mouse.click(...(await onPage(board, 100, 50)));
    await board.press("Enter");
    await expect(sourceText(page)).toBeFocused();
    await sourceText(page).fill("flowchart LR\n  A --> Zebra");
    await board.press("Control+f");
    await expect(sourceEditor(page)).toHaveCount(0);
    await expect(field(page)).toBeFocused();
    await page.keyboard.type("zebra");
    await expect.poll(() => present(board)).toBe("flow");
    await board.press("Escape");
    await board.press("Escape");
    await page.mouse.click(...(await onPage(board, 400, 80)));
    await board.press("Enter");
    const editor = page.getByRole("application", { name: "Mind map editor" });
    await expect(editor).toBeFocused();
    await board.press("F2");
    await page.keyboard.type("Holiday");
    await board.press("Control+f");
    await expect(editor).toHaveCount(0);
    await expect(field(page)).toBeFocused();
    await page.keyboard.type("holiday");
    await expect.poll(() => present(board)).toBe("map");
  });

  test("Where it does not open: in Zen Mode and in a dialog, and Zen Mode closes it", async ({ board, page }) => {
    await open(board, ROW);
    await find(board, "api");
    await board.click(600, 650);
    await zen(board);
    await expect(panel(page)).toHaveCount(0);
    expect(await found(board)).toBeNull();
    await board.press("Control+f");
    await leaveZen(page).click();
    await expect(board.toolbar()).toBeVisible();
    await expect(panel(page)).toHaveCount(0);
    expect(await board.selection()).toEqual([]);
    await board.press("?");
    await board.press("Control+f");
    await expect(page.getByRole("dialog", { name: "Keyboard shortcuts" })).toBeVisible();
    await expect(panel(page)).toHaveCount(0);
  });

  test("Close it with Escape: the present hit is selected, and the next presses go on by the rule", async ({ board, page }) => {
    await open(board, ROW.map((o) => (o.id === "a" || o.id === "b" ? { ...o, groups: ["g"] } : o)) as BoardObject[]);
    await board.press("p");
    await find(board, "api");
    await page.keyboard.press("Enter");
    expect(await board.selection()).toEqual([]);
    await board.press("Escape");
    await expect(panel(page)).toHaveCount(0);
    expect(await board.selection()).toEqual(["b"]);
    expect(await board.tool()).toBe("Select");
    await board.press("Escape");
    expect(await board.selection()).toEqual(["a", "b"]);
    await board.press("Escape");
    expect(await board.selection()).toEqual([]);
    // The same from the board, with something selected and the focus outside the field, and with the button.
    await find(board, "api");
    await page.mouse.click(...(await onPage(board, 280, 280)));
    expect(await board.selection()).toEqual(["other"]);
    await board.press("Escape");
    await expect(panel(page)).toHaveCount(0);
    expect(await board.selection()).toEqual(["a"]);
    await find(board, "lunch");
    await panel(page).getByRole("button", { name: "Close" }).click();
    expect(await board.selection()).toEqual(["other"]);
  });

  test("Close it without a hit: the tool and the selection stay", async ({ board, page }) => {
    await open(board, ROW);
    await board.press("p");
    await find(board, "nowhere");
    await expect(count(board)).toHaveText("Not found");
    await board.press("Escape");
    await expect(panel(page)).toHaveCount(0);
    expect(await board.tool()).toBe("Pen");
  });

  test("Escape ends what is unfinished first: writing and a polygon before the search", async ({ board, page }) => {
    await open(board, ROW);
    await find(board, "api");
    await page.mouse.dblclick(...(await onPage(board, 280, 280)));
    await expect(page.locator(".board textarea")).toBeFocused();
    await board.press("Escape");
    await expect(page.locator(".board textarea")).toHaveCount(0);
    await expect(panel(page)).toBeVisible();
    await board.chooseShape("Polygon");
    await board.click(800, 500);
    await board.click(900, 500);
    await board.press("Escape");
    await expect(panel(page)).toBeVisible();
    await board.press("Escape");
    await expect(panel(page)).toHaveCount(0);
  });
});

test.describe("Finding and stepping", () => {
  test("Search as one types; Upper case, accents and Markdown: every letter narrows it down", async ({ board, page }) => {
    await open(board, [note("a", 0, 0, "The **release** notes", { markdown: true }), note("b", 200, 0, "Relais"), text("c", 400, 0, "Réleases")]);
    await find(board, "rel");
    expect(await hits(board)).toEqual(["a", "b", "c"]);
    await page.keyboard.type("ease");
    expect(await hits(board)).toEqual(["a", "c"]);
    await page.keyboard.type(" NOTES");
    expect(await hits(board)).toEqual(["a"]);
    await field(page).fill("");
    await expect(count(board)).toHaveText("");
    expect(await hits(board)).toEqual([]);
  });

  test("Every text is searched: one hit for each, locked and grouped ones too", async ({ board }) => {
    await open(board, [
      note("note", 0, 0, "api api", { locked: true }),
      text("text", 200, 0, "api", { groups: ["g"] }),
      text("other", 200, 60, "nothing", { groups: ["g"] }),
      { id: "shape", type: "shape", shape: "rect", x: 400, y: 0, w: 160, h: 100, color: "#1e1e1e", width: 2, text: "api" },
      { id: "arrow", type: "connector", x1: 0, y1: 260, x2: 700, y2: 260, color: "#1e1e1e", width: 2, startText: "api", text: "api", endText: "api" },
      { id: "frame", type: "frame", x: 0, y: 400, w: 200, h: 100, name: "API" },
      { id: "flow", type: "mermaid", x: 300, y: 400, w: 200, h: 100, source: "flowchart LR\n  api --> B" },
    ]);
    await find(board, "api");
    expect(await hits(board)).toEqual(["note", "text", "shape", "arrow", "arrow", "arrow", "frame", "flow"]);
    // A locked object can be selected.
    await board.press("Escape");
    expect(await board.selection()).toEqual(["note"]);
  });

  test("Step through the hits: Enter goes on, Shift+Enter back, and both go round", async ({ board, page }) => {
    await open(board, ROW);
    await find(board, "api");
    for (const [key, id, shown] of [["Enter", "b", "2 of 3"], ["Enter", "c", "3 of 3"], ["Enter", "a", "1 of 3"], ["Shift+Enter", "c", "3 of 3"]] as const) {
      await board.press(key);
      expect(await present(board)).toBe(id);
      await expect(count(board)).toHaveText(shown);
    }
    await panel(page).getByRole("button", { name: "Next hit" }).click();
    expect(await present(board)).toBe("a");
    await panel(page).getByRole("button", { name: "Hit before" }).click();
    expect(await present(board)).toBe("c");
    await expect(field(page)).toBeFocused();
    expect(await board.tip(panel(page).getByRole("button", { name: "Hit before" }))).toBe("Hit before [Shift+Enter]");
  });

  test("Frame by frame: all of the left frame before the right one", async ({ board }) => {
    await open(board, [
      { id: "left", type: "frame", x: 0, y: 0, w: 400, h: 500, name: "Left" },
      { id: "right", type: "frame", x: 500, y: 0, w: 400, h: 500, name: "Right api" },
      note("r", 520, 20, "api", { frame: "right" }),
      note("l2", 20, 300, "api", { frame: "left" }),
      note("l1", 20, 20, "api", { frame: "left" }),
    ]);
    await find(board, "api");
    expect(await hits(board)).toEqual(["l1", "l2", "right", "r"]);
  });

  test("The board changes: the present hit stays the present one, and undo of its deletion does not move the view", async ({ board, page }) => {
    await open(board, ROW);
    await find(board, "api");
    await board.press("Enter");
    // Delete the first with the mouse and a key, while the search is open.
    await page.mouse.click(...(await onPage(board, 80, 80)));
    await board.press("Delete");
    expect(await present(board)).toBe("b");
    await expect(count(board)).toHaveText("1 of 2");
    await page.mouse.click(...(await onPage(board, 280, 80)));
    const view = await board.view();
    await board.press("Delete");
    expect(await present(board)).toBe("c");
    expect(await board.view()).toEqual(view);
    await board.press("Control+z");
    await expect(count(board)).toHaveText("2 of 2");
    expect(await present(board)).toBe("c");
  });
});

test.describe("The view", () => {
  test("A hit in sight; A hit out of sight: the view stays for the one and moves at the same zoom for the other", async ({ board }) => {
    await open(board, [...ROW, note("far", 4000, 3000, "api far")]);
    // The board opened small, so 100% shows its middle: back to the row.
    await find(board, "the api");
    const view = await board.view();
    expect(view.zoom).toBe(1);
    await field(board.page).fill("api");
    await board.press("Enter");
    expect(await present(board)).toBe("b");
    expect(await board.view()).toEqual(view);
    await board.press("Shift+Enter");
    await board.press("Shift+Enter");
    expect(await present(board)).toBe("far");
    const [x, y] = await onPage(board, 4080, 3080);
    expect((await board.view()).zoom).toBe(1);
    const { w, h } = (await board.page.locator(".board").boundingBox().then((b) => ({ w: b!.width, h: b!.height })))!;
    expect(Math.abs(x - w / 2)).toBeLessThan(2);
    expect(Math.abs(y - h / 2)).toBeLessThan(80);
  });

  test("A text too small to read: the view zooms in, at most to 100%", async ({ board, page }) => {
    await open(board, [text("small", 0, 0, "api"), text("tiny", 300, 0, "api tiny", { size: 4 }), note("end", 9000, 6000, "end")]);
    await board.press("1");
    expect((await board.view()).zoom).toBeLessThan(0.2);
    await find(board, "api");
    const zoom = (await board.view()).zoom;
    expect(zoom).toBeGreaterThan(0.4);
    expect(zoom).toBeLessThan(1);
    await page.keyboard.press("Enter");
    expect(await present(board)).toBe("tiny");
    expect((await board.view()).zoom).toBe(1);
  });

  test("A hit below the panel: the view moves until nothing covers it", async ({ board, page }) => {
    await open(board, [text("t", 0, 0, "api"), text("u", 0, 300, "end")]);
    const { x, y } = await board.view();
    // To the middle of where the panel will be.
    const [px, py] = [(0 - x) as number, (0 - y) as number];
    await board.drag([[px + 5, py + 100], [150 + 5, 60 + 100]], { button: "middle" });
    await find(board, "api");
    const [, top] = await onPage(board, 0, 0);
    const box = (await panel(page).boundingBox())!;
    expect(top).toBeGreaterThan(box.y + box.height);
  });

  test("A frame larger than the window: its title is in sight", { tag: "@regression" }, async ({ board }) => {
    await open(board, [{ id: "big", type: "frame", x: 0, y: 0, w: 5000, h: 4000, name: "Architecture" }]);
    await find(board, "archi");
    const [x, y] = await onPage(board, 0, 0);
    expect(x).toBeGreaterThan(0);
    expect(x).toBeLessThan(800);
    expect(y).toBeGreaterThan(100);
    expect(y).toBeLessThan(700);
  });
});

/** How opaque the marks are at (x, y) of the page and three pixels to either side. */
const inkAt = (board: Board, x: number, y: number) =>
  board.page.evaluate(
    ([x, y]) => {
      const c = [...document.querySelectorAll<HTMLCanvasElement>(".board canvas")].at(-1)!;
      const dpr = c.width / c.clientWidth;
      const d = c.getContext("2d")!.getImageData(Math.round((x - 3) * dpr), Math.round(y * dpr), Math.round(6 * dpr), 1).data;
      let ink = 0;
      for (let i = 3; i < d.length; i += 4) ink += d[i];
      return ink;
    },
    [x, y],
  );

test.describe("The marks", () => {
  test("Marks on the board; The words in the present hit: orange around each hit, stronger at the present one, and nothing in the file", async ({ board }) => {
    await open(board, ROW);
    const before = await board.objects();
    /** How opaque the mark is on the left of the object at `x`. */
    const mark = async (x: number) => {
      const [px, py] = await onPage(board, x - 6, 80);
      return inkAt(board, px, py);
    };
    expect(await mark(0)).toBe(0);
    await find(board, "api");
    const [present, quiet] = [await mark(0), await mark(200)];
    expect(quiet).toBeGreaterThan(0);
    expect(present).toBeGreaterThan(1.5 * quiet);
    const { words } = (await found(board))!;
    expect(words).toHaveLength(1);
    expect(words[0].x).toBeGreaterThan(16);
    expect(words[0].x + words[0].w).toBeLessThan(160);
    expect((await save(board)).data.objects.filter((o) => o.type === "note")).toHaveLength(4);
    expect(await board.objects()).toEqual(before);
    await board.press("Escape");
    expect(await mark(200)).toBe(0);
  });

  test("A label that runs upwards: the word is marked where it stands, and the line goes round the turned text", async ({ board }) => {
    await open(board, [text("l", 300, 300, "Accounts payable", { font: "sans", angle: 270 }), note("n", 700, 300, "Lunch")]);
    await find(board, "payable");
    const size = (await board.textSize("l"))!;
    const [word] = (await found(board))!.words as (Box & { angle?: number })[];
    const middle = [300 + size.w / 2, 300 + size.h / 2];
    // The second word is in the upper half, on the line the text runs along.
    expect(word.angle).toBe(270);
    expect(word.x + word.w / 2).toBeCloseTo(middle[0], 3);
    expect(word.y + word.h / 2).toBeLessThan(middle[1]);
    const ink = async (x: number, y: number) => inkAt(board, ...(await onPage(board, x, y)));
    expect(await ink(middle[0], word.y + word.h / 2)).toBeGreaterThan(0);
    // The first word has no mark, nor has the place of the second in an upright text; the line is beside the turned text.
    expect(await ink(middle[0], middle[1] + size.w / 2 - 20)).toBe(0);
    expect(await ink(300 + size.w - 20, middle[1])).toBe(0);
    expect(await ink(middle[0] - size.h / 2 - 6, middle[1])).toBeGreaterThan(0);
  });

  test("Every text is searched: a text in an arc is found and marked, on a line, a pie piece and a ring segment", async ({ board }) => {
    const arc = (id: string, x: number, more: object): BoardObject =>
      ({ id, type: "shape", shape: "arc", x, y: 0, w: 200, h: 200, color: "#1e1e1e", width: 4, text: "the api", ...more }) as BoardObject;
    const arcs = [arc("line", 0, {}), arc("pie", 300, { fill: "#ffffff", arcStart: 0, arcEnd: 90 }), arc("ring", 600, { fill: "#ffffff", arcStart: 180, arcEnd: 0, hole: 0.5 })];
    await open(board, arcs);
    await find(board, "api");
    expect(await hits(board)).toEqual(["line", "pie", "ring"]);
    for (const { id, x } of arcs as { id: string; x: number }[]) {
      expect(await present(board)).toBe(id);
      const { words } = (await found(board))!;
      expect(words, id).toHaveLength(1);
      const [word] = words;
      expect(word.x, id).toBeGreaterThan(x);
      expect(word.x + word.w, id).toBeLessThan(x + 200);
      expect(word.y, id).toBeGreaterThan(0);
      expect(word.y + word.h, id).toBeLessThan(200);
      // The marks are on the topmost canvas, the words with a half clear orange.
      const orange = await board.page.evaluate(
        ([x, y]) => {
          const c = [...document.querySelectorAll<HTMLCanvasElement>(".board canvas")].at(-1)!;
          const dpr = c.width / c.clientWidth;
          return [...c.getContext("2d")!.getImageData(Math.round(x * dpr), Math.round(y * dpr), 1, 1).data];
        },
        await onPage(board, word.x + word.w / 2, word.y + word.h / 2),
      );
      expect(orange[3], id).toBeGreaterThan(60);
      expect(orange[0] - orange[2], id).toBeGreaterThan(150);
      await board.page.keyboard.press("Enter");
      await board.frame();
    }
  });
});

test.describe("Where the search panel is", () => {
  const overlaps = (a: { x: number; y: number; width: number; height: number }, b: typeof a) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

  for (const width of [660, 800, 1024, 1400]) {
    test(`The search panel and the controls: clear of them in a window ${width} wide`, async ({ board, page }) => {
      await page.setViewportSize({ width, height: 800 });
      await open(board, [note("n", 0, 0, "api"), note("m", 600, 400, "x")]);
      await find(board, "x");
      await field(page).fill("");
      for (const tool of ["v", "p", "r"]) {
        await board.click(30, 600);
        await board.press(tool);
        await board.press("w");
        await board.frame();
        const mine = (await panel(page).boundingBox())!;
        for (const other of [board.toolbar(), page.locator(".main-bar"), page.locator('.row[role="toolbar"]'), board.overviewMap(), page.getByRole("group", { name: "Zoom" })]) {
          const box = (await other.count()) ? await other.boundingBox() : null;
          if (box) expect(overlaps(mine, box), JSON.stringify({ tool, mine, box })).toBe(false);
        }
        expect(mine.x).toBeGreaterThanOrEqual(11.5);
      }
    });
  }

  test("The quick bar beside the search panel: every button can be clicked", async ({ board, page }) => {
    await open(board, [note("n", 0, 0, "api")]);
    const [x, y] = await onPage(board, 0, 0);
    await board.drag([[x + 300, y + 100], [60 + 300, 110 + 100]], { button: "middle" });
    await page.mouse.click(...(await onPage(board, 80, 80)));
    await expect(board.quickBar()).toBeVisible();
    await board.press("Control+f");
    await board.frame();
    expect(overlaps((await panel(page).boundingBox())!, (await board.quickBar().boundingBox())!)).toBe(false);
    for (const button of await board.quickBar().getByRole("button").all()) await button.click({ trial: true });
  });
});
