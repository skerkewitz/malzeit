// Shadows of shapes and images: the object-shadows spec, "Shadows in the inspector", and what the other specs say of them. The rules
// without a browser are in tests/shadow.test.ts, and people in a room in shadows-room.spec.ts.
import { readFile } from "node:fs/promises";
import { openFile, save } from "./files";
import { type Board, type BoardObject, expect, test } from "./fixtures";
import { pastePicture } from "./pictures";

const BLUE = "#a5d8ff";
/** A shape in the box from (300, 300) to (500, 400). */
const shape = (more: object = {}) => ({ id: "s", type: "shape", shape: "rect", x: 300, y: 300, w: 200, h: 100, color: "#1e1e1e", width: 2, fill: BLUE, ...more });
const wide = { x: 0, y: 40, blur: 5, color: "#000000" };

/** A picture 400 wide with its middle at (700, 350), and what it is on the board. */
async function picture(board: Board, x = 700, y = 350): Promise<BoardObject> {
  await pastePicture(board, "screenshot", 400, 300, x, y);
  await expect.poll(async () => (await board.objects()).length).toBe(1);
  return (await board.objects())[0];
}

async function open(board: Board, ...objects: object[]): Promise<void> {
  await openFile(board, "b.malzeit", JSON.stringify({ malzeit: 20, objects }));
  await expect.poll(async () => (await board.objects()).length).toBe(objects.length);
  await board.press("v");
}

/** Where the board's (x, y) is on the page. */
async function at(board: Board, x: number, y: number): Promise<[number, number]> {
  const view = await board.view();
  return [(x - view.x) * view.zoom, (y - view.y) * view.zoom];
}
const click = async (board: Board, x: number, y: number) => board.click(...(await at(board, x, y)));
const get = async (board: Board, id = "s") => (await board.objects()).find((o) => o.id === id) as BoardObject | undefined;
const drag = async (board: Board, ...points: [number, number][]) => board.drag(await Promise.all(points.map((p) => at(board, ...p))));
const pick = (board: Board, name: string) => board.inspector().getByRole("button", { name, exact: true }).click();
const field = (board: Board, name: string) => board.inspector().getByRole("spinbutton", { name, exact: true });
async function type(board: Board, name: string, value: string): Promise<void> {
  await field(board, name).fill(value);
  await board.page.keyboard.press("Enter");
}

/** How bright the scene is at places of the board, from 0 to 255, on white and without the selection border. */
async function light(board: Board, ...places: [number, number][]): Promise<number[]> {
  await board.frame();
  const points = await Promise.all(places.map(([x, y]) => at(board, x, y)));
  return board.page.evaluate((points) => {
    const canvas = document.querySelector<HTMLCanvasElement>(".board canvas")!;
    const dpr = canvas.width / canvas.clientWidth;
    const c = canvas.getContext("2d")!;
    return points.map(([x, y]) => {
      const [r, g, b, a] = c.getImageData(Math.floor(x * dpr), Math.floor(y * dpr), 1, 1).data;
      return ((r + g + b) / 3) * (a / 255) + 255 - a;
    });
  }, points);
}

test("Raise a button: darker below it than above it, in one step", async ({ board }) => {
  await open(board, shape());
  await click(board, 330, 330);
  await expect(board.quickBar().getByRole("button", { name: "Raised shadow" })).toHaveCount(0);
  await pick(board, "Raised shadow");
  expect(await get(board)).toEqual(shape({ shadow: "raised" }));
  const [above, below, far] = await light(board, [400, 293], [400, 407], [400, 440]);
  expect(below).toBeLessThan(above - 15);
  expect([above > 235, far]).toEqual([true, 255]);
  await board.press("Control+z");
  expect(await get(board)).toEqual(shape());
});

test("Sink a display: darker inside along its upper edge only", async ({ board }) => {
  await open(board, shape({ outline: "none" }));
  const [plain] = await light(board, [400, 350]);
  await click(board, 330, 330);
  await pick(board, "Sunken shadow");
  const [top, middle, bottom, above] = await light(board, [400, 302], [400, 350], [400, 398], [400, 290]);
  expect(top).toBeLessThan(plain - 20);
  expect([middle, above]).toEqual([plain, 255]);
  expect(bottom).toBeGreaterThan(plain - 8);
});

test("A screenshot with a shadow; Not from an image: around its box, and the next shape has none", async ({ board }) => {
  const { x, y, w, h } = (await picture(board, 400, 400)) as unknown as { x: number; y: number; w: number; h: number };
  await pick(board, "Raised shadow");
  expect((await board.objects())[0]).toMatchObject({ shadow: "raised" });
  const [above, below] = await light(board, [x + w / 2, y - 7], [x + w / 2, y + h + 7]);
  expect(below).toBeLessThan(above - 15);
  await board.chooseShape("Rectangle");
  await drag(board, [x + w + 60, y], [x + w + 160, y + 80]);
  expect((await board.objects()).at(-1)).not.toHaveProperty("shadow");
});

test("Custom from Sunken; The settings of a custom shadow: they come with Custom, also when all sections were collapsed", async ({ board }) => {
  await open(board, shape({ shadow: "sunken" }));
  await click(board, 330, 330);
  await expect(field(board, "Shadow blur")).toHaveCount(0);
  await pick(board, "Collapse all");
  await pick(board, "Custom shadow");
  const inside = { x: 0, y: 3, blur: 4, color: "#00000033", inside: true };
  expect(await get(board)).toEqual(shape({ shadow: inside }));
  for (const [name, value] of [["Shadow to the right", "0"], ["Shadow down", "3"], ["Shadow blur", "4"]]) await expect(field(board, name)).toHaveValue(value);
  await expect(board.inspector().getByRole("button", { name: "Shadow inside" })).toHaveAttribute("aria-pressed", "true");
  await type(board, "Shadow to the right", "-6");
  await pick(board, "Shadow outside");
  expect(await get(board)).toEqual(shape({ shadow: { x: -6, y: 3, blur: 4, color: "#00000033" } }));
});

test("A coloured glow: as wide on every side, and its colour keeps the opacity", async ({ board }) => {
  await open(board, shape({ shadow: { x: 9, y: 6, blur: 7, color: "#000000cc" } }));
  await click(board, 330, 330);
  await type(board, "Shadow to the right", "0");
  await type(board, "Shadow down", "0");
  await pick(board, "Blue shadow");
  expect(await get(board)).toEqual(shape({ shadow: { x: 0, y: 0, blur: 7, color: "#1971c2cc" } }));
  const sides = await light(board, [400, 293], [400, 406.9], [293, 350], [506.9, 350]);
  expect(Math.max(...sides) - Math.min(...sides)).toBeLessThan(8);
  expect(Math.max(...sides)).toBeLessThan(240);
});

test("Shadows that differ: a blur past the limit goes to the custom one alone", async ({ board }) => {
  await open(board, shape({ shadow: "raised" }), shape({ id: "o", x: 600, shadow: wide }));
  await board.press("Control+a");
  for (const name of ["No shadow", "Raised shadow", "Sunken shadow", "Custom shadow"]) await expect(board.inspector().getByRole("button", { name })).toHaveAttribute("aria-pressed", "false");
  await type(board, "Shadow blur", "20");
  expect([await get(board), await get(board, "o")]).toEqual([shape({ shadow: "raised" }), shape({ id: "o", x: 600, shadow: { ...wide, blur: 20 } })]);
  await type(board, "Shadow blur", "900");
  await expect(field(board, "Shadow blur")).toHaveValue("100");
});

test("A shadow without a fill; Take the fill away: the setting stays and shows again with a fill", async ({ board }) => {
  await open(board, shape({ shadow: wide }));
  await click(board, 330, 330);
  const says = board.inspector().getByText("Shows once the shape has a fill");
  await expect(says).toHaveCount(0);
  await pick(board, "No fill");
  await expect(says).toBeVisible();
  expect(await get(board)).toMatchObject({ shadow: wide });
  expect(await light(board, [400, 420])).toEqual([255]);
  await board.style("Light blue").click();
  expect((await light(board, [400, 420]))[0]).toBeLessThan(20);
});

test("An open arc: only its line is drawn", async ({ board }) => {
  await open(board, shape({ shape: "arc", h: 200, shadow: wide, fill: undefined }));
  expect(await light(board, [400, 340], [400, 420])).toEqual([255, 255]);
});

test("Turn a raised shape: by 180°, and the shadow stays below", async ({ board }) => {
  await open(board, shape({ angle: 180, shadow: wide }));
  const [above, below] = await light(board, [400, 280], [400, 420]);
  expect([above, below < 20]).toEqual([255, true]);
});

test("A pane of glass: a see-through fill looks the same with the shadow around it", async ({ board }) => {
  const glass = shape({ fill: "#a5d8ff80", outline: "none" });
  await open(board, glass);
  const inside: [number, number][] = [[400, 350], [400, 396], [304, 396]];
  const before = await light(board, ...inside);
  await click(board, 400, 350);
  await pick(board, "Raised shadow");
  // The light edge of Raised lies on the pane, at its top.
  expect(await light(board, ...inside)).toEqual(before);
  expect((await light(board, [400, 407]))[0]).toBeLessThan(235);
});

test("the shadow of a curve that runs out of the box of its polygon is whole", { tag: "@regression" }, async ({ board }) => {
  // The upper side bulges far above the box, which begins at 300.
  const curved = shape({ shape: "polygon", h: 200, outline: "none", corners: [[0, 0], [1, 0], [0.5, 1]], smooth: [0, 1, 2] });
  await open(board, { ...curved, shadow: { x: 0, y: -8, blur: 0, color: "#000000" } });
  const column = Array.from({ length: 100 }, (_, i): [number, number] => [400, 200 + i]);
  const seen = await light(board, ...column);
  const top = seen.findIndex((v) => v < 250);
  // The curve reaches higher than the box, and the shadow by 8 more.
  const fill = seen.findIndex((v) => v > 150 && v < 250);
  expect(200 + fill).toBeLessThan(298);
  expect(fill - top).toBeGreaterThanOrEqual(7);
  expect(seen[top + 3]).toBeLessThan(20);
});

test("a gradient to a see-through colour looks the same with the shadow around it, also while it is faded", { tag: "@regression" }, async ({ board }) => {
  const glass = shape({ outline: "none", gradient: { kind: "linear", from: [0.5, 0], to: [0.5, 1], stops: [[1, "#a5d8ff20"]] } });
  await open(board, glass, { ...glass, id: "o", x: 600, shadow: wide }, { ...glass, id: "p", y: 600, opacity: 0.5 }, { ...glass, id: "q", x: 600, y: 600, opacity: 0.5, shadow: wide });
  for (const y of [300, 600]) {
    const down = [5, 50, 95];
    const [plain, shaded] = [await light(board, ...down.map((d): [number, number] => [400, y + d])), await light(board, ...down.map((d): [number, number] => [700, y + d]))];
    // A gradient is dithered, so two places can differ by one step.
    plain.forEach((v, i) => expect(Math.abs(shaded[i] - v)).toBeLessThanOrEqual(1));
  }
  const [full, half] = await light(board, [700, 420], [700, 720]);
  expect(full).toBeLessThan(20);
  expect(Math.abs(half - (255 + full) / 2)).toBeLessThan(4);
});

test("Fade a raised shape: the shadow is half as dark, and the fill as without one", async ({ board }) => {
  await open(board, shape({ outline: "none", opacity: 0.5 }), shape({ id: "o", x: 600, outline: "none", shadow: wide }));
  const [plain] = await light(board, [400, 380]);
  await click(board, 700, 350);
  const opacity = board.inspector().getByRole("spinbutton", { name: "Opacity in percent" });
  const [full] = await light(board, [700, 420]);
  await opacity.fill("50");
  await board.page.keyboard.press("Enter");
  expect(await get(board, "o")).toMatchObject({ opacity: 0.5, shadow: wide });
  const [half, fill] = await light(board, [700, 420], [700, 380]);
  expect(full).toBeLessThan(20);
  expect(Math.abs(half - (255 + full) / 2)).toBeLessThan(4);
  expect(Math.abs(fill - plain)).toBeLessThan(2);
});

test("Scale a glow: the offset and the blur grow with the shape", async ({ board }) => {
  await open(board, shape({ shadow: wide }));
  await click(board, 330, 330);
  await board.quickBar().getByRole("button", { name: "More", exact: true }).click();
  await board.page.getByRole("menuitem", { name: "Scale…", exact: true }).click();
  await expect(board.page.getByRole("dialog", { name: "Scale", exact: true }).getByLabel("Percent")).toBeFocused();
  await board.page.keyboard.type("200");
  await board.page.keyboard.press("Enter");
  await expect.poll(() => get(board)).toMatchObject({ w: 400, h: 200, shadow: { ...wide, y: 80, blur: 10 } });
});

test("Click on the shadow: it selects nothing, and the selection border goes by the shape", async ({ board }) => {
  await open(board, shape({ shadow: wide }));
  await click(board, 400, 425);
  expect(await board.selection()).toEqual([]);
  await click(board, 400, 350);
  expect(await board.selection()).toEqual(["s"]);
  const { y2 } = (await board.selectionBox())!;
  expect(y2).toBeLessThan((await at(board, 0, 412))[1]);
});

test("Zoom in on a raised shape: once the zoom rests, the shadow is as one made there", async ({ board }) => {
  await open(board, shape({ shadow: "raised" }));
  const zoom = async (steps: number) => {
    await board.page.mouse.move(...(await at(board, 400, 400)));
    for (let i = 0; i < Math.abs(steps); i++) await board.page.mouse.wheel(0, steps > 0 ? -100 : 100);
    await board.frame();
  };
  const edge = () => light(board, ...Array.from({ length: 60 }, (_, i): [number, number] => [400, 396 + i * 0.25]));
  const differs = (a: number[], b: number[]) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));
  await zoom(12);
  expect((await board.view()).zoom).toBeGreaterThan(2);
  // Another shadow and back makes a new picture at this zoom.
  await click(board, 400, 390);
  await pick(board, "Sunken shadow");
  await pick(board, "Raised shadow");
  let fresh = await edge();
  await expect.poll(async () => { const last = fresh; fresh = await edge(); return differs(last, fresh); }).toBe(0);
  await zoom(-12);
  await zoom(12);
  await expect.poll(async () => differs(await edge(), fresh)).toBeLessThan(3);
});

test("The next shape is raised: with the last shadow picked for a shape", async ({ board }) => {
  await open(board, shape());
  await click(board, 330, 330);
  await pick(board, "Raised shadow");
  await board.chooseShape("Ellipse");
  await expect(board.inspector().getByRole("button", { name: "Raised shadow" })).toHaveAttribute("aria-pressed", "true");
  await drag(board, [600, 300], [700, 400]);
  expect((await board.objects()).at(-1)).toMatchObject({ shape: "ellipse", shadow: "raised" });
});

test("From a button to a screenshot: the shadow goes along with the style", async ({ board }) => {
  const shot = await picture(board);
  await board.chooseShape("Rectangle");
  await pick(board, "Raised shadow");
  await drag(board, [200, 300], [300, 380]);
  await board.press("v");
  await click(board, 200, 340);
  await board.press("Control+Shift+c");
  await click(board, 700, 350);
  await board.press("Control+Shift+v");
  expect(await get(board, shot.id)).toEqual({ ...shot, shadow: "raised" });
});

test("Save and open shadows: all kinds come back", async ({ board }) => {
  await picture(board);
  await pick(board, "Sunken shadow");
  await board.chooseShape("Rectangle");
  await pick(board, "Raised shadow");
  await drag(board, [200, 300], [300, 380]);
  await pick(board, "Custom shadow");
  await drag(board, [200, 450], [300, 530]);
  const objects = await board.objects();
  expect(objects.map((o) => o.shadow)).toEqual(["sunken", "raised", { x: 0, y: 6, blur: 7, color: "#0000003d" }]);
  const { data } = await save(board);
  expect(data).toMatchObject({ malzeit: 20 });
  await openFile(board, "again.malzeit", JSON.stringify(data));
  expect(await board.objects()).toEqual(objects);
});

test("Shadows in an SVG: it holds the shadow, and looks as the board does", async ({ board }) => {
  await open(board, shape({ angle: 90, shadow: wide }), shape({ id: "o", x: 600, outline: "none", shadow: "sunken" }));
  // The first one is turned about (400, 350), and lies from (350, 250) to (450, 450).
  const places: [number, number][] = [[400, 470], [400, 240], [340, 400], [700, 302], [700, 398], [700, 304]];
  const seen = await light(board, ...places);
  await board.press("Control+a");
  await board.press("Control+Shift+E");
  const button = board.page.getByRole("dialog", { name: "Export" }).getByRole("button", { name: "Download SVG" });
  const [file] = await Promise.all([board.page.waitForEvent("download"), button.click()]);
  const svg = (await readFile((await file.path())!)).toString();
  const [x, y, , h] = /viewBox="([^"]+)"/.exec(svg)![1].split(" ").map(Number);
  // 40 down, three times the blur of 5, and the margin of 24.
  expect(y + h).toBeCloseTo(450 + 40 + 15 + 24, 0);
  const drawn = await board.page.evaluate(
    async ([text, places]) => {
      const image = new Image();
      image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(text)}`;
      await image.decode();
      const canvas = document.createElement("canvas");
      [canvas.width, canvas.height] = [image.width, image.height];
      const c = canvas.getContext("2d")!;
      c.fillStyle = "#fff";
      c.fillRect(0, 0, canvas.width, canvas.height);
      c.drawImage(image, 0, 0);
      return places.map(([x, y]) => [...c.getImageData(Math.floor(x), Math.floor(y), 1, 1).data.slice(0, 3)].reduce((a, b) => a + b) / 3);
    },
    [svg, places.map(([px, py]) => [px - x, py - y])] as const,
  );
  drawn.forEach((v, i) => expect(Math.abs(v - seen[i])).toBeLessThan(6));
  expect(seen[0]).toBeLessThan(20);
});

test("A raised shape on the map: nothing black around it", async ({ board }) => {
  await open(board, shape({ outline: "none", shadow: { ...wide, blur: 0 } }));
  await board.press("w");
  const map = board.page.locator(".overview canvas");
  const pixels = () =>
    map.evaluate((el) => {
      const canvas = el as HTMLCanvasElement;
      const { data } = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height);
      const count = { blue: 0, black: 0 };
      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] < 200) continue;
        if (data[i + 2] - data[i] > 60) count.blue++;
        else if (data[i + 2] < 40) count.black++;
      }
      return count;
    });
  await expect.poll(async () => (await pixels()).blue).toBeGreaterThan(50);
  expect((await pixels()).black).toBe(0);
});
