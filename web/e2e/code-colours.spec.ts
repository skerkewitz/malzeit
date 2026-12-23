// Code blocks in colours (formatted-text spec, "Colours in a code block"). The board's hook says what
// each run of code is, since the tests read no glyphs (web/CLAUDE.md); the background is read from the
// pixels, and tests/code-colors.test.ts measures the contrast.
import { CODE_COLORS, CODE_PAPER } from "../src/engine/codeColors";
import { FORMAT_VERSION } from "../src/engine/format";
import { Board, expect, test } from "./fixtures";
import { openFile } from "./files";

interface Placed {
  layout: { lines: { runs: { text: string; ink?: string }[] }[]; panels: { top: number; w: number; coloured?: true }[] };
  x: number;
  top: number;
}

const formatted = (board: Board, id: string) =>
  board.page.evaluate((id) => (window as unknown as { malzeit: { formattedText(id: string): Placed } }).malzeit.formattedText(id), id);

const note = (id: string, x: number, text: string, color = "#ffec99") => ({ id, type: "note", x, y: 200, w: 300, h: 200, text, color, markdown: true });

const open = (board: Board, objects: object[]) => openFile(board, "code.malzeit", JSON.stringify({ malzeit: FORMAT_VERSION, objects }));

/** What the runs of the code in object `id` are, their blanks at the ends left out. */
async function inks(board: Board, id: string): Promise<(string | undefined)[][]> {
  const { layout } = await formatted(board, id);
  return layout.lines.flatMap((l) => l.runs.map((r) => [r.text.trim(), r.ink]));
}

/** The colour of the background of the code in `id`, just inside its top right corner on the page. */
async function paper(board: Board, id: string): Promise<string> {
  const { layout, x, top } = await formatted(board, id);
  const view = await board.view();
  return board.colorAt((x + layout.panels[0].w - 3 - view.x) * view.zoom, (top + layout.panels[0].top + 3 - view.y) * view.zoom, 0);
}

/** How many pixels of the board have exactly `color`. */
const pixels = (board: Board, color: string) =>
  board.page.evaluate((color) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
    let n = 0;
    for (const c of document.querySelectorAll("canvas")) {
      if (!c.width || !c.height) continue;
      const d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
      for (let i = 0; i < d.length; i += 4) if (d[i] === r && d[i + 1] === g && d[i + 2] === b && d[i + 3] === 255) n++;
    }
    return n;
  }, color);

test("Gosu in colours: its own words, a text and a comment", async ({ board }) => {
  await open(board, [{ id: "t", type: "text", x: 100, y: 200, size: 24, color: "#1e1e1e", markdown: true, text: '```gosu\nproperty get Name() : String { return "x" } // y\n```' }]);
  expect(await inks(board, "t")).toEqual([["property get", "keyword"], ["Name() : String {", "plain"], ["return", "keyword"], ['"x"', "text"], ["}", "plain"], ["// y", "comment"]]);
  for (const ink of ["keyword", "text", "comment"] as const) expect(await pixels(board, CODE_COLORS[ink]), ink).toBeGreaterThan(5);
});

test("Each language has colours: more than one in each", async ({ board }) => {
  const code = { java: "return 1;", sql: "select 'a' from b", json: '{"a": true}', js: "const a = 1", ts: "let a: string = `b`" };
  await open(board, Object.entries(code).map(([name, line], i) => ({ id: name, type: "text", x: 100, y: 150 + 80 * i, size: 24, color: "#1e1e1e", markdown: true, text: `\`\`\`${name}\n${line}\n\`\`\`` })));
  for (const name of Object.keys(code)) {
    const found = new Set((await inks(board, name)).map(([, ink]) => ink).filter((ink) => ink !== "plain"));
    expect(found.size, name).toBeGreaterThan(1);
  }
});

test("An unknown language: the text's colour on the faint background", async ({ board }) => {
  await open(board, [note("n", 200, "```sh\nif true\n```")]);
  expect(await inks(board, "n")).toEqual([["if true", undefined]]);
  expect((await formatted(board, "n")).layout.panels[0].coloured).toBeUndefined();
  expect(await paper(board, "n")).not.toBe(CODE_PAPER);
  expect(await pixels(board, CODE_COLORS.keyword)).toBe(0);
});

test("Colours on a dark note: the same background and colours as on a yellow one", async ({ board }) => {
  const text = "```java\nreturn 1;\n```";
  await open(board, [note("light", 100, text), note("dark", 450, text, "#1b3a5c")]);
  expect(await inks(board, "dark")).toEqual(await inks(board, "light"));
  for (const id of ["light", "dark"]) expect(await paper(board, id), id).toBe(CODE_PAPER);
  // White, the colour of the dark note's text, is nowhere in its code.
  expect((await inks(board, "dark")).every(([, ink]) => ink !== undefined)).toBe(true);
});
