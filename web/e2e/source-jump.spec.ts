// mermaid-diagrams: from a part of the drawing to its place in the source (issue #192).
import type { Page } from "@playwright/test";
import { type Board, expect, test } from "./fixtures";
import { addDiagram, cursor, settled, sourceEditor, sourceText } from "./sources";

const FLOWCHART = `flowchart LR
  Start --> Check
  Check -->|yes| Done
  Check --> Retry
  Start[Begin here]
  subgraph Rest
    Retry[Try again]
  end`;

/** Where the part of the drawing of `id` whose `data-ast` is `part` is on the page: the middle of its
 * text, or with `line` the middle of its line. Measured in an empty page. */
async function partAt(board: Board, id: string, part: string, line = false): Promise<[number, number]> {
  const svg = await board.page.evaluate((id) => (window as unknown as { malzeit: { drawing(id: string): string } }).malzeit.drawing(id), id);
  const empty = await board.page.context().newPage();
  await empty.setContent(svg);
  const [fx, fy] = await empty.evaluate(
    ([part, line]) => {
      const root = document.querySelector("svg")!;
      const e = [...root.querySelectorAll("[data-ast]")].find((e) => e.getAttribute("data-ast") === part)!;
      const all = root.getBoundingClientRect();
      const shape = line ? e.querySelector<SVGGeometryElement>("path:not(.marker), line") : null;
      let at: DOMPoint;
      if (shape) at = shape.getPointAtLength(shape.getTotalLength() / 2).matrixTransform(shape.getScreenCTM()!);
      else {
        const r = (e.querySelector(":scope > text") ?? e.querySelector("text") ?? e).getBoundingClientRect();
        at = new DOMPoint(r.x + r.width / 2, r.y + r.height / 2);
      }
      return [(at.x - all.x) / all.width, (at.y - all.y) / all.height];
    },
    [part, line] as const,
  );
  await empty.close();
  const o = (await board.objects()).find((o) => o.id === id) as unknown as { x: number; y: number; w: number; h: number };
  const view = await board.view();
  return [(o.x + fx * o.w - view.x) * view.zoom, (o.y + fy * o.h - view.y) * view.zoom];
}

async function openEditor(board: Board): Promise<void> {
  await board.quickBar().getByRole("button", { name: "Edit source" }).click();
  await expect(sourceText(board.page)).toBeFocused();
}

/** Moves the editor to the lower edge, so that it covers no part of the diagram. */
async function outOfTheWay(board: Board): Promise<void> {
  await sourceEditor(board.page).evaluate((el: HTMLElement) => Object.assign(el.style, { margin: "0", left: "300px", top: "500px", height: "280px" }));
}

test("Click a box: the cursor goes to the line that gives the box its text, not to where it is only named", async ({ board, page }) => {
  const id = await addDiagram(board, 480, 250, FLOWCHART);
  await openEditor(board);
  await outOfTheWay(board);
  await board.click(...(await partAt(board, id, "n:Start")));
  await expect.poll(() => cursor(page)).toBe("5: Start[Begin here]");
  await expect(sourceText(page)).toBeFocused();
  await board.click(...(await partAt(board, id, "n:Done")));
  await expect.poll(() => cursor(page)).toBe("3: Done");
  // What is typed goes there, and the whole session is one step.
  await page.keyboard.type("All");
  await board.press("Escape");
  await expect.poll(async () => (await board.objects())[0].source).toBe(FLOWCHART.replace("Done", "AllDone"));
  await board.press("Control+z");
  expect((await board.objects())[0].source).toBe(FLOWCHART);
});

test("a click goes to the arrow, also a little beside it, to the word on it and to the subgraph, also zoomed", { tag: "@regression" }, async ({ board, page }) => {
  const id = await addDiagram(board, 480, 250, FLOWCHART);
  await openEditor(board);
  await outOfTheWay(board);
  const [x, y] = await partAt(board, id, "e:Start>Check", true);
  await board.click(x, y + 4);
  await expect.poll(() => cursor(page)).toBe("2: Start --> Check");
  // The word lies over the middle of its arrow.
  await board.click(...(await partAt(board, id, "e:Check>Done", true)));
  await expect.poll(() => cursor(page)).toBe("3: Check -->|yes| Done");
  await board.click(...(await partAt(board, id, "s:Rest")));
  await expect.poll(() => cursor(page)).toBe("6: subgraph Rest");
  await page.getByRole("button", { name: "Zoom out" }).click();
  await board.frame();
  await board.click(...(await partAt(board, id, "n:Retry")));
  await expect.poll(() => cursor(page)).toBe("7: Retry[Try again]");
});

test("Double-click an arrow: the editor opens with the cursor at its line, and so for the word on it and a box", async ({ board, page }) => {
  const id = await addDiagram(board, 480, 250, FLOWCHART);
  for (const [part, line, there] of [
    ["e:Check>Retry", true, "4: Check --> Retry"],
    ["e:Check>Done", true, "3: Check -->|yes| Done"],
    ["n:Retry", false, "7: Retry[Try again]"],
  ] as const) {
    await page.mouse.dblclick(...(await partAt(board, id, part, line)));
    await expect(sourceEditor(page)).toBeVisible();
    await expect.poll(() => cursor(page)).toBe(there);
    await board.press("Escape");
  }
});

test("Click between the parts; Double-click between the parts: the cursor stays, or stands at the end", async ({ board, page }) => {
  const id = await addDiagram(board, 480, 250, FLOWCHART);
  const o = (await board.objects()).find((o) => o.id === id) as unknown as { x: number; y: number };
  await page.mouse.dblclick(o.x + 3, o.y + 3);
  await expect(sourceEditor(page)).toBeVisible();
  await expect.poll(() => cursor(page)).toBe("8: ");
  await outOfTheWay(board);
  await board.click(...(await partAt(board, id, "n:Done")));
  await expect.poll(() => cursor(page)).toBe("3: Done");
  await board.click(o.x + 3, o.y + 3);
  await page.keyboard.type("x");
  await expect.poll(async () => (await board.objects())[0].source).toBe(FLOWCHART.replace("Done", "xDone"));
  await expect(sourceEditor(page)).toBeVisible();
});

test("dragging the diagram moves the cursor nowhere", { tag: "@regression" }, async ({ board, page }) => {
  const id = await addDiagram(board, 480, 250, FLOWCHART);
  await openEditor(board);
  await outOfTheWay(board);
  const [x, y] = await partAt(board, id, "n:Done");
  await board.drag([[x, y], [x, y + 20], [x, y + 40]]);
  await board.click(...(await partAt(board, id, "n:Start")));
  await expect.poll(() => cursor(page)).toBe("5: Start[Begin here]");
  const [bx, by] = await partAt(board, id, "n:Retry");
  await board.drag([[bx, by], [bx, by - 20], [bx, by - 40]]);
  expect(await cursor(page)).toBe("5: Start[Begin here]");
});

/** What changes the text box without a key or a press, as a menu of the browser, an input method and
 * dictation do, and the source after "Z" is put in the same way. */
const WITHOUT_KEYS: [string, (page: Page) => Promise<void>, string][] = [
  ["puts in text", (page) => page.keyboard.insertText("\n  Y --> "), `${FLOWCHART}\n  Y --> Z`],
  ["selects all", (page) => sourceText(page).evaluate((el: HTMLTextAreaElement) => el.select()), "Z"],
];

for (const [what, act, after] of WITHOUT_KEYS) {
  test(`the cursor stays when something ${what} without a key before its place is found`, { tag: "@regression" }, async ({ board, page }) => {
    const id = await addDiagram(board, 480, 250, FLOWCHART);
    // The place is found with the language package, which arrives only when the test lets it.
    let arrive = (): void => {};
    const held = new Promise<void>((resolve) => (arrive = resolve));
    await page.route("**/sourceColors*.js", async (route) => {
      await held;
      await route.continue();
    });
    await page.reload();
    await expect.poll(() => board.ids()).toEqual([id]);
    await expect.poll(() => settled(page, id)).toBe(true);
    await board.press("v");
    await page.mouse.dblclick(...(await partAt(board, id, "n:Done")));
    await expect(sourceText(page)).toBeFocused();
    expect(await cursor(page)).toBe("8: ");
    await act(page);
    arrive();
    // The colours come with the same package, and the place is known by then.
    await expect(sourceEditor(page).locator("[data-line] .keyword").first()).toBeVisible();
    await board.frame();
    await page.keyboard.insertText("Z");
    await expect(sourceText(page)).toHaveValue(after);
  });
}

/** A part of each of the other types: its id, whether to take its line, and where the cursor goes. */
const TYPES: [string, string, [part: string, line: boolean, there: string][]][] = [
  ["a mind map", "mindmap\n  root((Trip))\n    Food\n      Pasta", [["n:Pasta", false, "4: Pasta"]]],
  ["a sequence diagram", "sequenceDiagram\n  participant A as Alice\n  A->>Bob: Hello\n  Note over A: thinks\n  Bob-->>A: Hi", [["m:Bob>A", false, "5: Bob-->>A: Hi"], ["p:A", false, "2: participant A as Alice"], ["note:1", false, "4: Note over A: thinks"]]],
  ["a class diagram", "classDiagram\n  Animal <|-- Duck\n  class Duck {\n    +swim()\n  }", [["n:Duck", false, "3: Duck {"], ["m:Duck#1", false, "4: +swim()"], ["e:Animal>Duck", true, "2: Animal <|-- Duck"]]],
  ["a state diagram", "stateDiagram-v2\n  [*] --> Still\n  Still --> Moving : go", [["n:Moving", false, "3: Moving : go"], ["e:Still>Moving", true, "3: Still --> Moving : go"]]],
  ["an entity relationship diagram", "erDiagram\n  CUSTOMER ||--o{ ORDER : places\n  ORDER {\n    int number\n  }", [["n:ORDER", false, "3: ORDER {"], ["a:ORDER.number", false, "4: int number"]]],
  ["a Gantt chart", "gantt\n  dateFormat YYYY-MM-DD\n  section One\n  Plan :a1, 2026-01-01, 3d\n  Build :after a1, 4d", [["t:a1", false, "4: Plan :a1, 2026-01-01, 3d"]]],
  ["a pie", 'pie title Pets\n  "Dogs" : 386\n  "Cats" : 385', [["slice:Cats", false, '3: "Cats" : 385']]],
  ["a timeline", "timeline\n  2002 : LinkedIn\n  2004 : Facebook : Google", [["ev:2.2", false, "3: Google"]]],
  ["a Git graph", 'gitGraph\n  commit id: "one"\n  branch dev\n  commit id: "two"', [["c:two", false, '4: commit id: "two"'], ["b:dev", false, "3: branch dev"]]],
  ["a user journey", "journey\n  section Work\n    Make tea: 5: Me\n    Do work: 1: Me", [["t:2", false, "4: Do work: 1: Me"]]],
  ["a kanban board", "kanban\n  todo[Todo]\n    t1[Write]\n  done[Done]\n    t2[Sleep]", [["n:t2", false, "5: t2[Sleep]"]]],
  ["a quadrant chart", "quadrantChart\n  x-axis Low --> High\n  quadrant-1 Expand\n  A: [0.3, 0.6]", [["pt:A", false, "4: A: [0.3, 0.6]"], ["q:1", false, "3: quadrant-1 Expand"]]],
];

for (const [type, source, parts] of TYPES) {
  test(`Click a part of another diagram type: ${type}`, async ({ board, page }) => {
    const id = await addDiagram(board, 480, 400, source);
    await openEditor(board);
    for (const [part, line, there] of parts) {
      const at = await partAt(board, id, part, line);
      // Out of the way of this part.
      await sourceEditor(page).evaluate((el: HTMLElement, y) => Object.assign(el.style, { margin: "0", left: "300px", top: y < 400 ? "580px" : "10px", height: "200px" }), at[1]);
      await board.click(...at);
      await expect.poll(() => cursor(page)).toBe(there);
    }
  });
}

test("Click a part of a diagram inside a box: the cursor goes to the box, also when both have a part of the same name", async ({ board, page }) => {
  const id = await addDiagram(board, 480, 250, "flowchart LR\n  App --> auth\n  mermaid auth[OAuth] {\n    sequenceDiagram\n      App->>IdP: Verify\n  }");
  await openEditor(board);
  await outOfTheWay(board);
  await board.click(...(await partAt(board, id, "p:App")));
  await expect.poll(() => cursor(page)).toBe("3: auth[OAuth] {");
  await board.click(...(await partAt(board, id, "n:App")));
  await expect.poll(() => cursor(page)).toBe("2: App --> auth");
});
