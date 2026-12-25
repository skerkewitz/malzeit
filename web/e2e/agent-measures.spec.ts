// How good the sizes are that the coding agent's tool estimates without the fonts (room-agent spec, "How large a text
// is"): it reads the board, and the app measures the same objects.
import { type Changed, test } from "./agent";
import { expect } from "./room";

interface Read {
  objects: { id: string; goes_by?: string; estimate?: { w?: number; h?: number; textSize?: number } }[];
}

const PLAIN = ["Quarterly plan", "Browser", "In stock?", "The server orders the changes; the last value of a property wins.", "https://example.com/api/v1/orders?id=17", "Grüße aus Łódź und Zürich", "AVATAR TYPE", "fill in 10 of 1,234 € → done"];
const MARKED = "# Release\n\nSee **bold words**, *slanted ones*, `code()` and [the plan](https://example.com).\n\n- [x] arrows and their heads\n- [ ] ask *Tom*\n  1. first\n\n| Who | What |\n|---|--:|\n| Tom | Everything |";
const CODE = "Before\n```java\nclass Order {\n    String name = \"with a long value that does not fit\";\n}\n```";
const PARAGRAPH = "The server orders all changes and keeps the board in its memory, until it stops or everybody has been gone for a day. ".repeat(2).trim();
const FONTS = ["sans", "serif", "mono", "hand"];

/** What `list` has, by the share it is off: the mean, and the most. */
const summed = (list: number[]) => `mean ${((100 * list.reduce((a, b) => a + b, 0)) / list.length).toFixed(2)}%, most ${(100 * Math.max(...list)).toFixed(2)}%`;

test("The estimate and the app: the width and height of texts in every font, at several sizes, formatted, with code and with a width", async ({ people, agent }) => {
  const stefan = await people.open("Stefan");
  await agent.join(await stefan.share());
  const texts = FONTS.flatMap((font) =>
    [16, 24, 64].flatMap((size) => [
      ...PLAIN.map((text) => ({ text, size, font })),
      ...[MARKED, CODE].map((text) => ({ text, size, font, markdown: true })),
      ...[PARAGRAPH, MARKED, CODE].map((text) => ({ text, size, font, markdown: true, w: 17 * size })),
      { text: "SECTION TITLE", size, font, weight: "semibold", letterSpacing: 0.12 },
      { text: MARKED, size, font, weight: "medium", letterSpacing: 0.05, markdown: true, w: 17 * size },
    ]),
  );
  const { added } = await agent.run<Changed>(["change", "-", "--no-warnings"], texts.map((t, i) => ({ add: { id: `t${i}`, type: "text", x: 0, y: 200 * i, ...t } })));
  await expect.poll(async () => (await stefan.objects()).length).toBe(texts.length);
  const { objects } = await agent.run<Read>(["read"]);
  const [widths, heights]: number[][] = [[], []];
  for (const [i, given] of texts.entries()) {
    const real = (await stefan.textSize(added[`t${i}`]))!;
    const { w, h } = objects.find((o) => o.goes_by === `t${i}`)!.estimate!;
    if ("w" in given) heights.push(Math.abs(h! - real.h) / real.h);
    else {
      widths.push(Math.abs(w! - real.w) / real.w);
      expect(h, given.text).toBeCloseTo(real.h, 0);
    }
  }
  console.log(`estimate: width of ${widths.length} texts ${summed(widths)}; height of ${heights.length} that wrap ${summed(heights)}`);
  // The tool leaves out what it would warn of when it is within 5% of a width (ERROR in advice.py). Chromium on Linux
  // sets each letter on whole pixels, which alone is up to 4% at size 16; capitals that stand closer, as in AVATAR,
  // are the most it is off.
  expect(widths.filter((e) => e > 0.05).length / widths.length).toBeLessThan(0.1);
  expect(Math.max(...widths)).toBeLessThan(0.08);
  expect(widths.reduce((a, b) => a + b) / widths.length).toBeLessThan(0.025);
  // A line more or less, now and then.
  expect(heights.reduce((a, b) => a + b) / heights.length).toBeLessThan(0.04);
  expect(Math.max(...heights)).toBeLessThan(0.15);
});

test("Text shrunk in a shape and a note: read tells about the size the app sets it at, and nothing where it fits", async ({ people, agent }) => {
  const stefan = await people.open("Stefan");
  await agent.join(await stefan.share());
  const kinds = ["rect", "ellipse", "diamond", "cylinder", "cloud", "person", "hexagon", "double-circle"];
  const shapes = kinds.flatMap((shape, k) => FONTS.map((font, f) => ({ type: "shape", shape, x: 300 * k, y: 200 * f, w: 200, h: 120, text: "The last value of a property wins", font })));
  const notes = FONTS.flatMap((font, f) => [PARAGRAPH, MARKED, CODE].map((text, k) => ({ type: "note", x: 300 * k, y: 1000 + 300 * f, w: 240, h: 240, text, font, markdown: k > 0 })));
  const all: Record<string, unknown>[] = [...shapes, ...notes, { type: "shape", shape: "rect", x: 0, y: 2500, w: 200, h: 100, text: "Browser" }];
  const { added } = await agent.run<Changed>(["change", "-", "--no-warnings"], all.map((o, i) => ({ add: { id: `o${i}`, ...o } })));
  await expect.poll(async () => (await stefan.objects()).length).toBe(all.length);
  const { objects } = await agent.run<Read>(["read"]);
  const estimates = new Map(objects.map((o) => [o.goes_by, o.estimate]));
  expect(estimates.get(`o${all.length - 1}`)).toBeUndefined();
  const off: number[] = [];
  for (const [i, o] of all.entries()) {
    const { size } = (await stefan.textSize(added[`o${i}`]))!;
    const estimated = estimates.get(`o${i}`)?.textSize ?? (o.type === "note" ? 32 : 24);
    off.push(Math.abs(estimated - size) / size);
  }
  console.log(`estimate: size of ${off.length} texts in shapes and notes ${summed(off)}`);
  expect(off.reduce((a, b) => a + b) / off.length).toBeLessThan(0.03);
  // A word that just fits a line, or just not, moves the size by a step.
  expect(Math.max(...off)).toBeLessThan(0.2);
});

test("Try a change: the sizes and warnings come, and Stefan's board stays as it is", async ({ people, agent }) => {
  const stefan = await people.open("Stefan");
  await agent.join(await stefan.share());
  const list = [
    { add: { id: "title", type: "text", x: 0, y: 0, text: "Quarterly plan", size: 36 } },
    { add: { id: "box", type: "shape", shape: "rect", x: 100, y: 10, w: 300, h: 100 } },
  ];
  const tried = await agent.run<{ changed_nothing: boolean; estimates: Record<string, { w: number; h: number }>; warnings: string[] }>(["change", "-", "--try"], list);
  expect(tried).toMatchObject({ changed_nothing: true, estimates: { title: { h: 45 } }, warnings: [expect.stringContaining('"title" and "box" partly cover each other')] });
  list[1].add.x = Math.ceil(tried.estimates.title.w) + 60;
  const { added, warnings } = await agent.run<Changed & { warnings: string[] }>(["change", "-"], list);
  expect(warnings).toEqual([]);
  // Only the second list came: what was tried added nothing.
  await expect.poll(async () => (await stefan.ids()).sort()).toEqual([added.title, added.box].sort());
  expect(Math.abs((await stefan.textSize(added.title))!.w - tried.estimates.title.w) / tried.estimates.title.w).toBeLessThan(0.02);
});
