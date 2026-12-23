// The looks of diagrams: mermaid-diagrams, and what inspector, copy-style, flowchart-conversion,
// board-files and room-agent say about them.
import { readFile } from "node:fs/promises";
import { type Board, type BoardObject, expect, test } from "./fixtures";
import { openFile, save } from "./files";
import { front, BY_DEPTH, MindmapPage, TRIP } from "./mindmaps";
import { endlessPause, sourceEditor, sourceText } from "./sources";

type Diagram = BoardObject & { x: number; y: number; w: number; h: number; source: string; look?: string };

const FLOW = "flowchart LR\n  A[Start] --> B[End]";
const BLUE = "#d0ebff";
const INDIGO = "#f0f1fe";
const diagram = (id: string, x: number, y: number, source = FLOW, more: object = {}) => ({ id, type: "mermaid", x, y, w: 400, h: 100, source, ...more });

const state = (board: Board, id: string) => board.page.evaluate((id) => (window as unknown as { malzeit: { diagramState(id: string): string } }).malzeit.diagramState(id), id);
const get = async (board: Board, id: string) => (await board.objects()).find((o) => o.id === id) as Diagram;
const look = (board: Board, name: string) => board.inspector().getByRole("group", { name: "Look", exact: true }).getByRole("button", { name, exact: true });

async function open(board: Board, objects: object[], { malzeit = 18, answer }: { malzeit?: number; answer?: "Replace" } = {}): Promise<void> {
  await openFile(board, "b.malzeit", JSON.stringify({ malzeit, objects }), answer ? { answer } : {});
  await expect.poll(async () => (await board.objects()).length).toBe(objects.length);
  for (const o of (await board.objects()).filter((o) => o.type === "mermaid")) await expect.poll(() => state(board, o.id)).toBe("drawn");
  await board.press("v");
  await board.frame();
}

/** Clicks the middle of the diagram `id`. */
async function pick(board: Board, id: string): Promise<void> {
  const [o, v] = [await get(board, id), await board.view()];
  await board.click((o.x + o.w / 2 - v.x) * v.zoom, (o.y + o.h / 2 - v.y) * v.zoom);
}

/** How many pixels the diagram `id` shows in exactly the colour `color`. */
async function painted(board: Board, id: string, color: string): Promise<number> {
  const o = await get(board, id);
  const v = await board.view();
  return board.page.evaluate(
    ([x, y, w, h, color]) => {
      const c = document.querySelector("canvas")!;
      const dpr = c.width / c.clientWidth;
      const d = c.getContext("2d")!.getImageData(Math.round(x * dpr), Math.round(y * dpr), Math.round(w * dpr), Math.round(h * dpr)).data;
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
      let n = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i] === r && d[i + 1] === g && d[i + 2] === b) n++;
      return n;
    },
    [(o.x - v.x) * v.zoom, (o.y - v.y) * v.zoom, o.w * v.zoom, o.h * v.zoom, color] as const,
  );
}

async function exported(board: Board, kind: "SVG" | "PNG"): Promise<Buffer> {
  await board.press("Control+Shift+E");
  const dialog = board.page.getByRole("dialog", { name: "Export" });
  const [file] = await Promise.all([board.page.waitForEvent("download"), dialog.getByRole("button", { name: `Download ${kind}` }).click()]);
  return readFile((await file.path())!);
}

test("A diagram without a look: a file of 0.11.0 shows black on white, and is saved without a look", async ({ board }) => {
  await open(board, [diagram("d", 200, 200)], { malzeit: 17 });
  expect(await painted(board, "d", BLUE)).toBe(0);
  expect(await painted(board, "d", INDIGO)).toBe(0);
  expect(await painted(board, "d", "#1e1e1e")).toBeGreaterThan(20);
  const { data } = await save(board);
  expect(data.objects).toEqual([diagram("d", 200, 200)]);
});

test("Another look: a diagram at twice its size stays so, with its corner and source", async ({ board }) => {
  await board.press("m");
  await expect(board.page.getByRole("dialog", { name: "Mermaid source" })).toBeVisible();
  await board.press("Escape");
  const natural = (await board.objects()).at(-1) as Diagram;
  await board.press("Control+a");
  await look(board, "Mermaid").click();
  await expect.poll(async () => (await get(board, natural.id)).look).toBe("mermaid");
  const { w, h } = await get(board, natural.id);
  await open(board, [diagram("d", 100, 200, FLOW, { look: "board", w: 2 * natural.w, h: 2 * natural.h })], { answer: "Replace" });
  await board.press("Control+a");
  await expect(look(board, "Board")).toHaveAttribute("aria-pressed", "true");
  await look(board, "Mermaid").click();
  await expect.poll(async () => (await get(board, "d")).look).toBe("mermaid");
  const o = await get(board, "d");
  expect(o).toMatchObject({ x: 100, y: 200, source: FLOW });
  expect(o.w).toBeCloseTo(2 * w, 0);
  expect(o.h).toBeCloseTo(2 * h, 0);
  await expect.poll(() => painted(board, "d", INDIGO)).toBeGreaterThan(1000);
  expect(await painted(board, "d", BLUE)).toBe(0);
});

test("The look of several diagrams; Diagrams of two looks: both change in one step, the rectangle never", async ({ board }) => {
  const rect = { id: "r", type: "shape", shape: "rect", x: 100, y: 500, w: 100, h: 60, color: "#1e1e1e", width: 3 };
  const objects = [diagram("a", 100, 150, FLOW, { look: "board" }), diagram("b", 100, 320), rect];
  await open(board, objects);
  await board.press("Control+a");
  for (const name of ["Board", "Mermaid", "Plain"]) await expect(look(board, name)).toHaveAttribute("aria-pressed", "false");
  await expect(board.inspector().getByRole("textbox", { name: "Mermaid source" })).toHaveCount(0);
  const looks = async () => (await board.objects()).map((o) => o.look);
  await look(board, "Mermaid").click();
  await expect.poll(looks).toEqual(["mermaid", "mermaid", undefined]);
  await expect(look(board, "Mermaid")).toHaveAttribute("aria-pressed", "true");
  expect(await get(board, "r")).toEqual(rect);
  await board.press("Control+z");
  expect(await board.objects()).toEqual(objects);
});

test("Another look while editing: the typed text and the look arrive, the editor stays open, and undo takes back the steps one by one", async ({ board, page }) => {
  await page.addInitScript(endlessPause);
  await page.reload();
  await open(board, [diagram("d", 200, 200, FLOW, { look: "board" })]);
  const step = async () => {
    const { source, look } = await get(board, "d");
    return { source, look };
  };
  const middle = async () => {
    const [o, v] = [await get(board, "d"), await board.view()];
    return [(o.x + o.w / 2 - v.x) * v.zoom, (o.y + o.h / 2 - v.y) * v.zoom] as const;
  };
  await page.mouse.dblclick(...(await middle()));
  await expect(sourceText(page)).toBeFocused();
  await page.keyboard.press("Control+End");
  await page.keyboard.type("\n  B --> C[Third]");
  // The pause after a key never ends here, so the board has nothing of it yet.
  expect((await step()).source).toBe(FLOW);
  await look(board, "Mermaid").click();
  const longer = `${FLOW}\n  B --> C[Third]`;
  await expect.poll(step).toEqual({ source: longer, look: "mermaid" });
  await expect(sourceEditor(page)).toBeVisible();
  await expect(sourceText(page)).toHaveValue(longer);
  await expect.poll(() => painted(board, "d", INDIGO)).toBeGreaterThan(1000);
  const changed = await get(board, "d");

  await expect(sourceText(page)).toBeFocused();
  await page.keyboard.type("\n  C --> D[Fourth]");
  await board.press("Escape");
  await expect(sourceEditor(page)).toBeHidden();
  const longest = `${longer}\n  C --> D[Fourth]`;
  expect(await step()).toEqual({ source: longest, look: "mermaid" });
  // The size follows at the scale the diagram had in the new look.
  await expect.poll(async () => (await get(board, "d")).w).toBeGreaterThan(changed.w + 20);
  expect((await get(board, "d")).h).toBeCloseTo(changed.h, 0);

  await board.press("Control+z");
  expect(await get(board, "d")).toEqual(changed);
  await board.press("Control+z");
  expect(await step()).toEqual({ source: longer, look: "board" });
  await board.press("Control+z");
  expect(await get(board, "d")).toEqual(diagram("d", 200, 200, FLOW, { look: "board" }));
});

test("A style line wins: the box is red in every look", async ({ board }) => {
  await open(board, [diagram("d", 200, 200, `${FLOW}\n  style A fill:#ff0000`)]);
  await board.press("Control+a");
  for (const [name, other] of [["Plain", "#ffffff"], ["Board", BLUE], ["Mermaid", INDIGO]] as const) {
    await look(board, name).click();
    await expect(look(board, name)).toHaveAttribute("aria-pressed", "true");
    await expect.poll(() => painted(board, "d", other)).toBeGreaterThan(500);
    expect(await painted(board, "d", "#ff0000"), name).toBeGreaterThan(500);
  }
});

test("A colour of a Sankey node: the source's colour stays, the others are the look's", async ({ board }) => {
  const source = `---
config:
  sankey:
    nodeColors:
      b: '#ff0000'
---
sankey-beta
a,b,10
a,c,10`;
  await open(board, [diagram("d", 200, 200, source, { look: "board", h: 300 })]);
  const svg = (await exported(board, "SVG")).toString();
  for (const color of ["#74c0fc", "#ff0000", "#ffc078"]) expect(svg).toContain(color);
  expect(svg).not.toContain("#8ce99a");
  expect(svg).not.toMatch(/#4e79a7/i);
});

test("A diagram exported in its look: the light blue is in the SVG and in the PNG", async ({ board, page }) => {
  await open(board, [diagram("d", 200, 200, FLOW, { look: "board" })]);
  expect((await exported(board, "SVG")).toString()).toMatch(/#d0ebff/i);
  const png = await exported(board, "PNG");
  const blue = await page.evaluate(async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const c = document.createElement("canvas");
    [c.width, c.height] = [image.width, image.height];
    const pen = c.getContext("2d")!;
    pen.drawImage(image, 0, 0);
    const d = pen.getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i] === 0xd0 && d[i + 1] === 0xeb && d[i + 2] === 0xff) n++;
    return n;
  }, png.toString("base64"));
  expect(blue).toBeGreaterThan(1000);
});

const TYPES = {
  flowchart: "flowchart LR\n  subgraph one [Shop]\n    A[Start] -->|yes| B{End}\n  end",
  pie: 'pie showData\n  title Time\n  "Code" : 42\n  "Review" : 20\n  "Docs" : 18\n  "Talk" : 12\n  "Rest" : 8',
  gantt: "gantt\n  title Plan\n  dateFormat YYYY-MM-DD\n  section Design\n  Research :done, a, 2026-01-05, 6d\n  Prototype :active, b, after a, 6d\n  section Build\n  Backend :c, after a, 10d\n  Frontend :crit, d, after b, 8d",
  git: 'gitGraph\n  commit id: "one"\n  branch develop\n  commit id: "two"\n  checkout main\n  merge develop tag: "v1"',
  c4: 'C4Container\n  title Shop\n  Person(c, "Customer", "Buys")\n  System_Boundary(s, "Shop") {\n    Container(web, "Web", "Svelte", "The shop")\n    Component(k, "Checkout", "Module", "Pays")\n  }\n  System_Ext(pay, "Payment", "Money")\n  Rel(c, web, "Uses", "HTTPS")',
};
test("Text that can be read: every text of five types has a contrast of 4.5 to 1 in Board and Mermaid", async ({ board, browser }) => {
  const types = Object.values(TYPES);
  await open(board, ["board", "mermaid"].flatMap((look, i) => types.map((source, k) => diagram(`${look}${k}`, 1300 * k, 900 * i, source, { look, w: 1200, h: 800 }))));
  const svg = (await exported(board, "SVG")).toString();
  // A page of its own, without the content policy of malzeit's.
  const page = await browser.newPage();
  await page.setContent(`<body style="margin:0;background:#fff">${svg}`);
  const texts = await page.evaluate(async () => {
    const outer = document.querySelector("svg")!;
    const all = outer.getBoundingClientRect();
    // The drawing without its texts, to read what is behind them.
    const bare = outer.cloneNode(true) as SVGSVGElement;
    for (const t of bare.querySelectorAll("text")) t.setAttribute("visibility", "hidden");
    const image = new Image();
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(bare))}`;
    await image.decode();
    const c = document.createElement("canvas");
    [c.width, c.height] = [all.width, all.height];
    const pen = c.getContext("2d")!;
    pen.fillStyle = "#fff";
    pen.fillRect(0, 0, c.width, c.height);
    pen.drawImage(image, 0, 0, c.width, c.height);
    const light = (rgb: number[]) =>
      rgb
        .slice(0, 3)
        .map((v) => v / 255)
        .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
        .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
    return [...outer.querySelectorAll("text")].flatMap((t) => {
      const words = t.textContent!.trim();
      if (!words) return [];
      const at = t.getBoundingClientRect();
      const ink = light(getComputedStyle(t.querySelector("tspan") ?? t).fill.match(/[\d.]+/g)!.map(Number));
      const paper = light([...pen.getImageData(at.x + at.width / 2 - all.x, at.y + at.height / 2 - all.y, 1, 1).data]);
      return [{ words, contrast: (Math.max(ink, paper) + 0.05) / (Math.min(ink, paper) + 0.05) }];
    });
  });
  await page.close();
  expect(texts.length).toBeGreaterThan(60);
  expect(texts.filter((t) => t.contrast < 4.5)).toEqual([]);
});

test("The look of a diagram goes along: with its size, and only the look", async ({ board }) => {
  const other = "flowchart LR\n  X --> Y --> Z";
  await open(board, [diagram("a", 100, 150, FLOW, { look: "mermaid" }), diagram("b", 100, 400, other, { look: "board" })]);
  await pick(board, "a");
  expect(await board.selection()).toEqual(["a"]);
  await board.press("Control+Shift+c");
  await pick(board, "b");
  expect(await board.selection()).toEqual(["b"]);
  await board.press("Control+Shift+v");
  await expect.poll(async () => (await get(board, "b")).look).toBe("mermaid");
  const b = await get(board, "b");
  expect(b).toMatchObject({ x: 100, y: 400, source: other });
  await look(board, "Board").click();
  await expect.poll(async () => (await get(board, "b")).look).toBe("board");
  await look(board, "Mermaid").click();
  await expect.poll(async () => (await get(board, "b")).look).toBe("mermaid");
  const again = await get(board, "b");
  expect([again.w, again.h]).toEqual([expect.closeTo(b.w, 1), expect.closeTo(b.h, 1)]);
});

test("Colours of the look: shapes have the look's blue, and the style line its own fill", async ({ board }) => {
  await open(board, [diagram("d", 100, 200, `${FLOW}\n  style B fill:#ffd8a8`, { look: "board" })]);
  await board.press("Control+a");
  await board.inspector().getByRole("button", { name: "Convert to shapes" }).click();
  await expect.poll(async () => (await board.objects()).length).toBe(4);
  const shapes = (await board.objects()).filter((o) => o.type === "shape");
  expect(shapes).toEqual([expect.objectContaining({ text: "Start", fill: BLUE, color: "#1971c2" }), expect.objectContaining({ text: "End", fill: "#ffd8a8", color: "#1971c2" })]);
  await expect(board.page.getByRole("alert")).toHaveCount(0);
});

test("Subgraphs of a look: the message says that their colours were left out", async ({ board }) => {
  await open(board, [diagram("d", 100, 200, "flowchart LR\n  subgraph s [Shop]\n    A --> B\n  end", { look: "board" })]);
  await board.press("Control+a");
  await board.inspector().getByRole("button", { name: "Convert to shapes" }).click();
  await expect(board.page.getByRole("alert")).toContainText("colours of subgraphs");
});

test("Save and open looks: each diagram has its look and size again", async ({ board }) => {
  const objects = [diagram("a", 100, 100, FLOW, { look: "board" }), diagram("b", 100, 250, FLOW, { look: "mermaid" }), diagram("c", 100, 400)];
  await open(board, objects);
  const { data } = await save(board);
  expect(data.objects).toEqual(objects);
  await board.menu("New board");
  await board.page.getByRole("dialog").getByRole("button", { name: /new board/i }).click();
  await expect.poll(async () => (await board.objects()).length).toBe(0);
  await openFile(board, "again.malzeit", JSON.stringify(data));
  await expect.poll(() => board.objects()).toEqual(objects);
});

test("A mind map in Board without colours; No Off outside Plain: by branch, and Off only in Plain", async ({ board }) => {
  const map = new MindmapPage(board);
  await map.insert(TRIP.replace("Food", "[Food]"));
  await expect(map.colourBy("By branch")).toHaveAttribute("aria-pressed", "true");
  await expect(map.colourBy("Off")).toHaveCount(0);
  const { id } = (await board.objects())[0];
  await expect(map.colour("Food")).toContainText("#a5d8ff");
  for (const color of ["#a5d8ff", "#b2f2bb"]) expect(await painted(board, id, color)).toBeGreaterThan(100);
  await look(board, "Plain").click();
  await expect(map.colourBy("Off")).toHaveAttribute("aria-pressed", "true");
  await expect.poll(() => painted(board, id, "#a5d8ff")).toBe(0);
});

test("Colours in the look Mermaid: a picked colour is the outline, and the inside stays light", async ({ board }) => {
  const map = new MindmapPage(board);
  await map.insert(front(BY_DEPTH, TRIP));
  await look(board, "Mermaid").click();
  await expect(map.colour("Level 1")).toContainText("#2dd4bf");
  const { id } = (await board.objects())[0];
  await expect.poll(() => painted(board, id, "#2dd4bf")).toBeGreaterThan(50);
  await map.tryColours("Level 1", ["#7048e8"]);
  // The outline, and 16% of it on white inside.
  await expect.poll(() => painted(board, id, "#7048e8")).toBeGreaterThan(50);
  expect(await painted(board, id, "#e8e2fb")).toBeGreaterThan(500);
});
