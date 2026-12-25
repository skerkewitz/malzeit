// board-export: the export dialog, PNG and SVG downloads, and copying the image.
import { CODE_COLORS, CODE_PAPER } from "../src/engine/codeColors";
import { readFile } from "node:fs/promises";
import type { Page } from "@playwright/test";
import { Board, expect, test, toolbar } from "./fixtures";
import { openFile } from "./files";
import { images, pastePicture } from "./pictures";

function dialog(board: Board) {
  return board.page.getByRole("dialog", { name: "Export" });
}

/** Opens the export dialog with Ctrl+Shift+E and waits for it. */
async function openExport(board: Board): Promise<void> {
  await board.page.keyboard.press("Control+Shift+E");
  await expect(dialog(board)).toBeVisible();
}

/** Clicks a download button of the open dialog and returns the file's name and bytes. */
async function download(board: Board, button: "Download PNG" | "Download SVG"): Promise<{ name: string; bytes: Buffer }> {
  const [file] = await Promise.all([board.page.waitForEvent("download"), dialog(board).getByRole("button", { name: button }).click()]);
  return { name: file.suggestedFilename(), bytes: await readFile((await file.path())!) };
}

/** Exports with the given background and returns the PNG's bytes. */
async function exportPng(board: Board, background: "White" | "Transparent" = "White"): Promise<Buffer> {
  await openExport(board);
  await dialog(board).getByRole("radio", { name: background }).check();
  return (await download(board, "Download PNG")).bytes;
}

async function exportSvg(board: Board): Promise<string> {
  await openExport(board);
  return (await download(board, "Download SVG")).bytes.toString("utf8");
}

/** Runs `fn` with `svg` in an empty page beside the app's. An exported SVG is a file of its
 * own: the app's Content Security Policy, which refuses the style attributes it carries, does
 * not hold for it. */
async function inEmptyPage<R>(board: Board, fn: (svg: string) => R | Promise<R>, svg: string): Promise<R> {
  const page = await board.page.context().newPage();
  try {
    return await page.evaluate(fn, svg);
  } finally {
    await page.close();
  }
}

interface Counts {
  red: number;
  green: number;
  blue: number;
  dark: number;
  white: number;
  transparent: number;
}

/** The PNG's size, and how many of its pixels in each region are of each kind. */
async function readPng(page: Page, png: Buffer, regions: { x: number; y: number; w: number; h: number }[] = []): Promise<{ width: number; height: number; regions: Counts[] }> {
  return page.evaluate(
    async ([base64, regions]) => {
      const image = new Image();
      image.src = `data:image/png;base64,${base64}`;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(image, 0, 0);
      const counts = regions.map(({ x, y, w, h }) => {
        const d = ctx.getImageData(x, y, w, h).data;
        const c = { red: 0, green: 0, blue: 0, dark: 0, white: 0, transparent: 0 };
        for (let i = 0; i < d.length; i += 4) {
          const [r, g, b, a] = [d[i], d[i + 1], d[i + 2], d[i + 3]];
          if (a === 0) c.transparent++;
          if (a < 200) continue;
          if (r > 245 && g > 245 && b > 245) c.white++;
          if (r > 180 && g < 120 && b < 120) c.red++;
          if (g > 120 && r < 120 && b < 120) c.green++;
          if (b > 150 && r < 80) c.blue++;
          if (r < 100 && g < 100 && b < 100) c.dark++;
        }
        return c;
      });
      return { width: image.naturalWidth, height: image.naturalHeight, regions: counts };
    },
    [png.toString("base64"), regions] as const,
  );
}

const whole = (width: number, height: number) => ({ x: 0, y: 0, w: width, h: height });

/** Draws a rectangle from (x1, y1) to (x2, y2) with the rectangle tool. */
async function rect(board: Board, x1: number, y1: number, x2: number, y2: number): Promise<void> {
  await board.press("r");
  await board.drag([[x1, y1], [x2, y2]]);
}

/** Selects what is under (x, y) with the Select tool. */
async function select(board: Board, x: number, y: number): Promise<void> {
  await board.press("v");
  await board.click(x, y);
}

/** Opens a .malzeit file with these objects. */
async function openBoard(board: Board, name: string, objects: object[]): Promise<void> {
  await openFile(board, name, JSON.stringify({ malzeit: 1, objects }));
  await expect.poll(async () => (await board.objects()).length).toBe(objects.length);
}

test("Open with the key: Ctrl+Shift+E opens the dialog for the whole board", async ({ board }) => {
  await rect(board, 300, 200, 500, 300);
  await openExport(board);
  await expect(dialog(board)).toContainText("The whole board");
  await expect(dialog(board).getByRole("radio", { name: "White" })).toBeChecked();
  for (const name of ["Cancel", "Copy image", "Download SVG", "Download PNG"]) {
    await expect(dialog(board).getByRole("button", { name })).toBeVisible();
  }
});

test("Open from the menu: Export in the menu opens the dialog", async ({ board }) => {
  await rect(board, 300, 200, 500, 300);
  await board.menu("Export");
  await expect(dialog(board)).toBeVisible();
});

test("Export while writing: the note is finished first", async ({ board, page }) => {
  await board.press("n");
  await board.click(400, 400);
  await page.keyboard.type("API");
  await page.keyboard.press("Control+Shift+E");
  await expect(dialog(board)).toBeVisible();
  const objects = await board.objects();
  expect(objects).toHaveLength(1);
  expect(objects[0]).toMatchObject({ type: "note", text: "API" });
});

test("Export while writing: the first text of the board is finished and exported", async ({ board, page }) => {
  await board.press("t");
  await board.click(400, 400);
  await page.keyboard.type("API");
  await page.keyboard.press("Control+Shift+E");
  await expect(dialog(board)).toBeVisible();
  expect(await board.objects()).toMatchObject([{ type: "text", text: "API" }]);
  expect((await download(board, "Download SVG")).bytes.toString("utf8")).toContain(">API</text>");
});

test("Cancel: Escape closes the dialog without exporting and keeps the selection", async ({ board, page }) => {
  let downloads = 0;
  page.on("download", () => downloads++);
  await rect(board, 300, 200, 500, 300);
  await select(board, 300, 250);
  const selected = await board.selection();
  expect(selected).toHaveLength(1);
  await openExport(board);
  await expect(dialog(board)).toContainText("The selected object");
  await page.keyboard.press("Escape");
  await expect(dialog(board)).toBeHidden();
  expect(await board.selection()).toEqual(selected);
  expect(downloads).toBe(0);
});

test("Cancel: the Cancel button closes the dialog without exporting", async ({ board, page }) => {
  let downloads = 0;
  page.on("download", () => downloads++);
  await rect(board, 300, 200, 500, 300);
  await openExport(board);
  await dialog(board).getByRole("button", { name: "Cancel" }).click();
  await expect(dialog(board)).toBeHidden();
  expect(downloads).toBe(0);
});

test("Keys in the dialog: they do not reach the board", async ({ board, page }) => {
  await rect(board, 300, 200, 500, 300);
  await select(board, 300, 250);
  const selected = await board.selection();
  await openExport(board);
  await page.keyboard.press("Delete");
  await page.keyboard.press("r");
  await page.keyboard.press("Control+z");
  await board.frame();
  expect(await board.objects()).toHaveLength(1);
  expect(await board.selection()).toEqual(selected);
  expect(await board.tool()).toBe("Select");
  await expect(dialog(board)).toBeVisible();
});

test("Empty board: there is nothing to export", async ({ board, page }) => {
  await page.keyboard.press("Control+Shift+E");
  await expect(page.getByRole("alert")).toContainText("nothing to export");
  await expect(dialog(board)).toHaveCount(0);
});

test("Selection only: with a selection, only the selected objects are exported", async ({ board }) => {
  await (await board.style("Red")).click();
  await rect(board, 200, 200, 400, 300);
  await board.press("o");
  await (await board.style("Green")).click();
  await board.drag([[600, 200], [800, 300]]);
  await select(board, 600, 250);
  expect(await board.selection()).toHaveLength(1);
  await openExport(board);
  await expect(dialog(board)).toContainText("The selected object");
  const png = await download(board, "Download PNG");
  const { width, height, regions } = await readPng(board.page, png.bytes, [whole(502, 302)]);
  expect([width, height]).toEqual([502, 302]);
  expect(regions[0].green).toBeGreaterThan(100);
  expect(regions[0].red).toBe(0);
  // The selection outline and its handles are blue.
  expect(regions[0].blue).toBe(0);
});

test("Nothing selected: the whole board is exported", async ({ board }) => {
  await (await board.style("Red")).click();
  await rect(board, 200, 200, 400, 300);
  await board.press("o");
  await (await board.style("Green")).click();
  await board.drag([[600, 200], [800, 300]]);
  const png = await exportPng(board);
  // From x 200 to 800 and y 200 to 300, with half the line and the margin, at two pixels per unit.
  const { width, height, regions } = await readPng(board.page, png, [whole(1302, 302)]);
  expect([width, height]).toEqual([1302, 302]);
  expect(regions[0].red).toBeGreaterThan(100);
  expect(regions[0].green).toBeGreaterThan(100);
});

test("A single rectangle: an SVG covers its line with 24 units around them", async ({ board }) => {
  await rect(board, 300, 200, 500, 300);
  const svg = await exportSvg(board);
  expect(svg).toContain('width="251" height="151" viewBox="274.5 174.5 251 151"');
  expect(svg).toContain('<rect x="300" y="200" width="200" height="100" fill="none"');
  const wellFormed = await board.page.evaluate((text) => new DOMParser().parseFromString(text, "image/svg+xml").querySelector("parsererror") === null, svg);
  expect(wellFormed).toBe(true);
});

const LINES = ["one", "two", "three", "four", "five", "six", "seven", "eight"];
const OVERFLOWING = { id: "s", type: "shape", shape: "rect", x: 300, y: 300, w: 200, h: 60, color: "#1971c2", width: 3, text: LINES.join("\n"), textColor: "#1e1e1e", fit: "overflow" };

for (const [name, more] of [["as typed", {}], ["with Markdown in the handwritten font", { markdown: true, font: "hand" }]] as const) {
  test(`Text that runs out of a shape: ${name}, a PNG and an SVG show all eight lines`, async ({ board }) => {
    await openFile(board, "overflow.malzeit", JSON.stringify({ malzeit: 19, objects: [{ ...OVERFLOWING, ...more }] }));
    await expect.poll(async () => (await board.objects()).length).toBe(1);
    const svg = await exportSvg(board);
    for (const line of LINES) expect(svg).toContain(`>${line}</text>`);
    // The room around the letters as a browser draws them.
    const room = await inEmptyPage(board, (svg) => {
      document.body.innerHTML = svg;
      const image = document.querySelector("svg")!;
      const [, top, , height] = image.getAttribute("viewBox")!.split(" ").map(Number);
      const boxes = [...image.querySelectorAll("text")].map((t) => t.getBBox());
      return { above: Math.min(...boxes.map((b) => b.y)) - top, below: top + height - Math.max(...boxes.map((b) => b.y + b.height)), height };
    }, svg);
    // Eight lines of 30 and the space around them.
    expect(room.height).toBeCloseTo(288);
    expect(room.above).toBeGreaterThan(20);
    expect(room.below).toBeGreaterThan(20);
    const { width, height, regions } = await readPng(board.page, await exportPng(board), [
      ...LINES.map((_, i) => ({ x: 100, y: 48 + i * 60, w: 300, h: 60 })),
      { x: 0, y: 0, w: 502, h: 48 },
      { x: 0, y: 528, w: 502, h: 48 },
    ]);
    expect([width, height]).toEqual([502, 576]);
    for (const line of regions.slice(0, 8)) expect(line.dark).toBeGreaterThan(20);
    for (const margin of regions.slice(8)) expect(margin.dark).toBe(0);
  });
}

test("A thick line: the image holds its whole width", async ({ board }) => {
  await openBoard(board, "thick.malzeit", [{ id: "l", type: "line", x1: 0, y1: 0, x2: 300, y2: 0, color: "#1e1e1e", width: 50 }]);
  expect(await exportSvg(board)).toContain('width="398" height="98" viewBox="-49 -49 398 98"');
  const { height, regions } = await readPng(board.page, await exportPng(board), [{ x: 398, y: 0, w: 1, h: 196 }]);
  expect(height).toBe(196);
  expect(regions[0].dark).toBe(100);
  expect(regions[0].white).toBe(96);
});

test("A frame at the top of the image: 24 units above its name", async ({ board }) => {
  await openFile(board, "frame.malzeit", JSON.stringify({ malzeit: 19, objects: [{ id: "f", type: "frame", x: 0, y: 0, w: 400, h: 300, name: "Lane" }] }));
  await expect.poll(async () => (await board.objects()).length).toBe(1);
  // The name takes 20.25 units above the frame, and the frame's own line is 1 wide.
  expect(await exportSvg(board)).toContain('width="449" height="368.75" viewBox="-24.5 -44.25 449 368.75"');
});

test("Objects without lines: an image has 24 units around its box, as before", async ({ board }) => {
  await pastePicture(board, "screenshot", 200, 100);
  const [{ x, y, w, h }] = await images(board);
  const [, left, top, width, height] = /viewBox="(\S+) (\S+) (\S+) (\S+)"/.exec(await exportSvg(board))!.map(Number);
  expect([left, top, width, height]).toEqual([x - 24, y - 24, w + 48, h + 48].map((v) => Math.round(v * 100) / 100));
});

test("White: the background of the first choice", async ({ board }) => {
  await rect(board, 300, 200, 500, 300);
  const { regions } = await readPng(board.page, await exportPng(board), [
    { x: 0, y: 0, w: 20, h: 20 },
    { x: 100, y: 100, w: 296, h: 96 },
  ]);
  expect(regions[0].white).toBe(400);
  expect(regions[1].white).toBe(296 * 96);
});

test("Transparent: a PNG", async ({ board }) => {
  await rect(board, 300, 200, 500, 300);
  const { regions } = await readPng(board.page, await exportPng(board, "Transparent"), [
    { x: 0, y: 0, w: 20, h: 20 },
    { x: 100, y: 100, w: 296, h: 96 },
  ]);
  expect(regions[0].transparent).toBe(400);
  expect(regions[1].transparent).toBe(296 * 96);
});

test("Transparent: an SVG has no background", async ({ board }) => {
  await rect(board, 300, 200, 500, 300);
  await openExport(board);
  await dialog(board).getByRole("radio", { name: "Transparent" }).check();
  const svg = (await download(board, "Download SVG")).bytes.toString("utf8");
  expect(svg).not.toContain('fill="#ffffff"');
});

test("The choice stays: the background stays for the next export", async ({ board }) => {
  await rect(board, 300, 200, 500, 300);
  await exportPng(board, "Transparent");
  await openExport(board);
  await expect(dialog(board).getByRole("radio", { name: "Transparent" })).toBeChecked();
});

test("Size: a PNG has two pixels per board unit and shows the rectangle's line", async ({ board }) => {
  await rect(board, 300, 200, 500, 300);
  // Default black, medium: the line is 6 pixels wide, 48 in from the edges.
  const { width, height, regions } = await readPng(board.page, await exportPng(board), [{ x: 44, y: 44, w: 16, h: 216 }]);
  expect([width, height]).toEqual([502, 302]);
  expect(regions[0].dark).toBeGreaterThan(216 * 3);
});

test("A very large board: it is scaled to 8192 pixels and keeps both ends", async ({ board }) => {
  await openBoard(board, "wide.malzeit", [
    { id: "a", type: "stroke", points: [0, 0, 100, 0], color: "#1e1e1e", width: 6 },
    { id: "b", type: "stroke", points: [9900, 0, 10000, 0], color: "#1e1e1e", width: 6 },
  ]);
  const png = await exportPng(board);
  const scale = 8192 / 10054;
  const height = Math.round(54 * scale);
  const { width, height: h, regions } = await readPng(board.page, png, [
    { x: 0, y: 0, w: 100, h: height },
    { x: 8092, y: 0, w: 100, h: height },
  ]);
  expect(width).toBe(8192);
  expect(h).toBe(height);
  expect(regions[0].dark).toBeGreaterThan(50);
  expect(regions[1].dark).toBeGreaterThan(50);
});

test("Text stays text: a note's text, inside the note", async ({ board, page }) => {
  await board.press("n");
  await board.click(400, 400);
  await page.keyboard.type("Login service");
  await board.press("Escape");
  const note = (await board.objects())[0] as unknown as { x: number; y: number; w: number; h: number };
  const svg = await exportSvg(board);
  // The lines as the browser lays them out, and where it puts them.
  const lines = await inEmptyPage(board, (text) => {
    const host = document.createElement("div");
    host.innerHTML = text;
    document.body.append(host);
    const found = [...host.querySelectorAll("text")].map((t) => {
      const box = t.getBBox();
      return { text: t.textContent, x1: box.x, y1: box.y, x2: box.x + box.width, y2: box.y + box.height };
    });
    host.remove();
    return found;
  }, svg);
  expect(lines.map((l) => l.text).join(" ")).toBe("Login service");
  for (const l of lines) {
    expect(l.x1).toBeGreaterThan(note.x);
    expect(l.x2).toBeLessThan(note.x + note.w);
    expect(l.y1).toBeGreaterThan(note.y);
    expect(l.y2).toBeLessThan(note.y + note.h);
  }
});

/** Adds the starter diagram with M at (x, y) and closes its editor. */
async function starterDiagram(board: Board, x: number, y: number): Promise<{ x: number; y: number; w: number; h: number }> {
  await board.page.mouse.move(x, y);
  await board.press("m");
  const editor = board.page.getByRole("dialog", { name: "Mermaid source" });
  await expect(editor).toBeVisible();
  await board.press("Escape");
  await expect(editor).toBeHidden();
  return (await board.objects())[0] as unknown as { x: number; y: number; w: number; h: number };
}

test("A diagram in an SVG: its labels stay text, inside the diagram's area", async ({ board }) => {
  const diagram = await starterDiagram(board, 400, 400);
  const svg = await exportSvg(board);
  // Laid out by the browser, in board units: the outer SVG is one pixel per unit.
  const labels = await inEmptyPage(board, (text) => {
    const host = document.createElement("div");
    host.innerHTML = text;
    document.body.append(host);
    const outer = host.querySelector("svg")!;
    const [ax, ay] = outer.getAttribute("viewBox")!.split(" ").map(Number);
    const origin = outer.getBoundingClientRect();
    const found = [...outer.querySelectorAll("svg text")].flatMap((t) => {
      const box = t.getBoundingClientRect();
      const label = t.textContent!.trim();
      return label ? [{ label, x1: box.left - origin.left + ax, y1: box.top - origin.top + ay, x2: box.right - origin.left + ax, y2: box.bottom - origin.top + ay }] : [];
    });
    host.remove();
    return found;
  }, svg);
  expect(labels.map((l) => l.label).sort()).toEqual(["End", "Start"]);
  for (const l of labels) {
    expect(l.x1).toBeGreaterThan(diagram.x);
    expect(l.x2).toBeLessThan(diagram.x + diagram.w);
    expect(l.y1).toBeGreaterThan(diagram.y);
    expect(l.y2).toBeLessThan(diagram.y + diagram.h);
  }
});

test("a PNG shows a diagram's drawing inside its area", { tag: "@regression" }, async ({ board, page }) => {
  const diagram = await starterDiagram(board, 400, 400);
  const png = await exportPng(board);
  const { regions } = await readPng(page, png, [{ x: 48, y: 48, w: Math.floor(diagram.w * 2), h: Math.floor(diagram.h * 2) }]);
  expect(regions[0].dark).toBeGreaterThan(200);
  expect(regions[0].white).toBeGreaterThan(regions[0].dark);
});

test("A Markdown note in an SVG: the bold word is bold text, without the stars", async ({ board, page }) => {
  await board.press("n");
  await board.click(400, 400);
  await page.keyboard.type("ship **today**");
  await board.press("Escape");
  const svg = await exportSvg(board);
  expect(svg).not.toContain("**");
  const texts = await inEmptyPage(board, (text) => {
    const host = document.createElement("div");
    host.innerHTML = text;
    document.body.append(host);
    const found = [...host.querySelectorAll("text")].map((t) => ({ text: t.textContent, weight: getComputedStyle(t).fontWeight }));
    host.remove();
    return found;
  }, svg);
  // Where the line breaks depends on the browser's font: "ship" may end a line of its own.
  expect(texts.map((t) => [t.text!.trim(), t.weight])).toEqual([
    ["ship", "400"],
    ["today", "700"],
  ]);
});

/** Types `text` into the open field, its lines broken with Shift+Enter. */
async function writeLines(board: Board, text: string): Promise<void> {
  for (const [i, line] of text.split("\n").entries()) {
    if (i) await board.page.keyboard.press("Shift+Enter");
    await board.page.keyboard.type(line);
  }
}

test("A code block in an SVG: both lines are monospaced text with their spaces, without backticks", async ({ board }) => {
  await board.press("n");
  await board.click(400, 400);
  await writeLines(board, "```\nif x\n    y\n```");
  await board.press("Escape");
  const svg = await exportSvg(board);
  expect(svg).not.toContain("`");
  const found = [...svg.matchAll(/<text [^>]*font-family="'JetBrains Mono'[^>]*>([^<]*)<\/text>/g)].map((m) => m[1]);
  expect(found).toEqual(["if x", "    y"]);
});

test("Code in colours in an SVG: two words in two colours on the solid background", async ({ board }) => {
  await board.press("n");
  await board.click(400, 400);
  await writeLines(board, "```java\nreturn 1;\n```");
  await board.press("Escape");
  const svg = await exportSvg(board);
  const found = [...svg.matchAll(/<text [^>]*fill="(#[0-9a-f]{6})"[^>]*>([^<]*)<\/text>/g)].map((m) => [m[2].trim(), m[1]]);
  expect(found).toEqual([["return", CODE_COLORS.keyword], ["1", CODE_COLORS.number], [";", CODE_COLORS.plain]]);
  expect(svg).toContain(`fill="${CODE_PAPER}"`);
});

test("A cut off line in an SVG: it ends at the edge of the background", async ({ board }) => {
  await board.press("n");
  await board.click(400, 400);
  await writeLines(board, "```\n" + "x".repeat(60) + "\n```");
  await board.press("Escape");
  await board.press("v");
  await board.click(400, 305);
  await (await board.style("Cut off")).click();
  const svg = await exportSvg(board);
  const [, clip] = /<g [^>]*clip-path="url\(#([^)]+)\)"[^>]*>\s*<text [^>]*>x{60}<\/text>/.exec(svg)!;
  const boxes = [...svg.matchAll(new RegExp(`<clipPath id="${clip}"><rect x="([\\d.]+)" y="[\\d.]+" width="([\\d.]+)"`, "g"))];
  // One path of that id, from the note's padding to the other side's.
  expect(boxes.map((m) => [Number(m[1]), Number(m[2])])).toEqual([[316, 168]]);
});

test("A Markdown shape in an SVG: the word is bold text in the middle of the rectangle, without stars", async ({ board, page }) => {
  await board.press("r");
  await board.drag([[300, 300], [500, 400]]);
  await board.press("v");
  await page.mouse.dblclick(400, 350);
  await page.keyboard.type("**API**");
  await board.press("Escape");
  const svg = await exportSvg(board);
  expect(svg).not.toContain("**");
  expect(svg).toMatch(/<text x="400" [^>]*text-anchor="middle" font-weight="bold"[^>]*>API<\/text>/);
});

test("A link in an SVG: the link text sits inside a link to its address", async ({ board, page }) => {
  await board.press("n");
  await board.click(400, 400);
  await page.keyboard.type("[plan](https://example.com/plan)");
  await board.press("Escape");
  const svg = await exportSvg(board);
  const links = await inEmptyPage(board, (text) => {
    const host = document.createElement("div");
    host.innerHTML = text;
    document.body.append(host);
    const found = [...host.querySelectorAll("a")].map((a) => ({ href: a.getAttribute("href"), target: a.getAttribute("target"), text: a.textContent }));
    host.remove();
    return found;
  }, svg);
  expect(links).toEqual([{ href: "https://example.com/plan", target: "_blank", text: "plan" }]);
});

test("Text stays text: an SVG text keeps its spaces and is as wide as on the board", async ({ board }) => {
  await openBoard(board, "spaces.malzeit", [{ id: "t", type: "text", x: 0, y: 0, text: "a    b", size: 24, color: "#1e1e1e" }]);
  const svg = await exportSvg(board);
  const [inSvg, onBoard] = await inEmptyPage(board, (text) => {
    const host = document.createElement("div");
    host.innerHTML = text;
    document.body.append(host);
    const length = host.querySelector("text")!.getComputedTextLength();
    host.remove();
    const ctx = document.createElement("canvas").getContext("2d")!;
    ctx.font = "24px system-ui, sans-serif";
    return [length, ctx.measureText("a    b").width];
  }, svg);
  expect(Math.abs(inSvg - onBoard)).toBeLessThan(1);
});

test("Shapes: an SVG draws a red thick rectangle and a blue arrow with its head", async ({ board }) => {
  await (await board.style("Red")).click();
  await board.width(6);
  await rect(board, 200, 200, 400, 300);
  await (await board.style("Blue")).click();
  await board.width(3);
  await board.press("a");
  await board.drag([[500, 250], [700, 250]]);
  const svg = await exportSvg(board);
  expect(svg).toMatch(/<rect x="200" y="200" width="200" height="100" fill="none" stroke="#e03131" stroke-width="6"/);
  // The shaft and the head, each a path of its own.
  expect(svg.match(/<path d="[^"]+" fill="none" stroke="#1971c2" stroke-width="3"/g)).toHaveLength(2);
});

test("A dashed curved connector: an SVG draws a dashed curve with an outlined diamond at its start", async ({ board }) => {
  await board.press("a");
  await (await board.style("Dashed")).click();
  await (await board.style("Curved")).click();
  await board.drag([[200, 300], [500, 300]]);
  await board.press("v");
  await board.press("Control+a");
  await (await board.style("Start: Hollow diamond")).click();
  expect((await board.objects())[0]).toMatchObject({ dash: "dashed", route: "curve", startHead: "hollow-diamond" });
  const svg = await exportSvg(board);
  const paths = svg.match(/<path [^>]*>/g) ?? [];
  expect(paths).toHaveLength(3);
  expect(paths[0]).toContain('stroke-dasharray="12 9"');
  // A curve is drawn as many short segments.
  expect(paths[0]!.match(/L/g)!.length).toBeGreaterThan(10);
  expect(paths.filter((p) => /Z" fill="none"/.test(p))).toHaveLength(1);
});

test("Opened board: the image takes the board's name", async ({ board }) => {
  await openBoard(board, "architecture.malzeit", [{ id: "r", type: "rect", x: 0, y: 0, w: 100, h: 100, color: "#1e1e1e", width: 3 }]);
  await openExport(board);
  expect((await download(board, "Download PNG")).name).toBe("architecture.png");
});

test("New board: the image is named after the date and time", async ({ board, page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 19, 14, 30));
  await rect(board, 300, 200, 500, 300);
  await openExport(board);
  expect((await download(board, "Download SVG")).name).toBe("malzeit-2026-12-19-1430.svg");
});

test("No undo step: exporting keeps the selection and the view", async ({ board, page }) => {
  await board.press("p");
  await board.drag([[200, 500], [400, 550]]);
  await rect(board, 300, 200, 500, 300);
  await select(board, 300, 250);
  const selected = await board.selection();
  const view = await board.view();
  const objects = await board.objects();
  await exportPng(board);
  await board.frame();
  expect(await board.selection()).toEqual(selected);
  expect(await board.view()).toEqual(view);
  expect(await board.objects()).toEqual(objects);
  await page.keyboard.press("Control+z");
  await board.frame();
  expect((await board.objects()).map((o) => o.type)).toEqual(["stroke"]);
});

test("Unsaved stays unsaved: exporting leaves a saved board saved", async ({ board, page }) => {
  await rect(board, 300, 200, 500, 300);
  await Promise.all([page.waitForEvent("download"), page.keyboard.press("Control+s")]);
  await expect(page).not.toHaveTitle(/\u2022/);
  await exportPng(board);
  await expect(page).not.toHaveTitle(/\u2022/);
});

test("Ctrl+Shift+E does nothing during a drag", { tag: "@regression" }, async ({ board, page }) => {
  await rect(board, 300, 200, 500, 300);
  await board.press("p");
  await page.mouse.move(200, 500);
  await page.mouse.down();
  await page.mouse.move(300, 500, { steps: 3 });
  await page.keyboard.press("Control+Shift+E");
  await page.mouse.up();
  await board.frame();
  await expect(dialog(board)).toHaveCount(0);
});

test.describe("clipboard", () => {
  test.use({ permissions: ["clipboard-read", "clipboard-write"] });

  test("Copy: Copy image puts the PNG on the clipboard", async ({ board, page }) => {
    await rect(board, 300, 200, 500, 300);
    await openExport(board);
    await dialog(board).getByRole("button", { name: "Copy image" }).click();
    // Chromium encodes a canvas's PNG while the page is idle, and only after 6.7 seconds
    // without an idle moment does it encode regardless: now and then the image comes that late.
    await expect(page.getByRole("alert")).toContainText("Image copied", { timeout: 15000 });
    await expect(dialog(board)).toBeHidden();
    const size = await page.evaluate(async () => {
      for (const item of await navigator.clipboard.read()) {
        if (!item.types.includes("image/png")) continue;
        const bitmap = await createImageBitmap(await item.getType("image/png"));
        return [bitmap.width, bitmap.height];
      }
      return null;
    });
    expect(size).toEqual([502, 302]);
  });
});

test("No clipboard access: the dialog has no Copy image", async ({ board, page }) => {
  await page.addInitScript(() => {
    delete (window as { ClipboardItem?: unknown }).ClipboardItem;
  });
  await page.reload();
  await expect(toolbar(page)).toBeVisible();
  await rect(board, 300, 200, 500, 300);
  await openExport(board);
  await expect(dialog(board).getByRole("button", { name: "Download PNG" })).toBeVisible();
  await expect(dialog(board).getByRole("button", { name: "Download SVG" })).toBeVisible();
  await expect(dialog(board).getByRole("button", { name: "Copy image" })).toHaveCount(0);
});

test("Copy refused: a message says so", async ({ board, page }) => {
  await page.addInitScript(() => {
    navigator.clipboard.write = () => Promise.reject(new DOMException("Refused", "NotAllowedError"));
  });
  await page.reload();
  await expect(toolbar(page)).toBeVisible();
  await rect(board, 300, 200, 500, 300);
  await openExport(board);
  await dialog(board).getByRole("button", { name: "Copy image" }).click();
  await expect(page.getByRole("alert")).toContainText("did not allow copying");
});

test.describe("images in an export", () => {
  test("a PNG shows the screenshot", { tag: "@regression" }, async ({ board }) => {
    // 400 × 300 pixels: 200 × 150 units, so the PNG has the picture's own pixels.
    await pastePicture(board, "screenshot", 400, 300);
    await images(board);
    await board.press("Escape");
    const { width, height, regions } = await readPng(board.page, await exportPng(board), [{ x: 60, y: 52, w: 300, h: 30 }]);
    expect([width, height]).toEqual([248 * 2, 198 * 2]);
    // The blue title bar along the top of the screenshot.
    expect(regions[0].blue).toBeGreaterThan(300 * 30 * 0.95);
  });

  test("An image in an SVG: the file shows the screenshot without network access", async ({ board, browser }) => {
    await pastePicture(board, "screenshot", 400, 300);
    const [image] = await images(board);
    await board.press("Escape");
    const svg = await exportSvg(board);
    expect(svg).toContain(
      `<svg x="${image.x}" y="${image.y}" width="200" height="150" overflow="hidden"><image x="0" y="0" width="200" height="150" preserveAspectRatio="none" xlink:href="data:image/png;base64,`,
    );
    // A page that can reach nothing: no server, no network.
    const context = await browser.newContext();
    let requests = 0;
    await context.route("**/*", (route) => {
      requests++;
      return route.abort();
    });
    const page = await context.newPage();
    await page.setContent("<!DOCTYPE html><title>SVG</title>");
    const color = await page.evaluate(async (svg) => {
      const image = new Image();
      image.src = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(image, 0, 0);
      // Inside the title bar: 24 units of margin, then 20 units of blue.
      const [r, g, b] = ctx.getImageData(100, 30, 1, 1).data;
      return "#" + [r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("");
    }, svg);
    expect(color).toBe("#1971c2");
    expect(requests).toBe(0);
    await context.close();
  });

  test("A cropped image in an SVG: the file shows what the board shows, cut off at the image's box", async ({ board, browser }) => {
    await pastePicture(board, "screenshot", 400, 300);
    const [image] = await images(board);
    await board.quickBar().getByRole("button", { name: "Crop", exact: true }).click();
    const [cx, cy] = [image.x + image.w / 2, image.y + image.h / 2];
    await board.drag([[cx, cy], [cx - 50, cy]]);
    await board.press("Enter");
    await board.press("Escape");
    const svg = await exportSvg(board);
    expect(svg).toContain(`<svg x="${image.x}" y="${image.y}" width="200" height="150" overflow="hidden"><image x="-50" y="0" width="200" height="150"`);
    // A page of its own: the app's page does not load pictures from blobs.
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.setContent("<!DOCTYPE html><title>SVG</title>");
    const colors = await page.evaluate(async (svg) => {
      const picture = new Image();
      picture.src = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
      await picture.decode();
      const canvas = document.createElement("canvas");
      canvas.width = picture.naturalWidth;
      canvas.height = picture.naturalHeight;
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(picture, 0, 0);
      // In the title bar's height: left of the box, where the moved picture lies but is cut off,
      // and inside the box.
      return [10, 30].map((x) => {
        const [r, g, b] = ctx.getImageData(x, 30, 1, 1).data;
        return "#" + [r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("");
      });
    }, svg);
    await context.close();
    expect(colors).toEqual(["#ffffff", "#1971c2"]);
  });
});

test("A filled dashed diamond with text: an SVG draws it with its text", async ({ board, page }) => {
  await board.press("r");
  await (await board.style("Light red")).click();
  await (await board.style("Dashed")).click();
  await board.chooseShape("Diamond");
  await board.drag([[200, 200], [400, 300]]);
  await board.press("v");
  await page.mouse.dblclick(300, 250);
  await page.keyboard.type("ok?");
  await board.press("Escape");
  const svg = await exportSvg(board);
  expect(svg).toMatch(/<path d="M300 200 L400 250 L300 300 L200 250 Z" fill="#ffe3e3" stroke="#1e1e1e" stroke-width="3" [^>]*stroke-dasharray="12 9"/);
  const text = /<g fill="#1e1e1e" text-anchor="middle"[^>]*>\s*<text x="([\d.]+)" y="([\d.]+)"[^>]*>ok\?<\/text>/.exec(svg);
  expect(text).not.toBeNull();
  expect(Number(text![1])).toBe(300);
  expect(Number(text![2])).toBeGreaterThan(250);
  expect(Number(text![2])).toBeLessThan(270);
});

test("Rounded corners in an SVG: a filled rectangle with a radius of 30 is a path with round corners", async ({ board }) => {
  await board.press("r");
  await (await board.style("Light red")).click();
  await board.drag([[200, 200], [400, 300]]);
  await board.press("v");
  await board.click(300, 200);
  const field = await board.setting("spinbutton", "Corner radius");
  await field.fill("30");
  await field.press("Enter");
  const svg = await exportSvg(board);
  expect(svg).not.toMatch(/<rect [^>]*fill="#ffe3e3"/);
  expect(svg).toMatch(/<path d="M230 200 L370 200 C[^"]*" fill="#ffe3e3" stroke="#1e1e1e"/);
});
