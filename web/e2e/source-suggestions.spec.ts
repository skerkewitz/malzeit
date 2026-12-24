// mermaid-diagrams: the suggestions of the source editor (issue #193).
import type { Locator, Page } from "@playwright/test";
import { type Board, expect, test } from "./fixtures";
import { holdScripts } from "./late";
import { addDiagram, cursor, drawn, endlessPause, sourceEditor, sourceOf, sourceText } from "./sources";

const list = (page: Page): Locator => sourceEditor(page).getByRole("listbox", { name: "Suggestions" });
const options = (page: Page): Locator => list(page).getByRole("option");
const marked = (page: Page): Locator => list(page).getByRole("option", { selected: true });

/** Opens the editor of a new diagram and puts `source` into it, the cursor at its end. */
async function write(board: Board, source: string): Promise<Locator> {
  await board.page.mouse.move(300, 400);
  await board.press("m");
  const text = sourceText(board.page);
  await text.fill(source);
  await coloured(board.page);
  return text;
}

/** Waits until the language is there. */
async function coloured(page: Page): Promise<void> {
  await expect(sourceEditor(page).locator("[data-line] .keyword").first()).toBeVisible();
}

test("Finish a keyword: sub offers subgraph with its explanation, and Enter takes it", async ({ board, page }) => {
  const text = await write(board, "flowchart LR\n  A --> B\n  ");
  await text.pressSequentially("sub");
  await expect(options(page)).toHaveCount(1);
  await expect(marked(page)).toContainText("subgraph");
  await expect(marked(page)).toContainText("then statements, then end");
  await text.press("Enter");
  await expect(text).toHaveValue("flowchart LR\n  A --> B\n  subgraph");
  await expect(list(page)).toBeHidden();
  await text.press("Enter");
  await expect(text).toHaveValue("flowchart LR\n  A --> B\n  subgraph\n");
});

test("A name used in the diagram: Tab takes it, and Enter keeps the word as typed", async ({ board, page }) => {
  const text = await write(board, "flowchart LR\n  Alpha[Start] --> Beta\n  Beta --> ");
  await text.pressSequentially("Al");
  await expect(options(page)).toHaveText(/^\s*Alpha\s*Start\s*$/);
  await expect(marked(page)).toHaveCount(0);
  await text.press("Enter");
  await expect(text).toHaveValue("flowchart LR\n  Alpha[Start] --> Beta\n  Beta --> Al\n");
  await expect(list(page)).toBeHidden();
  await text.press("Backspace");
  await text.press("Backspace");
  await text.pressSequentially("l");
  await expect(options(page)).toHaveCount(1);
  await text.press("Tab");
  await expect(text).toHaveValue("flowchart LR\n  Alpha[Start] --> Beta\n  Beta --> Alpha");
  await expect(text).toBeFocused();
});

test("Inside a label; After a space: no list opens", async ({ board, page }) => {
  const text = await write(board, "flowchart LR\n  ");
  // Each letter is followed by a frame, in which a list would have opened.
  for (const letter of "A[sub st] --> ") {
    await text.pressSequentially(letter);
    await board.frame();
    if (letter !== "-") await expect(list(page), letter).toBeHidden();
  }
  await text.pressSequentially("A");
  await expect(list(page)).toBeHidden();
  await text.press("Enter");
  await text.pressSequentially("st");
  await expect(list(page)).toBeVisible();
});

test("Choose with the arrows: down and up move the mark around the list, and the text stays", async ({ board, page }) => {
  const text = await write(board, "flowchart LR\n  A --> B\n  ");
  await text.pressSequentially("s");
  await expect(marked(page)).toContainText("subgraph");
  await text.press("ArrowDown");
  await expect(marked(page)).toContainText("style");
  await text.press("ArrowDown");
  await expect(marked(page)).toContainText("subgraph");
  await text.press("ArrowUp");
  await expect(marked(page)).toContainText("style");
  await expect(text).toHaveValue("flowchart LR\n  A --> B\n  s");
  await text.press("Tab");
  await expect(text).toHaveValue("flowchart LR\n  A --> B\n  style");
});

test("Close the list alone: the first Escape closes the list, the second one the editor", async ({ board, page }) => {
  const text = await write(board, "flowchart LR\n  A --> B\n  ");
  await text.pressSequentially("su");
  await expect(list(page)).toBeVisible();
  await text.press("Escape");
  await expect(list(page)).toBeHidden();
  await expect(sourceEditor(page)).toBeVisible();
  await expect(text).toBeFocused();
  await text.press("Escape");
  await expect(sourceEditor(page)).toBeHidden();
});

/** Waits until every list that waited for its script is made: the script goes to those that asked first. */
async function listsMade(board: Board): Promise<void> {
  await board.page.evaluate(async () => {
    const { href } = document.querySelector<HTMLLinkElement>('link[href*="/sourceColors-"]')!;
    await import(href);
  });
  await board.frame();
  await board.frame();
}

// The lists wait for the script that makes them. The diagram types of an empty source need no language, so that
// a letter's list opens as soon as it is there.
const LEAVE: [string, (page: Page, text: Locator) => Promise<void>][] = [
  ["Escape", async (_, text) => text.press("Escape")],
  ["a click elsewhere", async (page) => sourceEditor(page).getByRole("heading").click()],
  ["a move of the cursor", async (_, text) => text.press("ArrowUp")],
];
for (const [what, leave] of LEAVE)
  // Escape after a letter closes the editor as long as no list was there.
  for (const asked of what === "Escape" ? [true] : [false, true])
    test(`a list still being made ${asked ? "on request" : "for a letter"} does not open after ${what}`, { tag: "@regression" }, async ({ board, page }) => {
      const come = await holdScripts(page, "sourceColors-");
      await board.page.mouse.move(300, 400);
      await board.press("m");
      const text = sourceText(page);
      // A list would open in the line above as well.
      await text.fill(what === "a move of the cursor" ? "p\n" : "");
      await text.pressSequentially("pi");
      if (asked) await text.press("Control+Space");
      await leave(page, text);
      await expect(sourceEditor(page)).toBeVisible();
      come();
      await listsMade(board);
      await expect(list(page)).toBeHidden();
      // A later letter and a request open it as ever.
      await text.fill("p");
      await text.pressSequentially("i");
      await expect(options(page)).toHaveText(/pie\s*Pie chart/);
      await text.press("Escape");
      await expect(list(page)).toBeHidden();
      await text.press("Control+Space");
      await expect(options(page)).toHaveText(/pie\s*Pie chart/);
      await text.press("Escape");
      await expect(list(page)).toBeHidden();
      await text.press("Escape");
      await expect(sourceEditor(page)).toBeHidden();
    });

test("Escape right behind a further letter closes the list, which does not come back, and not the editor", { tag: "@regression" }, async ({ board, page }) => {
  const text = await write(board, "flowchart LR\n  A --> B\n  ");
  await text.pressSequentially("s");
  await expect(list(page)).toBeVisible();
  // In one go, so that the list for "su" is still being made.
  await text.evaluate((el) => {
    document.execCommand("insertText", false, "u");
    el.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
  });
  await expect(text).toHaveValue(/ su$/);
  await listsMade(board);
  await expect(list(page)).toBeHidden();
  await expect(sourceEditor(page)).toBeVisible();
  await text.press("Escape");
  await expect(sourceEditor(page)).toBeHidden();
});

test("a list still being made on request does not open after a suggestion was taken", { tag: "@regression" }, async ({ board, page }) => {
  const text = await write(board, "flowchart LR\n  A --> B");
  const come = await holdScripts(page);
  await text.press("Control+a");
  await text.press("Backspace");
  await text.pressSequentially("requirement");
  await expect(options(page)).toHaveCount(1);
  // The request waits for the language of the new type.
  await text.press("Control+Space");
  await text.press("Tab");
  await expect(text).toHaveValue(/^requirementDiagram\n/);
  await expect(list(page)).toBeHidden();
  come();
  await coloured(page);
  await board.frame();
  await expect(list(page)).toBeHidden();
  await expect(sourceEditor(page).locator(".none")).toBeHidden();
});

test("Click a suggestion: it is taken, and the text box keeps the focus", async ({ board, page }) => {
  const text = await write(board, "flowchart LR\n  A --> B\n  ");
  await text.pressSequentially("s");
  await options(page).filter({ hasText: "style" }).click();
  await expect(text).toHaveValue("flowchart LR\n  A --> B\n  style");
  await expect(text).toBeFocused();
  await expect(list(page)).toBeHidden();
});

test("Undo a suggestion: the browser's undo takes it back, and closing the editor makes one step of the edit", async ({ board, page }) => {
  await page.addInitScript(endlessPause);
  await page.reload();
  const id = await addDiagram(board, 300, 400);
  const before = await sourceOf(board, id);
  await page.mouse.dblclick(300, 400);
  const text = sourceText(page);
  await coloured(page);
  await text.press("Control+End");
  await text.press("Enter");
  await text.pressSequentially("sub");
  await expect(marked(page)).toContainText("subgraph");
  await text.press("Tab");
  await expect(text).toHaveValue(`${before}\nsubgraph`);
  await text.press("Control+z");
  await expect(text).toHaveValue(`${before}\nsub`);
  await text.press("Control+Shift+z");
  await expect(text).toHaveValue(`${before}\nsubgraph`);
  await text.press("Escape");
  await expect(sourceEditor(page)).toBeHidden();
  expect(await sourceOf(board, id)).toBe(`${before}\nsubgraph`);
  await board.press("Control+z");
  expect(await sourceOf(board, id)).toBe(before);
});

test("Brackets for a box: Ctrl+Space behind its name offers the shapes, and further letters narrow the list", async ({ board, page }) => {
  const text = await write(board, "flowchart LR\n  A --> Bus");
  await text.press("Control+Space");
  await expect(options(page).filter({ hasText: "Bus{Bus}" }).first()).toBeVisible();
  await expect(marked(page)).toHaveCount(1);
  await text.pressSequentially("y");
  await expect(options(page).filter({ hasText: "Busy(Busy)" }).first()).toBeVisible();
  await text.press("Backspace");
  await expect(options(page).filter({ hasText: "Bus(Bus)" }).first()).toBeVisible();
  await text.pressSequentially("y");
  await expect(options(page).filter({ hasText: "Busy(Busy)" }).first()).toBeVisible();
  await text.press("Enter");
  await expect(text).toHaveValue(/Busy\W+Busy\W+$/);
});

test("Ask with the button: on a new line it offers what can begin one", async ({ board, page }) => {
  const text = await write(board, "flowchart LR\n  Alpha --> Beta\n  ");
  await sourceEditor(page).getByRole("button", { name: "Suggest" }).click();
  await expect(text).toBeFocused();
  await expect(marked(page)).toContainText("subgraph");
  await expect(options(page).filter({ hasText: "Alpha" })).toHaveCount(1);
});

test("Nothing to suggest: Ctrl+Space in a label says so, and the next key takes the message away", async ({ board, page }) => {
  const text = await write(board, "flowchart LR\n  A[one");
  await text.press("Control+Space");
  const none = sourceEditor(page).locator(".none");
  await expect(none).toHaveText("No suggestions here");
  await text.pressSequentially("s");
  await expect(none).toBeHidden();
  await expect(text).toHaveValue("flowchart LR\n  A[ones");
});

test("Empty the source: the list offers the diagram types, and one is taken with its example", async ({ board, page }) => {
  const text = await write(board, "flowchart LR\n  A --> B");
  await text.press("Control+a");
  await text.press("Backspace");
  await expect(options(page).first()).toContainText("flowchart");
  expect(await options(page).count()).toBeGreaterThan(15);
  await text.pressSequentially("pi");
  await expect(options(page)).toHaveText(/pie\s*Pie chart/);
  await text.press("Enter");
  await expect(text).toHaveValue('pie title Pets\n  "Dogs" : 5\n  "Cats" : 3');
});

test("every example is drawn without an error", { tag: "@regression" }, async ({ board, page }) => {
  test.slow();
  const text = await write(board, "flowchart LR\n  A --> B");
  const [id] = await board.ids();
  await text.press("Control+a");
  await text.press("Backspace");
  const count = await options(page).count();
  for (let i = 0; i < count; i++) {
    await text.press("Control+a");
    await text.press("Backspace");
    const option = options(page).nth(i);
    const name = (await option.textContent())!;
    await option.click();
    const source = await text.inputValue();
    expect(source, name).toContain("\n");
    await expect.poll(() => sourceOf(board, id!), name).toBe(source);
    await expect.poll(() => drawn(page, id!), name).toBe("drawn");
    await expect(sourceEditor(page).getByRole("status"), name).toHaveCount(0);
  }
});

const inside = async (page: Page) => {
  const box = (await list(page).boundingBox())!;
  const window_ = page.viewportSize()!;
  return box.x >= 0 && box.y >= 0 && box.x + box.width <= window_.width && box.y + box.height <= window_.height;
};

test("At the edge of the window: the list stays inside it and beside the line", async ({ board, page }) => {
  const text = await write(board, `flowchart LR\n${"  A --> B\n".repeat(30)}  `);
  const title = sourceEditor(page).getByRole("heading");
  const from = (await title.boundingBox())!;
  const size = page.viewportSize()!;
  await page.mouse.move(from.x + 20, from.y + 5);
  await page.mouse.down();
  await page.mouse.move(size.width - 300, size.height - 380, { steps: 3 });
  await page.mouse.up();
  await text.press("Control+Space");
  await expect(options(page).first()).toBeVisible();
  expect(await inside(page)).toBe(true);
  const line = (await sourceEditor(page).locator("[data-line].current").boundingBox())!;
  const box = (await list(page).boundingBox())!;
  expect(box.y + box.height <= line.y + 1 || box.y >= line.y + line.height - 1).toBe(true);
});

test("In a wrapped line: the list opens at the typed word", async ({ board, page }) => {
  const text = await write(board, `flowchart LR\n  Alpha --> ${Array.from({ length: 30 }, (_, i) => `Node${i}`).join(" --> ")} --> `);
  await text.pressSequentially("Alp");
  await expect(options(page)).toHaveCount(1);
  const line = (await sourceEditor(page).locator("[data-line].current").boundingBox())!;
  const box = (await list(page).boundingBox())!;
  // The word is in the last of the rows, not at the start of the line.
  expect(line.height).toBeGreaterThan(60);
  const edge = line.y + line.height;
  expect(Math.min(Math.abs(box.y - edge), Math.abs(box.y + box.height - (edge - 18)))).toBeLessThan(4);
  expect(box.x).toBeGreaterThan(line.x + 30);
});

test("Heard by a screen reader: the text box points to the marked entry, and the number of entries is said", async ({ board, page }) => {
  const text = await write(board, "flowchart LR\n  A --> B\n  ");
  await expect(text).not.toHaveAttribute("aria-activedescendant");
  await text.pressSequentially("s");
  await expect(text).toHaveAttribute("aria-autocomplete", "list");
  await expect(text).toHaveAttribute("aria-controls", (await list(page).getAttribute("id"))!);
  await expect(text).toHaveAttribute("aria-activedescendant", (await marked(page).getAttribute("id"))!);
  await expect(sourceEditor(page).locator("[aria-live]")).toHaveText("2 suggestions, Tab takes the marked one");
  await text.press("ArrowDown");
  await expect(text).toHaveAttribute("aria-activedescendant", (await marked(page).getAttribute("id"))!);
});

test("moving the cursor, clicking in the text and leaving the text box close the list", { tag: "@regression" }, async ({ board, page }) => {
  const text = await write(board, "flowchart LR\n  A --> B\n  ");
  const open = async () => {
    await text.press("Control+End");
    await text.press("Backspace");
    await text.pressSequentially("s");
    await expect(list(page)).toBeVisible();
  };
  await open();
  await text.press("ArrowLeft");
  await expect(list(page)).toBeHidden();
  await open();
  await text.click({ position: { x: 80, y: 15 } });
  await expect(list(page)).toBeHidden();
  await open();
  await sourceEditor(page).getByRole("button", { name: "Close" }).focus();
  await expect(list(page)).toBeHidden();
});

test("pasted text opens no list, and a suggestion with brackets puts the cursor between them", { tag: "@regression" }, async ({ board, page }) => {
  const text = await write(board, "mindmap\n  root\n    :");
  await board.frame();
  await expect(list(page)).toBeHidden();
  await text.press("Control+Space");
  await expect(marked(page)).toContainText("::icon()");
  await text.press("Enter");
  await expect(text).toHaveValue("mindmap\n  root\n    ::icon()");
  expect(await cursor(page)).toBe("3: )");
});
