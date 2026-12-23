// mermaid-diagrams: line numbers, marked lines and colours in the source editor.
import type { Locator } from "@playwright/test";
import { type Board, expect, test } from "./fixtures";

/** Inserts a diagram and gives its source editor. */
async function open(board: Board): Promise<{ dialog: Locator; text: Locator; line: (n: number) => Locator; lines: Locator }> {
  await board.page.mouse.move(300, 400);
  await board.press("m");
  const dialog = board.page.getByRole("dialog", { name: "Mermaid source" });
  const lines = dialog.locator("[data-line]");
  return { dialog, text: dialog.getByRole("textbox", { name: "Mermaid source" }), lines, line: (n) => lines.nth(n - 1) };
}

/** The colours the words `words` are drawn in, each looked up in `line`. */
async function colorsOf(line: Locator, words: string[]): Promise<string[]> {
  return line.evaluate(
    (el, words) => words.map((w) => getComputedStyle([...el.querySelectorAll("span")].find((s) => s.textContent === w) ?? el).color),
    words,
  );
}

const background = (line: Locator) => line.evaluate((el) => getComputedStyle(el).backgroundColor);
const numbers = (lines: Locator) => lines.evaluateAll((all) => all.map((el) => getComputedStyle(el, "::before").content.replace(/"/g, "")));

test("Numbers beside the lines: a fourth line gets its number and the mark of the cursor's line", async ({ board }) => {
  const { text, line, lines } = await open(board);
  await text.fill("flowchart LR\n  A --> B\n  B --> C");
  await expect(lines).toHaveCount(3);
  const plain = await background(line(1));
  expect(await background(line(3))).not.toBe(plain);
  await text.press("End");
  await text.pressSequentially("\n  C --> D");
  await expect(lines).toHaveCount(4);
  expect(await numbers(lines)).toEqual(["1", "2", "3", "4"]);
  await expect.poll(() => background(line(4))).not.toBe(plain);
  expect(await background(line(3))).toBe(plain);
  await text.press("ArrowUp");
  await expect.poll(() => background(line(3))).not.toBe(plain);
  // The inspector's box stays the plain text box it is.
  await expect(board.page.locator("[data-line]")).toHaveCount(4);
});

test("A long line: it wraps, the next number stands below it, and the text box breaks it at the same places", async ({ board }) => {
  const { text, line } = await open(board);
  const long = `  A["${Array.from({ length: 40 }, (_, i) => `word${i}`).join(" ")}"] --> B`;
  const source = `flowchart LR\n${long}\n  B --> C`;
  await text.fill(source);
  await expect(line(2).locator("span").first()).toBeVisible();
  const [one, two, three] = await Promise.all([1, 2, 3].map(async (n) => (await line(n).boundingBox())!));
  expect(two.height).toBeGreaterThan(3 * one.height);
  expect(three.y).toBeCloseTo(two.y + two.height, 0);
  // A click on a word as the layer draws it puts the cursor of the text box before that word.
  for (const word of ["word9", "word21", "word39"]) {
    const at = await line(2).evaluate((el, word) => {
      const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let node = walk.nextNode(); node; node = walk.nextNode()) {
        const i = node.textContent!.indexOf(word);
        if (i < 0) continue;
        const range = document.createRange();
        range.setStart(node, i);
        range.setEnd(node, i + 1);
        const { left, top, height } = range.getBoundingClientRect();
        return { x: left + 1, y: top + height / 2 };
      }
      return null;
    }, word);
    await board.page.mouse.click(at!.x, at!.y);
    expect(await text.evaluate((el: HTMLTextAreaElement) => el.selectionStart)).toBe(source.indexOf(word));
  }
});

test("Find the line of an error: line 3 is red until the source can be drawn", async ({ board }) => {
  const { dialog, text, line } = await open(board);
  await text.fill("flowchart LR\n  A --> B\n  B --> )\n  %% end");
  await expect(dialog.getByRole("status")).toContainText("Error at line 3");
  const red = await background(line(3));
  for (const n of [1, 2, 4]) expect(await background(line(n))).not.toBe(red);
  await text.fill("flowchart LR\n  A --> B\n  B --> C\n  %% end");
  await expect(dialog.getByRole("status")).toHaveCount(0);
  expect(await background(line(3))).not.toBe(red);
});

test("A diagram inside another one: both have the same colours", async ({ board }) => {
  const { text, line } = await open(board);
  await text.fill('flowchart LR\n  Req([Request]) --> auth\n  mermaid auth["OAuth"] {\n    sequenceDiagram\n      App->>IdP: Verify token\n  }');
  await expect(line(4).locator("span", { hasText: "sequenceDiagram" })).toHaveClass(/keyword/);
  const [keyword] = await colorsOf(line(1), ["flowchart"]);
  const [name, bracket, label, arrow] = await colorsOf(line(2), ["Req", "([", "Request", "-->"]);
  expect(new Set([keyword, name, bracket, label, arrow]).size).toBe(5);
  expect(await colorsOf(line(4), ["sequenceDiagram"])).toEqual([keyword]);
  expect(await colorsOf(line(5), ["App", "->>", ": Verify token"])).toEqual([name, arrow, label]);
});

test("A source of an unknown type; Change the type: plain text with numbers, then the colours of a pie chart", async ({ board }) => {
  const { text, line, lines } = await open(board);
  await expect(line(1).locator("span").first()).toHaveClass(/keyword/);
  await text.fill("hello\nworld");
  await expect(lines).toHaveText(["hello", "world"]);
  expect(await numbers(lines)).toEqual(["1", "2"]);
  await expect(lines.locator("span:not(.plain)")).toHaveCount(0);
  await text.fill('pie\n  "Dogs" : 386');
  await expect(line(1).locator("span")).toHaveClass(/keyword/);
  await expect(line(2).locator("span", { hasText: "386" })).toHaveClass(/number/);
});

test("the cursor's line stays in sight when lines are added at the end, and the text box does not scroll inside", { tag: "@regression" }, async ({ board }) => {
  const { dialog, text, line, lines } = await open(board);
  await text.press("End");
  for (let i = 0; i < 30; i++) await text.press("Enter");
  await expect(lines).toHaveCount(32);
  await expect(line(32)).toBeInViewport({ ratio: 1 });
  expect(await text.evaluate((el) => el.scrollTop)).toBe(0);
  await text.press("Control+Home");
  await expect(line(1)).toBeInViewport({ ratio: 1 });
  await expect(dialog).toBeVisible();
});

test("selecting upwards marks the line the cursor went to", { tag: "@regression" }, async ({ board }) => {
  const { text, line } = await open(board);
  await text.fill("flowchart LR\n  A --> B\n  B --> C");
  const plain = await background(line(1));
  await text.press("Shift+ArrowUp");
  await expect.poll(() => background(line(2))).not.toBe(plain);
  expect(await background(line(3))).toBe(plain);
});

test("undo in the source editor takes back typing step by step", { tag: "@regression" }, async ({ board }) => {
  const { text } = await open(board);
  const before = await text.inputValue();
  await text.pressSequentially("\n  B --> C");
  await text.press("Control+z");
  await expect(text).not.toHaveValue(`${before}\n  B --> C`);
  for (let i = 0; i < 10; i++) await text.press("Control+z");
  await expect(text).toHaveValue(before);
});

test("an editor opened again has its colours", { tag: "@regression" }, async ({ board, page }) => {
  const { dialog, line } = await open(board);
  await expect(line(1).locator("span").first()).toHaveClass(/keyword/);
  await board.press("Escape");
  await expect(dialog).toBeHidden();
  await page.mouse.dblclick(300, 400);
  await expect(line(1).locator("span").first()).toHaveClass(/keyword/);
});
