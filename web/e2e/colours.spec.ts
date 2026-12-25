// Any colour: the palette, the picker, opacity and the colours used last (drawing-style spec), and
// what they do to notes, grids, files and images.
import { FORMAT_VERSION } from "../src/engine/format";
import { readFile } from "node:fs/promises";
import type { Locator } from "@playwright/test";
import { type Board, type BoardObject, expect, test } from "./fixtures";
import { openFile, save } from "./files";

const VIOLET = "#7048e8";
const BLACK = "#1e1e1e";

/** A shape drawn with the key `R` or `O`, freely, and selected. */
async function shape(board: Board, key: "r" | "o", x1: number, y1: number, x2: number, y2: number): Promise<string> {
  await board.press(key);
  await board.page.keyboard.down("Control");
  await board.drag([[x1, y1], [x2, y2]]);
  await board.page.keyboard.up("Control");
  await board.press("v");
  await board.click(x1, (y1 + y2) / 2);
  return (await board.objects()).at(-1)!.id;
}

const at = async (board: Board, id: string) => (await board.objects()).find((o) => o.id === id)! as BoardObject & { color: string; fill?: string };
const hex = (panel: Locator) => panel.getByRole("textbox", { name: "Hex" });
/** The button for the line's colour in the quick bar, which opens the palette. */
const line = (board: Board) => board.quickBar().getByRole("button", { name: "Line colour", exact: true });
const type = async (field: Locator, value: string | number) => {
  await field.fill(String(value));
  await field.press("Enter");
};

/** Drags over the wheel of `panel` from its right side to its left, looking at the board on the way. */
async function overWheel(board: Board, panel: Locator, look: () => Promise<string>): Promise<string[]> {
  const b = (await panel.getByRole("slider", { name: "Hue and saturation" }).boundingBox())!;
  const { mouse } = board.page;
  const seen: string[] = [];
  await mouse.move(b.x + b.width * 0.95, b.y + b.height / 2);
  await mouse.down();
  for (const part of [0.95, 0.75, 0.1]) {
    await mouse.move(b.x + b.width * part, b.y + b.height / 2);
    await board.frame();
    seen.push(await look());
  }
  await mouse.up();
  return seen;
}

/** The size of the largest difference between the channels of two colours. */
const apart = (a: string, b: string) => Math.max(...[1, 3, 5].map((i) => Math.abs(parseInt(a.slice(i, i + 2), 16) - parseInt(b.slice(i, i + 2), 16))));

test.describe("the palette", () => {
  test("One click picks: the panel closes and the rectangle has the note's purple", async ({ board }) => {
    const id = await shape(board, "r", 300, 300, 500, 400);
    await line(board).click();
    const panel = board.colours("Line colour");
    await panel.getByRole("button", { name: "Note purple" }).click();
    await expect(panel).toHaveCount(0);
    expect((await at(board, id)).color).toBe("#d0bfff");
    expect(await board.tip(line(board))).toBe("Line colour Note purple");
  });

  test("Any colour for anything: a note's colour for a line, a strong one for a fill", async ({ board }) => {
    const id = await shape(board, "r", 300, 300, 500, 400);
    await board.lineColour("Note pink");
    await board.quickBar().getByRole("button", { name: "Fill", exact: true }).click();
    await board.colours("Fill").getByRole("button", { name: "Red", exact: true }).click();
    expect(await at(board, id)).toMatchObject({ color: "#fcc2d7", fill: "#e03131" });
    await board.quickBar().getByRole("button", { name: "Fill", exact: true }).click();
    await board.colours("Fill").getByRole("button", { name: "No fill" }).click();
    expect((await at(board, id)).fill).toBeUndefined();
  });

  test("A colour that is not in the palette: it shows as the current one and opens the picker with its values", async ({ board }) => {
    const line = { id: "a", type: "connector", x1: 0, y1: 0, x2: 300, y2: 0, color: VIOLET, width: 6 };
    await openFile(board, "line.malzeit", JSON.stringify({ malzeit: 17, objects: [line] }));
    await board.press("Control+a");
    const button = board.quickBar().getByRole("button", { name: "Line colour", exact: true });
    expect(await board.tip(button)).toBe(`Line colour ${VIOLET}`);
    await button.click();
    const panel = board.colours("Line colour");
    // The current colour and Custom… stand below each other, inside the panel.
    const around = (await panel.boundingBox())!;
    const custom = (await panel.getByRole("button", { name: "Custom…" }).boundingBox())!;
    expect(custom.x + custom.width).toBeLessThanOrEqual(around.x + around.width);
    await expect(panel.getByRole("group").getByRole("button", { pressed: true })).toHaveCount(0);
    await panel.getByRole("button", { name: `Current colour ${VIOLET}` }).click();
    await expect(hex(panel)).toHaveValue(VIOLET);
    await expect(panel.getByRole("textbox", { name: "Red" })).toHaveValue("112");
    await expect(panel.getByRole("textbox", { name: "Hue" })).toHaveValue("255");
    // Looking changes nothing.
    await board.press("Escape");
    expect((await at(board, "a")).color).toBe(VIOLET);
    await expect(board.history("Undo")).toBeDisabled();
  });

  test("the panel lies inside the window, and closes on a press elsewhere", { tag: "@regression" }, async ({ board, page }) => {
    await shape(board, "r", 300, 300, 500, 400);
    await board.quickBar().getByRole("button", { name: "Fill", exact: true }).click();
    const panel = board.colours("Fill");
    const box = (await panel.boundingBox())!;
    // Six colours to a row, and No fill in a row of its own.
    const tops = await panel.getByRole("group").getByRole("button").evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().top)));
    expect(new Set(tops).size).toBe(3);
    const { width, height } = page.viewportSize()!;
    expect(box.x + box.width).toBeLessThanOrEqual(width);
    expect(box.y + box.height).toBeLessThanOrEqual(height);
    await board.click(150, 600);
    await expect(panel).toHaveCount(0);
  });
});

test.describe("the picker", () => {
  test("A colour of one's own: for the rectangle and the next shape", async ({ board }) => {
    const id = await shape(board, "r", 300, 300, 500, 400);
    await type(hex(await board.picker(line(board))), VIOLET);
    await board.press("Escape");
    expect((await at(board, id)).color).toBe(VIOLET);
    expect((await at(board, await shape(board, "o", 550, 300, 650, 400))).color).toBe(VIOLET);
  });

  test("The fields follow the wheel: its right edge is hue 90", async ({ board }) => {
    await board.press("p");
    const panel = await board.picker(board.moreColours());
    await type(hex(panel), "#ff0000");
    const b = (await panel.getByRole("slider", { name: "Hue and saturation" }).boundingBox())!;
    await board.page.mouse.click(b.x + b.width - 1, b.y + b.height / 2);
    expect(Math.abs(Number(await panel.getByRole("textbox", { name: "Hue" }).inputValue()) - 90)).toBeLessThanOrEqual(1);
    const rgb = await Promise.all(["Red", "Green", "Blue"].map(async (name) => Number(await panel.getByRole("textbox", { name, exact: true }).inputValue())));
    expect(await hex(panel).inputValue()).toBe(`#${rgb.map((c) => c.toString(16).padStart(2, "0")).join("")}`);
    // And the other way: a hue typed moves the wheel.
    await type(panel.getByRole("textbox", { name: "Hue" }), 200);
    await expect(panel.getByRole("slider", { name: "Hue and saturation" })).toHaveAttribute("aria-valuenow", "200");
  });

  test("Values from elsewhere: rgb(…) and a short hex value", async ({ board }) => {
    const id = await shape(board, "r", 300, 300, 500, 400);
    const panel = await board.picker(line(board));
    await type(hex(panel), "rgb(112, 72, 232)");
    await expect(hex(panel)).toHaveValue(VIOLET);
    await type(hex(panel), "#7ae");
    await expect(hex(panel)).toHaveValue("#77aaee");
    await board.press("Escape");
    expect((await at(board, id)).color).toBe("#77aaee");
  });

  test("No colour: a word leaves the colour as it is", async ({ board }) => {
    const id = await shape(board, "r", 300, 300, 500, 400);
    const panel = await board.picker(line(board));
    await type(hex(panel), "purple");
    await expect(hex(panel)).toHaveValue(BLACK);
    await board.press("Escape");
    expect((await at(board, id)).color).toBe(BLACK);
  });

  test("Copy the hex value: also without a secure context", async ({ board, page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await board.press("p");
    const panel = await board.picker(board.moreColours());
    const clipboard = () => page.evaluate(() => navigator.clipboard.readText());
    await type(hex(panel), VIOLET);
    await panel.getByRole("button", { name: "Copy the hex value" }).click();
    await expect.poll(clipboard).toBe(VIOLET);
    // As on a page at a network address, where the clipboard's own interface is missing.
    await page.evaluate(() => Object.defineProperty(window, "isSecureContext", { value: false }));
    await type(hex(panel), "#112233");
    await panel.getByRole("button", { name: "Copy the hex value" }).click();
    await expect.poll(clipboard).toBe("#112233");
  });

  test("The keyboard: Shift and an arrow key go ten steps", async ({ board }) => {
    await board.press("p");
    const panel = await board.picker(board.moreColours());
    await type(hex(panel), VIOLET);
    const brightness = panel.getByRole("slider", { name: "Brightness" });
    await expect(brightness).toHaveAttribute("aria-valuenow", "91");
    await brightness.focus();
    await board.press("Shift+ArrowLeft");
    await expect(brightness).toHaveAttribute("aria-valuenow", "81");
    await expect(panel).toBeVisible();
  });

  test("Several colours tried: the board follows, and they are one step", async ({ board }) => {
    const id = await shape(board, "r", 300, 300, 500, 400);
    await board.width(12);
    const panel = await board.picker(line(board));
    await type(hex(panel), "#ff0000");
    const seen = await overWheel(board, panel, () => board.colorAt(300, 330, 0));
    expect(new Set(seen).size).toBe(3);
    expect((await at(board, id)).color).toBe(BLACK);
    await board.press("Escape");
    expect(apart((await at(board, id)).color, seen[2])).toBeLessThan(3);
    await board.press("Control+z");
    expect(await at(board, id)).toMatchObject({ color: BLACK, width: 12 });
  });

  test("Taken back in the picker: Ctrl+Z closes it and leaves nothing to redo", async ({ board }) => {
    const id = await shape(board, "r", 300, 300, 500, 400);
    const panel = await board.picker(line(board));
    await overWheel(board, panel, async () => "");
    await board.press("Control+z");
    await expect(panel).toHaveCount(0);
    expect((await at(board, id)).color).toBe(BLACK);
    await expect(board.history("Redo")).toBeDisabled();
    expect(await board.colorAt(300, 330, 1)).toBe(BLACK);
  });

  test("On to another object: the first keeps the colour, the other is selected as it was", async ({ board }) => {
    const second = await shape(board, "r", 300, 450, 500, 550);
    const first = await shape(board, "r", 300, 300, 500, 400);
    await type(hex(await board.picker(line(board))), VIOLET);
    await board.click(300, 500);
    expect((await at(board, first)).color).toBe(VIOLET);
    expect((await at(board, second)).color).toBe(BLACK);
    expect(await board.selection()).toEqual([second]);
  });

  test("a key for the board ends the picker first: Delete removes, and undo brings back the new colour", { tag: "@regression" }, async ({ board }) => {
    const id = await shape(board, "r", 300, 300, 500, 400);
    const panel = await board.picker(line(board));
    await panel.getByRole("button", { name: "Copy the hex value" }).focus();
    await overWheel(board, panel, async () => "");
    await board.page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await board.press("Delete");
    expect(await board.objects()).toEqual([]);
    await board.press("Control+z");
    expect((await at(board, id)).color).not.toBe(BLACK);
  });
});

test.describe("opacity", () => {
  test("See-through fill, solid outline: what lies below shows through the fill", async ({ board }) => {
    const id = await shape(board, "r", 300, 300, 500, 400);
    await (await board.style("Red")).click();
    await board.width(12);
    await (await board.style("Light blue")).click();
    await type((await board.picker(board.quickBar().getByRole("button", { name: "Fill", exact: true }))).getByRole("textbox", { name: "Opacity in percent" }), 50);
    await board.press("Escape");
    expect(await at(board, id)).toMatchObject({ color: "#e03131", fill: "#d0ebff80" });
    await board.press("Escape");
    await board.frame();
    expect(Math.abs((await board.ink(400, 350, 0)) - 128)).toBeLessThan(3);
    expect(await board.ink(300, 330, 0)).toBe(255);
    expect(await board.colorAt(300, 330, 0)).toBe("#e03131");
  });

  test("The opacity stays: red at 50 percent becomes blue at 50 percent", async ({ board }) => {
    const id = await shape(board, "r", 300, 300, 500, 400);
    await (await board.style("Red")).click();
    await type((await board.picker(line(board))).getByRole("textbox", { name: "Opacity in percent" }), 50);
    await board.press("Escape");
    expect((await at(board, id)).color).toBe("#e0313180");
    await (await board.style("Blue")).click();
    expect((await at(board, id)).color).toBe("#1971c280");
    await expect(await board.style("Blue")).toHaveAttribute("aria-pressed", "true");
    expect(await board.tip(line(board))).toBe("Line colour Blue, 50%");
  });

  test("Head and line of an arrow: the same colour where they meet", async ({ board }) => {
    await board.press("a");
    await board.width(24);
    await (await board.style("End: Triangle")).click();
    await board.page.keyboard.down("Control");
    await board.drag([[250, 400], [650, 400]]);
    await board.page.keyboard.up("Control");
    await board.press("v");
    await board.click(350, 400);
    await (await board.style("Blue")).click();
    await type((await board.picker(line(board))).getByRole("textbox", { name: "Opacity in percent" }), 50);
    await board.press("Escape");
    await board.press("Escape");
    await board.frame();
    // Every point along the middle, from the line through its end into the head.
    const seen = await Promise.all(Array.from({ length: 80 }, (_, i) => board.ink(260 + i * 4.8, 400, 0)));
    expect(Math.min(...seen)).toBeGreaterThan(125);
    expect(Math.max(...seen)).toBeLessThan(131);
  });
});

test("Use a colour again: after a reload it is under Recently used", async ({ board, page }) => {
  await shape(board, "r", 300, 300, 500, 400);
  await type(hex(await board.picker(line(board))), VIOLET);
  await board.press("Escape");
  await board.kept();
  await page.reload();
  await expect(board.toolbar()).toBeVisible();
  const id = await shape(board, "o", 550, 300, 650, 400);
  await (await board.open("Fill")).getByRole("group", { name: "Recently used" }).getByRole("button", { name: VIOLET }).click();
  expect((await at(board, id)).fill).toBe(VIOLET);
});

test("A dark note: its text turns white, and dark again on yellow", async ({ board }) => {
  const more = board.quickBar().getByRole("button", { name: "More colours", exact: true });
  await board.press("n");
  await board.click(400, 400);
  await board.noteField().fill("MMMM");
  await board.press("Escape");
  await board.press("v");
  await board.click(330, 330);
  await type(hex(await board.picker(more)), "#5f3dc4");
  await board.press("Escape");
  await board.press("Escape");
  await board.frame();
  const extremes = async () => {
    const seen = await board.page.evaluate(() => {
      const c = document.querySelector("canvas")!;
      const dpr = c.width / c.clientWidth;
      const d = c.getContext("2d")!.getImageData(320 * dpr, 370 * dpr, 160 * dpr, 60 * dpr).data;
      const sums: number[] = [];
      for (let i = 0; i < d.length; i += 4) sums.push(d[i] + d[i + 1] + d[i + 2]);
      return { least: Math.min(...sums), most: Math.max(...sums) };
    });
    return { white: seen.most > 750, dark: seen.least < 100 };
  };
  expect(await extremes()).toEqual({ white: true, dark: false });
  await board.click(330, 330);
  await (await board.style("Yellow")).click();
  await board.frame();
  expect(await extremes()).toEqual({ white: false, dark: true });
  // The field shows it white while it is written, too.
  await (await board.open("Paper")).getByRole("group", { name: "Recently used" }).getByRole("button").click();
  await board.page.mouse.dblclick(400, 400);
  await expect(board.noteField()).toHaveCSS("color", "rgb(255, 255, 255)");
});

test("the open note follows the picker's wheel and stays open", { tag: "@regression" }, async ({ board }) => {
  await board.press("n");
  await board.click(400, 400);
  await board.page.keyboard.type("API");
  const panel = await board.open("Paper");
  const seen = await overWheel(board, panel, () => board.colorAt(330, 330, 0));
  expect(new Set(seen).size).toBe(3);
  await expect(board.noteField()).toBeFocused();
  await board.press("Escape");
  await expect(board.noteField()).toBeVisible();
  await board.press("Escape");
  expect(apart((await board.objects())[0].color as string, seen[2])).toBeLessThan(3);
});

test("A grid in a colour of its own: colour and opacity from the picker, as one change", async ({ board }) => {
  await board.press("f");
  await board.drag([[300, 250], [600, 550]]);
  await board.press("Escape");
  await board.press("v");
  await board.click(300, 400);
  await board.inspector().getByRole("button", { name: "Add grid" }).click();
  const grids = async () => ((await board.objects())[0] as BoardObject & { grids: { color: string; opacity: number }[] }).grids;
  expect((await grids())[0]).toMatchObject({ color: "#e03131", opacity: 0.1 });
  const panel = await board.picker(board.inspector().getByRole("button", { name: "More grid colours", exact: true }));
  await expect(panel.getByRole("textbox", { name: "Opacity in percent" })).toHaveValue("10");
  await type(hex(panel), VIOLET);
  await type(panel.getByRole("textbox", { name: "Opacity in percent" }), 40);
  await board.press("Escape");
  expect((await grids())[0]).toMatchObject({ color: VIOLET, opacity: 0.4 });
  await expect(board.inspector().getByRole("spinbutton", { name: "Opacity" })).toHaveValue("40");
  await board.press("Control+z");
  expect((await grids())[0]).toMatchObject({ color: "#e03131", opacity: 0.1 });
});

const SEE_THROUGH = { id: "a", type: "connector", x1: 0, y1: 0, x2: 300, y2: 0, color: "#1971c280", width: 24, endHead: "triangle" };

test("Save and open free colours: a see-through line and a dark note", async ({ board, page }) => {
  const objects = [
    { ...SEE_THROUGH, color: "#7048e880" },
    { id: "n", type: "note", x: 0, y: 100, w: 200, h: 200, text: "API", color: "#5f3dc4" },
  ];
  await openFile(board, "colours.malzeit", JSON.stringify({ malzeit: 17, objects }));
  const { data } = await save(board);
  expect(data.malzeit).toBe(FORMAT_VERSION);
  await board.menu("New board");
  await page.getByRole("dialog").getByRole("button", { name: /new board/i }).click().catch(() => {});
  await openFile(board, "again.malzeit", JSON.stringify(data));
  expect((await board.objects()).map((o) => o.color)).toEqual(["#7048e880", "#5f3dc4"]);
});

/** The picture's colours along the middle of the arrow, over white. */
async function along(board: Board, file: "PNG" | "SVG"): Promise<string[]> {
  await openFile(board, "arrow.malzeit", JSON.stringify({ malzeit: 17, objects: [SEE_THROUGH] }));
  await board.menu("Export");
  const [download] = await Promise.all([board.page.waitForEvent("download"), board.page.getByRole("button", { name: `Download ${file}` }).click()]);
  const bytes = await readFile(await download.path());
  if (file === "SVG") {
    expect(bytes.toString()).toContain('opacity="0.5"');
    expect(bytes.toString()).not.toContain("#1971c280");
  }
  const page = await board.page.context().newPage();
  const seen = await page.evaluate(async (url) => {
    const image = new Image();
    image.src = url;
    await image.decode();
    const canvas = Object.assign(document.createElement("canvas"), { width: image.naturalWidth, height: image.naturalHeight });
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(image, 0, 0);
    const scale = canvas.width / 372;
    return Array.from({ length: 70 }, (_, i) => [...ctx.getImageData(Math.round((30 + i * 4) * scale), Math.round(canvas.height / 2), 1, 1).data.slice(0, 3)].map((v) => v.toString(16).padStart(2, "0")).join(""));
  }, `data:image/${file === "SVG" ? "svg+xml" : "png"};base64,${bytes.toString("base64")}`);
  await page.close();
  return seen.map((c) => `#${c}`);
}

test("A see-through arrow as SVG: one colour in line and head", async ({ board }) => {
  for (const color of await along(board, "SVG")) expect(apart(color, "#8cb8e0")).toBeLessThan(4);
});

test("A see-through arrow as PNG: one colour in line and head", async ({ board }) => {
  for (const color of await along(board, "PNG")) expect(apart(color, "#8cb8e0")).toBeLessThan(4);
});

test("the controls show the colour that is being picked, and Ctrl+Z puts the old one back", { tag: "@regression" }, async ({ board }) => {
  const id = await shape(board, "r", 300, 300, 500, 400);
  await line(board).click();
  const panel = board.colours("Line colour");
  await panel.getByRole("button", { name: "Custom…" }).click();
  const hex = panel.getByRole("textbox", { name: "Hex" });
  await hex.fill("#7048e8");
  const ring = board.quickBar().getByRole("button", { name: "Line colour", exact: true });
  const drawn = async () => (await ring.innerHTML()).includes("#7048e8") || (await ring.innerHTML()).includes("rgb(112, 72, 232)");
  await expect.poll(drawn).toBe(true);
  await expect(board.inspectorRow("Outline")).toHaveAttribute("aria-label", "Outline: #7048e8");
  expect((await at(board, id)).color).toBe("#1e1e1e");
  await hex.blur();
  await board.press("Control+z");
  await expect.poll(drawn).toBe(false);
  expect((await at(board, id)).color).toBe("#1e1e1e");
});
